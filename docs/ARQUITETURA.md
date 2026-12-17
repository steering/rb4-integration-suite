# Arquitetura da RB4 Integration Suite

## Visão geral

A Suite é uma extensão Chrome Manifest V3, escrita em JavaScript, com uma interface de configuração, módulos de captura na página e um service worker central. Ela reúne três funções: captura do i5c0ut, captura do iScope e rotação de presets. O Hub do RB4 é um processo externo à extensão e executa a importação para o cache.

```mermaid
flowchart TD
    Scout["i5c0ut: WebSocket"] --> HookS["Hook do scanner: MAIN"]
    Scope["iScope: Fetch/XHR"] --> HookI["Hook do iScope: MAIN"]
    HookS --> Bridge["Bridge: mundo isolado"]
    HookI --> Bridge
    Bridge --> Worker["Service worker: validação e fila"]
    UI["Interface da Suite"] --> Worker
    Worker --> Hub["Hub HTTP: localhost:81/ScoutPost"]
    Hub --> Cache["Importador e cache do RB4"]
    Worker --> Preset["PresetClicker: seleção e Apply"]
    Preset --> Scout
```

## 1. Dois contextos dentro do navegador

Os hooks `scanner-main.js` e `iscope-main.js` executam no mundo **MAIN** da página para observar as APIs de rede usadas por ela. O scanner intercepta a leitura de mensagens WebSocket de texto preservando o retorno nativo e evitando capturar duas vezes o mesmo evento. O iScope observa Fetch/XHR e lê uma cópia limitada da resposta, sem esperar a leitura da cópia para devolver a resposta Fetch original ao site.

O `bridge.js` executa no mundo isolado da extensão. Ele recebe mensagens da própria janela e origem, verifica o módulo e os limites e as encaminha por `chrome.runtime.sendMessage`. Os hooks recebem somente o sinal de habilitação. A API Key não é enviada ao JavaScript da página.

Mensagens da página podem ser simuladas por scripts da própria página; por isso o bridge não é uma barreira de autenticação. A validação do remetente, da origem, do tipo e do tamanho também acontece no worker.

## 2. Service worker central

`service-worker.js` controla a configuração, arbitra a aba que pode alternar presets, recebe as capturas e faz os POSTs ao Hub. As mudanças de configuração e fila de presets são serializadas para reduzir conflitos entre abas e janelas da interface.

O remetente da captura precisa ser a aba principal de um domínio permitido e o módulo precisa estar habilitado. A configuração persistente fica em `chrome.storage.local`, com acesso restrito aos contextos confiáveis da extensão. As páginas recebem as flags de habilitação, não a chave.

O worker existe sob demanda: não é um processo permanentemente ligado. O estado de configuração e a fila de presets são persistidos. Trabalho HTTP ainda pendente fica em memória e pode se perder se o worker encerrar.

## 3. Contrato com o RB4

| Fluxo | Campos do objeto JSON |
| --- | --- |
| Scanner | `Data`, `apiKey`, `Type: 1`, `Version: 2` |
| iScope | `Data`, `ApiKey`, `Type: 10`, `Version: 1`, `Url` |

Os nomes e a capitalização são preservados conforme os módulos originais comparados. `Data` contém o texto codificado em UTF-8 e depois Base64. No iScope, a normalização de JSON segue o comportamento do módulo de origem. A transmissão é POST com Content-Type application/json para o destino HTTP local ou remoto configurado, por exemplo `http://localhost:81/ScoutPost`, preservando a porta escolhida.

Base64 é codificação, não criptografia. A chave vai no JSON enviado ao Hub local porque faz parte do contrato. O worker não segue redirecionamentos nem envia credenciais de sessão/cookies ao Hub. O `Url` do iScope é parte do contrato e pode conter informações da URL da página; ele não é copiado para os logs da Suite.

## 4. Fila, limites e tratamento de falhas

- Até **3 POSTs simultâneos** e **32 pacotes por módulo**, incluindo os ativos (6 POSTs e 64 pacotes no total).
- Até **2 milhões de caracteres** por captura.
- iScope: até **4 leitores Fetch** e limite de **4 milhões de bytes** na leitura de cada cópia.
- Timeout de POST: **10 segundos**.
- Resposta do Hub limitada a **64 KiB**.
- Diagnóstico GET: timeout de **5 segundos**.

O worker valida a chave como um único GUID não nulo e normaliza os formatos comuns .NET para o formato canônico. A normalização não comprova o vínculo da chave a um cache.

`core/transport.js` distingue 404, acesso negado, erros de servidor, rejeição explícita, respostas sem confirmação, timeout e falhas de rede. Se uma resposta HTTP 200 incluir uma exceção reconhecível de cache, também é tratada como falha. O conteúdo da resposta não é retido nos diagnósticos.

Uma falha explícita pausa os envios futuros do módulo afetado, descarta sua fila pendente e não faz replay. Até três POSTs já ativos por módulo podem terminar. **Resume future captures** libera capturas futuras. Essa escolha evita reenviar dados sem uma garantia documentada de idempotência do servidor.

Pausa e último POST ficam em `chrome.storage.session`, associados a um SHA-256 da configuração de conexão para impedir a reutilização do estado de outra chave/configuração. O digest não autentica o servidor nem substitui a chave. A alteração da chave ou das flags de captura inicia uma nova revisão e invalida os pacotes pendentes anteriores.

## 5. PresetClicker

O módulo da página pede ao worker um plano. Uma aba elegível detém a rotação por vez. O worker calcula os presets válidos para o dia considerando o reset configurado no horário local, retorna o nome e um token temporário, e o módulo interage com **Presets list → preset → Apply**.

Após a tentativa, o módulo devolve o resultado. O worker grava o próximo índice, o prazo e o último recarregamento antes de autorizar uma recarga. Existe uma proteção de 20 segundos entre recargas. Se não encontrar o preset ou Apply, a implementação avança a fila sem recarregar e registra um aviso. Uma operação pendente expira após 15 segundos. Esse mecanismo não comprova que o site aplicou o filtro; apenas registra a execução dos cliques e o estado da fila.

## 6. Interface e observabilidade

A janela ampla e redimensionável usa os arquivos `ui/index.html`, `ui/app.js` e `ui/theme.css`. Enquanto aberta e visível, a interface consulta o worker a cada segundo para atualizar métricas, status e eventos. O relatório de **Run diagnostics** é atualizado somente quando o usuário executa essa consulta novamente.

O GET de diagnóstico verifica resposta HTTP e, quando recebe 405 com Allow: POST, identifica a disponibilidade declarada da rota POST. Também compara as chaves de formulário, armazenamento e runtime sem incluí-las no relatório. Ele não envia registros de teste nem valida o cache.

`core/diagnostics.js` mantém até 500 eventos por sessão, registra apenas metadados numéricos/booleanos nos detalhes e usa mensagens fixas. WARN e ERROR continuam disponíveis com debug desligado. Contagens de descarte do bridge podem ser amostradas. O export JSON inclui métricas, eventos e estado redigido do transporte; não contém a chave ou os corpos de requisição/resposta.

## 7. Fronteira entre extensão e servidor

HTTP 2xx e `success:true` indicam aceitação da requisição. Se o RB4 responder antes de terminar a importação e falhar depois em `SiteHandler.GetCache`, a extensão não observa essa exceção. A confirmação final é o registro aparecer no cache correto e o log do servidor não registrar a falha no mesmo teste.

O servidor gRPC do RB4, citado no console como porta **7211**, pertence à comunicação cliente/servidor do RB4. O fluxo desta extensão usa o Hub **HTTP no endereço local ou remoto e na porta configurada**; 80 é o padrão; portas já salvas são preservadas. `MessageHandler disposed.` no console, isoladamente, não comprova que a extensão causou um fechamento do RB4.

O ícone usa default_popup compacto. Open window/Open tab usam `core/window.js` para abrir ou reutilizar uma janela normal/aba. O módulo `ui/help.js` contém o How To em inglês e português. A autoria é Steering e o About declara que a extensão é de terceiros, com suporte pelo projeto.

## 8. Mapa de arquivos

| Arquivo | Responsabilidade |
| --- | --- |
| manifest.json | Permissões, domínios e pontos de entrada |
| core/model.js | Configuração, GUID, payloads e planejamento de presets |
| core/transport.js | Classificação limitada das respostas do Hub |
| core/diagnostics.js | Eventos, contadores e persistência de sessão |
| service-worker.js | Coordenação, validação, fila HTTP e RPC |
| modules/scanner-main.js | Hook WebSocket no i5c0ut |
| modules/iscope-main.js | Hooks Fetch/XHR no iScope |
| modules/bridge.js | Comunicação da página com o worker |
| modules/preset.js | Execução dos cliques e solicitação de planos |
| ui/ | Configuração, painel e exportação |
| tests/ | 59 testes automatizados com dados artificiais |
| Install-Update.ps1 | Atualização verificada, backup e restauração |

## 9. Escopo validado

O usuário confirmou o funcionamento do fluxo i5c0ut após a chave atual da integração do RB4 ser salva na Suite. Uma janela observada do Scouter teve 12 pacotes iniciados e finalizados sem novos erros após os erros GetCache anteriores. Os outros fluxos têm testes automatizados, sem confirmação ao vivo nesta sessão. O relato de fechamento inesperado do RB4 é um problema separado e ainda sem causa determinada.


## Correções da versão 1.3.1

O Hub pode estar em outro computador, desde que o Chrome alcance o endereço e a porta. O usuário informa apenas esse endereço; a Suite acrescenta ScoutPost. Hosts remotos são autorizados individualmente pelo Chrome ao salvar. O GUID da API Key pode ser alterado ou regenerado: ele consulta a lista de caches associados, e chaves desconhecidas são ignoradas pelo RB4. A referência corporativa é Rage Systems Limited.

## Conexões na versão 1.4.0

A configuração antiga é copiada para iScout e iScope, preservando chave e endereço/porta. Cada módulo tem revisão, fila (32 pacotes, 3 POSTs ativos), pausa, contadores e diagnósticos próprios. São até 6 POSTs ativos no total. Alterar ou retomar um módulo não afeta o outro. Pausas antigas são preservadas na migração. Requisições já enviadas podem terminar, mas respostas de uma revisão antiga não atualizam o estado da nova. Switch e hooks de captura permanecem intactos. Os detalhes atuais do contrato estão em ARCHITECTURE.md.

## Salvamento e disponibilidade na 1.4.2

A interface rejeita respostas periódicas anteriores à edição/salvamento. Save é confirmado pelo retorno da configuração ou, em respostas antigas contendo só ok:true, pela releitura e comparação normalizada. Falhas preservam os campos. O Dashboard mostra as opções salvas sem depender da consulta ao Hub.

A disponibilidade usa GET por módulo, com cache e compartilhamento de consultas por 30 segundos. Não valida chave/cache. Capturas sem conexão conhecida ou pausadas são ignoradas antes de aumentar contadores/logs; a primeira falha real é registrada, e a retomada é explícita, sem replay.

O instalador funciona no Windows PowerShell 5.1/7: interpreta cada entrada JSON individualmente e usa hashing .NET somente de leitura compatível com WhatIf. Verifica caminho, metadados, hashes e backup, com rollback. A cópia manual mantém a identidade da extensão e exige recarregar extensão/abas.

## Performance build 1.5.0

The revisioned rb4.status protocol omits unchanged configuration/logs; rb4.get remains compatible for exports/old clients. Logs are requested only in Diagnostics. Noncritical diagnostics and successful transport metadata share a two-second session batch; critical save/pause/resume/clear barriers flush in order. Preset queue/owner storage remains immediate. Separate capture-enable flags stop page forwarding on a delivery pause while configured enable flags and preset control remain unchanged. iScope clone readers are cancelled, and generation checks reject stale Fetch/XHR work after resume. See PERFORMANCE.md for behavior, measurements and durability limits.


## Opt-in RB3 transport (1.7.0)

The SCANNER capture fans out to independent SCANNER (RB4) and SCANNER_RB3 delivery queues according to deliveryMode. ISCOPE is active only for RB4/BOTH. Legacy configurations default to RB4. RB3 uses rb3PostUrl/rb3CacheName and a separate payload/confirmation adapter; reference details are in RELEASE-1.7.0.md. The page hooks and preset planner are unchanged. Availability probes, session tags, pauses and queue revisions are separate per destination; cache name participates in the RB3 revision. Diagnostic snapshots contain only fixed event messages, counters and status, not keys or cache names.


## UI monitoring and language (1.7.1)

Dashboard and connection panels share destination-status.js and cached read-only health. Configured, enabled, reachable and HTTP-accepted states remain distinct. Destination buttons stage edits until Save succeeds. UI locale is stored independently as rb4UiLanguage; i18n.js translates presentation nodes only, never form values or payloads. English is canonical and has no translation observer; other languages observe only changed nodes. Manuals and flag assets are bundled offline. All user choices use buttons.

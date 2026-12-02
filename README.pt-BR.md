# RB4 Integration Suite — 1.3.2

**Extensão de terceiros criada e mantida por Steering.** A Rage System Limited não presta suporte para esta extensão. Para problemas da Suite, utilize o [GitHub Issues do projeto](https://github.com/steering/rb4-integration-suite/issues).

[English](README.md) · [Arquitetura](docs/ARQUITETURA.md) · [Créditos e licenças](THIRD_PARTY_NOTICES.md)

## O que mudou

- Corrige exceções de contexto inválido no bridge e interrompe timers/cliques antigos do PresetClicker. Após atualizar, recarregue a extensão e as abas de captura para substituir os scripts antigos.

- Hub local ou remoto por HTTP(S), com autorização do Chrome para o host escolhido.
- Informe só o endereço e a porta; `/ScoutPost` é acrescentado automaticamente.
- How To corrigido sobre alteração/regeneração do GUID, bloqueio da chave antiga e chaves desconhecidas ignoradas.
- Clicar no ícone abre diretamente uma janela maximizada e redimensionável. Um novo clique traz a mesma janela para frente.
- Interface responsiva com os ícones fornecidos pelo Rage System Limited.
- Porta HTTP configurável: 81 é apenas o valor inicial/exemplo.
- **How To dentro da extensão**, em inglês e português, com o passo a passo do GUID/API Key e do cache.
- About com autoria Steering, licença GPL-3.0 e informação de desenvolvimento e suporte de terceiros.

## Instalar ou atualizar

Para uma instalação nova, extraia o ZIP em uma pasta permanente, abra `chrome://extensions`, habilite **Modo do desenvolvedor**, use **Carregar sem compactação** e selecione a pasta com `manifest.json`. Clique no ícone da Suite e abra **How To**.

Para atualizar, preserve a mesma extensão e a pasta que o Chrome já carrega. Extraia o novo pacote em outro lugar e execute no PowerShell:

```powershell
./Install-Update.ps1 -WhatIf
./Install-Update.ps1
```

O script procura uma única instalação compatível em `E:\IScoutPresetClicker-main`, valida os arquivos, cria/verifica o backup e atualiza. Em outro caminho, informe `-SuitePath 'caminho da pasta existente'`. Depois, recarregue a mesma extensão em `chrome://extensions` e as abas dos sites. O nome da pasta pode continuar com a versão antiga; o manifest informa a versão instalada.

O Node não é necessário para usar a extensão. É utilizado apenas nos testes de desenvolvimento. Use Chrome 120+ e mantenha o RB4/HTTP Hub acessível pelo Chrome, neste ou em outro computador.

## Onde obter o GUID/API Key

1. No **Ragebot Pro**, abra **Settings → Integrations**.
2. Abra a integração existente do iScout/iScope. Se não houver uma, use **New Account**, selecione o tipo correspondente e informe um nome.
3. Em **Caches**, selecione o destino, por exemplo **Default Cache**.
4. Copie o GUID do campo **API Key** da integração. Você pode editá-lo ou regenerá-lo pelo botão **Refresh** quantas vezes desejar e usar o mesmo valor na Suite. A API Key consulta a lista de caches associados; ela não é o nome ou ID do cache.
5. Saia da tela e reabra a integração para confirmar que a seleção permaneceu salva.

O botão circular **Refresh** regenera o GUID. Alterar ou regenerar a chave bloqueia a antiga. Chaves desconhecidas não possuem caches associados e são simplesmente ignoradas pelo RB4. Atualize a Suite após mudar a chave.

## Conexão e porta

Na Suite, abra **Connection**, cole a API Key e informe em **Hub address** apenas o endereço e a porta do Hub do RB4, local ou remoto:

```text
http://localhost
http://localhost:81
http://192.168.1.50:8080
```

O primeiro exemplo utiliza a porta 80. A Suite aceita IP ou nome DNS remoto acessível pelo Chrome e preserva a porta escolhida. Não é necessário digitar ScoutPost: a rota é acrescentada automaticamente, e URLs antigas completas continuam funcionando. HTTP e HTTPS são aceitos quando o Hub estiver configurado para o protocolo escolhido. Ao salvar um novo host, o Chrome pode solicitar acesso somente a esse host/protocolo. A porta do Hub é diferente da porta gRPC do RB4.

Clique em **Save settings** e depois **Run diagnostics**. GET 405 com Allow: POST é esperado nessa consulta. Ela não envia pacotes de teste nem confirma o conteúdo do cache.

## O que habilitar

| Objetivo | Habilitar | Configuração |
| --- | --- | --- |
| Encaminhar dados do i5c0ut | Monster Scanner | Habilitar, salvar e recarregar a aba |
| Alternar filtros automaticamente | PresetClicker | Cadastrar presets, intervalos e dias; habilitar e salvar |
| Encaminhar respostas do iScope | iScope Monitor | Apenas se utiliza iScope; habilitar, salvar e recarregar |
| Investigar um problema | Detailed logging / DEBUG | Opcional; TRACE registra mais eventos |

Em uma instalação nova, todos os módulos começam desligados. Habilite apenas os necessários. Show key apenas exibe a chave; não precisa ficar marcado para funcionar.

Os módulos de captura compartilham uma API Key nesta versão. Valide separadamente se sua configuração de RB4 exigir chaves diferentes por fluxo.

## Presets

Crie e salve os presets no i5c0ut primeiro. Na Suite, use **Add preset**, informe o nome exato, o intervalo em segundos e os dias ativos. Configure o reset no horário local do computador — 03:00 é o padrão, sem conversão automática do fuso do jogo.

Habilite a rotação, salve e recarregue a aba. Os controles esperados são **Presets list**, o preset pelo nome e **Apply**. Uma aba controla a rotação; a fila é salva antes da recarga, com intervalo mínimo de 20 segundos entre recargas. Reset rotation reinicia a fila. Uma seleção que falha avança a fila sem recarregar.

## Confirmar os dados

1. Abra o site normalmente, faça seu acesso pessoal e carregue dados reais.
2. Confira **Connection → Live delivery status** na Suite.
3. Clique novamente em **Run diagnostics** para atualizar o relatório separado. Ele mostra a última consulta e pode ser anterior ao status ao vivo.
4. No RB4, confira os registros em **Caches** e no cache escolhido; se necessário, veja o log Scouter.

O Scout Endpoint é **fire and forget**: o RB4 enfileira internamente e pode processar depois de responder. A aceitação HTTP não comprova a inserção no cache. A Suite mantém essa distinção.

## Falhas e retomada

Uma falha explícita de rede/HTTP/aplicação ou resposta sem confirmação pausa os próximos envios. A fila pendente é descartada e os pacotes não são reenviados. Até três pedidos já ativos podem terminar. Corrija a causa e use **Resume future captures**.

Em **Diagnostics**, consulte contadores, filtros e DEBUG/TRACE. **Export JSON** gera um relatório sem a chave ou os corpos dos pacotes/respostas do Hub. A chave fica na configuração local confiável da extensão para permitir o envio; dados do perfil do Chrome não fazem parte deste pacote.

## Se o RB4 fechar

Identifique se foi o cliente, o servidor ou ambos, o horário e o que estava executando. O Rage System Limited explicou que **MessageHandler disposed.** é esperado após uma queda de conexão; essa linha isolada não determina a causa do fechamento.

Veja [SUPPORT.md](SUPPORT.md) e as instruções do Rage System Limited em https://help.rage.systems/showthread.php?tid=2723. O arquivo `.reg` deve ser o específico do RB4 fornecido no ticket. A Suite não cria nem importa alterações no registro automaticamente. Crash dumps podem conter dados sensíveis e devem ser compartilhados somente pelo canal acordado com o Rage System Limited.

## Arquitetura e testes

Os hooks observam WebSocket no i5c0ut e Fetch/XHR no iScope. Um bridge envia as capturas ao service worker, que valida o remetente, monta o payload com a chave e faz o POST ao Hub. O RB4 executa a importação no cache. O worker também coordena a fila de presets, enquanto a aba executa os cliques. A API Key não vai para os scripts da página.

Detalhes em [docs/ARQUITETURA.md](docs/ARQUITETURA.md) e [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Há 44 testes automatizados aprovados e verificações da interface em Chrome com API simulada nas larguras 1366, 768 e 390 pixels. Isso não substitui um teste ao vivo de todos os módulos; veja [docs/VALIDATION.md](docs/VALIDATION.md).

Para desenvolver: Node 22+, `npm test`, `npm run check` e `node scripts/package.js`. Não há dependências JavaScript de terceiros em runtime.

O workflow **Publish stable release** executa os testes e as verificações antes de criar a tag da versão e publicar o ZIP com `SHA256SUMS.txt`. Ele pode ser iniciado por **Run workflow** no GitHub e roda em alterações de metadados de versão/workflow na branch `main`. Releases existentes não são sobrescritas. O token é fornecido pelo GitHub Actions e não fica salvo no projeto.

## Licença e autoria

Código distribuído sob [GNU GPL versão 3](LICENSE), autoria/manutenção da Suite por **Steering**, com créditos de origem preservados em [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Os assets foram fornecidos pelo Rage System Limited sem restrições de uso e têm créditos separados. Não é afirmado registro formal de software ou endosso oficial. O suporte da extensão é de responsabilidade deste projeto, não da Rage System Limited.

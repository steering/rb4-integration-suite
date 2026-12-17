# RB4 Integration Suite — 1.7.1

**Criada e mantida por Steering · Código GPL-3.0-only**

Rotação de presets, captura do iScout/iScope e diagnósticos em uma extensão Chrome. Software de terceiros: **Rage Systems Limited não presta suporte para a Suite**. Utilize os [Issues do projeto](https://github.com/steering/rb4-integration-suite/issues).

[English](README.md) · [Notas da versão](docs/RELEASE-1.7.1.md) · [Arquitetura](docs/ARQUITETURA.md) · [Validação](docs/VALIDATION.md) · [Créditos](THIRD_PARTY_NOTICES.md)

## Monitor, destinos e idiomas na 1.7.1

Dashboard consolidado, atalhos para configurações, escolhas por botões, envio RB3/RB4 independente e interface/manual em doze idiomas, com inglês padrão e pt-BR. Instalações existentes continuam em RB4. RB3 suporta iScout; iScope permanece exclusivo do RB4. Veja [configuração e limites](docs/RELEASE-1.7.1.md).

## Cartões de presets na 1.6.0

Cartões compactos em colunas, habilitação individual, edição e controles de ordem. Presets existentes começam habilitados, preservando nomes, intervalos, dias e ordem. Clique em Save settings para aplicar. Desabilitar um preset mantém suas configurações. Veja as [notas da versão](docs/RELEASE-1.6.0.md).

## Melhorias de desempenho na 1.5.0

Status menor a cada dois segundos, logs sob demanda, gravações de sessão não críticas agrupadas e suspensão da captura durante pausa. Configurações, pausas e estado do Switch continuam com gravação imediata. Recarregue a extensão e as abas dos sites. Consulte [medições e limites](docs/PERFORMANCE.md) e [notas 1.5.0](docs/RELEASE-1.5.0.md).

## Recursos de integração mantidos da 1.4.2

- Popup compacto, **Open window** em janela normal redimensionável e **Open tab**. Uma tela existente é reutilizada e alterações pendentes são salvas antes da abertura.
- Cartões do Dashboard abrem as respectivas configurações, por clique ou teclado.
- Padrão **http://localhost** (porta 80), com endereço/porta editáveis por módulo. Valores já salvos são preservados. **Use default address** só altera o módulo selecionado e exige salvar.
- iScout/iScope têm chaves, endereços, filas, pausas, contadores e consultas independentes. A configuração compartilhada antiga é copiada para ambos na migração, inclusive porta e pausa existentes.
- Verificação discreta de disponibilidade, no máximo a cada 30 segundos por módulo para a mesma configuração. Sem conexão conhecida ou com entrega pausada, novas capturas não aumentam contadores nem repetem logs. A primeira falha real é registrada.
- Correção de salvamento com releitura e proteção contra atualização atrasada da tela. Dashboard atualizado independentemente da consulta ao Hub.
- Atualizador compatível com Windows PowerShell 5.1 e PowerShell 7, incluindo prévia, backup e checksums.
- Rage Systems Limited e iScout Monitor com grafia corrigida; selo de terceiros no About, autoria Steering e créditos preservados.

## Requisitos e instalação

Use Chrome 120+ ou navegador Chromium compatível, RB4/HTTP Hub acessível pelo navegador, API Key atual vinculada ao cache desejado e abas iScout/iScope recebendo dados. Node só é necessário para desenvolvimento.

Baixe o [ZIP 1.7.1](https://github.com/steering/rb4-integration-suite/releases/tag/v1.7.1), extraia em pasta permanente e abra chrome://extensions. Ative Modo do desenvolvedor, escolha **Carregar sem compactação** e selecione a pasta com manifest.json. Abra o popup e o **How To**, disponível em inglês e português.

## Atualizar mantendo as configurações

Extraia o ZIP em outra pasta. Abra PowerShell na pasta extraída que contém Install-Update.ps1. Use o caminho da extensão que o Chrome já carrega; o exemplo abaixo é ajustável:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File ".\Install-Update.ps1" -SuitePath "E:\IScoutPresetClicker-main\RB4-Integration-Suite" -WhatIf
powershell -NoProfile -ExecutionPolicy Bypass -File ".\Install-Update.ps1" -SuitePath "E:\IScoutPresetClicker-main\RB4-Integration-Suite"
```

A primeira linha só confere. A segunda valida os arquivos, cria/verifica backup e aplica a atualização, restaurando arquivos se houver falha. Sem SuitePath, o script exige exatamente uma instalação compatível em E:\IScoutPresetClicker-main.

**Alternativa manual:** faça backup da pasta instalada, copie todo o conteúdo da pasta do ZIP que contém manifest.json para a mesma pasta instalada e substitua os arquivos.

Depois de qualquer método: em chrome://extensions (ou edge://extensions), clique em **Recarregar na mesma extensão**. Feche as telas antigas da Suite, reabra e recarregue as abas iScout/iScope. **Não remova/reinstale a extensão**: manter sua identidade preserva a configuração armazenada no navegador. Abrir só uma nova aba não reinicia um componente antigo.

## Configurar API Key e endereço

1. No RB4, abra **Settings → Integrations**, a integração iScout/iScope ou **New Account** do tipo correspondente.
2. Em **Caches**, selecione o destino (por exemplo Default Cache), copie o GUID de **API Key** e salve a conta no RB4.
3. Na Suite, abra **Connection**, selecione o módulo, informe a chave e o **Hub address**, e clique em **Save settings**. Autorize o host se o navegador solicitar.
4. Repita no outro módulo, se utilizado. **Pode usar a mesma API Key/endereço nos dois**, desde que correspondam à integração/cache desejados no RB4. Também pode usar valores diferentes.
5. Habilite os módulos desejados, salve e recarregue as abas dos sites.

O padrão é http://localhost; http://localhost:81 e http://192.168.1.50:8080 são exemplos de endereço/porta personalizados. Use localhost apenas se o Hub estiver no computador do navegador. HTTP/HTTPS devem corresponder ao Hub. A porta HTTP do Hub é diferente da porta gRPC do RB4.

O botão **Refresh** do RB4 regenera a chave: atualizar o GUID invalida o antigo, e a Suite deve receber o novo valor. Chaves desconhecidas não têm caches associados e podem ser ignoradas pelo RB4. Reabra a integração no RB4 para conferir se o cache ficou salvo. **Show key** só controla a exibição, não o envio.

## PresetClicker

Crie os presets no iScout primeiro. Na Suite, informe nomes exatos, intervalos em segundos e **dias ativos**. Um preset sem dia marcado não entra na rotação. O reset usa o horário local do computador (padrão 03:00). Habilite a rotação, salve e recarregue a aba.

Uma aba controla a rotação. A fila é salva antes da recarga, com proteção mínima de 20 segundos. Uma seleção que falha avança a fila sem recarregar. **Reset rotation** reinicia a fila. O agendamento depende da execução da aba; sucesso no clique não comprova que o site aplicou o filtro.

## Status, contadores e retomada

**Enabled** no Dashboard significa configuração salva como habilitada. A disponibilidade do Hub aparece separadamente em Connection. As verificações usam GET, sem registros fictícios. HTTP 405 com Allow: POST indica um destino que aceita POST; não comprova validade da chave nem inserção no cache.

Capturas recebidas durante indisponibilidade conhecida ou pausa não inflam contadores nem repetem logs. Uma falha de envio pausa apenas o módulo afetado e descarta sua fila pendente. Até três requisições já ativas por módulo podem terminar (seis no total). Corrija a causa, selecione o módulo e clique em **Resume future captures**. Pacotes antigos não são reenviados; uma verificação de disponibilidade bem-sucedida não remove automaticamente a pausa.

Cada módulo tem status, último POST, contadores e consultas próprios. O Dashboard mantém totais da sessão. **Run diagnostics** gera um retrato daquela consulta; clique novamente para atualizar. Confira o cache e o log Scouter no RB4: aceitação HTTP é diferente de inserção no cache.

Diagnostics oferece filtros, DEBUG/TRACE e **Export JSON**, sem API Keys ou corpos de pacotes/respostas do Hub. As chaves reais permanecem na configuração local confiável para envio. Não distribua perfis do navegador, cookies, chaves ou dumps sem revisão.

## Desenvolvimento e validação

Node 22+: `npm test`, `npm run check`, `npm run package` e `node scripts/check-package.js --checksums`.

**86 testes automatizados** cobrem contratos, migração, concorrência, pausas, salvamento e ciclo do Switch. Há testes da interface Chrome com APIs simuladas e da extensão real em perfis isolados do Edge, inclusive após reiniciar o navegador. Prévia, cópia, backup e hashes do instalador foram verificados no Windows PowerShell 5.1 e PowerShell 7. O usuário informou que a última versão está válida antes da publicação; isso não comprova importação real em todos os módulos. Consulte [VALIDATION.md](docs/VALIDATION.md).

O workflow de release executa testes e empacotamento quando package.json muda em main, cria a tag e publica ZIP/SHA256SUMS. Releases existentes não são sobrescritas. Os scripts opcionais de navegador e suas variáveis estão no README em inglês; Playwright não é dependência de execução da extensão.

## Licença, autoria e suporte

Código [GNU GPL versão 3 somente](LICENSE), autoria/manutenção Steering, com créditos em [COPYRIGHT](COPYRIGHT) e [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Assets Ragebot fornecidos pela Rage Systems Limited mantêm permissão separada. Não é afirmado endosso oficial.

Problemas da extensão pertencem aos Issues do projeto. Para fechamento do RB4 cliente/servidor, consulte [SUPPORT.md](SUPPORT.md); uma mensagem de conexão descartada, isoladamente, não diagnostica um crash.

// SPDX-License-Identifier: GPL-3.0-only
// Copyright (C) 2026 Steering. See THIRD_PARTY_NOTICES.md for source credits.
export const GUIDES={
  "en": [
    {
      "title": "Start RB4 and its HTTP Hub",
      "items": [
        "Run Ragebot Pro and its HTTP Hub on this computer or another reachable computer.",
        "Use the Hub’s IP address or DNS name and its configured port. Chrome must be able to connect to that address and port.",
        "Use localhost only when the Hub runs on the same computer as Chrome. The Hub HTTP port is separate from RB4’s gRPC port."
      ],
      "tip": "Enter only the Hub address, for example http://localhost:81 or http://192.168.1.50:8080. The Suite adds /ScoutPost automatically."
    },
    {
      "title": "Create the RB4 integration and obtain its API Key",
      "items": [
        "In Ragebot Pro, open Settings → Integrations.",
        "Open the existing iScout/iScope integration. If none exists, select New Account and the appropriate iScout/iScope account type. Enter an account name.",
        "In that account’s Caches field, select the destination cache, such as Default Cache.",
        "Copy the GUID in the integration’s API Key field. You may edit it or use Refresh to regenerate it as often as needed, then save the same value in the Suite.",
        "Leave the integration page and reopen the account to check that the cache selection remains saved."
      ],
      "tip": "The API Key looks up the integration’s list of caches. Changing/regenerating it blocks the old key. Unknown keys have no associated caches and RB4 ignores them; HTTP acceptance does not verify the cache lookup."
    },
    {
      "title": "Save the connection in the Suite",
      "items": [
        "Open Connection and paste the current RB4 API Key.",
        "In Hub address, enter the Hub’s address and port, for example http://192.168.1.50:8080. You do not need to type ScoutPost; the Suite adds it silently before requests.",
        "Click Save settings. If Chrome requests access to the selected Hub host, grant it to use that host. Then run diagnostics.",
        "Check Service worker: Connected, the HTTP response and the saved/input/runtime key comparisons."
      ],
      "tip": "GET 405 with Allow: POST is expected for a POST-only route. This read-only check sends no test records.",
      "go": "connection",
      "button": "Open Connection"
    },
    {
      "title": "Enable only the modules you use",
      "items": [
        "For i5c0ut data forwarding, open Monster Scanner and enable it, then Save settings.",
        "For automatic preset switching, configure PresetClicker and enable preset rotation as well.",
        "Enable iScope Monitor only if you use iScope, then save.",
        "All modules are off on a new installation. Enabling detailed logging is optional."
      ],
      "tip": "The capture modules currently share one configured API Key. Validate flows separately if your RB4 setup needs different keys.",
      "go": "scanner",
      "button": "Open Monster Scanner"
    },
    {
      "title": "Generate your first real capture",
      "items": [
        "Open i5c0ut or iScope normally and sign in yourself if required.",
        "Reload tabs that were already open when you installed or updated the extension.",
        "Load a search, preset or page that receives data. Keep that tab open.",
        "Return to Connection. Live delivery status updates while the Suite is visible. Click Run diagnostics again to refresh its separate report.",
        "In RB4, open Caches and inspect the chosen destination cache."
      ],
      "tip": "The Scout Endpoint queues work internally. HTTP acceptance is not proof that RB4 has inserted the record into the cache.",
      "go": "connection",
      "button": "Check delivery"
    },
    {
      "title": "Configure preset rotation (optional)",
      "items": [
        "First save the presets on the i5c0ut website.",
        "In PresetClicker, choose Add preset and enter the exact saved name, interval in seconds and active weekdays.",
        "Set Server reset time using this computer’s local time. The default is 03:00; adjust it to your desired day boundary.",
        "Enable preset rotation, save and reload the i5c0ut tab. The site controls must be Presets list, the named preset and Apply.",
        "One eligible tab controls rotation. Reset rotation restarts the queue."
      ],
      "tip": "The next queue state is saved before a page reload. A failed selection advances the queue without reloading.",
      "go": "preset",
      "button": "Open PresetClicker"
    },
    {
      "title": "Troubleshoot and resume delivery",
      "items": [
        "If no data appears, check that the module is enabled, the site is loaded, Chrome can reach the configured Hub address/port, and the key is associated with the intended caches.",
        "After changing or regenerating the API Key in RB4, paste the updated value in Connection and save. An old or unknown key is ignored because it has no cache association.",
        "If Delivery paused appears, resolve the connection/key problem and click Resume future captures. Failed packets are not replayed.",
        "Use Diagnostics → Enable detailed logging → DEBUG when investigating. TRACE records more capture events. Export JSON produces a sanitized report."
      ],
      "tip": "The diagnostic report is a snapshot from your last click. Its Last real POST can be older than the live delivery status.",
      "go": "diagnostics",
      "button": "Open Diagnostics"
    },
    {
      "title": "Support, license and RB4 crashes",
      "items": [
        "This is third-party software, created and maintained by Steering. Rage System Limited does not handle support queries for the extension.",
        "Report extension problems through the project’s GitHub Issues page. Include the version, enabled module and sanitized diagnostics.",
        "For unexpected RB4 closures, identify whether the client or server closed, what was running and the time. Follow Rage System Limited’s RB4 crash-dump instructions on the Rage support forum.",
        "Suite code is GPL-3.0. Ragebot assets are credited separately under Rage System Limited’s stated usage permission."
      ],
      "tip": "Do not include your API Key, cookies or unreviewed crash dumps in public issues.",
      "go": "about",
      "button": "Open About and support"
    }
  ],
  "pt-BR": [
    {
      "title": "Inicie o RB4 e o HTTP Hub",
      "items": [
        "Execute o Ragebot Pro e seu HTTP Hub neste computador ou em outro computador acessível.",
        "Use o IP ou nome DNS do Hub e a porta configurada. O Chrome precisa conseguir acessar esse endereço e porta.",
        "Use localhost somente se o Hub estiver no mesmo computador do Chrome. A porta HTTP do Hub é diferente da porta gRPC do RB4."
      ],
      "tip": "Informe apenas o endereço do Hub, por exemplo http://localhost:81 ou http://192.168.1.50:8080. A Suite acrescenta /ScoutPost automaticamente."
    },
    {
      "title": "Crie a integração no RB4 e obtenha a API Key",
      "items": [
        "No Ragebot Pro, abra Settings → Integrations.",
        "Abra a integração existente de iScout/iScope. Se ainda não houver uma, use New Account e selecione o tipo correspondente de iScout/iScope. Informe um nome para a conta.",
        "No campo Caches dessa conta, selecione o cache de destino, por exemplo Default Cache.",
        "Copie o GUID do campo API Key da integração. Você pode editá-lo ou regenerá-lo pelo botão Refresh quantas vezes precisar; depois salve o mesmo valor na Suite.",
        "Saia da tela e reabra a integração para conferir se a seleção do cache permaneceu salva."
      ],
      "tip": "A API Key consulta a lista de caches da integração. Alterar ou regenerar o GUID bloqueia a chave antiga. Chaves desconhecidas não têm caches associados e são ignoradas pelo RB4; a aceitação HTTP não valida essa associação."
    },
    {
      "title": "Salve a conexão na Suite",
      "items": [
        "Abra Connection e cole a API Key atual do RB4.",
        "Em Hub address, informe o endereço e a porta do Hub, por exemplo http://192.168.1.50:8080. Não é necessário digitar ScoutPost; a Suite acrescenta a rota antes das requisições.",
        "Clique em Save settings. Se o Chrome pedir acesso ao host selecionado, autorize para utilizar esse host. Depois execute Run diagnostics.",
        "Confira Service worker: Connected, a resposta HTTP e as comparações entre a chave salva, a do formulário e a de runtime."
      ],
      "tip": "GET 405 com Allow: POST é esperado nessa rota POST. Essa consulta não envia registros de teste.",
      "go": "connection",
      "button": "Abrir Connection"
    },
    {
      "title": "Habilite apenas os módulos utilizados",
      "items": [
        "Para encaminhar dados do i5c0ut, abra Monster Scanner, habilite o módulo e clique em Save settings.",
        "Para alternar presets automaticamente, configure também PresetClicker e habilite a rotação.",
        "Habilite iScope Monitor apenas se você usa iScope e salve.",
        "Em uma instalação nova, todos os módulos começam desligados. O log detalhado é opcional."
      ],
      "tip": "Os módulos de captura compartilham uma única API Key nesta versão. Valide os fluxos separadamente caso sua configuração de RB4 precise de chaves diferentes.",
      "go": "scanner",
      "button": "Abrir Monster Scanner"
    },
    {
      "title": "Gere a primeira captura real",
      "items": [
        "Abra o i5c0ut ou iScope normalmente e faça seu acesso pessoal se necessário.",
        "Recarregue as abas que já estavam abertas ao instalar ou atualizar a extensão.",
        "Carregue uma pesquisa, preset ou página que receba dados. Mantenha essa aba aberta.",
        "Volte a Connection. Live delivery status atualiza enquanto a Suite está visível. Clique em Run diagnostics novamente para atualizar o relatório separado.",
        "No RB4, abra Caches e confira os registros no cache escolhido."
      ],
      "tip": "O Scout Endpoint enfileira o trabalho internamente. A aceitação HTTP não comprova que o RB4 já inseriu o registro no cache.",
      "go": "connection",
      "button": "Conferir envios"
    },
    {
      "title": "Configure a rotação de presets (opcional)",
      "items": [
        "Primeiro crie e salve os presets no próprio i5c0ut.",
        "Em PresetClicker, use Add preset e informe o nome exato, o intervalo em segundos e os dias ativos.",
        "Configure Server reset time no horário local deste computador. O padrão é 03:00; ajuste para a virada desejada.",
        "Habilite a rotação, salve e recarregue a aba do i5c0ut. Os controles esperados na página são Presets list, o preset por nome e Apply.",
        "Uma aba elegível controla a rotação por vez. Reset rotation reinicia a fila."
      ],
      "tip": "O próximo estado da fila é salvo antes de recarregar a página. Uma seleção que falha avança a fila sem recarregar.",
      "go": "preset",
      "button": "Abrir PresetClicker"
    },
    {
      "title": "Investigue falhas e retome os envios",
      "items": [
        "Se não houver dados, confira o módulo, a página carregada, o acesso do Chrome ao endereço/porta do Hub e a associação da chave aos caches desejados.",
        "Se alterar ou regenerar a API Key no RB4, copie o novo valor para Connection e salve. Uma chave antiga ou desconhecida é ignorada por não ter caches associados.",
        "Se aparecer Delivery paused, corrija a causa e use Resume future captures. Os pacotes que falharam não são reenviados.",
        "Em Diagnostics, habilite Enable detailed logging e DEBUG para investigar. TRACE registra mais eventos de captura. Export JSON gera um relatório sem a chave ou os corpos dos pacotes."
      ],
      "tip": "O relatório de diagnóstico mostra a última consulta. O Last real POST dele pode ser anterior ao status de envio ao vivo.",
      "go": "diagnostics",
      "button": "Abrir Diagnostics"
    },
    {
      "title": "Suporte, licença e fechamentos do RB4",
      "items": [
        "Este é um software de terceiros, criado e mantido por Steering. A Rage System Limited não presta suporte para a extensão.",
        "Problemas da extensão devem ser relatados no GitHub Issues do projeto. Informe a versão, o módulo e o diagnóstico sem dados sensíveis.",
        "Se o RB4 fechar inesperadamente, identifique se foi o cliente ou o servidor, o que estava executando e o horário. Siga as orientações do Rage System Limited para crash dumps do RB4 no fórum de suporte.",
        "O código da Suite é GPL-3.0. Os assets do Ragebot têm créditos separados e a permissão de uso informada pelo Rage System Limited."
      ],
      "tip": "Não publique sua API Key, cookies ou crash dumps sem revisar o conteúdo.",
      "go": "about",
      "button": "Abrir About e suporte"
    }
  ]
};
export function renderHowTo(container,language,navigate){
  const doc=container.ownerDocument;
  const make=(tag,text,cls)=>{const n=doc.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
  const guide=GUIDES[language]||GUIDES.en;
  container.lang=language==='pt-BR'?'pt-BR':'en';
  container.replaceChildren(...guide.map((step,index)=>{
    const card=make('article',undefined,'panel help-step');
    card.append(make('span',String(index+1),'step-number'),make('h2',step.title));
    const items=make('ol');for(const text of step.items)items.append(make('li',text));card.append(items);
    if(step.tip)card.append(make('p',step.tip,'tip'));
    if(step.go){const button=make('button',step.button);button.type='button';button.addEventListener('click',()=>navigate(step.go));card.append(button);}
    return card;
  }));
}

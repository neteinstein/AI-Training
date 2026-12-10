Conectores, projetos e memória nas cinco ferramentas, passo a passo. Siga a secção da ferramenta que usa. O início de sessão é sempre feito na própria página da Google ou da Microsoft, por isso a aplicação de IA nunca vê a sua palavra-passe, e pode retirar a permissão a qualquer momento.

## Ligar, definir permissões, construir, limpar

### ChatGPT

1. **Ligar:** barra lateral **Plugins** (chatgpt.com/plugins) > Google Calendar, Google Drive, Outlook Email ou Outlook Calendar > **Install plugin** > **Connect** e inicie sessão.
2. **Permissões, na web:** menu do perfil > **Settings > Plugins > Permissions** define o comportamento por omissão. Para uma só aplicação: **Settings > Plugins** > a aplicação > **Permission**, desligue «Use for all accounts», escolha a conta, escolha **Always ask** ou **Allow read-only tools** e depois **Save**. Evite **Allow all tools**.
3. **Em cada conversa:** escreva **@** e o nome do plugin, ou escolha-o em **+**.
4. **Projeto:** passe o rato sobre **Projects** > **+** > um nome > **Create project**. Instruções: **•••** > **Project settings** > **Instructions**. Ficheiros: 5 no Free, 25 no Go e no Plus, 40 no Pro, no Business e no Enterprise.
5. **Memória:** **Settings > Personalization > Memory** para ver e apagar as memórias guardadas; **Delete and turn off memory** está no menu **•••**. O ChatGPT também pode memorizar o que leu através de um plugin.
6. **Sem memória:** uma conversa nova > **Temporary** > **Unpersonalized**.
7. **Treino:** no Free, no Plus e no Pro está ativo por omissão. Desligue-o em **Settings > Data controls > Improve the model for everyone**.

No Business e no Enterprise, é o administrador que decide que plugins e ações tem, e só os administradores acrescentam conectores personalizados por URL.

### Claude

1. **Ligar:** barra lateral **Customize > Connectors**, ou **Plugins**, se for isso que a sua barra lateral mostra (claude.ai/customize/connectors). Abra **Discover**, se o vir, procure Google Calendar, Google Drive ou Microsoft 365, carregue em **Connect to Claude** ou **Add** e inicie sessão.
2. **Permissões:** os seus conectores > o conector > separador **Permissions** > **Tool permissions**. Ferramentas de leitura: **Always allow**. Ferramentas que criam ou alteram: **Always ask** (algumas contas mostram **Needs approval**). Ferramentas que enviam, respondem, reencaminham ou apagam: **Blocked**.
3. **Em cada conversa:** **+** na caixa de mensagem > **Connectors** > desligue aquilo de que esta conversa não precisa.
4. **Projeto:** **Projects** > **+ New Project** > um nome > **Set project instructions** > **Save instructions** e depois acrescente ficheiros com **+** no painel de conhecimento. Os planos gratuitos têm até 5 projetos.
5. **Memória:** **Settings > Your Claude** > **Manage**, ao lado de **Your memory** > **Topics**. Abra um tema para o editar ou carregue em **Delete**. **Reset memory** apaga-a toda, de forma definitiva.
6. **Sem memória:** uma conversa nova fora de um projeto > o ícone do fantasma (incognito).
7. **Treino:** nos planos pessoais, as conversas só servem para melhorar os modelos se o autorizar em **Model Improvement**, e o conteúdo em bruto dos conectores nunca é usado.

No trabalho, um proprietário (Owner) tem primeiro de acrescentar cada conector para a organização, e uma conta Microsoft de trabalho precisa do consentimento do administrador Microsoft. Com uma conta Microsoft pessoal, as ferramentas de escrita vêm ativas por omissão: configure-as em **Tool permissions**.

### Gemini

1. **Ligar:** barra lateral **Customize** (se não aparecer, primeiro **More**) > **Connectors** > **Add**, ao lado de Google Workspace (Gmail, Calendar, Drive, Docs, Keep, Tasks). No telemóvel: **Menu > Customize > Connectors**. O Gemini History tem de estar ativo, bem como as **Smart features in other Google products** do Gmail.
2. **Permissões:** numa conversa, o Gemini pode criar e alterar eventos do calendário quando lho pedem, por isso peça só leitura. Se a sua conta mostrar **App actions** por baixo do conector, ponha em **Always ask** tudo o que escreve.
3. **Em cada conversa:** escreva **@** e escolha a aplicação.
4. **Bloco de notas:** barra lateral **Notebooks** > **New notebook**. Em Portugal, como no resto do EEE, ligue primeiro o Gemini Notebook: escreva **@Gemini Notebook** ou acrescente-o em **Connectors**. Ou use notebook.google.com.
5. **Memória:** **Settings > Personal context > Memory** (alguns ecrãs mostram **Personal Intelligence**). Para retirar o que o Gemini sabe, apague as conversas em **History** e desligue a aplicação: uma coisa sem a outra não chega.
6. **Sem memória:** **Temporary chat**, ao lado de **New chat**. Neste modo, não é possível usar aplicações ligadas.
7. **Treino:** nas contas pessoais, as conversas são usadas para treino por omissão e uma amostra é lida por revisores humanos, incluindo o conteúdo das aplicações ligadas. Desligue-o em **Settings > Gemini History** e não ligue aplicações com nada que não quisesse que um revisor visse.

A 9 de dezembro de 2026, os conectores personalizados por URL não estão disponíveis em Portugal (só nos EUA): use as aplicações da própria Google. Os Gems pessoais são removidos a 17 de dezembro de 2026 e passam a competências (skills), em **Customize > Skills**.

### Grok

1. **Ligar:** grok.com/connectors > **New Connector** > Gmail, Google Calendar, Google Drive ou Outlook > inicie sessão (Google: **Allow**; Outlook: **Accept**). Numa conversa: **+** > **Connectors** > **+ Add connector**. No telemóvel: **Settings > Connectors**. O Outlook e o Teams exigem uma conta Microsoft de trabalho ou de escola.
2. **Permissões:** o Gmail e o Google Calendar ligam só para leitura; no Business e no Enterprise, é o administrador que ativa os rascunhos e o envio. Em dezembro de 2026, o Grok não documenta nenhuma definição por ferramenta (permitir sempre, perguntar primeiro, bloquear) nos conectores da conversa, por isso peça rascunhos e mantenha a linha «Nunca».
3. **Em cada conversa:** escreva **@** e o nome do conector, ou escolha-o em **+** > **Connectors**.
4. **Projeto:** um projeto novo na barra lateral. As instruções ficam no separador de configuração do projeto; os ficheiros podem vir do computador ou do Google Drive.
5. **Memória:** o resumo da memória em **Settings**. Edite o que o Grok memorizou, ou selecione texto nele para o corrigir ou remover.
6. **Sem memória:** o mais próximo é a **Private Chat**, o ícone do fantasma no canto superior direito: não fica no histórico e é apagada em 30 dias. Em dezembro de 2026, não está documentado se usa a memória.
7. **Treino:** nos planos pessoais, as conversas podem servir para treino: desmarque **Improve the model** em **Settings > Data Controls**. A Private Chat não é usada para treino, e a página de cada conector diz que os dados desse serviço também não são.

No Business e no Enterprise, um administrador acrescenta primeiro cada conector na console.x.ai; o OneDrive e o SharePoint só existem aí. Conectores personalizados por URL: **New Connector > Custom**, para um servidor acessível na internet pública.

### Microsoft Copilot

**Conta pessoal** (Microsoft 365 Personal, Family, Premium ou Pro):

1. **Ligar:** **Profile** > **Connectors** > **Connect**, ao lado de Outlook.com, OneDrive, Gmail ou Google Drive > **Continue to** e o serviço. Inicie sessão com a mesma conta Microsoft que usa no Copilot.
2. **Em cada conversa:** em copilot.com, **+** > **Use connectors** e depois os interruptores.
3. **Memória:** **Profile** > **Memory**; **Delete all Memory** apaga-a toda. A Microsoft só documenta este caminho para a aplicação antiga; na aplicação atualizada, confirme na sua ferramenta.

Estes conectores pesquisam e leem; a Microsoft não documenta a escrita através deles e diz que não usa os dados deles para treinar o Copilot. A 9 de dezembro de 2026, não há disponibilidade publicada para a UE: se **Connectors** não aparecer, carregue os ficheiros na conversa.

**Conta de trabalho** (licença Microsoft 365 Copilot):

1. **Ligar:** o Outlook, o OneDrive e o Teams vêm com a licença. Para outras fontes: Copilot Chat > **...** > **Settings** > **Sources** > a fonte > **Connect**, se o administrador o tiver ativado.
2. **Permissões:** a leitura corre sem perguntar; criar, atualizar e apagar perguntam primeiro. Escolha **Allow once**, não **Always allow**. Para repor: **Settings > Sources** > o conector > **Write/Delete tools**.
3. **Memória:** **... Settings and more** > **Chat settings** > **Personalization** > **Manage saved memories** > **Delete** ou **Delete all memories**. Apagar uma conversa não apaga as memórias criadas a partir dela.

**Base de conhecimento, nas duas contas:** m365.cloud.microsoft > **Notebooks** (agora chamados Copilot Workspaces) > **All notebooks** > **New notebook** > um nome > **Add content to References** > **Create**.

## Quando terminar

Anote, para cada conector: o que pode ler, o que pode alterar e o que está bloqueado. Vai precisar dessa lista para a revisão aos 30 dias, na semana 4.

> **Desligar não é apagar.** No ChatGPT e no Gemini, desligar um serviço impede o acesso futuro, mas deixa as conversas e as memórias anteriores. Apague-as também, se quiser que desapareçam.

Verificado a 9 de dezembro de 2026. Menus e planos mudam: confirme antes de cada sessão.

© 2026 Pedro Vicente · training.pedrovicente.pt

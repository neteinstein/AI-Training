Onde está o agente em cada ferramenta, como executar a sua ficha da receita uma vez enquanto acompanha, um agente de navegador num formulário de teste e onde guardar o fluxo de trabalho.

## Antes de usar um agente de navegador

Use um agente de navegador só onde não existe conector: um formulário de reserva, o portal de um fornecedor, um registo público. Ele lê a página inteira, incluindo o texto escondido. Esta semana, escolha um formulário de teste público sem nada de real por trás, nunca uma reserva, uma candidatura, uma compra ou um início de sessão verdadeiros. Trabalhe num perfil do navegador sem sessão iniciada em contas de banco, de saúde ou de serviços públicos.

```prompt
Abre [o endereço do formulário de teste]. Preenche-o com estes dados: nome Rui, email rui@work.example, data quinta-feira, 14 de janeiro de 2027, lugares 2. Não abras nenhum outro site. Para antes de submeter, enviar ou pagar o que quer que seja e mostra-me todos os campos que preencheste. Se a página pedir uma palavra-passe, um número de cartão ou alguma coisa que não esteja nesta lista, para e pergunta-me.
```

## Agentes nas cinco ferramentas

### ChatGPT

1. **O agente:** o **Work** (o modo agente já não existe). Na web e no telemóvel exige Plus, Pro, Business ou Enterprise; não está no Free nem no Go.
2. **Executar uma vez:** abra o seu projeto e mude para **Work**. Cole o pedido da ficha da receita e acrescente «Para antes de enviares seja o que for». Acompanhe o progresso, oriente-o e aprove pessoalmente cada ação importante. O Work não está disponível num projeto configurado com memória só do projeto.
3. **Guardar:** **•••** do projeto > **Project settings** > **Instructions**. Ou uma competência: **Plugins** > **Skills** > **Add** > **Create with chat**. A ajuda da OpenAI indica o Business e o Enterprise para as competências; no Plus ou no Pro, confirme na sua ferramenta, ou fique pelas instruções de projeto.
4. **Agente de navegador:** o navegador na nuvem do Work, no Plus, Pro, Business e Enterprise. Em **Settings > Cloud browser**, escolha **Always ask**. Pergunta na conversa antes de reservas e pagamentos, e pode assumir o controlo a qualquer momento. A aplicação para computador também tem uma extensão para o navegador (**Settings > Computer Use** > o seu navegador > **Install**), que pergunta antes de cada site novo.

### Claude

1. **O agente:** o próprio Claude. A conversa e o Cowork passaram a ser um só produto em setembro de 2026, por isso não há nenhum modo para escolher. Exige um plano pago (Pro, Max, Ultra, Team ou Enterprise); para o Free, está anunciado como «em breve», sem data, a 9 de dezembro de 2026.
2. **Executar uma vez:** abra o seu projeto, ponha o controlo de permissões da caixa de mensagem em **Manual** (pergunta antes de agir), cole o pedido (prompt) da ficha da receita da página 1 e aprove ou recuse cada passo.
3. **Guardar:** no projeto, **Set project instructions**. Ou **Plugins** (ou **Customize > Plugins**) > **Add** > **Create with Claude**, que constrói um plugin, um conjunto de competências (skills), através de uma conversa.
4. **Agente de navegador:** o Claude in Chrome (beta), nos planos pagos, só no Google Chrome, disponível em Portugal. Chrome Web Store > **Add to Chrome** > iniciar sessão > fixá-lo na barra (ícone da peça de puzzle > pionés). No menu pendente da caixa de texto dele, escolha **Manually approve**. Nunca faz compras nem cria contas, seja o que for que autorize.

### Gemini

1. **O agente:** o Tasks in Gemini, que não está disponível em Portugal nem no resto do EEE, nem em contas de trabalho, a 9 de dezembro de 2026.
2. **Alternativa, executar uma vez:** numa conversa normal com o Google Workspace ligado, cole o pedido da ficha da receita e avance um passo de cada vez. Por baixo de uma resposta, **Share & export** > **Export to Docs** ou **Draft in Gmail**; por baixo de uma tabela, **Export to Sheets** cria uma folha de cálculo nova. Carregar em cada botão fica consigo.
3. **Guardar:** uma competência. **Customize > Skills > Create** > **Create with Gemini** ou **Create manually** e depois use-a escrevendo **/**. Os Gems pessoais passam a competências automaticamente e são removidos a 17 de dezembro de 2026. Nas contas de trabalho, as competências aparecem como «em breve».
4. **Agente de navegador:** o Gemini in Chrome não é disponibilizado em nenhum país da UE, a 9 de dezembro de 2026. Alternativa: peça ao Gemini o que escrever em cada campo e preencha o formulário pessoalmente.

### Grok

1. **O agente:** o **Grok Bot**, um agente com computador próprio na nuvem (navegador, terminal, ficheiros). Está em **Bots**, na barra lateral do grok.com, e nas suas aplicações para computador e telemóvel. Exige Premium, Super ou Ultra e ter 18 anos ou mais. Em dezembro de 2026, a xAI não indica se está disponível em Portugal, e os computadores correm nos EUA.
2. **Executar uma vez:** abra o seu Bot, cole o pedido da ficha da receita e acrescente «Para antes de enviares seja o que for». O **Auto Review** vem ativo e deixa a maioria das ações correr sozinha, por isso acrescente antes regras **Ask first** (em **Custom rules**) para enviar, apagar, publicar e comprar. Responda a cada cartão de aprovação com **Allow once** ou **Deny**; nunca **Always allow** para estas ações.
3. **Guardar:** uma competência. Descreva-a numa conversa, carregue um ficheiro ou use o **Skill Creator** incluído. Ou ponha as instruções no separador de configuração de um projeto.
4. **Agente de navegador:** o navegador na nuvem do Grok Bot; a página de transferências do Grok não tem nenhuma extensão para o navegador. Para iniciar sessão e nos CAPTCHAs, entrega-lhe o computador: **Take over** e depois **I'm done**. Não guarde nenhum cartão no **Vault**: um cartão guardado é preenchido no pagamento sem lhe perguntar de cada vez.
5. **Alternativa, sem Grok Bot** (Free ou Plus): execute a ficha um passo de cada vez numa conversa normal com os seus conectores e faça as ações pessoalmente.

### Microsoft Copilot

1. **O agente, conta de trabalho:** o Copilot Cowork. copilot.cloud.microsoft > **Cowork**, o interruptor ao lado de Chat. Exige a licença Microsoft 365 Copilot e uma política de gastos definida pelo administrador; cada execução consome Copilot Credits.
2. **Executar uma vez, conta de trabalho:** cole o pedido da ficha da receita. Quando pedir para enviar, publicar ou alterar um ficheiro, escolha **Approve once**, nunca **Always allow**.
3. **Guardar, conta de trabalho:** as suas instruções personalizadas na página **Plugins** do Cowork, ou um agente reutilizável: **Agents** > **New Agent** > descreva-o > **Send**.
4. **Agente de navegador, conta de trabalho:** o Cowork pode usar o Edge, se o administrador o permitir. No Edge: **Settings > Copilot and AI > Copilot browser access** > **Allow Copilot to use your Edge browser**. Só funciona no Cowork na web, no Edge. Os passos sensíveis mostram **Approve** ou **Reject**, e o agente devolve-lhe o navegador quando é preciso uma palavra-passe.
5. **Conta pessoal:** o Cowork está em pré-visualização no Microsoft 365 Premium e Pro, sem disponibilidade publicada para a UE a 9 de dezembro de 2026. Alternativa: execute a ficha um passo de cada vez numa conversa normal e faça as ações pessoalmente.

## O revisor, em qualquer ferramenta

Abra uma conversa nova, não a que fez o trabalho, para o revisor começar do zero. Cole a ficha da receita e o resultado e use o pedido do revisor da página 1. Peça-lhe que indique a fonte de cada linha de que duvide.

Verificado a 9 de dezembro de 2026. Menus e planos mudam: confirme antes de cada sessão.

© 2026 Pedro Vicente · training.pedrovicente.pt

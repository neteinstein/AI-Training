Construa uma miniaplicação na sua ferramenta de IA, publique-a no GitHub Pages se puder ser pública e feche o mês com a revisão aos 30 dias.

## Uma miniaplicação na conversa

Descreva-a, experimente-a e depois altere-a pedindo («acrescenta uma coluna», «botões maiores»). Comece por este pedido (prompt).

```prompt
Faz-me uma pequena aplicação para [para que serve]. Mostra [o quê]. Posso [clicar / acrescentar / assinalar]. Guarda [o quê] de uma visita para a outra. Simples, clara, botões grandes, funciona no telemóvel. Não uses nomes reais nem dados pessoais: preenche-a com três exemplos inventados. Todos os textos em português de Portugal.
```

### Claude

1. Artifacts, em todos os planos. Confirme primeiro que **Settings > Capabilities** > **Create and edit files** está ativo.
2. Peça em qualquer conversa. Tudo o que fizer fica guardado em claude.ai/artifacts.
3. Os artifacts começam privados. Para partilhar: **Share** > **Who has access** > **Anyone with the link**. No trabalho, essa opção exige que um proprietário (Owner) permita a partilha externa.

### ChatGPT

1. Peça a aplicação como uma única página HTML e depois carregue em **Preview** no bloco de código. A OpenAI não documenta nenhuma ligação para partilhar as pré-visualizações.
2. No Plus e superiores, Sites: mude para **Work**, descreva um «site», confira a pré-visualização e depois **Deploy** e **Share**. Os Sites novos são privados. A publicação pública não estava disponível no EEE no lançamento: confirme na sua ferramenta (situação a 9 de dezembro de 2026).

### Gemini

1. Canvas, em todos os planos: por baixo da caixa de texto, **Add Files** > **Canvas** e depois descreva a aplicação.
2. **Share & export** > **Share** cria uma ligação pública. Numa aplicação que guarda dados, qualquer pessoa com essa ligação pode ver e alterar todos esses dados.

### Microsoft Copilot

1. **Conta pessoal ou de trabalho:** Pages com código, com uma subscrição Microsoft 365 Personal, Family, Premium ou Pro, ou com uma conta de trabalho com armazenamento no OneDrive ou no SharePoint (não precisa de licença Copilot). **+** > **More** > **Draft page or code**, descreva-a usando a palavra «app», **Send** e depois o interruptor **Preview**.
2. **Conta de trabalho com Cowork:** descreva a aplicação, **Open** para a testar, **Publish**, **Share**. Estas aplicações só são partilhadas dentro da sua organização e consomem Copilot Credits. O App Builder fecha a 31 de dezembro de 2026: não comece por aí.

## Publicar no GitHub Pages: três passos e depois a IA

1. **Uma conta:** github.com/signup. Depois, a sua foto de perfil > **Settings** > **Password and authentication** > **Enable two-factor authentication**, e guarde os códigos de recuperação num lugar seguro.
2. **Um repositório:** **+** (em cima, à direita) > **New repository** > um nome > visibilidade pública > **Add README** ativo > **Create repository**.
3. **Pages:** no repositório, **Settings** > **Pages** > em **Source**, **Deploy from a branch** > `main` > `/ (root)` > **Save**. Ao fim de, no máximo, 10 minutos, **Visit site**: https://o-seu-nome.github.io/o-seu-repositorio.

Depois, um agente de programação escreve os ficheiros a partir de pedidos simples. Todos são pagos: o Claude Code on the web (Pro e superiores; **Create PR**), o Codex (Plus e superiores; abrir um pull request), o Copilot cloud agent do GitHub (Copilot Pro; atribua uma issue ao **Copilot** e ele abre um pull request) e os Remote Agents do Google Antigravity (Google AI Pro ou Ultra; reveja em **Review** e ele faz o commit e o push, sem pull request para aprovar). Leia o que mudou, experimente e carregue em **Merge** (no Antigravity, aprove o commit em **Review**). Um professor construiu assim um jogo para a turma: estes três passos foram a única parte técnica.

```prompt
Neste repositório, constrói uma aplicação de uma só página: [descrever]. Usa um único index.html com HTML, CSS e JavaScript simples e sem passo de compilação, para funcionar no GitHub Pages. Nada de nomes, emails ou outros dados pessoais, nada de palavras-passe ou chaves e nenhum formulário que recolha seja o que for. Todos os textos da página em português de Portugal. Propõe-a como pull request e explica por palavras simples o que mudaste.
```

## O que nunca pode ser público

- **Dados pessoais ou de clientes.** Um site do Pages é público, mesmo quando o repositório é privado.
- **Palavras-passe e chaves.** Tudo o que está num repositório público pode ser lido por qualquer pessoa.
- **Lojas e pagamentos.** O Pages não serve para vender nem para receber dados de cartões.

> **O teste do cartaz.** Poria isto num cartaz na rua? Se não, mantenha a miniaplicação dentro da sua ferramenta de IA.

## A revisão aos 30 dias

1. **O que correu?** Abra a lista das tarefas agendadas em cada ferramenta (Claude, ChatGPT e Gemini: **Scheduled**; Copilot no trabalho: **Task** > **Scheduled**, ou **Automations** no Cowork). Procure execuções falhadas, execuções vazias e execuções que ninguém leu.
2. **Em que mexeu?** Para cada conector, compare o que leu, redigiu, criou ou alterou com a lista que escreveu na semana 1.
3. **O que desligar?** Pause ou apague as tarefas que não lê. Desligue o que não usa: no Claude, os seus conectores > **Disconnect**; no ChatGPT, **Settings > Plugins** > a aplicação > **•••** > **Disconnect**; no Gemini, **Customize > Connectors** > **More options** > **Disconnect**; no Copilot, **Profile** > **Connectors** (pessoal) ou **Settings > Sources** (trabalho). Depois apague as conversas e as memórias antigas que já não quer.
4. **O que manter?** Mantenha a tarefa que mereceu o lugar e marque o lembrete do próximo mês.

Verificado a 9 de dezembro de 2026. Menus e planos mudam: confirme antes de cada sessão.

© 2026 Pedro Vicente · training.pedrovicente.pt

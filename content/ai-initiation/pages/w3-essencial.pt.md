Esta semana retoma a terceira parte da sessão: gerir o contexto, decidir entre uma sessão e várias, e escolher o modelo de propósito. Leva cerca de 20 minutos, mais uma semana de prática.

## As seis regras do contexto

1. **Uma tarefa, uma conversa.** Assunto novo, conversa nova. Nos agentes, `/clear` entre tarefas sem relação. (Anthropic, GitHub)
2. **Só o que é preciso.** Aponte para o ficheiro ou a secção certa em vez de colar tudo. (Google)
3. **Documentos primeiro, pergunta no fim.** Em textos longos, o material vai para o topo. (Anthropic, Google)
4. **Veja o medidor e compacte com foco.** `/status` (Codex), `/context` (Claude Code, Antigravity CLI, Grok Build, Copilot CLI) ou `/stats` (Gemini CLI); depois `/compact` com o que quer manter.
5. **O permanente vai para ficheiros.** Vai ter de o explicar outra vez? Então vai para um projeto, para as instruções personalizadas ou para o AGENTS.md, e não para cada conversa.
6. **Duas correções falhadas? Recomece.** Uma conversa nova com um pedido melhor sai mais barata do que insistir. (Anthropic)

## Uma sessão ou várias?

| Situação                                        | Faça                                                                                 |
| ----------------------------------------------- | ------------------------------------------------------------------------------------ |
| A mesma tarefa, a afinar a resposta anterior    | Continue na mesma sessão                                                             |
| Assunto novo, sem relação                       | Sessão nova                                                                          |
| As respostas começam a derivar ou repetem erros | Sessão nova, com um resumo do que interessa                                          |
| Quer uma revisão sem enviesamento               | Sessão nova (ou um subagente) que só vê o resultado                                  |
| Tarefas independentes ao mesmo tempo            | Várias sessões em paralelo; no código, uma worktree ou um agente na cloud por tarefa |

Cada sessão em paralelo custa tokens e, sobretudo, a sua atenção para rever. Comece com duas.

## A experiência desta semana

Durante cinco dias de trabalho, com a ferramenta aprovada:

1. Antes de cada pedido, decida: continuo nesta conversa ou abro uma nova? Anote a decisão.
2. Uma vez por dia, olhe para o medidor de contexto (nos agentes) ou para o tamanho da conversa (nas apps).
3. Faça uma tarefa simples com o modelo rápido e uma difícil com o modelo de topo ou com mais esforço. Compare tempo e qualidade.
4. Experimente duas das tarefas da página "Seis tarefas para todos os dias", com material fictício ou na ferramenta aprovada.
5. Ao fim de uma tarefa longa, peça a passagem de testemunho abaixo e comece a seguinte numa sessão nova.

```prompt
Resume o que decidimos nesta conversa, o que ficou feito, o que falta e as dúvidas em aberto, em até 15 linhas. Escreve-o para eu colar no início de uma sessão nova.
```

```prompt
/compact Mantém as decisões sobre a estrutura da API e a lista do que falta fazer. Descarta as tentativas que falharam.
```

> **A regra dos modelos, numa linha.** Comece no modelo por omissão com esforço médio. Não chega? Suba o esforço, depois o modelo. É simples e repete-se? Desça.

© 2026 Pedro Vicente · training.pedrovicente.pt

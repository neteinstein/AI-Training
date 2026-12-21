Os modelos de cada fornecedor e os comandos para gerir o contexto, numa página. Confirmado na documentação oficial em dezembro de 2026; os nomes mudam depressa.

## Três escalões e um botão de esforço

| Fornecedor            | Topo, mais capaz                                                | Equilibrado, por omissão                  | Rápido e barato           |
| --------------------- | --------------------------------------------------------------- | ----------------------------------------- | ------------------------- |
| **OpenAI**            | GPT-6.2 Astra                                                   | GPT-6.2 Sol (comece aqui)                 | GPT-6.1 Terra, GPT-6 Luna |
| **Anthropic**         | Claude Fable 5.2                                                | Claude Opus 5.5 (comece aqui), Sonnet 5.5 | Claude Haiku 5.5          |
| **Google**            | Gemini 4 Carbon                                                 | Gemini 4 Hydrogen (por omissão), Neon     | Gemini 3.5 Flash-Lite     |
| **xAI (SpaceX)**      | Grok 4.7, modo Heavy                                            | Grok 4.7                                  | Grok 4.3                  |
| **Microsoft Copilot** | Pensar mais                                                     | Automático                                | Resposta rápida           |
| **GitHub Copilot**    | Escolhe entre os de cima; Auto e Copilot Fusion escolhem por si |                                           |                           |

O que dizem os fornecedores:

- **OpenAI:** comece com o GPT-6.2 Sol; Astra para projetos complexos, Luna para tarefas pequenas e repetitivas, Terra para navegar no browser ou no computador. Fique com a definição mais leve que cumpre o seu nível de qualidade.
- **Anthropic:** "Se não tem a certeza, comece pelo Claude Opus 5.5." Afinar o esforço é muitas vezes melhor do que mudar de modelo. O Haiku serve bem subagentes com tarefas simples.
- **Google:** o Hydrogen, rápido e capaz, é o modelo por omissão; Carbon para raciocínio complexo, Neon entre os dois. Comece com nível de raciocínio alto; o máximo pode pensar demais.
- **xAI:** o Grok 4.7, o seu modelo mais capaz, para a maior parte do trabalho, código incluído; o Grok 4.3 quando contam a velocidade e o preço. No Grok Build, um modelo mais rápido para o trabalho de rotina e um mais forte para o complexo. O esforço vai de low a xhigh; high é o valor por omissão.
- **GitHub:** modelos rápidos para tarefas simples, modelos de raciocínio para depurar. Na dúvida, um modelo de uso geral.

## Comandos do contexto

| Quero…                 | Codex CLI          | Claude Code          | Gemini CLI  | Grok Build             | Apps de conversa           |
| ---------------------- | ------------------ | -------------------- | ----------- | ---------------------- | -------------------------- |
| Começar do zero        | `/new` ou `/clear` | `/clear`             | `/clear`    | `/new` ou `/clear`     | Nova conversa              |
| Resumir e continuar    | `/compact`         | `/compact [foco]`    | `/compress` | `/compact [foco]`      | Automático perto do limite |
| Ver o que ocupa        | `/status`          | `/context`           | `/stats`    | `/context`             | —                          |
| Mudar de modelo        | `/model`           | `/model`, `/effort`  | `/model`    | `/model`, `/effort`    | Seletor de modelo          |
| Retomar uma sessão     | `/resume`          | `claude --continue`  | `/resume`   | `/resume`              | Histórico                  |
| Planear antes de mexer | `/plan`            | Shift+Tab ou `/plan` | Modo plano  | Shift+Tab ou `/plan`   | Pedir um plano primeiro    |
| Voltar atrás           | —                  | `/rewind` ou Esc Esc | `/rewind`   | Confirme na ferramenta | Editar a mensagem          |

No Antigravity CLI e no Copilot CLI, escreva `/help` para ver os comandos da sua versão.

© 2026 Pedro Vicente · training.pedrovicente.pt

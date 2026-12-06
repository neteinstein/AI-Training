Os modelos de cada fornecedor e os comandos para gerir o contexto, numa página. Confirmado na documentação oficial em dezembro de 2026; os nomes mudam depressa.

## Três escalões e um botão de esforço

| Fornecedor            | Topo, mais capaz                                                | Equilibrado, por omissão                  | Rápido e barato                   |
| --------------------- | --------------------------------------------------------------- | ----------------------------------------- | --------------------------------- |
| **Anthropic**         | Claude Fable 5.2                                                | Claude Opus 5.5 (comece aqui), Sonnet 5.5 | Claude Haiku 5.5                  |
| **OpenAI**            | GPT-6.2 Astra                                                   | GPT-6.2 Sol (comece aqui)                 | GPT-6.1 Terra, GPT-6 Luna         |
| **Google**            | Gemini 4 Carbon                                                 | Gemini 4 Neon                             | Gemini 4 Hydrogen, 3.5 Flash-Lite |
| **Microsoft Copilot** | Pensar mais                                                     | Automático                                | Resposta rápida                   |
| **GitHub Copilot**    | Escolhe entre os de cima; Auto e Copilot Fusion escolhem por si |                                           |                                   |

O que dizem os fornecedores:

- **Anthropic:** "Se não tem a certeza, comece pelo Claude Opus 5.5." Afinar o esforço é muitas vezes melhor do que mudar de modelo. O Haiku serve bem subagentes com tarefas simples.
- **OpenAI:** comece com o GPT-6.2 Sol; Astra para projetos complexos, Luna para tarefas pequenas e repetitivas, Terra para navegar no browser ou no computador. Fique com a definição mais leve que cumpre o seu nível de qualidade.
- **Google:** Carbon para raciocínio complexo, Neon para respostas mais rápidas, Hydrogen para velocidade. Comece com nível de raciocínio alto; o máximo pode pensar demais.
- **GitHub:** modelos rápidos para tarefas simples, modelos de raciocínio para depurar. Na dúvida, um modelo de uso geral.

## Comandos do contexto

| Quero…                 | Claude Code          | Codex CLI          | Gemini CLI  | Apps de conversa           |
| ---------------------- | -------------------- | ------------------ | ----------- | -------------------------- |
| Começar do zero        | `/clear`             | `/new` ou `/clear` | `/clear`    | Nova conversa              |
| Resumir e continuar    | `/compact [foco]`    | `/compact`         | `/compress` | Automático perto do limite |
| Ver o que ocupa        | `/context`           | `/status`          | `/stats`    | —                          |
| Mudar de modelo        | `/model`, `/effort`  | `/model`           | `/model`    | Seletor de modelo          |
| Retomar uma sessão     | `claude --continue`  | `/resume`          | `/resume`   | Histórico                  |
| Planear antes de mexer | Shift+Tab ou `/plan` | `/plan`            | —           | Pedir um plano primeiro    |
| Voltar atrás           | `/rewind` ou Esc Esc | —                  | `/rewind`   | Editar a mensagem          |

No Copilot CLI e no Antigravity CLI, escreva `/help` para ver os comandos da sua versão.

© 2026 Pedro Vicente · training.pedrovicente.pt

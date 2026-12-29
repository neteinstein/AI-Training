Esta semana retoma a última parte da sessão: o que explica sempre vai para o AGENTS.md, o que repete vira skill. Leva cerca de 20 minutos, mais a experiência.

## Três ideias para guardar

1. **AGENTS.md é um README para agentes.** Um ficheiro Markdown na raiz do projeto com o que um agente precisa de saber e não consegue adivinhar: comandos, convenções, o que nunca fazer. É um padrão aberto, gerido pela Agentic AI Foundation (Linux Foundation), lido pelo Codex, Antigravity, Grok Build, GitHub Copilot e muitos outros.
2. **Curto ganha.** Ponha só o que o agente não aprende a ler o código. A Anthropic sugere acrescentar uma linha sempre que corrigir o agente duas vezes pela mesma coisa. Regras que têm de ser sempre cumpridas vão para hooks e permissões, não para texto.
3. **Uma skill é um procedimento que se carrega quando é preciso.** Uma pasta com um SKILL.md: nome, descrição e instruções. No arranque só se carregam o nome e a descrição (cerca de 100 tokens); o resto entra quando a skill é usada. Padrão aberto (agentskills.io), suportado por Codex e ChatGPT, Claude, Gemini CLI e Antigravity, Grok Build e GitHub Copilot.

## O AGENTS.md em cada ferramenta

O Codex, o Antigravity, o Grok Build e o GitHub Copilot leem o AGENTS.md tal como está. O Claude Code lê o AGENTS.md quando não há CLAUDE.md. Se o projeto já tiver um CLAUDE.md, ponha esta linha dentro dele para os dois ficarem em sintonia:

```text
@AGENTS.md
```

No Gemini CLI, acrescente `"context": {"fileName": ["AGENTS.md", "GEMINI.md"]}` ao `settings.json`.

## Onde ficam os ficheiros de instruções

| Nível        | Onde                                                                              | Para quê                                   |
| ------------ | --------------------------------------------------------------------------------- | ------------------------------------------ |
| **Pessoal**  | `~/.codex/AGENTS.md` · `~/.claude/CLAUDE.md` · `~/.gemini/GEMINI.md` · `~/.grok/` | As suas preferências, em todos os projetos |
| **Projeto**  | `AGENTS.md` na raiz do repositório                                                | Partilhado pela equipa no Git              |
| **Pasta**    | `frontend/AGENTS.md`                                                              | Regras só dessa parte; ganha às de cima    |
| **Conversa** | O seu pedido                                                                      | Ganha a todos os ficheiros                 |

Do mais geral para o mais próximo: ganha o mais próximo. Nas apps de conversa, os equivalentes são as instruções personalizadas (pessoais) e as instruções do projeto.

## De uma boa conversa a uma skill

Os bons resultados chegam quase sempre ao fim de algumas voltas. Antes de fechar a conversa, guarde o que resultou.

```prompt
Critica a tua última resposta: o que falta, o que é fraco ou demasiado genérico? Depois reescreve-a com essas correções.
```

```prompt
Para este passo, dá-me três abordagens diferentes, com os prós e os contras de cada uma.
```

```prompt
Escreve um único pedido que dê este mesmo resultado numa conversa nova, de uma vez.
```

Teste esse pedido numa conversa nova. Se resultar, guarde-o nas instruções de um projeto, ou use-o como corpo de uma skill.

## Qual usar?

| Use…                  | quando…                                                  |
| --------------------- | -------------------------------------------------------- |
| Um pedido             | é uma vez só                                             |
| Instruções do projeto | vale sempre para um tema, numa app de conversa           |
| AGENTS.md             | vale sempre para um repositório, para agentes            |
| Uma skill             | é um procedimento que repete, carregado quando é preciso |
| MCP ou um conector    | a IA precisa de chegar a dados ou serviços               |
| Hooks ou permissões   | uma regra tem de ser cumprida sempre                     |

## A experiência desta semana

Quarenta e cinco minutos, em duas vezes.

1. **Quem programa:** num repositório de teste, corra `/init` (Codex, Claude Code ou Gemini CLI; o Grok Build não tem este comando em dezembro de 2026, por isso use `grok generate-rule` ou o pedido abaixo) e corte o ficheiro gerado para o essencial, com o modelo da página seguinte. **Quem não programa:** escreva as instruções de um projeto na sua app de conversa.
2. Escreva duas skills para tarefas que repete todas as semanas. Parta de uma conversa que resultou e peça o pedido único que a reproduz; depois escreva a descrição: o que faz e quando usar.
3. Teste: peça a tarefa sem dizer o nome da skill. Se a ferramenta não a usar, melhore a descrição.
4. Partilhe uma skill com um colega e peça-lhe que a experimente.

```prompt
Lê este projeto e propõe um AGENTS.md com no máximo 40 linhas: comandos de instalação, testes e lint, convenções que não são óbvias no código e o que nunca se deve fazer. Não incluas nada que se aprenda a ler o código.
```

> **Segurança.** Uma skill pode trazer scripts que correm na sua máquina. Use só skills suas, da sua equipa ou de fontes em que confia, e leia-as antes. Nunca ponha segredos num AGENTS.md ou numa skill.

© 2026 Pedro Vicente · training.pedrovicente.pt

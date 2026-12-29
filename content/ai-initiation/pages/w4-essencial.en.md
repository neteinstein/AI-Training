This week returns to the last part of the session: what you always explain goes in AGENTS.md, what you repeat becomes a skill. It takes about 20 minutes, plus the try-out.

## Three ideas to keep

1. **AGENTS.md is a README for agents.** A Markdown file at the project root with what an agent needs to know and cannot guess: commands, conventions, what never to do. It is an open standard, run by the Agentic AI Foundation (Linux Foundation), and read by Codex, Antigravity, Grok Build, GitHub Copilot and many others.
2. **Short wins.** Include only what the agent cannot learn by reading the code. Anthropic suggests adding a line whenever you correct the agent twice for the same thing. Rules that must always hold go in hooks and permissions, not in text.
3. **A skill is a procedure that loads when needed.** A folder with a SKILL.md: name, description and instructions. At start-up only the name and description load (about 100 tokens); the rest comes in when the skill is used. Open standard (agentskills.io), supported by Codex and ChatGPT, Claude, Gemini CLI and Antigravity, Grok Build and GitHub Copilot.

## AGENTS.md in each tool

Codex, Antigravity, Grok Build and GitHub Copilot read AGENTS.md as it is. Claude Code reads AGENTS.md when there is no CLAUDE.md. If the project already has a CLAUDE.md, put this line in it to keep the two in step:

```text
@AGENTS.md
```

In Gemini CLI, add `"context": {"fileName": ["AGENTS.md", "GEMINI.md"]}` to `settings.json`.

## Where instruction files live

| Level        | Where                                                                             | What for                                       |
| ------------ | --------------------------------------------------------------------------------- | ---------------------------------------------- |
| **Personal** | `~/.codex/AGENTS.md` · `~/.claude/CLAUDE.md` · `~/.gemini/GEMINI.md` · `~/.grok/` | Your preferences, across projects              |
| **Project**  | `AGENTS.md` at the repository root                                                | Shared with the team in Git                    |
| **Folder**   | `frontend/AGENTS.md`                                                              | Rules for that part only; beats the ones above |
| **Chat**     | Your prompt                                                                       | Beats every file                               |

From most general to closest: the closest wins. In chat apps the equivalents are custom instructions (personal) and project instructions.

## From a good chat to a skill

Most good results come after a few rounds. Before you close the chat, keep what worked.

```prompt
Critique your last answer: what is missing, weak or too generic? Then rewrite it with those fixes.
```

```prompt
For this step, give me three different approaches, with the pros and cons of each.
```

```prompt
Write a single prompt that gets this same result in a new chat, in one go.
```

Test that prompt in a fresh chat. If it works, save it as project instructions, or use it as the body of a skill.

## Which one?

| Use…                 | when…                                            |
| -------------------- | ------------------------------------------------ |
| A prompt             | it is a one-off                                  |
| Project instructions | it always applies to a topic, in a chat app      |
| AGENTS.md            | it always applies to a repository, for agents    |
| A skill              | it is a procedure you repeat, loaded when needed |
| MCP or a connector   | the AI needs to reach data or services           |
| Hooks or permissions | a rule must always hold                          |

## This week's try-out

Forty-five minutes, in two goes.

1. **If you code:** in a test repository, run `/init` (Codex, Claude Code or Gemini CLI; Grok Build has no such command as of December 2026, so use `grok generate-rule` or the prompt below) and cut the generated file down to the essentials, using the template on the next page. **If you don't:** write the instructions for a project in your chat app.
2. Write two skills for tasks you repeat every week. Start from a chat that worked and ask for the single prompt that reproduces it; then write the description: what it does and when to use it.
3. Test: ask for the task without naming the skill. If the tool doesn't use it, improve the description.
4. Share one skill with a colleague and ask them to try it.

```prompt
Read this project and propose an AGENTS.md of no more than 40 lines: install, test and lint commands, conventions that are not obvious from the code, and what must never be done. Leave out anything one learns by reading the code.
```

> **Safety.** A skill can bring scripts that run on your machine. Only use your own skills, your team's, or ones from sources you trust, and read them first. Never put secrets in an AGENTS.md or a skill.

© 2026 Pedro Vicente · training.pedrovicente.pt

Three templates to copy and adapt, and the 30-day review.

## AGENTS.md template

```markdown
# AGENTS.md

## Project

[One or two lines: what it is and which technologies.]

## Commands

- Install: [command]
- Test: [command] (must pass before you finish)
- Lint and format: [command]

## Conventions

- [Only what is not obvious from reading the code.]

## Never

- Commit secrets or .env files.
- [What has gone wrong before or must not happen.]

## Pull requests

- [Rules for title, size and how to describe the tests.]
```

## Skill template

Save it in a folder with the skill's name, in one of the folders below; `.agents/skills/` is the one most tools share. The name uses lowercase letters and hyphens and matches the folder name.

| Tool                         | Project folder                                            | Personal folder                         | Also                                                    |
| ---------------------------- | --------------------------------------------------------- | --------------------------------------- | ------------------------------------------------------- |
| **Codex · ChatGPT**          | `.agents/skills/`                                         | `~/.agents/skills/`                     | ChatGPT desktop app; call with `$` in Codex             |
| **Claude Code**              | `.claude/skills/`                                         | `~/.claude/skills/`                     | claude.ai and app (ZIP, paid plans), API                |
| **Gemini CLI · Antigravity** | `.gemini/skills/` · `.agents/skills/`                     | `~/.gemini/skills/`                     | Skills in the Gemini app, called with `/`               |
| **Grok Build · Grok**        | `.grok/skills/` · `.claude/skills/` · `.codex/skills/`    | `~/.grok/skills/` · `~/.agents/skills/` | Desktop app: `.agents/skills/` · Skills in the Grok app |
| **GitHub Copilot**           | `.github/skills/` · `.agents/skills/` · `.claude/skills/` | `~/.copilot/skills/`                    | VS Code, JetBrains, CLI, cloud agent                    |

```markdown
---
name: weekly-report
description: Writes the project's weekly report from the week's notes and tasks. Use when the user asks for the weekly report or a status update for the client.
---

# Weekly report

1. Read the notes and the task list the user gives.
2. Write three sections: done, next, risks and blockers.
3. Up to 200 words, short sentences, no technical jargon.
4. Do not invent dates or numbers; if they are missing, ask.
5. At the end, list what the user should confirm before sending.
```

## Project instructions template (chat apps)

```prompt
I am a [role] on the [name] project team. The client works in [sector], prefers a [formal or informal] tone and writes in [language].
When I ask for texts for the client: short sentences, no jargon, and at the end a list of what I should confirm.
Use only this project's files as a source; if information is missing, ask.
Never include names, figures or data I have not given you.
```

## The 30-day review

Answer in writing, in ten minutes, and send it to the trainer through the platform's messages if you like.

1. Which tool do I now use every day, and for what?
2. Which task saves me the most time? How much, per week?
3. Where did AI get it wrong, and how did I notice?
4. What is in my AGENTS.md or my project's instructions?
5. Which skills do I use, and which one did I share with the team?
6. What do I want to learn next?

© 2026 Pedro Vicente · training.pedrovicente.pt

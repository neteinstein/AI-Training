Each vendor's models and the commands for managing context, on one page. Checked against the official documentation in December 2026; names change fast.

## Three tiers and an effort dial

| Vendor                | Top, most capable                                           | Balanced, default                        | Fast and cheap                    |
| --------------------- | ----------------------------------------------------------- | ---------------------------------------- | --------------------------------- |
| **Anthropic**         | Claude Fable 5.2                                            | Claude Opus 5.5 (start here), Sonnet 5.5 | Claude Haiku 5.5                  |
| **OpenAI**            | GPT-6.2 Astra                                               | GPT-6.2 Sol (start here)                 | GPT-6.1 Terra, GPT-6 Luna         |
| **Google**            | Gemini 4 Carbon                                             | Gemini 4 Neon                            | Gemini 4 Hydrogen, 3.5 Flash-Lite |
| **Microsoft Copilot** | Think deeper                                                | Auto                                     | Quick response                    |
| **GitHub Copilot**    | Pick from the above; Auto and Copilot Fusion choose for you |                                          |                                   |

What the vendors say:

- **Anthropic:** "If you're unsure which model to use, start with Claude Opus 5.5." Tuning effort is often a better lever than switching models. Haiku is a good fit for subagents doing simple jobs.
- **OpenAI:** start with GPT-6.2 Sol; Astra for complex projects, Luna for small repeatable tasks, Terra for browser or desktop navigation. Keep the lightest setting that meets your quality bar.
- **Google:** Carbon for complex reasoning, Neon for faster answers, Hydrogen for speed. Start with a high thinking level; the maximum can overthink.
- **GitHub:** fast models for simple tasks, reasoning models for debugging. When unsure, a general-purpose model.

## Context commands

| I want to…             | Claude Code          | Codex CLI          | Gemini CLI  | Chat apps                |
| ---------------------- | -------------------- | ------------------ | ----------- | ------------------------ |
| Start from scratch     | `/clear`             | `/new` or `/clear` | `/clear`    | New chat                 |
| Summarise and carry on | `/compact [focus]`   | `/compact`         | `/compress` | Automatic near the limit |
| See what fills it      | `/context`           | `/status`          | `/stats`    | —                        |
| Change model           | `/model`, `/effort`  | `/model`           | `/model`    | Model picker             |
| Resume a session       | `claude --continue`  | `/resume`          | `/resume`   | History                  |
| Plan before changing   | Shift+Tab or `/plan` | `/plan`            | —           | Ask for a plan first     |
| Go back                | `/rewind` or Esc Esc | —                  | `/rewind`   | Edit the message         |

In Copilot CLI and Antigravity CLI, type `/help` to see your version's commands.

© 2026 Pedro Vicente · training.pedrovicente.pt

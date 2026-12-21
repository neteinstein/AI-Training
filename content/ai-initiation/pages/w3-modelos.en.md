Each vendor's models and the commands for managing context, on one page. Checked against the official documentation in December 2026; names change fast.

## Three tiers and an effort dial

| Vendor                | Top, most capable                                           | Balanced, default                        | Fast and cheap            |
| --------------------- | ----------------------------------------------------------- | ---------------------------------------- | ------------------------- |
| **OpenAI**            | GPT-6.2 Astra                                               | GPT-6.2 Sol (start here)                 | GPT-6.1 Terra, GPT-6 Luna |
| **Anthropic**         | Claude Fable 5.2                                            | Claude Opus 5.5 (start here), Sonnet 5.5 | Claude Haiku 5.5          |
| **Google**            | Gemini 4 Carbon                                             | Gemini 4 Hydrogen (default), Neon        | Gemini 3.5 Flash-Lite     |
| **xAI (SpaceX)**      | Grok 4.7, Heavy mode                                        | Grok 4.7                                 | Grok 4.3                  |
| **Microsoft Copilot** | Think deeper                                                | Auto                                     | Quick response            |
| **GitHub Copilot**    | Pick from the above; Auto and Copilot Fusion choose for you |                                          |                           |

What the vendors say:

- **OpenAI:** start with GPT-6.2 Sol; Astra for complex projects, Luna for small repeatable tasks, Terra for browser or desktop navigation. Keep the lightest setting that meets your quality bar.
- **Anthropic:** "If you're unsure which model to use, start with Claude Opus 5.5." Tuning effort is often a better lever than switching models. Haiku is a good fit for subagents doing simple jobs.
- **Google:** Hydrogen, fast and capable, is the default model; Carbon for complex reasoning, Neon in between. Start with a high thinking level; the maximum can overthink.
- **xAI:** Grok 4.7, its most capable model, for most work, code included; Grok 4.3 when speed and price matter. In Grok Build, a faster model for routine work, a stronger one for complex work. Effort runs from low to xhigh; high is the default.
- **GitHub:** fast models for simple tasks, reasoning models for debugging. When unsure, a general-purpose model.

## Context commands

| I want to…             | Codex CLI          | Claude Code          | Gemini CLI  | Grok Build           | Chat apps                |
| ---------------------- | ------------------ | -------------------- | ----------- | -------------------- | ------------------------ |
| Start from scratch     | `/new` or `/clear` | `/clear`             | `/clear`    | `/new` or `/clear`   | New chat                 |
| Summarise and carry on | `/compact`         | `/compact [focus]`   | `/compress` | `/compact [focus]`   | Automatic near the limit |
| See what fills it      | `/status`          | `/context`           | `/stats`    | `/context`           | —                        |
| Change model           | `/model`           | `/model`, `/effort`  | `/model`    | `/model`, `/effort`  | Model picker             |
| Resume a session       | `/resume`          | `claude --continue`  | `/resume`   | `/resume`            | History                  |
| Plan before changing   | `/plan`            | Shift+Tab or `/plan` | Plan mode   | Shift+Tab or `/plan` | Ask for a plan first     |
| Go back                | —                  | `/rewind` or Esc Esc | `/rewind`   | Check in your tool   | Edit the message         |

In Antigravity CLI and Copilot CLI, type `/help` to see your version's commands.

© 2026 Pedro Vicente · training.pedrovicente.pt

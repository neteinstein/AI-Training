This week returns to the third part of the session: managing context, choosing between one session and many, and picking the model on purpose. It takes about 20 minutes, plus a week of practice.

## The six context rules

1. **One task, one chat.** New subject, new chat. In agents, `/clear` between unrelated tasks. (Anthropic, GitHub)
2. **Only what is needed.** Point to the right file or section rather than pasting everything. (Google)
3. **Documents first, question last.** With long texts, the material goes at the top. (Anthropic, Google)
4. **Watch the meter and compact with a focus.** `/status` (Codex), `/context` (Claude Code, Antigravity CLI, Grok Build, Copilot CLI) or `/stats` (Gemini CLI); then `/compact` with what you want to keep.
5. **Standing rules go in files.** Will you explain it again? Then it goes in a project, custom instructions or AGENTS.md, not in every chat.
6. **Two failed corrections? Start over.** A fresh chat with a better prompt is cheaper than pushing on. (Anthropic)

## One session or many?

| Situation                                 | Do                                                                           |
| ----------------------------------------- | ---------------------------------------------------------------------------- |
| Same task, refining the last answer       | Stay in the same session                                                     |
| New, unrelated subject                    | New session                                                                  |
| Answers start to drift or repeat mistakes | New session, with a summary of what matters                                  |
| You want an unbiased review               | New session (or a subagent) that only sees the result                        |
| Independent tasks at the same time        | Several sessions in parallel; for code, one worktree or cloud agent per task |

Each parallel session costs tokens and, above all, your attention to review. Start with two.

## This week's try-out

For five working days, with the approved tool:

1. Before each prompt, decide: do I carry on in this chat or start a new one? Note the decision.
2. Once a day, look at the context meter (in agents) or the length of the chat (in apps).
3. Do one simple task with the fast model and one hard task with the top model or more effort. Compare time and quality.
4. Try two of the tasks on the page "Six tasks for every day", with made-up material or in the approved tool.
5. At the end of a long task, ask for the handover below and start the next one in a fresh session.

```prompt
Summarise what we decided in this chat, what is done, what is left and the open questions, in up to 15 lines. Write it so I can paste it at the start of a new session.
```

```prompt
/compact Keep the decisions on the API structure and the list of what is left to do. Drop the attempts that failed.
```

> **The model rule, in one line.** Start with the default model at medium effort. Not good enough? Raise the effort, then the model. Simple and repeated? Go down.

© 2026 Pedro Vicente · training.pedrovicente.pt

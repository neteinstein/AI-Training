This week goes back to the third block of the session: work that runs at a set time, or starts when something happens. It takes about 20 minutes, plus the try-out.

## Three ideas to keep

1. **A scheduled prompt must stand on its own.** It runs when you are not there to answer questions. Write it in seven lines: When, Period, Sources, Steps, Output, If nothing or something is missing, Never.
2. **A schedule first; a trigger only when minutes matter.** A daily or weekly check is simpler and cheaper. For an event, such as a new email from one sender, use ChatGPT Work, a Grok automation with an email trigger, Copilot Cowork at work, or a no-code platform.
3. **A schedule you forget keeps reading your data.** Watch the first three runs, read the run history, and once a month switch off what you no longer use.

## The Monday brief, in seven lines

```prompt
When: every Monday at 08:00.
Period: this week, Monday to Sunday.
Sources: my work calendar and my inbox (read only).
Steps: list each meeting with time, who and what to prepare; then list the emails that need an answer from me this week, oldest first.
Output: one short brief in this chat, under 200 words, same layout every week.
If nothing: say "Nothing this week". If a source fails, say which one.
Never: send, accept, decline or delete anything.
```

> **The Period line is where schedules go wrong.** "Recent emails" means something different every run. "This week, Monday to Sunday" and "last calendar month" don't.

## This week's try-out

About 40 minutes, spread over two weeks. Page 2 has the clicks for all five tools.

1. Paste the Monday brief into a normal chat and run it once by hand. Read the result as if it had arrived on Monday morning.
2. Schedule it: weekly, Monday, 08:00. If your tool has **Run now**, use it once.
3. After two runs, open the run history. Change one thing in the prompt (the Period, the word limit, what counts as "needs an answer"), not in the output.
4. Put a monthly reminder in your calendar: "Review my AI tasks: what ran, what it touched, what to switch off."
5. Optional: build one no-code flow with an AI step that ends in a draft or a message to you (page 2).

## When your tool has no monthly option

As of 9 December 2026, ChatGPT (with a custom rule), Gemini (monthly routines) and Grok (monthly automations) can run a task every month; Claude's form and Copilot's scheduled tasks don't list it. Two workarounds: a monthly calendar reminder and **Run now**, or a weekly task that starts like this. The 6th to the 12th is seven days, so a weekly run lands in it exactly once a month.

```prompt
First check today's date. If today is not between the 6th and the 12th of the month, stop and reply only "Not this week". Otherwise, carry on with the task below.
[the seven lines of your monthly task]
```

## Keep it running

1. **Watch the first runs.** Read the first three results in full.
2. **Read the history.** Every tool keeps a list of runs: look at it weekly at first.
3. **Know when it fails.** The "If nothing" line makes silence mean something.
4. **Review monthly.** Switch off what you no longer use, and remove connectors you don't need.

> **Nothing sensitive on autopilot.** Anthropic and Google both advise, in their own help pages, against schedules that touch sensitive information or act on your behalf. Keep scheduled work to reading and drafting: you send, pay, delete and publish.

© 2026 Pedro Vicente · training.pedrovicente.pt

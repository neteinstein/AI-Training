This week goes back to the second block of the session: agents that do the work, and the recipe card that keeps you in charge. It takes about 20 minutes, plus the try-out.

## Three ideas to keep

1. **Write the recipe card before you choose the tool.** Trigger, Gather, Work, Check, Act, Report. It describes the task, not the buttons, so the same card works in ChatGPT, Claude, Gemini, Grok and Copilot.
2. **An agent is only as safe as the most dangerous tool you give it.** If it can only read and draft, the worst case is a bad draft. The four actions stay with you: send, pay, delete, publish. Ask for the safe version of each: a draft, a list or a cart, an archive or a label, a preview.
3. **Watch the first run, then save what worked.** Run the task once while you follow every step. When it works, save it as project instructions or a skill: that is your workflow. A second agent can then review the result with fresh eyes.

## The recipe card

| Step    | The question                                 | Example: school emails into the family calendar |
| ------- | -------------------------------------------- | ----------------------------------------------- |
| Trigger | When does it start: a time, an event, you?   | Every Sunday at 18:00                           |
| Gather  | Which sources, read-only?                    | School emails from the last 7 days              |
| Work    | What does the AI do with them?               | Find dates, deadlines, things to pay or sign    |
| Check   | What must it verify and flag?                | Flag anything unclear; never guess a date       |
| Act     | What may it change, and what needs you?      | Add calendar events for me to accept            |
| Report  | Where does the result land, and who is told? | A five-line brief in my inbox                   |

## This week's try-out

About 40 minutes. Page 2 shows where the agent lives in your tool.

1. Fill the six steps for your candidate task (the session's Sheet 2). Circle any step that sends, pays, deletes or publishes, and write its safe version next to it.
2. Put your card into the first prompt below and run it once in your tool's agent, while you watch. Stop it if it reaches for anything that is not on the card.
3. Compare the result with what you already know. If something is wrong, fix the prompt, not the output.
4. Open a new chat and ask for a review with the second prompt.
5. When it works, use the third prompt and save the answer as project instructions or a skill.
6. Optional: try a browser agent on a public demo form and make it stop before **Submit** (page 2).

```prompt
Do this task once, now, while I watch. Before any step that is not on this card, stop and ask me.
Trigger: I start it now.
Gather: [the sources], read-only.
Work: [what to do with them].
Check: [what to verify]. Flag anything unclear and never guess.
Act: you may [create a draft / make a new sheet]. Never send, pay, delete or publish anything.
Report: show me the result here, then list every source you used and every step you took.
```

```prompt
You are a careful reviewer. Below are a recipe card and the result another AI produced from it. Do not redo the task. Check the result against the card's Check step, line by line: what is missing, what looks invented, and what does not match the sources. Then list any step where it went beyond the card. Recipe card: [paste]. Result: [paste].
```

```prompt
That worked. Write the task we just did as instructions I can reuse next month: the steps in order, the checks, the format of the result, and this line: "Never send, pay, delete or publish anything; prepare it for me to check." Use plain words and no more than 15 lines.
```

## Several agents at once

Three patterns cover almost everything. **Split:** one agent per supplier, at the same time, then one summary. **Check:** a second agent reviews the first one's result against your Check step. **Hand over:** one agent's output is the next one's input, for example research, then draft, then review.

> **Start with two.** Each extra agent is one more result for you to read. One that works and one that reviews is enough for this month.

© 2026 Pedro Vicente · training.pedrovicente.pt

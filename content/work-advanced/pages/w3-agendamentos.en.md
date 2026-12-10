Scheduled tasks in the five tools, event triggers where they exist, and the no-code platforms with their honest limits. Run the task by hand first, then schedule it.

## Scheduled tasks in the five tools

### ChatGPT

1. **Plans:** all plans. Free runs at most daily, in flexible windows; paid plans run up to hourly, at exact times. Active tasks: 3 on Free and Go, 5 on Plus, 10 on Business, 15 on Pro and Enterprise.
2. **Create:** run the task once in a chat, refine it, then ask in the same chat to schedule it. Or sidebar **Scheduled** > **New task**. To use plugins such as Gmail, create it in **Work**.
3. **How often:** up to hourly; monthly with the custom schedule controls, for example day 1 at 09:00.
4. **Watch it:** an action that sends or changes outside data may need your approval, and the run pauses until you review it. Alerts: **Settings > Notifications** > **Push** or **Email**.
5. **Trigger, Plus and up:** connect Gmail in **Settings > Plugins**, open **Work** and describe the event and the action, for example "When a new email arrives from faturacao@clinica-horizonte.example, summarise it for me". Check the Trigger, Condition and Prompt it proposes, then manage it under **Scheduled**. One task can't mix an event and a time.

### Claude

1. **Plans:** Pro, Max, Ultra, Team and Enterprise.
2. **Create:** in any chat, describe the task and how often it should run, check the proposed name, schedule and instructions, then **Schedule**. Or **Scheduled** in the sidebar > **New task** > **Set up manually**.
3. **How often:** hourly, daily, weekly, on weekdays, or manually. No monthly option as of 9 December 2026: use the workaround on page 1.
4. **Where it runs:** in the cloud, with your computer off, using your connectors. If you pick a folder, it needs your computer awake and the desktop app open.
5. **Watch it:** **Run now** once. The **Scheduled** page lists upcoming and past runs, and lets you edit, pause or delete. A tool set to **Always ask** may make a run wait for you, or finish without that tool.
6. **Triggers:** no event triggers: use a no-code platform.

### Gemini

1. **Plans:** Google AI Plus, Pro and Ultra; at work, Business Standard and up. Up to 10 active.
2. **Create:** in a normal chat, write the prompt with when and how often, and send it. Gemini replies with a summary of the schedule.
3. **How often:** daily, weekly or monthly. The result is prepared within the hour before it arrives.
4. **Watch it:** sidebar **Scheduled** (phone: **Menu > Scheduled**). Click a schedule to edit it; **More** > **Pause**, **Resume** or **Delete**. Any app it uses must stay connected, and a schedule can switch itself off after a period of inactivity.
5. **Triggers:** none in chats in Portugal, as of 9 December 2026. At work, ask whether your organisation uses Google Workspace Studio, whose flows can start "When I get an email". Otherwise, a no-code platform.

### Grok

1. **Plans:** schedules on every plan. Email triggers were announced as included with SuperGrok, the paid plan before The X Subscription: check which tier has them now.
2. **Create:** **grok.com/automations**, from a template or from scratch: describe the job in **Instructions**, add connectors (type **@**) and skills, choose when it runs, then **Save**. Or ask in a chat, for example "Every Monday at 08:00, check my calendar and…", and Grok sets it up.
3. **How often:** once, daily, weekdays, weekly, monthly or yearly, at a time in your time zone. A day of the month works too, for example the 6th.
4. **Watch it:** **Run now** to test. Each run is a full conversation under **Runs**, which you can open and continue. Results arrive by email, an app notification, both or neither. You can pause, resume, edit or delete any automation.
5. **Trigger:** an email trigger fires when an email that matches your filters (sender, recipient or subject) lands in your connected Gmail or Outlook, and Grok gets that email as context.
6. **Grok Bot:** its routines (Premium and up) also run on a schedule, every hour or every month included, in the cloud while your laptop is closed.

### Microsoft Copilot

1. **Work account, Copilot Chat** (Microsoft 365 Copilot licence, Work IQ tab): hover over a prompt > **Schedule this** > when and how often > **Save**. Manage it from the **Task** icon in the sidebar header > **Scheduled** > **Run now**, **Edit Schedule**, **Pause** or **Delete**. Up to 10 active, 50 in all.
2. **Work account, Cowork:** describe the timing in your message, or **Automations** > **Create**. Choose **Activate and run now** for the first run, so you can watch and approve. Up to 25 scheduled prompts.
3. **Trigger, work account:** in Cowork, describe it ("When you receive an email from…"), check the **Set up trigger?** card, then **Set up**. Actions you allowed in advance run; the rest wait for you.
4. **Monthly:** not listed in either, as of 9 December 2026: use the workaround on page 1. Old Power Platform scheduled prompts stop on 31 December 2026: recreate them as scheduled tasks before then.
5. **Personal account:** Cowork, a preview on Microsoft 365 Premium and Pro, schedules from a message; manage it under **My tasks** > **Scheduled**. No published EU availability as of 9 December 2026. Workaround: a calendar reminder and a saved prompt you paste.

## No-code platforms, for triggers

The pattern is the same in all four: a trigger, an AI step with your recipe card's instructions, then a safe action (a draft, a row in a sheet, a message to you). Pick the one your organisation already has.

|                | Free start                                        | AI step                                      | Honest limit                                           |
| -------------- | ------------------------------------------------- | -------------------------------------------- | ------------------------------------------------------ |
| Zapier         | 100 tasks a month, two-step Zaps                  | AI by Zapier: paid plans only                | Data stored in the US                                  |
| Make           | 1,000 credits a month                             | Make AI Agent (open beta), all plans         | EU data zone possible; some AI still runs in the US    |
| n8n            | 14-day cloud trial, then from €20 a month         | AI Agent node: needs a chat model and a tool | More technical; cloud data stored in Frankfurt         |
| Power Automate | Work or school accounts: standard connectors only | Run a prompt: Premium licence                | "Describe it to design it" retired on 30 November 2026 |

> **Ask before you connect.** At work, check with IT which platform your organisation allows. Customer or patient data goes only where your organisation allows it.

Checked on 9 December 2026. Menus and plans change: check before each session.

© 2026 Pedro Vicente · training.pedrovicente.pt

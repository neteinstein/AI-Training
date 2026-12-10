Where the agent lives in each tool, how to run your recipe card once while you watch, a browser agent on a demo form, and where to save the workflow.

## Before you use a browser agent

Use a browser agent only where there is no connector: a booking form, a supplier portal, a public register. It reads the whole page, hidden text included. For this week, choose a public demo form with nothing real behind it, never a real booking, application, purchase or sign-in. Work in a browser profile with no bank, health or government accounts signed in.

```prompt
Open [the address of the demo form]. Fill it in with these details: name Rui, email rui@work.example, date Thursday 14 January 2027, places 2. Do not open any other site. Stop before you press Submit, Send or Pay, and show me every field you filled in. If the page asks for a password, a card number or anything that is not in this list, stop and ask me.
```

## Agents in the five tools

### ChatGPT

1. **The agent:** **Work** (agent mode no longer exists). On the web and the phone it needs Plus, Pro, Business or Enterprise, not Free or Go.
2. **Run it once:** open your project and switch to **Work**. Paste the recipe-card prompt and add "Stop before sending anything". Follow the progress, steer it, and approve each important action yourself. Work is not available in a project set to project-only memory.
3. **Save it:** project **•••** > **Project settings** > **Instructions**. Or a skill: **Plugins** > **Skills** > **Add** > **Create with chat**. OpenAI's help names Business and Enterprise for skills; on Plus or Pro, check in your tool, or keep to project instructions.
4. **Browser agent:** the cloud browser in Work, on Plus, Pro, Business and Enterprise. In **Settings > Cloud browser**, choose **Always ask**. It asks in the chat before bookings and payments, and you can take over at any time. The desktop app also has a browser extension (**Settings > Computer Use** > your browser > **Install**), which asks before each new website.

### Claude

1. **The agent:** Claude itself. Chat and Cowork became one product in September 2026, so there is no mode to pick. It needs a paid plan (Pro, Max, Ultra, Team or Enterprise); for Free it is announced as "soon", with no date, as of 9 December 2026.
2. **Run it once:** open your project, set the permission control in the message box to **Manual** (it asks before acting), paste the recipe-card prompt from page 1, and approve or decline each step.
3. **Save it:** in the project, **Set project instructions**. Or **Plugins** (or **Customize > Plugins**) > **Add** > **Create with Claude**, which builds a plugin, a bundle of skills, by conversation.
4. **Browser agent:** Claude in Chrome (beta), on paid plans, in Google Chrome only, available in Portugal. Chrome Web Store > **Add to Chrome** > sign in > pin it (puzzle icon > thumbtack). In the drop-down on its chat input, choose **Manually approve**. It never makes purchases or creates accounts, whatever you allow.

### Gemini

1. **The agent:** Tasks in Gemini, which is not available in Portugal or the rest of the EEA, nor on work accounts, as of 9 December 2026.
2. **Workaround, run it once:** in a normal chat with Google Workspace connected, paste the recipe-card prompt and go one step at a time. Under an answer, **Share & export** > **Export to Docs** or **Draft in Gmail**; under a table, **Export to Sheets** makes a new sheet. You press each button.
3. **Save it:** a skill. **Customize > Skills > Create** > **Create with Gemini** or **Create manually**, then use it by typing **/**. Personal Gems become skills automatically and are removed on 17 December 2026. On work accounts, skills are listed as "soon".
4. **Browser agent:** Gemini in Chrome is not offered in any EU country, as of 9 December 2026. Workaround: ask Gemini for what to type in each field, and fill the form in yourself.

### Grok

1. **The agent:** **Grok Bot**, an agent with its own computer in the cloud (browser, terminal, files). It is under **Bots** in the grok.com sidebar and in its own desktop and phone apps. It needs Premium, Super or Ultra, and you must be 18 or over. As of December 2026 xAI doesn't say whether it is offered in Portugal, and its computers run in the US.
2. **Run it once:** open your Bot, paste the recipe-card prompt and add "Stop before sending anything". **Auto Review** is on by default and lets most actions run on their own, so first add **Ask first** rules (**Custom rules**) for sending, deleting, publishing and buying. Answer each approval card with **Allow once** or **Deny**, never **Always allow** for those.
3. **Save it:** a skill. Describe it in a chat, upload a file, or use the built-in **Skill Creator**. Or put the instructions in a project's config tab.
4. **Browser agent:** Grok Bot's cloud browser; Grok's download page lists no browser extension. For sign-ins and CAPTCHAs it hands you its computer: **Take over**, then **I'm done**. Don't save a card in **Vault**: a saved card fills in at checkout without asking you each time.
5. **Workaround, without Grok Bot** (Free or Plus): run the card one step at a time in a normal chat with your connectors, and do the actions yourself.

### Microsoft Copilot

1. **The agent, work account:** Copilot Cowork. copilot.cloud.microsoft > **Cowork**, the toggle next to Chat. It needs the Microsoft 365 Copilot licence and a spending policy from your admin; each run uses Copilot Credits.
2. **Run it once, work account:** paste the recipe-card prompt. When it asks to send, post or change a file, choose **Approve once**, never **Always allow**.
3. **Save it, work account:** your custom instructions on the Cowork **Plugins** page, or a reusable agent: **Agents** > **New Agent** > describe it > **Send**.
4. **Browser agent, work account:** Cowork can use Edge if your admin allows it. In Edge: **Settings > Copilot and AI > Copilot browser access** > **Allow Copilot to use your Edge browser**. It works only in Cowork on the web, in Edge. Sensitive steps show **Approve** or **Reject**, and it hands the browser back to you for passwords.
5. **Personal account:** Cowork is a preview on Microsoft 365 Premium and Pro, with no published EU availability as of 9 December 2026. Workaround: run the card one step at a time in a normal chat, and do the actions yourself.

## The reviewer, in any tool

Open a new chat, not the one that did the work, so the reviewer starts fresh. Paste the recipe card and the result, and use the reviewer prompt from page 1. Ask it to point to the source for every line it doubts.

Checked on 9 December 2026. Menus and plans change: check before each session.

© 2026 Pedro Vicente · training.pedrovicente.pt

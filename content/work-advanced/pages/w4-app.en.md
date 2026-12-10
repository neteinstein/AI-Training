Build a mini-app in your AI tool, publish it on GitHub Pages if it can be public, and close the month with the 30-day review.

## A mini-app in the chat

Describe it, try it, then change it by asking ("add a column", "bigger buttons"). Start from this prompt.

```prompt
Make me a small app to [what it's for]. It shows [what]. I can [click / add / tick]. It keeps [what] between visits. Simple, clear, big buttons, works on a phone. Use no real names or personal data: fill it with three made-up examples.
```

### ChatGPT

1. Ask for the app as one HTML page, then press **Preview** on the code block. OpenAI documents no share link for previews.
2. On Plus and up, Sites: switch to **Work**, describe a "website", check the preview, then **Deploy** and **Share**. New Sites are private. Public publishing was not offered in the EEA at launch: check in your tool, as of 9 December 2026.

### Claude

1. Artifacts, on all plans. First check that **Settings > Capabilities** > **Create and edit files** is on.
2. Ask in any chat. Everything you make is saved at claude.ai/artifacts.
3. Artifacts start private. To share: **Share** > **Who has access** > **Anyone with the link**. At work, that option needs an Owner to allow external sharing.

### Gemini

1. Canvas, on all plans: below the text box, **Add Files** > **Canvas**, then describe the app.
2. **Share & export** > **Share** makes a public link. In an app that keeps data, anyone with that link can see and edit all of it.

### Grok

1. **Build mode**, on every plan since 19 August 2026: choose **Build** in the mode switcher on grok.com or in the app (or open grok.com/?mode=build), then describe the app. Change it by asking.
2. **Publish app** gives it a grok.me address, and you choose who can open it: just you, anyone with the link, or the whole internet. As of December 2026 xAI doesn't say where an app keeps what visitors type, so put no personal data in a published app.
3. **Export to GitHub** sends the code to a repository, for the GitHub Pages route below.

### Microsoft Copilot

1. **Personal or work account:** Pages with code, with a Microsoft 365 Personal, Family, Premium or Pro subscription, or a work account with OneDrive or SharePoint storage (no Copilot licence needed). **+** > **More** > **Draft page or code**, describe it with the word "app", **Send**, then the **Preview** toggle.
2. **Work account with Cowork:** describe the app, **Open** to test it, **Publish**, **Share**. These apps are shared only inside your organisation, and use Copilot Credits. App Builder closes on 31 December 2026: don't start there.

## Publishing on GitHub Pages: three steps, then the AI

1. **An account:** github.com/signup. Then your profile picture > **Settings** > **Password and authentication** > **Enable two-factor authentication**, and keep the recovery codes safe.
2. **A repository:** **+** (top right) > **New repository** > a name > visibility public > **Add README** on > **Create repository**.
3. **Pages:** in the repository, **Settings** > **Pages** > under **Source**, **Deploy from a branch** > `main` > `/ (root)` > **Save**. After up to 10 minutes, **Visit site**: https://your-name.github.io/your-repository.

Then a coding agent writes the files from plain requests. All are paid: Codex (Plus and up; open a pull request), Claude Code on the web (Pro and up; **Create PR**), Google Antigravity's Remote Agents (Google AI Pro or Ultra; you **Review**, then it commits and pushes, with no pull request to merge), Grok Build (formerly Cursor) cloud agents (Premium and up; they open a pull request for every run) and GitHub's Copilot cloud agent (Copilot Pro; assign an issue to **Copilot** and it opens a pull request). Read what changed, try it, and press **Merge** (in Antigravity, approve the commit in **Review**). A teacher built a class game this way: these three steps were the only technical part.

```prompt
In this repository, build a one-page app: [describe it]. Use a single index.html with plain HTML, CSS and JavaScript and no build step, so it works on GitHub Pages. No names, emails or other personal data, no passwords or keys, and no form that collects anything. Propose it as a pull request and explain in plain words what you changed.
```

## What never goes public

- **Personal or client data.** A Pages site is public, even when its repository is private.
- **Passwords and keys.** Anything in a public repository can be read by anyone.
- **Shops and payments.** Pages is not for selling or for taking card details.

> **The poster test.** Would you put it on a poster in the street? If not, keep the mini-app inside your AI tool.

## The 30-day review

1. **What ran?** Open the scheduled list in each tool (ChatGPT, Claude and Gemini: **Scheduled**; Grok: grok.com/automations; Copilot at work: **Task** > **Scheduled**, or Cowork **Automations**). Look for failed runs, empty runs and runs nobody read.
2. **What did it touch?** For each connector, compare what it read, drafted, created or changed with the list you wrote in week 1.
3. **What to switch off?** Pause or delete tasks you don't read. Disconnect what you don't use: ChatGPT, **Settings > Plugins** > the app > **•••** > **Disconnect**; Claude, your connectors > **Disconnect**; Gemini, **Customize > Connectors** > **More options** > **Disconnect**; Grok, grok.com/connectors > the connector > **Disconnect**; Copilot, **Profile** > **Connectors** (personal) or **Settings > Sources** (work). Then delete old chats and memories you no longer want.
4. **What to keep?** Keep the task that earned its place, and set next month's reminder.

Checked on 9 December 2026. Menus and plans change: check before each session.

© 2026 Pedro Vicente · training.pedrovicente.pt

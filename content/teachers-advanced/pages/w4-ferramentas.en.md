Build a class tool from one prompt, share it in a way your students can open, and keep everything personal out of it.

> **Before you build.** For a quiz, a poll, a word cloud or a wall, a free ready-made tool may be enough: Kahoot!, Wayground, Wooclap, Mentimeter, Slido or Padlet. See "Appendix · Presenting and getting the class to take part", in the Course guide. Build a mini-app when you want something none of them does, or when answers should not be stored by a company or depend on a tool's minimum age.

## One prompt, then change it by asking

Start from your question bank from week 2, or ten questions from one lesson. This is the starter prompt from Sheet 5:

```prompt
Make a one-page quiz game for 13-year-olds from the questions below. One question at a time, four big buttons, the reason after each answer, a score at the end. No names, no login, nothing saved.

[paste your questions]
```

Then try it: play every question once and look for a wrong answer marked right. Change it by asking, one request at a time: "Bigger buttons." "Shuffle the questions." "Show the reason after each answer." Change the first line and the same prompt makes flashcards, a timeline or a vocabulary match.

## Mini-apps in the five tools

| Tool    | Build it                                                                                                                 | Share it                                                                                            | Can students open it?                                                                                                                            |
| ------- | ------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| ChatGPT | Ask for the game as one HTML page, then **Preview** on the code block                                                    | No share link is documented for previews; public Sites were not offered in the EEA at launch        | Copy the page and use GitHub Pages or your school's platform                                                                                     |
| Claude  | Artifacts, on all plans: check **Settings > Capabilities** > **Create and edit files**, then ask in any chat             | **Share** > **Who has access** > **Anyone with the link** (Pro and up)                              | A self-contained quiz opens without an account. Anything inside it that asks Claude needs each user's own account, and Claude is 18+ only        |
| Gemini  | Canvas: **Add Files** > **Canvas**, then describe it                                                                     | **Share & export** > **Share** > **Copy link**                                                      | Not documented whether it opens signed out: open it in a private window first. If the app keeps data, anyone with the link can see and change it |
| Grok    | Build mode, on every plan: **Build** in the mode switcher, then describe it                                              | **Publish app** > access: just you, anyone with the link, or the whole internet (a grok.me address) | Not documented whether it opens signed out, or where it keeps what students type: open it in a private window first and keep it self-contained   |
| Copilot | Pages: **+** > **More** > **Draft page or code**, describe it with the word "app", **Send**, then the **Preview** toggle | No public link is documented; Cowork apps are shared only inside your organisation                  | For a public page, use GitHub Pages                                                                                                              |

Checked on 9 December 2026. Menus, plans and age terms change: check before each session.

> **A class tool is not a study helper.** A quiz with no AI inside and no login suits any age, within your access mode. A helper students chat with is different: under 13, no personal accounts and families' consent first; on school accounts, a Gemini Notebook or Guided Learning assignment in Classroom (you can read the transcripts) or Study and Learn in Teams (13+, you can't), once the admin has turned student access on.

## Publishing on GitHub Pages: three steps, then the AI

For a tool you want to keep and reuse every year. Students open the page with no account and no login.

1. **An account:** github.com/signup, yours and not the students'. Then your profile picture > **Settings** > **Password and authentication** > **Enable two-factor authentication**, and keep the recovery codes somewhere safe.
2. **A repository:** **+** (top right) > **New repository** > a name > visibility public > **Add README** on > **Create repository**.
3. **Pages:** in the repository, **Settings** > **Pages** > under **Source**, **Deploy from a branch** > `main` > `/ (root)` > **Save**. After up to 10 minutes, **Visit site**: https://your-name.github.io/your-repository.

Then a coding agent writes the files from plain requests, and you press **Merge**. All of them are paid: Codex (Plus and up), Claude Code on the web (Pro and up), Google Antigravity's Remote Agents (Google AI Pro or Ultra: you approve the commit in **Review**), Grok Build (formerly Cursor) cloud agents (Premium and up: each run opens a pull request) and GitHub's Copilot cloud agent (Copilot Pro: assign an issue to **Copilot**). Google's Jules closes on 31 December 2026: don't start there.

```prompt
In this repository, make the quiz game below as a single index.html, with plain HTML, CSS and JavaScript and no build step, so it works on GitHub Pages. It is for 13-year-olds: one question at a time, four big buttons, the reason after each answer. No names, no login, no form, nothing saved. Open it as a pull request and tell me in plain words what you changed.

[paste your questions]
```

Read what changed, play every question, then merge. For most teachers the share link from the table above is enough; GitHub Pages is for the tool you will use again next year.

## What never goes in a class app

- **Names, photos or marks.** A public page is public, and so is a public repository. A Pages site is always public, whatever the repository's setting.
- **Logins or saved scores.** Collecting answers makes it personal data. Keep the tally on the board, or use the quiz in your school's own platform.
- **Anything not for the wall.** If you wouldn't pin it up in the classroom, don't publish it.

© 2026 Pedro Vicente · training.pedrovicente.pt

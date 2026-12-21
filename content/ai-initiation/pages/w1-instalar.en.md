Where to download each app, how to install the terminal agents and where the privacy setting is. Always check the official page before you install.

## Desktop apps

| Tool                  | Where to download                                                                                                                                      | Systems                                        |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------- |
| **ChatGPT**           | [chatgpt.com/download](https://chatgpt.com/download)                                                                                                   | macOS, Windows (includes Work and Codex)       |
| **Claude**            | [claude.com/download](https://claude.com/download)                                                                                                     | macOS, Windows; Linux in beta                  |
| **Gemini**            | [gemini.google/desktop](https://gemini.google/desktop/)                                                                                                | Windows 10 or later, macOS 15 on Apple Silicon |
| **Grok**              | [grok.com/product/download](https://grok.com/product/download) (Grok Build and Grok Bot; no chat app as of December 2026: use grok.com in the browser) | macOS, Windows, Linux                          |
| **Microsoft Copilot** | Included in Windows and Microsoft 365; sign in with your work account                                                                                  | Windows, web, phone                            |
| **GitHub Copilot**    | GitHub Copilot app, from [GitHub's documentation](https://docs.github.com/en/copilot/concepts/copilot-surfaces/github-copilot-app)                     | macOS, Windows, Linux                          |

## Terminal agents

For the first try, open a terminal in a test folder, not in the client's project.

**Codex CLI** (sign in with your ChatGPT account)

```bash
curl -fsSL https://chatgpt.com/codex/install.sh | sh
codex
```

**Claude Code** (needs a paid plan: Pro, Max, Team, Enterprise or Console)

```bash
# macOS, Linux, WSL
curl -fsSL https://claude.ai/install.sh | bash
# Windows PowerShell
irm https://claude.ai/install.ps1 | iex
# then, in the project folder
claude
```

**Antigravity CLI**, from Google: follow the [install page](https://antigravity.google/docs/getting-started), then type `agy`. Since June 2026 it replaces Gemini CLI for personal accounts; Gemini CLI carries on for enterprise licences and API keys.

**Grok Build** (limited on the Free plan, included in every paid plan)

```bash
# macOS, Linux
curl -fsSL https://x.ai/cli/unified/install.sh | bash
# Windows PowerShell
irm https://x.ai/cli/unified/install.ps1 | iex
# then, in the project folder
grok
```

**GitHub Copilot CLI** (needs a Copilot licence)

```bash
npm install -g @github/copilot
# or: brew install --cask copilot-cli  ·  winget install GitHub.Copilot
copilot
```

## Privacy: where the setting is

| Tool                  | Personal account                                                                                                        | Work account                                               |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| **ChatGPT**           | Settings, Data controls: "Improve the model for everyone" (on by default on Free, Go, Plus and Pro)                     | Business and Enterprise: no training by default            |
| **Claude**            | Settings, Privacy: "Help improve our AI models"                                                                         | Team and Enterprise: no training by default                |
| **Gemini**            | Gemini Apps Activity; some chats may be reviewed by people                                                              | Workspace: no training without permission, no human review |
| **Grok**              | Settings, Data Controls: "Improve the model" (used for training unless you untick it; Grok on X has a separate setting) | Business and Enterprise: no training on your data          |
| **Microsoft Copilot** | Personal Microsoft account: consumer terms                                                                              | Entra account: green shield, enterprise data protection    |

Temporary, incognito or private chats (ChatGPT, Claude, Gemini, Grok's Private Chat) are not used for training. Even so, don't paste client data there.

© 2026 Pedro Vicente · training.pedrovicente.pt

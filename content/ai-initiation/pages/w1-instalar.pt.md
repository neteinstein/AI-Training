Onde descarregar cada app, como instalar os agentes de terminal e onde fica a definição de privacidade. Confirme sempre na página oficial antes de instalar.

## Apps de computador

| Ferramenta            | Onde descarregar                                                                                                                                           | Sistemas                                               |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| **ChatGPT**           | [chatgpt.com/download](https://chatgpt.com/download)                                                                                                       | macOS, Windows (inclui Work e Codex)                   |
| **Claude**            | [claude.com/download](https://claude.com/download)                                                                                                         | macOS, Windows; Linux em beta                          |
| **Gemini**            | [gemini.google/desktop](https://gemini.google/desktop/)                                                                                                    | Windows 10 ou mais recente, macOS 15 com Apple Silicon |
| **Grok**              | [grok.com/product/download](https://grok.com/product/download) (Grok Build e Grok Bot; sem app de conversa em dezembro de 2026: use o grok.com no browser) | macOS, Windows, Linux                                  |
| **Microsoft Copilot** | Incluída no Windows e no Microsoft 365; entre com a conta de trabalho                                                                                      | Windows, web, telemóvel                                |
| **GitHub Copilot**    | App GitHub Copilot, a partir da [documentação do GitHub](https://docs.github.com/en/copilot/concepts/copilot-surfaces/github-copilot-app)                  | macOS, Windows, Linux                                  |

## Agentes de terminal

Abra um terminal numa pasta de teste, não no projeto do cliente, para a primeira experiência.

**Codex CLI** (entra com a conta ChatGPT)

```bash
curl -fsSL https://chatgpt.com/codex/install.sh | sh
codex
```

**Claude Code** (precisa de um plano pago: Pro, Max, Team, Enterprise ou Console)

```bash
# macOS, Linux, WSL
curl -fsSL https://claude.ai/install.sh | bash
# Windows PowerShell
irm https://claude.ai/install.ps1 | iex
# depois, na pasta do projeto
claude
```

**Antigravity CLI**, da Google: siga a [página de instalação](https://antigravity.google/docs/getting-started) e depois escreva `agy`. Desde junho de 2026 substitui o Gemini CLI para contas pessoais; o Gemini CLI continua para licenças empresariais e chaves de API.

**Grok Build** (limitado no plano Free, incluído em todos os planos pagos)

```bash
# macOS, Linux
curl -fsSL https://x.ai/cli/unified/install.sh | bash
# Windows PowerShell
irm https://x.ai/cli/unified/install.ps1 | iex
# depois, na pasta do projeto
grok
```

**GitHub Copilot CLI** (precisa de uma licença Copilot)

```bash
npm install -g @github/copilot
# ou: brew install --cask copilot-cli  ·  winget install GitHub.Copilot
copilot
```

## Privacidade: onde está a definição

| Ferramenta            | Conta pessoal                                                                                                                          | Conta de trabalho                                         |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| **ChatGPT**           | Definições, Controlos de dados: "Improve the model for everyone" (ligado por omissão nos planos Free, Go, Plus e Pro)                  | Business e Enterprise: não treina por omissão             |
| **Claude**            | Definições, Privacidade: "Help improve our AI models"                                                                                  | Team e Enterprise: não treina por omissão                 |
| **Gemini**            | Atividade das Apps Gemini; parte das conversas pode ter revisão humana                                                                 | Workspace: não treina sem autorização, sem revisão humana |
| **Grok**              | Definições, Controlos de dados: "Improve the model" (serve para treino a menos que o desmarque; o Grok no X tem uma definição à parte) | Business e Enterprise: não treina com os seus dados       |
| **Microsoft Copilot** | Conta Microsoft pessoal: termos de consumidor                                                                                          | Conta Entra: escudo verde, proteção de dados empresariais |

As conversas temporárias, anónimas ou privadas (ChatGPT, Claude, Gemini, Private Chat do Grok) não servem para treino. Mesmo assim, não cole lá dados de clientes.

© 2026 Pedro Vicente · training.pedrovicente.pt

Onde descarregar cada app, como instalar os agentes de terminal e onde fica a definição de privacidade. Confirme sempre na página oficial antes de instalar.

## Apps de computador

| Ferramenta            | Onde descarregar                                                                                                                          | Sistemas                                               |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| **Claude**            | [claude.com/download](https://claude.com/download)                                                                                        | macOS, Windows; Linux em beta                          |
| **ChatGPT**           | [chatgpt.com/download](https://chatgpt.com/download)                                                                                      | macOS, Windows (inclui Work e Codex)                   |
| **Gemini**            | [gemini.google/desktop](https://gemini.google/desktop/)                                                                                   | Windows 10 ou mais recente, macOS 15 com Apple Silicon |
| **Microsoft Copilot** | Incluída no Windows e no Microsoft 365; entre com a conta de trabalho                                                                     | Windows, web, telemóvel                                |
| **GitHub Copilot**    | App GitHub Copilot, a partir da [documentação do GitHub](https://docs.github.com/en/copilot/concepts/copilot-surfaces/github-copilot-app) | macOS, Windows, Linux                                  |

## Agentes de terminal

Abra um terminal numa pasta de teste, não no projeto do cliente, para a primeira experiência.

**Claude Code** (precisa de um plano pago: Pro, Max, Team, Enterprise ou Console)

```bash
# macOS, Linux, WSL
curl -fsSL https://claude.ai/install.sh | bash
# Windows PowerShell
irm https://claude.ai/install.ps1 | iex
# depois, na pasta do projeto
claude
```

**Codex CLI** (entra com a conta ChatGPT)

```bash
curl -fsSL https://chatgpt.com/codex/install.sh | sh
codex
```

**GitHub Copilot CLI** (precisa de uma licença Copilot)

```bash
npm install -g @github/copilot
# ou: brew install --cask copilot-cli  ·  winget install GitHub.Copilot
copilot
```

**Antigravity CLI**, da Google: siga a [página de instalação](https://antigravity.google/docs/getting-started) e depois escreva `agy`. Desde junho de 2026 substitui o Gemini CLI para contas pessoais; o Gemini CLI continua para licenças empresariais e chaves de API.

## Privacidade: onde está a definição

| Ferramenta            | Conta pessoal                                                                                                         | Conta de trabalho                                         |
| --------------------- | --------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| **Claude**            | Definições, Privacidade: "Help improve our AI models"                                                                 | Team e Enterprise: não treina por omissão                 |
| **ChatGPT**           | Definições, Controlos de dados: "Improve the model for everyone" (ligado por omissão nos planos Free, Go, Plus e Pro) | Business e Enterprise: não treina por omissão             |
| **Gemini**            | Atividade das Apps Gemini; parte das conversas pode ter revisão humana                                                | Workspace: não treina sem autorização, sem revisão humana |
| **Microsoft Copilot** | Conta Microsoft pessoal: termos de consumidor                                                                         | Conta Entra: escudo verde, proteção de dados empresariais |

As conversas temporárias ou anónimas (Claude, ChatGPT, Gemini) não servem para treino. Mesmo assim, não cole lá dados de clientes.

© 2026 Pedro Vicente · training.pedrovicente.pt

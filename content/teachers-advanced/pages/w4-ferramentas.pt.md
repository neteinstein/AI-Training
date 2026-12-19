Criar uma ferramenta para a turma a partir de um só pedido (prompt), partilhá-la de forma que os alunos a consigam abrir e deixar de fora tudo o que é pessoal.

> **Antes de construir.** Para um quiz, uma sondagem, uma nuvem de palavras ou um mural, uma ferramenta gratuita já pronta pode chegar: Kahoot!, Wayground, Wooclap, Mentimeter, Slido ou Padlet. Veja o «Apêndice · Apresentar e pôr a turma a participar», no Guia do curso. Construa uma miniaplicação quando quiser algo que nenhuma delas faz, ou quando as respostas não devem ficar guardadas numa empresa nem depender da idade mínima de uma ferramenta.

## Um pedido, depois alterar a pedir

Parta do banco de perguntas da semana 2, ou de dez perguntas sobre uma aula. Este é o pedido de partida da Ficha 5:

```prompt
Faz um jogo de perguntas numa só página para alunos de 13 anos, com as perguntas abaixo. Uma pergunta de cada vez, quatro botões grandes, a razão depois de cada resposta e a pontuação no fim. Sem nomes, sem início de sessão, nada guardado. Textos em português de Portugal.

[cole aqui as suas perguntas]
```

Depois experimente: jogue cada pergunta uma vez e procure uma resposta errada marcada como certa. Altere-o a pedir, uma coisa de cada vez: «Botões maiores.» «Baralha as perguntas.» «Mostra a razão depois de cada resposta.» Mude a primeira linha e o mesmo pedido faz cartões de estudo, um friso cronológico ou um jogo de pares de vocabulário.

## Miniaplicações nas cinco ferramentas

| Ferramenta | Criar                                                                                                                       | Partilhar                                                                                                                     | Os alunos conseguem abrir?                                                                                                                                         |
| ---------- | --------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| ChatGPT    | Peça o jogo como uma página HTML e use **Preview** no bloco de código                                                       | Não há ligação de partilha documentada para pré-visualizações; os Sites públicos não estavam disponíveis no EEE no lançamento | Copie a página e use o GitHub Pages ou a plataforma da escola                                                                                                      |
| Claude     | Artifacts, em todos os planos: confirme **Settings > Capabilities** > **Create and edit files** e peça em qualquer conversa | **Share** > **Who has access** > **Anyone with the link** (a partir do Pro)                                                   | Um questionário autónomo abre sem conta. O que dentro dele pergunte ao Claude exige uma conta de cada utilizador, e o Claude é só para maiores de 18               |
| Gemini     | Canvas: **Add Files** > **Canvas** e descreva-o                                                                             | **Share & export** > **Share** > **Copy link**                                                                                | Não está documentado se abre sem sessão iniciada: abra-o primeiro numa janela privada. Se a aplicação guardar dados, quem tiver a ligação pode vê-los e alterá-los |
| Grok       | Modo Build, em todos os planos: **Build** no seletor de modo, depois descreva-a                                             | **Publish app** > acesso: só você, quem tiver a ligação, ou toda a internet (um endereço grok.me)                             | Não está documentado se abre sem sessão iniciada, nem onde guarda o que os alunos escrevem: abra-a primeiro numa janela privada e mantenha-a autónoma              |
| Copilot    | Pages: **+** > **More** > **Draft page or code**, descreva-o com a palavra «app», **Send** e depois o botão **Preview**     | Não há ligação pública documentada; as aplicações do Cowork só se partilham dentro da organização                             | Para uma página pública, use o GitHub Pages                                                                                                                        |

Verificado a 9 de dezembro de 2026. Menus, planos e idades mínimas mudam: confirme antes de cada sessão.

> **Uma ferramenta para a turma não é um assistente de estudo.** Um questionário sem IA lá dentro e sem início de sessão serve para qualquer idade, dentro do seu modo de acesso. Um assistente com quem os alunos conversam é diferente: antes dos 13 anos, nada de contas pessoais e, primeiro, o consentimento dos encarregados de educação; nas contas da escola, um trabalho com Gemini Notebook ou Guided Learning no Classroom (pode ler as conversas) ou o Study and Learn no Teams (13+, não pode), depois de o administrador ativar o acesso dos alunos.

## Publicar no GitHub Pages: três passos e depois a IA

Para uma ferramenta que quer guardar e voltar a usar todos os anos. Os alunos abrem a página sem conta e sem início de sessão.

1. **Uma conta:** github.com/signup, sua e não dos alunos. Depois, a sua fotografia de perfil > **Settings** > **Password and authentication** > **Enable two-factor authentication**, e guarde os códigos de recuperação num sítio seguro.
2. **Um repositório:** **+** (canto superior direito) > **New repository** > um nome > visibilidade pública > **Add README** ativo > **Create repository**.
3. **Pages:** no repositório, **Settings** > **Pages** > em **Source**, **Deploy from a branch** > `main` > `/ (root)` > **Save**. Ao fim de até 10 minutos, **Visit site**: https://o-seu-nome.github.io/o-seu-repositorio.

Depois, um agente de programação escreve os ficheiros a partir de pedidos simples, e é o professor que carrega em **Merge**. São todos pagos: Codex (a partir do Plus), Claude Code on the web (a partir do Pro), os Remote Agents do Google Antigravity (Google AI Pro ou Ultra: aprove o commit em **Review**), os agentes na nuvem do Grok Build (antigo Cursor; a partir do Premium: cada execução abre um pull request) e o Copilot cloud agent do GitHub (Copilot Pro: atribua um issue ao **Copilot**). O Jules da Google fecha a 31 de dezembro de 2026: não comece por aí.

```prompt
Neste repositório, faz o jogo de perguntas abaixo num único index.html, só com HTML, CSS e JavaScript simples e sem passo de compilação, para funcionar no GitHub Pages. É para alunos de 13 anos: uma pergunta de cada vez, quatro botões grandes, a razão depois de cada resposta. Sem nomes, sem início de sessão, sem formulário, nada guardado. Texto em português de Portugal. Abre-o como pull request e explica-me em palavras simples o que mudaste.

[as suas perguntas]
```

Leia o que mudou, jogue todas as perguntas e só depois faça o merge. Para a maioria dos professores, a ligação de partilha da tabela acima chega; o GitHub Pages é para a ferramenta que vai voltar a usar no próximo ano.

## O que nunca entra numa aplicação para a turma

- **Nomes, fotografias ou notas.** Uma página pública é pública, tal como um repositório público. Um site do Pages é sempre público, seja qual for a definição do repositório.
- **Inícios de sessão ou pontuações guardadas.** Recolher respostas transforma-as em dados pessoais. Faça a contagem no quadro, ou use o questionário na plataforma da escola.
- **Nada que não pudesse estar afixado na sala.** Se não o afixasse na parede da sala de aula, não o publique.

© 2026 Pedro Vicente · training.pedrovicente.pt

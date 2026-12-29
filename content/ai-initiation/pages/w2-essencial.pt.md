Esta semana retoma a segunda parte da sessão: as palavras que explicam o comportamento das ferramentas, e o método para pedir bem. Leva cerca de 20 minutos, mais a experiência.

## Três ideias para guardar

1. **Prevê, não consulta.** Um modelo de linguagem escreve o pedaço seguinte mais provável. Redige bem e, pela mesma razão, inventa com confiança. Verificar é sempre consigo.
2. **Tudo se mede em tokens.** Cerca de 4 caracteres por token em inglês; o português gasta normalmente mais. Preços, limites e o tamanho da janela de contexto contam-se em tokens, e a resposta custa mais do que o pedido.
3. **A janela de contexto é a memória de trabalho.** Instruções, conversa, ficheiros, resultados de ferramentas e a própria resposta ocupam espaço. Mais contexto não é melhor: com conversas longas, a qualidade desce antes de chegar ao limite.

## O pedido em cinco partes

| Parte           | A pergunta                                 | Exemplo                                                            |
| --------------- | ------------------------------------------ | ------------------------------------------------------------------ |
| **Objetivo**    | O que quero e para quê?                    | "E-mail ao diretor a avisar do novo prazo."                        |
| **Contexto**    | Quem lê, o que já se sabe, que restrições? | "Cliente formal, já houve um atraso este ano."                     |
| **Fontes**      | Que material usar, e só esse?              | "Usa só as notas abaixo."                                          |
| **Formato**     | Tamanho, estrutura, tom, um exemplo?       | "Até 150 palavras, tom calmo."                                     |
| **Verificação** | Como sei que está certo? E se faltar algo? | "Se faltar um dado, pergunta. No fim, lista o que devo confirmar." |

Não precisa das cinco partes em todos os pedidos. A Microsoft diz que só o objetivo é obrigatório; a Google diz que não precisa das quatro partes do seu método. Quanto mais importante a tarefa, mais partes.

## Diga isto, não aquilo

Os modelos tendem a concordar com quem pergunta (bajulação). A forma como pergunta muda a resposta.

| Em vez de…                           | Peça…                                                                                      | Porquê                                    |
| ------------------------------------ | ------------------------------------------------------------------------------------------ | ----------------------------------------- |
| "O meu plano é boa ideia?"           | "Onde pode este plano falhar? Dá-me os três pontos mais fracos."                           | Uma pergunta que puxa o sim recebe um sim |
| "Porque é que a opção A é a melhor?" | "Compara A e B com estes três critérios e recomenda uma."                                  | Defende o que já pressupõe                |
| "Melhora este texto."                | "Escreve uma segunda versão para o diretor: mais curta, com a decisão primeiro."           | Um pedido vago dá mudanças pequenas       |
| "Resume isto."                       | "Lista as decisões e as ações, com responsável e data. Mantém todos os números."           | Diga que resumo quer                      |
| "Não uses jargão."                   | "Usa palavras do dia a dia, como falarias com um cliente."                                 | Diga o que fazer, não o que evitar        |
| "O que achas do meu relatório?"      | "Um colega escreveu este relatório. O que apontaria a chefia dele como fraco ou em falta?" | É mais brando com o que julga ser seu     |

## Fale e mostre

- **Dite.** No telemóvel, falar é cerca de três vezes mais rápido do que escrever (Stanford, 2016). Use o microfone da caixa de mensagem (o Dictate do ChatGPT, o Claude, a app Gemini, o Grok, o Microsoft 365 Copilot Chat) ou o do sistema: tecla Windows + H, ou o Ditado nas definições de teclado do Mac. Diga tudo o que sabe e leia o texto antes de enviar.
- **Espere pelo "avança".** Num ditado longo, comece por "Não respondas até eu dizer avança", junte o que se lembrar e diga "avança".
- **Mostre.** Uma fotografia de notas à mão ou uma captura de ecrã de uma tabela, em vez de copiar à mão: peça que extraia o texto e depois que o transforme em ações. Confira o texto extraído com a fotografia.

## A experiência desta semana

Quarenta minutos, sem dados de trabalho reais.

1. Abra o [tokenizer da OpenAI](https://platform.openai.com/tokenizer) e cole o mesmo parágrafo em português e em inglês. Anote quantos tokens tem cada um.
2. Escolha cinco pedidos que fez nas últimas semanas e reescreva-os com as cinco partes.
3. Corra a versão antiga e a nova, cada uma numa conversa nova, e compare.
4. Guarde o melhor pedido num ficheiro ou nas instruções de um projeto, para reutilizar.
5. Dite um dos pedidos novos em vez de o escrever, e transforme uma pergunta sua que puxa o sim numa pergunta neutra.

```prompt
Antes de responderes, faz-me até cinco perguntas sobre o que te falta saber para fazer bem esta tarefa. Espera pelas minhas respostas. Tarefa: [descreva a tarefa]
```

```prompt
Melhora este pedido para que um modelo de IA o perceba sem ambiguidade. Mantém o meu objetivo. Diz-me o que acrescentaste e porquê. Pedido: [cole o seu pedido]
```

> **Dica dos fornecedores.** Em textos longos, ponha o material primeiro e a pergunta no fim. A Anthropic e a Google recomendam-no; nos testes da Anthropic, a qualidade melhora até 30%.

> **Números.** Prevê palavras, por isso uma soma longa, uma percentagem ou uma data pode sair errada. Peça que "calcule com código e mostre o código" e depois confira o total com a fonte. O ChatGPT, o Claude e o Microsoft Copilot correm Python para isto (no Claude: Settings > Capabilities > Create and edit files); o Grok corre código em ficheiros carregados; a ajuda do Gemini não o diz, em dezembro de 2026.

© 2026 Pedro Vicente · training.pedrovicente.pt

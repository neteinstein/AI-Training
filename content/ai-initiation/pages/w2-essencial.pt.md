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

## A experiência desta semana

Trinta minutos, sem dados de trabalho reais.

1. Abra o [tokenizer da OpenAI](https://platform.openai.com/tokenizer) e cole o mesmo parágrafo em português e em inglês. Anote quantos tokens tem cada um.
2. Escolha cinco pedidos que fez nas últimas semanas e reescreva-os com as cinco partes.
3. Corra a versão antiga e a nova, cada uma numa conversa nova, e compare.
4. Guarde o melhor pedido num ficheiro ou nas instruções de um projeto, para reutilizar.

```prompt
Antes de responderes, faz-me até cinco perguntas sobre o que te falta saber para fazer bem esta tarefa. Espera pelas minhas respostas. Tarefa: [descreva a tarefa]
```

```prompt
Melhora este pedido para que um modelo de IA o perceba sem ambiguidade. Mantém o meu objetivo. Diz-me o que acrescentaste e porquê. Pedido: [cole o seu pedido]
```

> **Dica dos fornecedores.** Em textos longos, ponha o material primeiro e a pergunta no fim. A Anthropic e a Google recomendam-no; nos testes da Anthropic, a qualidade melhora até 30%.

© 2026 Pedro Vicente · training.pedrovicente.pt

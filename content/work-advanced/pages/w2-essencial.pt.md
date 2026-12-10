Esta semana retoma o segundo bloco da sessão: os agentes que fazem o trabalho e a ficha da receita, que deixa o controlo do seu lado. Leva cerca de 20 minutos, mais a experiência.

## Três ideias para guardar

1. **Escreva a ficha da receita antes de escolher a ferramenta.** Acionar, Recolher, Processar, Verificar, Agir, Avisar. A ficha descreve a tarefa, não os botões, por isso a mesma ficha serve no ChatGPT, no Claude, no Gemini, no Grok e no Copilot.
2. **Um agente é tão seguro como a ferramenta mais perigosa que lhe der.** Se só pode ler e redigir rascunhos, o pior que pode acontecer é um mau rascunho. As quatro ações ficam consigo: enviar, pagar, apagar, publicar. Peça a versão segura de cada uma: um rascunho, uma lista ou um carrinho, arquivar ou etiquetar, uma pré-visualização.
3. **Acompanhe a primeira execução e depois guarde o que funcionou.** Execute a tarefa uma vez, seguindo cada passo. Quando funcionar, guarde-a como instruções de projeto ou como competência (skill): é esse o seu fluxo de trabalho. Depois, um segundo agente pode rever o resultado com outros olhos.

## A ficha da receita

| Passo     | A pergunta                                                               | Exemplo: os emails da escola no calendário da família     |
| --------- | ------------------------------------------------------------------------ | --------------------------------------------------------- |
| Acionar   | Quando começa: a uma hora marcada, quando algo acontece ou a seu pedido? | Todos os domingos às 18:00                                |
| Recolher  | Que fontes, só em leitura?                                               | Os emails da escola dos últimos 7 dias                    |
| Processar | O que faz a IA com elas?                                                 | Encontra datas, prazos e coisas para pagar ou assinar     |
| Verificar | O que tem de confirmar e assinalar?                                      | Assinala o que não estiver claro; nunca adivinha uma data |
| Agir      | O que pode alterar e o que precisa de si?                                | Acrescenta eventos ao calendário para eu aceitar          |
| Avisar    | Onde fica o resultado e quem é avisado?                                  | Um resumo de cinco linhas na minha caixa de correio       |

## A experiência desta semana

Cerca de 40 minutos. A página 2 mostra onde está o agente na sua ferramenta.

1. Preencha os seis passos para a sua tarefa candidata (a Ficha 2 da sessão). Faça um círculo à volta de qualquer passo que envie, pague, apague ou publique e escreva ao lado a versão segura.
2. Ponha a sua ficha no primeiro pedido (prompt) abaixo e execute-o uma vez no agente da sua ferramenta, enquanto acompanha. Pare-o se ele tentar usar alguma coisa que não está na ficha.
3. Compare o resultado com o que já sabe. Se alguma coisa estiver errada, corrija o pedido, não o resultado.
4. Abra uma conversa nova e peça uma revisão com o segundo pedido.
5. Quando funcionar, use o terceiro pedido e guarde a resposta como instruções de projeto ou como competência.
6. Opcional: experimente um agente de navegador num formulário de teste público e faça-o parar antes de submeter (página 2).

```prompt
Faz esta tarefa uma vez, agora, enquanto eu acompanho. Antes de qualquer passo que não esteja nesta ficha, para e pergunta-me.
Acionar: começo eu, agora.
Recolher: [as fontes], só em leitura.
Processar: [o que fazer com elas].
Verificar: [o que confirmar]. Assinala o que não estiver claro e nunca adivinhes.
Agir: podes [criar um rascunho / fazer uma folha de cálculo nova]. Nunca envies, pagues, apagues nem publiques nada.
Avisar: mostra-me aqui o resultado, em português de Portugal, e depois lista todas as fontes que usaste e todos os passos que deste.
```

```prompt
És um revisor cuidadoso. Abaixo estão uma ficha da receita e o resultado que outra IA produziu a partir dela. Não refaças a tarefa. Confere o resultado com o passo Verificar da ficha, linha a linha: o que falta, o que parece inventado e o que não bate certo com as fontes. Depois lista os passos em que a outra IA foi além da ficha. Responde em português de Portugal. Ficha da receita: [colar]. Resultado: [colar].
```

```prompt
Funcionou. Escreve a tarefa que acabámos de fazer como instruções que eu possa reutilizar no próximo mês: os passos por ordem, as verificações, o formato do resultado e esta linha: «Nunca envies, pagues, apagues nem publiques nada; prepara tudo para eu confirmar.» Usa palavras simples, em português de Portugal, e não mais de 15 linhas.
```

## Vários agentes ao mesmo tempo

Três padrões cobrem quase tudo. **Dividir:** um agente por fornecedor, ao mesmo tempo, e depois um resumo. **Verificar:** um segundo agente revê o resultado do primeiro com base no seu passo Verificar. **Passar o testemunho:** o resultado de um agente é o ponto de partida do seguinte, por exemplo pesquisar, depois redigir, depois rever.

> **Comece com dois.** Cada agente a mais é mais um resultado para ler. Um que trabalha e outro que revê chegam para este mês.

© 2026 Pedro Vicente · training.pedrovicente.pt

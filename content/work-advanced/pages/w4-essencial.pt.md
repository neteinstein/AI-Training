Esta semana retoma o quarto bloco da sessão: a verificação dos pagamentos da Dra. Marta, do princípio ao fim, e como adaptá-la a um caso seu. Leva cerca de 20 minutos, mais a experiência.

## Três ideias para guardar

1. **Os dados e a conta antes de qualquer ferramenta.** Peça o mínimo (datas, quantidades e valores, sem nomes de doentes), use uma conta aprovada para estes dados, ligue o email só em leitura e deixe a IA escrever apenas rascunhos.
2. **Construa-a em quatro passos, por esta ordem.** Ligar, Instruir, Executar e conferir, Agendar. Nunca agende algo que não tenha executado à mão num mês cuja resposta já conhece.
3. **Assinale, não corrija.** Um estado para cada linha, totais que consegue ligar à nota de pagamento e um rascunho só com as diferenças. Uma verificação honesta também assinala os pagamentos a mais.

## A verificação dos pagamentos, do princípio ao fim

| Passo     | A ficha da receita da Dra. Marta                                                                         |
| --------- | -------------------------------------------------------------------------------------------------------- |
| Acionar   | Todos os meses, quando a nota já chegou (por volta do dia 6)                                             |
| Recolher  | A nota de pagamento da clínica (PDF) e a folha «Dias trabalhados»                                        |
| Processar | Lista cada linha paga e compara-a com os dias que ela trabalhou na clínica                               |
| Verificar | Dias não pagos, valores unitários errados, número de consultas errado, duplicados; ignorar outros locais |
| Agir      | A tabela do mês numa folha ou num ficheiro novo; um rascunho de email para a faturação                   |
| Avisar    | Um resumo curto com a diferença líquida                                                                  |

```prompt
Verificas os meus pagamentos da clínica. De cada vez:
1. Período: o mês civil anterior.
2. Encontra a nota de pagamento desse mês enviada por faturacao@clinica-horizonte.example (PDF). Não uses nada de outros remetentes.
3. Da nota, lista cada linha paga: data, consultas, valor unitário, valor.
4. Da folha «Dias trabalhados», tira os meus dias na Clínica Horizonte nesse mês. Ignora outros locais.
5. Compara dia a dia. Estado: OK, Não pago, Valor unitário errado, N.º de consultas errado, Pago duas vezes, Pago sem ter trabalhado.
6. Mostra a tabela e os totais: esperado, pago, diferença.
7. Se algo for diferente, faz um rascunho de email para a faturação só com essas linhas, em português de Portugal. Nunca o envies.
8. Se a nota faltar ou não se conseguir ler, diz isso e para. Nunca adivinhes.
9. Nunca envies, pagues ou apagues nada.
```

Dois limites, sem rodeios, a 9 de dezembro de 2026. Ler anexos PDF diretamente do Gmail só está documentado para o Claude, no Pro e superiores (o Grok lê os anexos do Gmail, mas não refere os PDF: teste-o); nas outras ferramentas, guarde os PDF numa pasta do Drive ou do OneDrive, ou carregue-os. E só o Copilot Cowork, no trabalho, documenta a edição de uma folha de cálculo já existente; nas outras ferramentas, peça uma tabela nova todos os meses.

> **«Nunca enviar» também é uma definição.** No ChatGPT, ponha o Gmail em **Always ask** ou **Allow read-only tools**. No Claude, ponha as ferramentas de envio em **Blocked**. O Gemini mostra um botão **Send** ao lado de um rascunho na conversa: não carregue nele. O Grok não documenta nenhuma definição por ferramenta em dezembro de 2026, embora a ligação ao Gmail comece só com leitura: peça rascunhos e mantenha a linha «Nunca o envies». O Copilot não tem nenhuma definição que retire o envio, por isso aí tudo depende das aprovações e da linha «Nunca o envies».

## Adapte-a ao seu caso

| O seu caso                                                                  | Recolher                                                                | Verificar                                                                                                           | Agir                                                              |
| --------------------------------------------------------------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| As faturas de um trabalhador independente comparadas com o extrato bancário | A lista de faturas e o extrato bancário exportado                       | Paga; provavelmente paga (sem referência, mesmo cliente e mesmo valor); paga em parte; em atraso; ainda não vencida | Um rascunho de lembrete para cada fatura em atraso, nunca enviado |
| As horas comparadas com o recibo de vencimento                              | As suas horas (calendário ou folha de cálculo) e o recibo de vencimento | Horas, valor por hora, horas extraordinárias, qualquer desconto que não consiga explicar                            | Uma lista de perguntas para quem processa os salários             |

```prompt
Aqui estão umas instruções que comparam a nota de pagamento de uma clínica com os dias que trabalhei: [colar]. Reescreve-as para o meu caso: [por exemplo, as minhas faturas comparadas com o meu extrato bancário]. Mantém a mesma forma: um período, fontes identificadas, um estado para cada linha, totais, um rascunho só com as diferenças e as linhas «Nunca o envies» e «Se faltarem dados, diz-mo e não continues». Se alguma coisa não estiver clara, faz-me primeiro até três perguntas. Escreve em português de Portugal.
```

> **Os extratos bancários e os recibos de vencimento são dados financeiros.** Use-os só numa conta aprovada e retire aquilo de que a verificação não precisa, como os números de conta e de contribuinte.

## A experiência desta semana

1. Se ainda não o fez, faça a verificação com os ficheiros de novembro do kit de treino. Deve encontrar 12 de novembro pago duas vezes (+600 €) e 19 de novembro pago com duas consultas a menos (−80 €): no total, 520 € pagos a mais, com o turno no hospital a 21 de novembro ignorado.
2. Adapte as instruções a um caso seu com o pedido (prompt) acima.
3. Execute-as à mão num mês passado cuja resposta já conhece e compare.
4. Agende-as todos os meses, ou com a alternativa semanal da semana 3, e acompanhe a primeira execução.
5. Construa uma miniaplicação e decida se fica privada ou se passa a pública (página 2).
6. Termine o mês com a revisão aos 30 dias (página 2).

© 2026 Pedro Vicente · training.pedrovicente.pt

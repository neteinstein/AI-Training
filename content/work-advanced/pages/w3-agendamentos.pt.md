As tarefas agendadas nas cinco ferramentas, os acionadores por evento onde existem e as plataformas de automação sem código, com os seus limites sem rodeios. Execute primeiro a tarefa à mão e só depois a agende.

## Tarefas agendadas nas cinco ferramentas

### ChatGPT

1. **Planos:** todos. O Free corre no máximo uma vez por dia, em janelas flexíveis; os planos pagos correm até de hora a hora, a horas exatas. Tarefas ativas: 3 no Free e no Go, 5 no Plus, 10 no Business, 15 no Pro e no Enterprise.
2. **Criar:** execute a tarefa uma vez numa conversa, afine-a e depois peça, na mesma conversa, que a agende. Ou barra lateral **Scheduled** > **New task**. Para usar plugins como o Gmail, crie-a no **Work**.
3. **Frequência:** até de hora a hora; mensal com os controlos de agendamento personalizado, por exemplo no dia 1 às 09:00.
4. **Acompanhar:** uma ação que envie ou altere dados externos pode precisar da sua aprovação, e a execução fica em pausa até a rever. Alertas: **Settings > Notifications** > **Push** ou **Email**.
5. **Acionador, Plus e superiores:** ligue o Gmail em **Settings > Plugins**, abra o **Work** e descreva o acontecimento e a ação, por exemplo «Quando chegar um email novo de faturacao@clinica-horizonte.example, faz-me um resumo». Confira o Trigger, a Condition e o Prompt que ele propõe e depois faça a gestão em **Scheduled**. Uma tarefa não pode misturar um acontecimento e uma hora.

### Claude

1. **Planos:** Pro, Max, Ultra, Team e Enterprise.
2. **Criar:** em qualquer conversa, descreva a tarefa e com que frequência deve correr, confira o nome, o agendamento e as instruções que o Claude propõe e depois carregue em **Schedule**. Ou **Scheduled** na barra lateral > **New task** > **Set up manually**.
3. **Frequência:** de hora a hora, diária, semanal, nos dias úteis ou manual. Sem opção mensal a 9 de dezembro de 2026: use a alternativa da página 1.
4. **Onde corre:** na nuvem, com o computador desligado, usando os seus conectores. Se escolher uma pasta, precisa do computador ligado e fora do modo de suspensão, e da aplicação para computador aberta.
5. **Acompanhar:** **Run now** uma vez. A página **Scheduled** mostra as próximas execuções e as anteriores, e permite editar, pausar ou apagar. Uma ferramenta configurada como **Always ask** pode deixar uma execução à sua espera, ou fazer com que termine sem essa ferramenta.
6. **Acionadores:** não há acionadores por evento: use uma plataforma sem código.

### Gemini

1. **Planos:** Google AI Plus, Pro e Ultra; no trabalho, Business Standard e superiores. Até 10 ativos.
2. **Criar:** numa conversa normal, escreva o pedido (prompt) com quando e com que frequência, e envie-o. O Gemini responde com um resumo do agendamento.
3. **Frequência:** diária, semanal ou mensal. O resultado é preparado durante a hora anterior à entrega.
4. **Acompanhar:** barra lateral **Scheduled** (no telemóvel: **Menu > Scheduled**). Clique num agendamento para o editar; **More** > **Pause**, **Resume** ou **Delete**. As aplicações que usa têm de continuar ligadas, e um agendamento pode desligar-se sozinho após um período de inatividade.
5. **Acionadores:** nenhum nas conversas, em Portugal, a 9 de dezembro de 2026. No trabalho, pergunte se a sua organização usa o Google Workspace Studio, cujos fluxos podem começar com «When I get an email». Caso contrário, uma plataforma sem código.

### Grok

1. **Planos:** os agendamentos existem em todos os planos. Os acionadores por email foram anunciados como incluídos no SuperGrok, o plano pago anterior à The X Subscription: confirme que nível os tem agora.
2. **Criar:** **grok.com/automations**, a partir de um modelo ou do zero: descreva o trabalho em **Instructions**, acrescente conectores (escreva **@**) e competências, escolha quando corre e carregue em **Save**. Ou peça numa conversa, por exemplo «Todas as segundas-feiras às 08:00, vê o meu calendário e…», e o Grok configura-a.
3. **Frequência:** uma vez, diária, dias úteis, semanal, mensal ou anual, à hora que escolher no seu fuso horário. Um dia do mês também serve, por exemplo o dia 6.
4. **Acompanhar:** **Run now** para testar. Cada execução é uma conversa completa em **Runs**, que pode abrir e continuar. Os resultados chegam por email, por notificação na aplicação, pelas duas vias ou por nenhuma. Pode pausar, retomar, editar ou apagar qualquer automatização.
5. **Acionador:** um acionador por email dispara quando chega ao Gmail ou ao Outlook ligados um email que corresponde aos seus filtros (remetente, destinatário ou assunto), e o Grok recebe esse email como contexto.
6. **Grok Bot:** as suas rotinas (Premium e superiores) também correm por agendamento, incluindo de hora a hora e todos os meses, na nuvem, com o portátil fechado.

### Microsoft Copilot

1. **Conta de trabalho, Copilot Chat** (licença Microsoft 365 Copilot, separador Work IQ): passe o rato sobre um pedido > **Schedule this** > quando e com que frequência > **Save**. Faça a gestão a partir do ícone **Task**, no cabeçalho da barra lateral > **Scheduled** > **Run now**, **Edit Schedule**, **Pause** ou **Delete**. Até 10 ativas, 50 no total.
2. **Conta de trabalho, Cowork:** diga na mensagem quando deve correr, ou **Automations** > **Create**. Na primeira execução, escolha **Activate and run now**, para poder acompanhar e aprovar. Até 25 pedidos agendados.
3. **Acionador, conta de trabalho:** no Cowork, descreva-o («Quando receberes um email de…»), confira o cartão **Set up trigger?** e depois **Set up**. As ações que autorizou antecipadamente são executadas; as restantes esperam por si.
4. **Mensal:** não consta de nenhum dos dois, a 9 de dezembro de 2026: use a alternativa da página 1. Os antigos pedidos agendados da Power Platform deixam de funcionar a 31 de dezembro de 2026: recrie-os antes disso como tarefas agendadas.
5. **Conta pessoal:** o Cowork, em pré-visualização no Microsoft 365 Premium e Pro, agenda a partir de uma mensagem; faça a gestão em **My tasks** > **Scheduled**. Sem disponibilidade publicada para a UE a 9 de dezembro de 2026. Alternativa: um lembrete no calendário e um pedido guardado que cola na conversa.

## Plataformas sem código, para acionadores

O padrão é o mesmo nas quatro: um acionador, um passo de IA com as instruções da sua ficha da receita e depois uma ação segura (um rascunho, uma linha numa folha de cálculo, uma mensagem para si). Escolha a que a sua organização já tem.

|                | Para começar sem pagar                                     | Passo de IA                                                                    | Limite a ter em conta                                               |
| -------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------- |
| Zapier         | 100 tarefas por mês, Zaps de dois passos                   | AI by Zapier: só nos planos pagos                                              | Dados guardados nos EUA                                             |
| Make           | 1000 créditos por mês                                      | Make AI Agent (beta aberta), todos os planos                                   | Zona de dados na UE possível; parte da IA continua a correr nos EUA |
| n8n            | 14 dias de teste na nuvem, depois a partir de 20 € por mês | Nó AI Agent: precisa de um modelo de conversa (Chat Model) e de uma ferramenta | Mais técnico; dados na nuvem guardados em Frankfurt                 |
| Power Automate | Contas de trabalho ou escolares: só conectores padrão      | Run a prompt: licença Premium                                                  | «Describe it to design it» descontinuado a 30 de novembro de 2026   |

> **Pergunte antes de ligar.** No trabalho, confirme com a informática que plataforma a sua organização permite. Os dados de clientes ou de doentes só vão para onde a sua organização o permitir.

Verificado a 9 de dezembro de 2026. Menus e planos mudam: confirme antes de cada sessão.

© 2026 Pedro Vicente · training.pedrovicente.pt

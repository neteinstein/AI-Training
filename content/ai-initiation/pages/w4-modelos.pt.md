Três modelos para copiar e adaptar, e a revisão dos 30 dias.

## Modelo de AGENTS.md

```markdown
# AGENTS.md

## Projeto

[Uma ou duas linhas: o que é e com que tecnologias.]

## Comandos

- Instalar: [comando]
- Testes: [comando] (têm de passar antes de terminar)
- Lint e formatação: [comando]

## Convenções

- [Só o que não é óbvio a ler o código.]

## Nunca

- Fazer commit de segredos ou ficheiros .env.
- [O que já correu mal ou não pode acontecer.]

## Pull requests

- [Regras de título, tamanho e como descrever os testes.]
```

## Modelo de skill

Guarde em `.agents/skills/<nome>/SKILL.md` (Codex, Gemini CLI, Antigravity, GitHub Copilot). Pastas próprias de cada ferramenta: `.claude/skills/<nome>/SKILL.md` (Claude Code) e `.grok/skills/<nome>/SKILL.md` (Grok Build, que também lê `.claude/skills/`). O nome usa minúsculas e hífenes e é igual ao nome da pasta.

```markdown
---
name: relatorio-semanal
description: Escreve o relatório semanal do projeto a partir das notas e tarefas da semana. Usar quando o utilizador pede o relatório semanal ou o ponto de situação para o cliente.
---

# Relatório semanal

1. Lê as notas e a lista de tarefas que o utilizador der.
2. Escreve três secções: feito, a seguir, riscos e bloqueios.
3. Até 200 palavras, frases curtas, sem jargão técnico.
4. Não inventes datas nem números; se faltarem, pergunta.
5. No fim, lista o que o utilizador deve confirmar antes de enviar.
```

## Modelo de instruções de projeto (apps de conversa)

```prompt
Sou [função] na equipa do projeto [nome]. O cliente é [setor], prefere um tom [formal ou informal] e escreve em [língua].
Quando eu pedir textos para o cliente: frases curtas, sem jargão, e no fim uma lista do que devo confirmar.
Usa só os ficheiros deste projeto como fonte; se faltar informação, pergunta.
Nunca incluas nomes de pessoas, valores ou dados que eu não tenha dado.
```

## A revisão dos 30 dias

Responda por escrito, em dez minutos, e envie ao formador pelas mensagens da plataforma, se quiser.

1. Que ferramenta passei a usar todos os dias, e para quê?
2. Que tarefa me poupa mais tempo? Quanto, por semana?
3. Onde é que a IA errou, e como dei por isso?
4. O que está no meu AGENTS.md ou nas instruções do meu projeto?
5. Que skills uso, e qual partilhei com a equipa?
6. O que quero aprender a seguir?

© 2026 Pedro Vicente · training.pedrovicente.pt

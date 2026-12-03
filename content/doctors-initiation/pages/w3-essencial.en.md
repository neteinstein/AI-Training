This week returns to the third part of the session: looking closely at what AI produces, before it reaches the patient or the patient's record. It takes about 20 minutes, plus the try-out.

## The five checks

| Question   | What to look for                                                                                                                     |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| **True?**  | Does each fact match a current primary source? Do the references exist, and do they say what the answer claims?                      |
| **Whole?** | What is missing: contraindications, alternatives, who it does not apply to, what has changed since the model's cut-off date?         |
| **Fair?**  | Who has been left out? Does the answer assume a patient who is not yours, in age, sex, pregnancy, skin colour, language or literacy? |
| **Safe?**  | If this is wrong, who could be harmed? Did anything that identifies a patient go into the prompt?                                    |
| **Mine?**  | Can I explain and defend this decision without the tool? I am the one who signs it.                                                  |

## The two-source rule

An AI answer is not a source. Before you use it, confirm it in two independent sources, one of them primary: the summary of product characteristics (RCM, on INFARMED's Infomed), a DGS norm (the Directorate-General of Health's clinical norms), the specialist society's recommendation, the original paper.

Showing sources is not enough. In a study of seven models, between 50% and 90% of answers were not fully supported by the sources they cited (Wu et al., Nature Communications, 2025). Someone has to open them and read them.

## What the research showed

- **The machine's error pulls the doctor along with it.** In a trial with 44 physicians who had 20 hours of AI-literacy training, deliberately wrong suggestions in three of six cases brought diagnostic accuracy down to 73.3%, against 84.9% for those who got correct suggestions (Qazi et al., NEJM AI, 2026). That is why the routine starts with "Plan first".
- **AI-written notes get things wrong too.** In 12,999 sentences from consultation notes, 1.47% were hallucinated and 3.45% of the sentences from the consultation were left out (Asgari et al., npj Digital Medicine, 2025). The doctor reads every note before signing it off.

## A prompt to audit an answer

```prompt
List the factual claims in your previous answer, one per line. For each one, say what kind of primary source would confirm it. Do not invent references: if you are not sure that a reference exists, write "I don't know".
```

The list tells you what to check. It does not do the checking for you.

## This week's try-out

1. Keep three AI answers to questions with no patient data.
2. Run each one through the five checks.
3. Check at least one fact from each answer against a primary source and record the result.

| Answer | What I checked | Where | Result |
| ------ | -------------- | ----- | ------ |
| 1      |                |       |        |
| 2      |                |       |        |
| 3      |                |       |        |

> **Doses, interactions and contraindications** always need confirming in a current primary source. This course does not teach them, and neither does an AI tool.

© 2026 Pedro Vicente · training.pedrovicente.pt

This week returns to the second part of the session: the words that explain how the tools behave, and the method for asking well. It takes about 20 minutes, plus the try-out.

## Three ideas to keep

1. **It predicts, it does not look things up.** A language model writes the most likely next piece. It drafts well and, for the same reason, invents things confidently. Checking is always on you.
2. **Everything is measured in tokens.** About 4 characters per token in English; Portuguese usually takes more. Prices, limits and the size of the context window are counted in tokens, and output costs more than input.
3. **The context window is the working memory.** Instructions, chat, files, tool results and the answer itself all take space. More context is not better: in long chats, quality drops before you reach the limit.

## The five-part prompt

| Part        | The question                                             | Example                                                                 |
| ----------- | -------------------------------------------------------- | ----------------------------------------------------------------------- |
| **Goal**    | What do I want, and what for?                            | "Email to the director about the new date."                             |
| **Context** | Who reads it, what is known, what constraints?           | "Formal client, one delay already this year."                           |
| **Sources** | What material to use, and only that?                     | "Use only the notes below."                                             |
| **Format**  | Length, structure, tone, an example?                     | "Up to 150 words, calm tone."                                           |
| **Check**   | How do I know it is right? What if something is missing? | "If something is missing, ask. At the end, list what I should confirm." |

You don't need all five parts in every prompt. Microsoft says only the goal is required; Google says you don't need all four parts of its method. The more important the task, the more parts.

## This week's try-out

Thirty minutes, with no real work data.

1. Open [OpenAI's tokenizer](https://platform.openai.com/tokenizer) and paste the same paragraph in Portuguese and in English. Note how many tokens each takes.
2. Pick five prompts you wrote in the last few weeks and rewrite them with the five parts.
3. Run the old and the new version, each in a fresh chat, and compare.
4. Save the best prompt in a file or in a project's instructions, to reuse.

```prompt
Before you answer, ask me up to five questions about what you need to know to do this task well. Wait for my answers. Task: [describe the task]
```

```prompt
Improve this prompt so an AI model understands it without ambiguity. Keep my goal. Tell me what you added and why. Prompt: [paste your prompt]
```

> **A vendor tip.** With long texts, put the material first and the question last. Anthropic and Google both recommend it; in Anthropic's tests, quality improves by up to 30%.

© 2026 Pedro Vicente · training.pedrovicente.pt

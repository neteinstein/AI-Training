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

## Say this, not that

Models tend to agree with the person asking (sycophancy). How you ask changes the answer.

| Instead of…                       | Ask…                                                                            | Why                                     |
| --------------------------------- | ------------------------------------------------------------------------------- | --------------------------------------- |
| "Is my plan a good idea?"         | "Where could this plan fail? Give me the three weakest points."                 | A leading question gets a yes           |
| "Why is option A the best?"       | "Compare A and B against these three criteria and recommend one."               | It argues for what you assume           |
| "Improve this text."              | "Write a second version for the director: shorter, decision first."             | A vague ask gets small changes          |
| "Summarise this."                 | "List the decisions and actions, with owner and date. Keep every figure."       | Say which summary you need              |
| "Don't use jargon."               | "Use everyday words, as you would with a client."                               | Say what to do, not what to avoid       |
| "What do you think of my report?" | "A colleague wrote this report. What would their manager find weak or missing?" | It goes easy on what it thinks is yours |

## Speak and show

- **Dictate.** On a phone, speaking is about three times faster than typing (Stanford, 2016). Use the mic in the message box (ChatGPT's Dictate, Claude, the Gemini app, Grok, Microsoft 365 Copilot Chat) or the system's: Windows key + H, or Dictation in the Mac's keyboard settings. Say all you know, then read the text before you send it.
- **Wait for "go".** For a long dictation, start with "Don't answer until I say go", add what you remember, then say "go".
- **Show.** A photo of handwritten notes or a screenshot of a table, instead of retyping: ask it to extract the text, then to turn it into actions. Read the extracted text against the photo.

## This week's try-out

Forty minutes, with no real work data.

1. Open [OpenAI's tokenizer](https://platform.openai.com/tokenizer) and paste the same paragraph in Portuguese and in English. Note how many tokens each takes.
2. Pick five prompts you wrote in the last few weeks and rewrite them with the five parts.
3. Run the old and the new version, each in a fresh chat, and compare.
4. Save the best prompt in a file or in a project's instructions, to reuse.
5. Dictate one of the new prompts instead of typing it, and turn one leading question of yours into a neutral one.

```prompt
Before you answer, ask me up to five questions about what you need to know to do this task well. Wait for my answers. Task: [describe the task]
```

```prompt
Improve this prompt so an AI model understands it without ambiguity. Keep my goal. Tell me what you added and why. Prompt: [paste your prompt]
```

> **A vendor tip.** With long texts, put the material first and the question last. Anthropic and Google both recommend it; in Anthropic's tests, quality improves by up to 30%.

> **Numbers.** It predicts words, so a long sum, a percentage or a date can come out wrong. Ask it to "calculate with code and show the code", then check the total against the source. ChatGPT, Claude and Microsoft Copilot run Python for this (in Claude: Settings > Capabilities > Create and edit files); Grok runs code on uploaded files; Gemini's help doesn't say, as of December 2026.

© 2026 Pedro Vicente · training.pedrovicente.pt

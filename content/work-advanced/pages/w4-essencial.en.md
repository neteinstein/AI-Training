This week goes back to the fourth block of the session: Dr Marta's payments check, end to end, and how to adapt it to a case of your own. It takes about 20 minutes, plus the try-out.

## Three ideas to keep

1. **Data and account before any tool.** Ask for the minimum (dates, counts and amounts, no patient names), use an account approved for this data, connect mail read-only, and let the AI write drafts only.
2. **Build it in four steps, in this order.** Connect, Instruct, Run and check, Schedule. Never schedule something you haven't run by hand on a month whose answer you already know.
3. **Flag, don't fix.** A status for every line, totals you can trace back to the notice, and a draft that lists only the differences. An honest check flags overpayments too.

## The payments check, end to end

| Step    | Dr Marta's recipe card                                                  |
| ------- | ----------------------------------------------------------------------- |
| Trigger | Monthly, once the notice has arrived (about the 6th)                    |
| Gather  | The clinic's payment notice (PDF) and the "Days worked" sheet           |
| Work    | List each paid line and match it with her days worked at the clinic     |
| Check   | Unpaid days, wrong rates, wrong counts, duplicates; ignore other places |
| Act     | The month's table as a new sheet or file; a draft email to billing      |
| Report  | A short summary with the net difference                                 |

```prompt
You check my clinic payments. Each time:
1. Period: the previous calendar month.
2. Find the payment notice for that month from faturacao@clinica-horizonte.example (PDF). Use nothing from other senders.
3. From the notice, list each paid line: date, consultations, rate, amount.
4. From the sheet "Days worked", take my days at Clínica Horizonte that month. Ignore other places.
5. Compare day by day. Status: OK, Not paid, Wrong rate, Wrong count, Paid twice, Paid but not worked.
6. Show the table and the totals: expected, paid, difference.
7. If anything differs, draft an email to billing listing only those lines. Never send it.
8. If the notice is missing or unreadable, say so and stop. Never guess.
9. Never send, pay or delete anything.
```

Two honest limits, as of 9 December 2026. Reading PDF attachments straight from Gmail is documented only for Claude, on Pro and up (Grok reads Gmail attachments but doesn't name PDFs: test it); in the other tools, save the PDFs to a Drive or OneDrive folder, or upload them. And only Copilot Cowork, at work, documents editing an existing workbook; elsewhere, ask for a new table each month.

> **"Never send" is a setting too.** In ChatGPT, set Gmail to **Always ask** or **Allow read-only tools**. In Claude, set the send tools to **Blocked**. Gemini puts a **Send** button next to a draft in the chat: don't press it. Grok documents no per-tool setting as of December 2026, though its Gmail connection starts read-only: ask for drafts and keep the "Never send" line. Copilot has no setting that removes sending, so there it rests on approvals and the "Never send" line.

## Adapt it to your case

| Your case                                          | Gather                                         | Check                                                                                       | Act                                                   |
| -------------------------------------------------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| A freelancer's invoices against the bank statement | The invoice list and the bank statement export | Paid; probably paid (no reference, same client and amount); part paid; overdue; not yet due | A reminder draft for each overdue invoice, never sent |
| Hours against a payslip                            | Your hours (calendar or sheet) and the payslip | Hours, rate, overtime, any deduction you can't explain                                      | A list of questions for payroll                       |

```prompt
Here are instructions that check a clinic's payment notice against the days I worked: [paste them]. Rewrite them for my case: [for example, my invoices against my bank statement]. Keep the same shape: one period, named sources, a status for every line, totals, a draft that lists only the differences, and the lines "Never send it" and "If data is missing, say so and stop". Ask me up to three questions first if anything is unclear.
```

> **Bank statements and payslips are financial data.** Use them only in an approved account, and take out what the check doesn't need, such as account and tax numbers.

## This week's try-out

1. If you haven't yet, run the check on the practice kit's November files. You should find 12 November paid twice (+€600) and 19 November paid two consultations short (−€80): net €520 overpaid, with the hospital shift on 21 November ignored.
2. Adapt the instructions to one case of your own with the prompt above.
3. Run it by hand on a past month whose answer you already know, and compare.
4. Schedule it monthly, or with the weekly workaround from week 3, and watch the first run.
5. Build a mini-app and decide whether it stays private or goes public (page 2).
6. End the month with the 30-day review (page 2).

© 2026 Pedro Vicente · training.pedrovicente.pt

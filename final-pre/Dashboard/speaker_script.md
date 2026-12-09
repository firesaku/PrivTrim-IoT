# Speaker script — DARK talk (25:00)

One block per dashboard page. Each line is one short breath; read it as written.
The same lines are in the dashboard under **Notes** (press N).

Total: about 2255 words. At a calm 100–110 words per minute that is 21–23 minutes of speaking; the rest is for clicking the demos and pausing on the charts.
The three games are part of the talk: press G on pages 7, 9 and 18 to open them, and Esc to go back to the slide. Each takes about 1 minute.

## 1. Title  ·  0:00–0:45

- Hello everyone, and thank you for coming.
- This is joint work by Yukun Wen and Shijie Zeng, at Khalifa University.
- Our title is: Keeping the Referent in the DARK.
- In simple words: how can we ask a chatbot about a log, without sending the customer's account to the chatbot?
- Here are the four numbers we will explain today.
- Zero leaks. Almost the same answer quality as the best compressor. The answer record is always kept. And we tested this on 2,728 cases.

## 2. Device logs  ·  0:45–2:00  ·  Problem

- Let us start with where the data comes from.
- Think of a smart home. A speaker, a camera, a doorbell, a smart lock, a thermostat, lights, a plug, and a Wi-Fi router.
- Every one of these devices writes a log. A log is a list of events, one line at a time.
- Let me click on a device. You can see its log line being written.
- Look at the end of the line. There is an account number.
- That is normal. The vendor needs to know which customer owns which device.
- The log goes from the home to the vendor's cloud. Then it is stored in an operations log.
- Then an engineer reads it, for example to fix a problem.
- And today, the engineer often asks a chatbot for help. That is the last step, on the right.

## 3. Who sees it  ·  2:00–3:15  ·  Problem

- So who can see the log?
- Everything in the blue box is inside the company. The company is allowed to see the account.
- But the chatbot runs outside the company. It belongs to another provider.
- Logs are long, and people cannot read them quickly. That is why engineers paste them into a chatbot.
- Without protection, the real account number crosses this line. You can see it in the red box.
- Now I switch to 'With DARK'.
- Only an alias crosses the line. An alias is a new name, like ACCT_3.
- The map from alias to real account stays inside the company.
- We test three kinds of attacker. Can the secret be read in the prompt? Can the aliases be undone by sorting? Can another model extract the hidden accounts?
- We will see all three results later. You can click these cards to jump there.

## 4. Four prompts  ·  3:15–5:15  ·  Problem

- Here is a small example. It is made up, but it looks like a real log.
- The question is: which device is the primary for this account?
- The answer is on line 6: camera-C4.
- First, the original log. The model can answer. But look at the red values. The account numbers and the owner names are all sent out.
- Second, black out. Every secret is replaced with black boxes. Now nothing leaks.
- But look at the question. It also says 'account', then a black box. Three records now look the same. So the question points nowhere. The model just guesses.
- Third, shorten. The log must be cut to half its length. A normal compressor keeps lines that look important, like warnings and errors.
- The answer line looks boring, so it is cut. The model gives a wrong answer. And the account still leaks.
- Now let me press 'Watch DARK work'. There are five steps.
- Step one: find the secrets. Step two: rename the account in the question. Here it becomes ACCT_3. The log uses the same new name.
- Step three: delete the other secrets, because the question does not need them.
- Step four: keep the whole record of that account. Step five: fill the rest of the space, up to half the length.
- Now all four checks are green. The secret stays inside. The question points to the right record. The answer is kept. And the prompt fits the budget.
- *(Optional: press V for the 1-minute clip, only if you are ahead of time.)*

## 5. Both fixes fail  ·  5:15–6:15  ·  Problem

- These are the measured numbers, on all 2,728 test cases.
- Let me reveal them one by one.
- Black out: zero percent of cases leak. Good. But the answer quality, F1, is only 0.17. Very low.
- Shorten, with Quito-X, the best compressor we tested: F1 is 0.48. Good. But 98 percent of cases leak.
- DARK: F1 is 0.49, and zero percent leak.
- One more point. Every method still gives an answer. The model never says 'I cannot find the account'. So the user gets no warning.

## 6. Prior work  ·  6:15–7:30  ·  Problem

- Let me place prior work on a simple map.
- Left to right: does the secret leak, or does it stay inside?
- Top to bottom: does the question keep its pointer to the right record?
- Compressors are at the top left. They keep the pointer, because they keep the account. But that means they leak it.
- We tested seven of them. Click any box to see its numbers. For example, LLMLingua-2: F1 0.27, and 100 percent leak.
- Masking is at the bottom right. Safe, but the pointer is lost.
- No method was in the top right corner. That is the gap we fill. DARK is the only box there.

## 7. The DARK rule  ·  7:30–9:15  ·  Method

- So how does DARK work? It is one simple rule.
- For every piece of the log, we ask two questions.
- First: is it sensitive? For example, an account number or a name.
- Second: does the question need it?
- That gives four cells. Let me press Play.
- Sensitive and needed: rename it. The account in the question becomes ACCT_3. The same account in the log also becomes ACCT_3. So they still match.
- Sensitive and not needed: delete it. The owner's name and the other accounts are removed.
- Needed and harmless: keep it. That is the whole record of the account, where the answer is.
- Everything else fills the space that is left, until we reach the budget.
- The rule needs no training and no extra model. It runs before the prompt is sent.
- *(Optional: press V for the 1-minute clip, only if you are ahead of time.)*
- Now press G, and let us play the rule together.

> **Live · Be the rule** (G opens, Esc returns to the slide; no clock)
> - Let us try the rule together. I play the rule, and you tell me what to do.
> - I press Start. A piece of the log appears. Two questions: is it sensitive? Does the question need it?
> - Call it out: rename, delete, keep, or fill. I press 1, 2, 3 or 4.
> - If someone says delete for the account: no leak, but the question points nowhere. That is why we rename.
> - After four or five pieces, I press "Let the rule finish" to save time.
> - Now the four checks. The secret stays in. The question still points. The answer is kept. The prompt fits the budget.

## 8. Whole record  ·  9:15–10:30  ·  Method

- Why do we keep the whole record, and not just one line?
- In these logs, the answer is usually a few lines below the account.
- Click 'Nothing'. If we only rank lines, the record with the answer survives in 47.5 percent of cases. Less than half.
- Click 'Account line'. Protecting only that one line helps a little: 57.6 percent.
- Click 'Whole record'. Now the answer record is kept in 100 percent of cases.
- The table below shows three links. The answer must survive. Different accounts must stay different. And the question must match the log.
- DARK keeps all three. If we break any one link, F1 falls to between 0.31 and 0.35.

## 9. Keyed aliases  ·  10:30–11:45  ·  Method

- Now, why do the aliases need a secret key?
- On the left are the real accounts, sorted. On the right are the aliases, also sorted.
- Without a key, the first account gets ACCT_1, the second gets ACCT_2, and so on.
- An attacker who knows the list of accounts can just sort it. Every line is straight. Every account is recovered. That is 100 percent.
- Now I switch to a secret key. The aliases are shuffled. The lines cross.
- Let me run 1,000 keys. The attacker now gets about 20 percent right.
- That is the same as a random guess, one in five.
- On the real benchmark, we measured 19.1 percent.
- Now press G. Your turn to be the attacker.

> **Live · Be the attacker**
> - Now you are the attacker. You know the list of customers, and you caught one alias with its real account.
> - Round A, no key. I press the sorting attack. Every line is straight: 100 percent.
> - Now I switch to the secret key and try the same attack. We get about one in five, the same as guessing.
> - I press "Run 1,000 keys". It settles near 20 percent. On the benchmark we measured 19.1 percent.

## 10. How we test  ·  11:45–13:15  ·  Evidence

- Now let us look at the experiments. Here is how one test works. You can click each box.
- We start with an IoT log. The median length is about 7,000 tokens.
- Then we have a question. It names one account, or one record ID.
- Then every method shortens the log to the same budget: half the length.
- Then a language model reads the short log and answers. We use Qwen 2.5 7B. We also check with a second model, Granite 3.1 8B.
- Finally we score two things. F1 tells us how good the answer is. Leak tells us if any protected value can still be recovered from the prompt.
- Below are the six log sources. In total, 2,728 test cases. Some sources have short logs, around 2,000 tokens. One has logs over 18,000 tokens.

## 11. Main result  ·  13:15–15:00  ·  Evidence

- This is our main result. Let me build it step by step.
- The x-axis is leak. Left is good. The y-axis is answer quality. Up is good. So the best place is the top left.
- Step one: send everything. High quality, but 100 percent leak.
- Step two: the published compressors. All of them are on the right. They leak in about 89 to 100 percent of cases.
- Step three: masking. It is on the left, so no leak. But it is near the bottom.
- Step four: DARK. It is at zero leak, and at the same height as the best compressor, Quito-X.
- On the right you see the numbers. The difference is about 0.01 F1. The 95 percent interval goes from below zero to above zero. So we cannot say one is better. They are equal within the noise.
- If I click 'Names an account', Quito-X looks better. But that is because it sends the account in the clear.
- If I click 'Names a record ID', DARK is clearly better.
- *(Optional: press V for the 1-minute clip, only if you are ahead of time.)*

## 12. Per log source  ·  15:00–16:15  ·  Evidence

- Does this hold on every log source?
- Each row is a method. Each column is a source. Darker blue means a higher score.
- I can sort by any column. Let me click a row to compare that method with DARK.
- On the right, each line connects DARK, in blue, with the other method.
- The scores move a lot between sources. Some logs are simply harder.
- But no source flips the order between DARK and the best method that does not leak.

## 13. What it costs  ·  16:15–17:30  ·  Evidence

- Protection is not free. Let us be honest about the cost.
- Sending the whole log openly gives F1 0.61. DARK gives 0.49. So we lose 0.11.
- The waterfall splits this loss into two parts.
- Hiding the account costs 0.09. That is most of it.
- Making the log half as long costs only 0.02.
- So the price is privacy, not compression.
- Let me switch to the second model, Granite. The total cost is almost the same: 0.11.
- The small chart on the right shows both costs. The difference between them is close to zero.

## 14. Extraction  ·  17:30–18:30  ·  Evidence

- We also attacked the prompts directly.
- We asked a language model to find the hidden account numbers. Let me run the attack.
- Each square is one percent of the protected values.
- On the original log, the model finds 36 percent of them.
- On DARK prompts, it finds none. Zero percent. The 95 percent upper bound is 0.1 percent.

## 15. Any budget  ·  18:30–19:30  ·  Evidence

- What if we change the budget? Let me drag the slider.
- At 10 percent of the log, DARK is on top.
- At 25, 50 and 75 percent, DARK is still on top.
- The best point for DARK is 50 percent. After that, the extra text is mostly noise.
- Note: this chart uses our smaller main set, with 112 cases.

## 16. When it matters  ·  19:30–21:00  ·  Scope

- Now, when does renaming really matter?
- We split the test cases by the type of question.
- On the left, the question names a hidden account. On the right, it names a normal record ID, which is not secret.
- Right of the zero line means DARK is ahead.
- On the left, most compressors are ahead of DARK. Why? Because they send the real account in the clear. That is exactly the leak we want to stop.
- On the right, DARK is ahead of every published compressor.
- Let me switch to the second tab: rename versus delete, with everything else fixed.
- When the question names the hidden account, renaming wins by 0.33 F1.
- When the question names nothing secret, there is no difference.
- On LongBench two-hop questions, deleting gives F1 zero, even though the answer text is still there 96 percent of the time. The model cannot tell which record is meant.
- *(Optional: press V for the 1-minute clip, only if you are ahead of time.)*

## 17. Design choices  ·  21:00–21:45  ·  Scope

- We made two design choices: keep the whole record, and rename instead of delete.
- Here we cross the two choices.
- Both lines go up, so keeping the whole record helps.
- The blue line is always above the grey line, so renaming helps.
- Renaming helps two to three times more than the record choice. Together they add up, with a small extra gain.

## 18. Detection limit  ·  21:45–23:00  ·  Scope

- Now the limits. The first one is important.
- Our zero leak depends on one thing: we must find every secret first.
- If the detector misses a secret, that secret is not renamed. So it leaks.
- Let me drag the slider. If the detector misses one secret in a hundred, about 8 out of 100 cases leak.
- If it misses one in twenty, 36 cases leak. One in ten, 58 cases leak.
- And the answer quality barely changes, from 0.49 to 0.51. So you would not notice it from the score.
- The message: in a real system, the detector must be very good.
- Now press G. Can I have a volunteer to be the detector?

> **Live · Be the detector** (25-second run)
> - Can I have a volunteer? Or call out the secrets, and I will click.
> - Click every account number and every name before its line reaches the chatbot. Record IDs and devices are not secret.
> - The miss rate turns into cases that leak. Missing even a few secrets leaks many cases.
> - And the answer score does not change. That is why the detector must be very good.

## 19. Other limits  ·  23:00–24:00  ·  Scope

- The second limit is large records.
- If a record is longer than about 20 lines, the record uses up the budget by itself.
- Then the answer can fall outside. For account questions, F1 drops from 0.37 to 0.26.
- On the right are eight conditions. Four are measured. Four are not measured yet.
- For example: two users sharing one ID, or the alias map being leaked.
- We list them on purpose, so the claim is clear.
- Finally, all tests use built logs, one question at a time. We have not tested real customer data.

## 20. Take-aways  ·  24:00–25:00

- Let me sum up with three points.
- One: rename, don't delete. A keyed alias keeps the question pointing to the right record. We got the same quality as the best compressor, with zero leaks.
- Two: keep the whole record. Then the answer record is kept every time.
- Three: know the limits. Detection must be very good, very large records are hard, and we only tested built logs.
- The account was the obstacle. But it was also the pointer to the answer.
- The paper, the video and the demo are linked on this page.
- Thank you. We are happy to take your questions.


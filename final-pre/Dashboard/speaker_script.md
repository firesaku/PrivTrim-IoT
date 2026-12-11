# Speaker script — DARK talk dashboard (22 pages)

One block per dashboard page, in page order. Each block has:

- **On screen**: what the audience sees when the page opens.
- **Do**: what to click, in order. Every click is cued again inside *Say* as **[click …]**.
- **Say**: short sentences to read aloud. They match the speaker notes in the dashboard (press `N`).

Keys: `→` / `←` page · `N` notes · `G` open the game on pages 8, 11 and 20 · `Esc` back to the slide ·
`V` video clip · `D` dark mode · `F` full screen. If keys do nothing, click once on an empty part of the page.

**Timing.** The page plans add up to about 26½ minutes, and each of the three games adds about 1 minute.
For a 25-minute slot, skip the video clips, keep one game (page 8 is the best one), and shorten pages 14 and 17.

---

## Part 1 · Problem

### 1. Title · about 0:45

**On screen:** the title, both names, and four numbers that count up: 0.0% leaked, +0.0107 F1, 100% answer record kept, 2,728 test cases.
**Do:** wait for the numbers to stop, then click **▶ Start the talk**.

**Say:**
- Hello everyone, and thank you for coming.
- This is joint work by Yukun Wen and Shijie Zeng, at Khalifa University.
- Our title is: Keeping the Referent in the DARK.
- In simple words: how can we ask a chatbot about a log, without sending the customer's account to the chatbot?
- Here are the four numbers we will explain today.
- Zero leaks. Almost the same answer quality as the best compressor. The answer record is always kept. And we tested this on 2,728 cases.
- **[click ▶ Start the talk]**

### 2. Device logs · about 1:15

**On screen:** eight smart-home device photos and a path: Home → Vendor cloud → Ops log → Engineer → LLM (outside).
**Do:** click one device photo. Its log line types out and travels along the path.

**Say:**
- Let us start with where the data comes from.
- Think of a smart home. A speaker, a camera, a doorbell, a smart lock, a thermostat, lights, a plug, and a Wi-Fi router.
- Every one of these devices writes a log. A log is a list of events, one line at a time.
- **[click a device]** You can see its log line being written.
- Look at the end of the line. It names the customer, here Alan. In our real test logs it is an account ID, an e-mail or a phone number.
- That is normal. The vendor needs to know which customer owns which device.
- The log goes from the home to the vendor's cloud. Then it is stored in an operations log.
- Then an engineer reads it, for example to fix a problem.
- And today, the engineer often asks a chatbot for help. That is the last step, on the right.

### 3. Who sees it · about 1:00

**On screen:** a dashed company box with the chatbot outside it. Toggle *Without DARK / With DARK*. Four attacker cards: Prompt reader, Rank attacker, Linker, Map thief.
**Do:** start on **Without DARK**, then click **With DARK**. The attacker cards are clickable but you don't need to click them.

**Say:**
- So who can see the log?
- Everything in the dashed box is inside the company. The company is allowed to see Alan's name.
- But the chatbot runs outside the company. It belongs to another provider.
- Without protection, Alan's real name crosses this line. You can see it in the red chip.
- **[click With DARK]** Now only "User A" crosses the line.
- What is User A? A stand-in name. DARK swaps the real name out before the prompt leaves. The map back to Alan stays inside the company.
- Who might attack? Four kinds. The prompt reader reads every prompt and looks for secrets. This is our main attacker, and we also let a model help him.
- The rank attacker knows the real names, and tries to work out who each stand-in is. We test him on page 11.
- Two attackers are out of scope. A linker collects many prompts and links the ones about the same person. A map thief steals the Alan-to-User-A map from inside the company.

### 4. One value, two jobs · about 1:00

**On screen:** three records, a question that points at Alan's record, and two job cards: 🔒 Job 1 · a secret, 📍 Job 2 · a pointer.
**Do:** click **▶ Play all three**, or click the three buttons one by one: *Send it as is → Black it out → DARK: rename it*.

**Say:**
- Here is the heart of the problem. The name Alan has two jobs at once.
- Job one: it is a secret. It must not leave the company.
- Job two: it is a pointer. The question needs it to find Alan's record among the three.
- **[click ▶ Play all three]** First, send it as is. The question finds record one, so the answer is right: porch camera. But Alan's name leaves the company. Job one fails.
- Second, black it out. Nothing leaks. But now all three records look the same, so the question points nowhere. The model guesses: hall lamp. Job two fails.
- Third, DARK renames Alan to User A, in the question and in the log. The question still finds record one, and the chatbot never sees the real name. Both jobs are done.
- This example is made up. In our test set the secrets are account IDs, e-mails and phone numbers, but the problem is exactly the same.

### 5. Four prompts · about 2:00

**On screen:** one question and a longer made-up log with three customers (Alan, Bob, Carol). Tabs: *Original / Black out / Shorten / DARK*.
**Do:** click **Original → Black out → Shorten**, then **▶ Watch DARK work** (5 steps). Optional: `V` plays a 1-minute clip, only if you are ahead of time.

**Say:**
- Here is a longer example. It is made up, but it looks like a real log, with three customers: Alan, Bob and Carol.
- The question is: which device belongs to Alan?
- The answer is on line 6: porch camera.
- **[click Original]** First, the original log. The model can answer. But look at the red values. The names and e-mails are all sent out.
- **[click Black out]** Second, black out. Every secret is replaced with black boxes. Now nothing leaks.
- But look at the question. It also has a black box. Three records now look the same. So the question points nowhere. The model just guesses.
- **[click Shorten]** Third, shorten. The log must be cut to half its length. A normal compressor keeps lines that look important, like warnings and errors.
- The device line looks boring, so it is cut. The model gives a wrong answer. And Alan's name still leaks.
- **[click ▶ Watch DARK work]** There are five steps.
- Step one: find the secrets. Step two: rename Alan in the question. He becomes User A. The log uses the same new name.
- Step three: delete the other secrets, like Bob, Carol and all the e-mails, because the question does not need them.
- Step four: keep Alan's whole record. Step five: fill the rest of the space, up to half the length.
- Now all four checks are green. The secret stays inside. The question points to the right record. The answer is kept. And the prompt fits the budget.

### 6. Both fixes fail · about 1:00

**On screen:** three hidden columns (Black out, Shorten with Quito-X, DARK). Each has a leak ring and an F1 bar. All 2,728 cases, half-length budget.
**Do:** click each column in turn to reveal it. Before each click you can ask the room to guess. **Reveal all** shows all three at once.

**Say:**
- These are the measured numbers, on all 2,728 test cases.
- Let me reveal them one by one.
- **[click Black out]** Black out: zero percent of cases leak. Good. But the answer quality, F1, is only 0.17. Very low.
- **[click Shorten]** Shorten, with Quito-X, the best compressor we tested: F1 is 0.48. Good. But 98 percent of cases leak.
- **[click DARK]** DARK: F1 is 0.49, and zero percent leak.
- One more point. Every method still gives an answer. The model never says "I cannot find the account". So the user gets no warning.

### 7. Prior work · about 1:15

**On screen:** a 2×2 map. Left to right: secret leaks → secret stays inside. Top to bottom: pointer kept → pointer lost.
**Do:** click one compressor box, for example LLMLingua-2, to show its numbers.

**Say:**
- Let me place prior work on a simple map.
- Left to right: does the secret leak, or does it stay inside?
- Top to bottom: does the question keep its pointer to the right record?
- Compressors are at the top left. They keep the pointer, because they keep the account. But that means they leak it.
- We tested seven of them. **[click LLMLingua-2]** For example, LLMLingua-2: F1 0.27, and 100 percent leak.
- Masking is at the bottom right. Safe, but the pointer is lost.
- No method was in the top right corner. That is the gap we fill. DARK is the only box there.
- (The map places each method by what it does. The numbers you get by clicking are measured.)

---

## Part 2 · Method

### 8. The DARK rule · about 1:30, plus 1:00 for the game

**On screen:** a 2×2 rule. Sensitive / Harmless × Needed / Not needed gives four cells: **R** Rename (Alan → User A), **D** Delete (Bob → [removed]), **K** Keep (device: porch camera), **F** Fill (status: online).
**Do:** click **▶ Play** to light up the four cells in the log. Then press `G` for the live game. Optional: `V` plays the clip.

**Say:**
- So how does DARK work? It is one simple rule.
- For every piece of the log, we ask two questions.
- First: is it sensitive? Is it on the secret list, like a name or an e-mail?
- Second: is it needed? Is it inside the record the question asks about?
- That gives four cells. **[click ▶ Play]**
- Sensitive and needed: rename it. Alan becomes User A, in the question and in the log. So they still match.
- Sensitive and not needed: delete it. Bob is another customer, and the question does not ask about him.
- Needed and harmless: keep it. That is Alan's whole record, where the answer, porch camera, lives.
- Harmless and not needed, like "status: online": fill. Fill means optional. It goes in only if space is left. The next page shows how.
- The rule needs no training and no extra model. It runs before the prompt is sent.
- **[press G]** Let us play the rule together.

> **Game · Be the rule** (no clock; `Esc` goes back to the slide)
> - I play the rule, and you tell me what to do.
> - **[click ▶ Start]** A piece of the log appears. Two questions: is it sensitive? Does the question need it?
> - Call it out: rename, delete, keep, or fill. **[press 1, 2, 3 or 4]**
> - If someone says delete for the account: see the result. No leak, but the question points nowhere. That is why we rename.
> - After four or five pieces: **[click ⏩ Let the rule finish]** to save time.
> - Now the four checks. The secret stays in. The question still points. The answer is kept. The prompt fits the budget.
> - **[press Esc, then →]**

### 9. What fill means · about 1:00

**On screen:** left, step 4 · Act marks every line R / D / K / F. Right, step 5 · Fit packs a budget bar (tokens per line, and the bar is the whole original log).
**Do:** click **▶ Pack it**. Then drag the **Budget** slider down until Alan's record no longer fits.

**Say:**
- What does "fill" mean exactly? It happens in two steps.
- In step four, Act, every line gets a mark. R for rename, D for delete, K for keep, and F for fill. Fill means: harmless, and the question does not need it.
- In step five, Fit, we pack the budget. Here it is half the log. **[click ▶ Pack it]**
- First, Alan's record goes in. These lines are never dropped.
- Then the fill lines go in, one by one, until the budget is full.
- Whatever is left is left out.
- **[drag the budget slider down]** At a small budget, Alan's record alone no longer fits. That is one of the two ways DARK can fail, and we come back to it at the end.

### 10. Whole record · about 1:15

**On screen:** "What is protected" options, a record diagram, a big percentage with a 100-square waffle, and a table of three links.
**Do:** click **Nothing → Name line → Whole record**.

**Say:**
- Why do we keep the whole record, and not just one line?
- In these logs, the answer is usually a few lines below the customer's name.
- **[click Nothing]** If we only rank lines, the record with the answer survives in 47.5 percent of cases. Less than half.
- **[click Name line]** Protecting only that one line helps a little: 57.6 percent.
- **[click Whole record]** Now the answer record is kept in 100 percent of cases.
- The table below shows three links. The answer must survive. Different people must stay different. And the question must match the log.
- DARK keeps all three. If we break any one link, F1 falls to between 0.31 and 0.35.

### 11. Keyed aliases · about 1:15, plus 1:00 for the game

**On screen:** top, how the map is made (names → letters → map → the same map in question and log). Bottom, real names next to stand-ins, with *Names recovered by sorting*. Measured: 100.0% with no key, 19.1% with a secret key, 20% for pure guessing.
**Do:** start on **No key**. Then click **Secret key**, click **↻ New key** two or three times, then **▶ Run 1,000 keys**. Then press `G` for the game.

**Say:**
- Now, how is the map made, and why does it need a secret key?
- At the top: step one, the names in this log. Step two, hand out letters. Step three, the map. Step four, the same map is used in the question and in the log.
- Without a key, the letters go in alphabetical order. Alan gets User A, Bob gets User B, and so on.
- That is predictable. An attacker who knows the names can just sort them. Every line is straight. Every name is recovered: 100 percent.
- **[click Secret key]** Now the key shuffles the order. **[click ↻ New key a few times]** The map changes, and the lines cross.
- The map and the key never leave the company.
- **[click ▶ Run 1,000 keys]** The attacker now gets about 20 percent right. That is a random guess, one in five.
- On the real benchmark, we measured 19.1 percent.
- **[press G]** Your turn to be the attacker.

> **Game · Be the attacker** (`Esc` goes back to the slide)
> - You know the list of customers, and you caught one stand-in with its real name.
> - Round A, no key. **[click the sorting attack, then Lock in]** Every line is straight. All names are recovered: 100 percent.
> - Now I switch to the secret key and try the same attack. **[Round B · secret key → sorting attack → Lock in]**
> - The clue does not help any more. We get about one in five right, the same as guessing.
> - **[click Run 1,000 keys]** It settles near 20 percent. On the real benchmark we measured 19.1 percent.
> - **[press Esc, then →]**

---

## Part 3 · Evidence

### 12. How we test · about 1:30

**On screen:** five clickable boxes (📄 IoT log → ❓ Question → ✂ Shorten → 🤖 Reader → ✅ Score), and bars for the six log sources.
**Do:** click the five boxes from left to right while you talk.

**Say:**
- Now let us look at the experiments. Here is how one test works. You can click each box.
- **[click IoT log]** We start with an IoT log. The median length is about 7,000 tokens.
- **[click Question]** Then we have a question. It names one account, or one record ID.
- **[click Shorten]** Then every method shortens the log to the same budget: half the length.
- **[click Reader]** Then a language model reads the short log and answers. We use Qwen 2.5 7B. We also check with a second model, Granite 3.1 8B.
- **[click Score]** Finally we score two things. F1 tells us how good the answer is. Leak tells us if any protected value can still be recovered from the prompt.
- Below are the six log sources. In total, 2,728 test cases. Some sources have short logs, around 2,000 tokens. One has logs over 18,000 tokens.

### 13. Main result · about 1:45

**On screen:** a scatter plot with leak on the x-axis (left is good) and F1 on the y-axis (up is good). Build buttons 1 to 4, question-type filters, and a *DARK vs Quito-X* panel.
**Do:** click **1 · Send all → 2 · Compressors → 3 · Masking → 4 · DARK**. Then click **Names an account**, then **Names a record ID**, then back to **All**. Optional: `V` plays the clip.

**Say:**
- This is our main result. Let me build it step by step.
- The x-axis is leak. Left is good. The y-axis is answer quality. Up is good. So the best place is the top left.
- **[click 1 · Send all]** Step one: send everything. High quality, but 100 percent leak.
- **[click 2 · Compressors]** Step two: the published compressors. All of them are on the right. They leak in about 89 to 100 percent of cases.
- **[click 3 · Masking]** Step three: masking. It is on the left, so no leak. But it is near the bottom.
- **[click 4 · DARK]** Step four: DARK. It is at zero leak, and at the same height as the best compressor, Quito-X.
- On the right you see the numbers. The difference is about 0.01 F1. The 95 percent interval goes from below zero to above zero. So we cannot say one is better. They are equal within the noise.
- **[click Names an account]** Here Quito-X looks better. But that is because it sends the account in the clear.
- **[click Names a record ID]** Here DARK is clearly better.

### 14. Per log source · about 1:15

**On screen:** a heatmap of F1 by method (rows) and log source (columns), with darker blue meaning higher. Next to it, a slope chart comparing the selected method with DARK.
**Do:** click a column header to sort, then click one row, for example Quito-X.

**Say:**
- Does this hold on every log source?
- Each row is a method. Each column is a source. Darker blue means a higher score.
- **[click a column header]** I can sort by any column. **[click a row]** Now I compare that method with DARK.
- On the right, each line connects DARK, in blue, with the other method.
- The scores move a lot between sources. Some logs are simply harder.
- But no source flips the order between DARK and the best method that does not leak.

### 15. What it costs · about 1:15

**On screen:** a waterfall from *send everything* through *hide* and *halve* to *DARK*. F1 lost vs sending everything: −0.1144 (95% CI −0.1319 to −0.0971). Toggle: Qwen2.5-7B / Granite-3.1-8B.
**Do:** point at the two steps of the waterfall, then click **Granite-3.1-8B**.

**Say:**
- Protection is not free. Let us be honest about the cost.
- Sending the whole log openly gives F1 0.61. DARK gives 0.49. So we lose 0.11.
- The waterfall splits this loss into two parts.
- Hiding the account costs 0.09. That is most of it.
- Making the log half as long costs only 0.02.
- So the price is privacy, not compression.
- **[click Granite-3.1-8B]** With the second model, Granite, the total cost is almost the same: 0.11.
- The small chart on the right shows both costs. The difference between them is close to zero.

### 16. Extraction · about 1:00

**On screen:** two 100-square grids, *Original log* and *DARK prompt*, each still showing "?". Each square is 1% of the protected values.
**Do:** click **▶ Run the attack**.

**Say:**
- We also attacked the prompts directly.
- We asked a language model to find the hidden account numbers. **[click ▶ Run the attack]**
- Each square is one percent of the protected values.
- On the original log, the model finds 36 percent of them.
- On DARK prompts, it finds none. Zero percent. The 95 percent upper bound is 0.1 percent.

### 17. Any budget · about 1:00

**On screen:** F1 against budget (10–75% of the log), with a slider set to 50% (3,869 tokens). This is the main set of 112 cases.
**Do:** drag the slider from 10% up to 75%, or click on the chart.

**Say:**
- What if we change the budget? **[drag the slider to 10%]**
- At 10 percent of the log, DARK is on top.
- **[drag through 25, 50, 75%]** At 25, 50 and 75 percent, DARK is still on top.
- The best point for DARK is 50 percent. After that, the extra text is mostly noise.
- Note: this chart uses our smaller main set, with 112 cases.

---

## Part 4 · Scope

### 18. When it matters · about 1:30

**On screen:** two tabs. *By question type* shows the F1 difference against DARK, split into "names an account" and "names a record ID". *Rename vs delete* is the other tab.
**Do:** start on **By question type**, then click **Rename vs delete**. Optional: `V` plays the clip.

**Say:**
- Now, when does renaming really matter?
- We split the test cases by the type of question.
- On the left, the question names a hidden account. On the right, it names a normal record ID, which is not secret.
- Right of the zero line means DARK is ahead.
- On the left, most compressors are ahead of DARK. Why? Because they send the real account in the clear. That is exactly the leak we want to stop.
- On the right, DARK is ahead of every published compressor.
- **[click Rename vs delete]** Now rename versus delete, with everything else fixed.
- When the question names the hidden account, renaming wins by 0.33 F1.
- When the question names nothing secret, there is no difference.
- On LongBench two-hop questions, deleting gives F1 zero, even though the answer text is still there 96 percent of the time. The model cannot tell which record is meant.

### 19. Design choices · about 0:45

**On screen:** an animated 2×2 interaction plot (window vs whole record × rename vs delete).
**Do:** nothing. The plot animates by itself.

**Say:**
- We made two design choices: keep the whole record, and rename instead of delete.
- Here we cross the two choices.
- Both lines go up, so keeping the whole record helps.
- The blue line is always above the grey line, so renaming helps.
- Renaming helps two to three times more than the record choice. Together they add up, with a small extra gain.

### 20. Detection limit · about 1:15, plus 1:00 for the game

**On screen:** a "Detector misses" slider, a curve, and a 100-case waffle titled *Cases that leak, out of 100*. Below: "F1 stays 0.49–0.51 — the score won't warn you".
**Do:** drag the slider to 1%, then 5%, then 10%. Then press `G` for the game.

**Say:**
- Now the limits. The first one is important.
- Our zero leak depends on one thing: we must find every secret first.
- If the detector misses a secret, that secret is not renamed. So it leaks.
- **[drag the slider to 1%]** If the detector misses one secret in a hundred, about 8 out of 100 cases leak.
- **[drag to 5%, then 10%]** If it misses one in twenty, 36 cases leak. One in ten, 58 cases leak.
- And the answer quality barely changes, from 0.49 to 0.51. So you would not notice it from the score.
- The message: in a real system, the detector must be very good.
- **[press G]** Can I have a volunteer to be the detector?

> **Game · Be the detector** (25 seconds; `Esc` goes back to the slide)
> - **[click ▶ Start]** Log lines move to the chatbot on the right.
> - Click every account number and every name before it crosses the wall.
> - Record IDs, devices and readings are not secret. Clicking them is a false alarm.
> - Here is the result. The miss rate turns into cases that leak. Missing even a few secrets leaks many cases.
> - And the answer score does not change. That is why the detector must be very good.
> - **[press Esc, then →]**

### 21. Other limits · about 1:00

**On screen:** left, *Large records*, a slope of F1 against record size. Right, *Tested vs not tested*: eight tiles, ✓ measured or — not measured (hover for details). Footer: built logs · one question at a time · no real customer data.
**Do:** hover over one "not measured" tile, for example two users sharing one ID.

**Say:**
- The second limit is large records.
- If a record is longer than about 20 lines, the record uses up the budget by itself.
- Then the answer can fall outside. For account questions, F1 drops from 0.37 to 0.26.
- On the right are eight conditions. Four are measured. Four are not measured yet.
- **[hover a tile]** For example: two users sharing one ID, or the alias map being leaked.
- We list them on purpose, so the claim is clear.
- Finally, all tests use built logs, one question at a time. We have not tested real customer data.

### 22. Take-aways · about 1:00

**On screen:** three numbers. 0.0% · *Rename, don't delete*. 100% · *Keep the whole record*. 3 · *Know the limits*. Then links (Paper PDF, Video 4:27, Demo), *Thank you*, *Questions?* and image credits.
**Do:** nothing. Leave this page up during questions.

**Say:**
- Let me sum up with three points.
- One: rename, don't delete. A keyed alias keeps the question pointing to the right record. We got the same quality as the best compressor, with zero leaks.
- Two: keep the whole record. Then the answer record is kept every time.
- Three: know the limits. Detection must be very good, very large records are hard, and we only tested built logs.
- The account was the obstacle. But it was also the pointer to the answer.
- The paper, the video and the demo are linked on this page.
- Thank you. We are happy to take your questions.

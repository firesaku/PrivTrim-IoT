// Speaker notes copied from the PPT (DARK_PrivTrim_talk_v2.pptx), grouped two sentences per item.
const PPT_NOTES = {
 "title": [
  "⏱ 0:00–0:30",
  "Good morning. I'm Yukun Wen, presenting with Shijie Zeng.",
  "Our project is about a simple problem: an engineer pastes a device log into a chatbot and asks about one customer. The customer's account number must stay secret, but the question needs it."
 ],
 "sources": [
  "⏱ 0:30–1:10",
  "Smart homes are full of devices: speakers, cameras, doorbells, locks, thermostats, plugs, routers. Each one writes a log: what it did, when, and for which account.",
  "Every record in these logs carries private values: account numbers, serial numbers, e-mails, phone numbers. And the logs are long.",
  "One log in our test set has almost twenty thousand tokens."
 ],
 "devices": [
  "⏱ 1:10–1:50",
  "How does such a log end up in a chatbot? Take a home.",
  "The devices report to the home router, the local processor. The router keeps the log, and when something goes wrong it builds a question with the log and sends it to a language model outside the home: which device belongs to Alan?",
  "The model runs outside. So the name in the question is exactly the value that must not leave."
 ],
 "roadmap": [
  "⏱ 1:50–2:10",
  "The talk has four parts: the problem, our method, the evidence, and what can still break it."
 ],
 "sec1": [
  "⏱ 2:10–2:20",
  "Part one: the problem."
 ],
 "jobs": [
  "⏱ 2:20–3:10",
  "Here is the example we will follow all talk. A record in the log belongs to the customer Alan, and the answer, porch camera, sits a few lines below.",
  "The engineer asks: which device belongs to Alan? The name Alan has two jobs at once.",
  "Job one: it is a secret, so it must not leave the company. Job two: it is the pointer, the only way the question can tell which record it means.",
  "Hide it and the question breaks; keep it and the secret leaks. In our test set the secrets are account IDs, e-mails and phone numbers, but the problem is the same.",
  "We have 2,728 such cases."
 ],
 "fixes2": [
  "⏱ 3:10–4:25",
  "There are two usual fixes, and both fail on this example. Left, masking: black out the name everywhere.",
  "Nothing leaks, but the question now asks about a blank, so the model cannot find the record. F1 drops to 0.17.",
  "Right, compression: keep only the lines that look important. The line with the porch camera looks ordinary, so it is dropped, while the name line looks important and is kept, and the question still contains the name.",
  "So the answer is lost and the secret leaks. Published compressors lose the answer record in 11 to 54 percent of cases and leak in 92.6 to 100 percent.",
  "And neither method warns you: both still print an answer."
 ],
 "threat": [
  "⏱ 4:25–5:40",
  "Who sees the prompt, and where does DARK sit? Two examples.",
  "First, a home router. The home's devices report to the router, the local processor, which only builds the prompt and sends it to a language model outside the home.",
  "DARK runs on the router, right before the prompt is sent: Alan becomes User A, only User A leaves the home, and the map and the key stay at home. Same rule, but we did not test this setting.",
  "Second, company support, the setting we tested on 2,728 cases. The devices report to the cloud server, the events go into the operation logs, and an engineer asks the model about one customer.",
  "DARK sits between the engineer and the model, inside the company. In both cases the model provider is not trusted: it can read and store every prompt.",
  "Think of a hosted Qwen2.5-7B or Mistral-7B, the two models in our tests."
 ],
 "sec2": [
  "⏱ 5:40–5:50",
  "Part two: the method."
 ],
 "record2": [
  "⏱ 5:50–7:00",
  "First observation. In these logs the answer lives in the customer's own record, usually a few lines below the name line.",
  "Look at three ways to shorten Alan's record. Keep the lines that look important: the device line looks ordinary and is often dropped; the answer survives in only 47.5 percent of cases.",
  "Always keep the name line: still not enough, 57.6 percent, because the answer is on another line. Keep the whole record: the answer survives every time.",
  "That is what DARK does."
 ],
 "rule": [
  "⏱ 7:00–8:10",
  "DARK looks at every line of the log and asks two yes-or-no questions. One: is it sensitive, does it hold a value from the secret list?",
  "Two: is it needed, is it inside the record that the question asks about? The two answers give four actions.",
  "Sensitive and needed: rename it, Alan becomes User A. Sensitive but not needed, like another customer, Bob: delete it.",
  "Needed and harmless, like the device line: keep it. Everything else fills the space that is left."
 ],
 "steps": [
  "⏱ 8:10–9:30",
  "Now the whole method on our example, in five steps. Step one, split: cut the log into lines and group them into records, one per customer.",
  "Step two, find: the question names Alan, so Alan's record is the one we need. Step three, label: ask the two questions for every line.",
  "Step four, act: rename Alan to User A, delete Bob, keep the porch camera line, and mark harmless lines that are not needed, like status online, as fill: optional lines. Step five, fit: write the same new name into the question, then pack the budget, half the log.",
  "Alan's record goes in first; then the fill lines go in until the budget is full; whatever is left is dropped. The model gets a short prompt with no secret in it, and the question still points at the right record."
 ],
 "alias": [
  "⏱ 9:30–10:45",
  "How is the map made? For each prompt, DARK gives every secret name in that log a stand-in letter: A, B, C.",
  "The simple way is alphabetical: Alan gets A, Bob gets B, Carol gets C. That is predictable.",
  "With a secret key, the order of the letters is shuffled by the key: here Alan gets A, Carol gets B, Bob gets C, and without the key no one can tell which letter belongs to whom. The same map is used for the question and the log, so both say User A.",
  "The map and the key never leave the company. Now the attack: someone who knows that Alan, Bob and Carol are in the log sorts the names and guesses A, B, C in order.",
  "Without the key every guess is right; with the key most guesses are wrong. Over 4,512 names: 100 percent found without the key, 19.1 percent with it, about one lucky guess in five."
 ],
 "renamewhy": [
  "⏱ 10:45–11:55",
  "Why not simply replace every secret with one blank, like REDACTED? Look at a prompt with several secret accounts.",
  "On the right: Alan, Bob and Carol, each with a device. With one blank, all three people look the same, so a question about Bob matches all three records, and the model cannot tell which device is meant.",
  "With User A, B and C, the people stay apart, and a question about User B finds the hall lamp. On the left, the numbers: on the LongBench variants, with three to five secret accounts per prompt, renaming wins by 0.79 F1 on single-hop questions and 0.57 on two-hop questions."
 ],
 "sec3": [
  "⏱ 11:55–12:05",
  "Part three: the evidence."
 ],
 "data": [
  "⏱ 12:05–13:05",
  "Our test set has 2,728 cases built from five public datasets. Three are smart-home datasets: PEC-Home, SimuHome and SmartBench.",
  "Two are about language-model agents: PrivacyLens and ToolMem. Into every log we inject about thirteen made-up secret values: accounts, e-mails and phone numbers, so we can check leaks exactly.",
  "Every method gets the same budget, half of the log, and the same reader model, Qwen2.5-7B, with Mistral-7B as a second check."
 ],
 "prior": [
  "⏱ 13:05–14:05",
  "We compare with seven published compression methods, from 2023 to 2026, and with a masking baseline. They work in different ways: some score single words, some score whole sentences against the question, one uses fixed word rules and no model at all.",
  "What they share: none of them knows which values are secret."
 ],
 "frontier": [
  "⏱ 14:05–15:20",
  "Here is every method on one chart. Up means better answers, left means fewer leaks, so top left is where you want to be.",
  "DARK reaches F1 0.494. The strongest published method, Quito-X, reaches 0.483.",
  "The difference is within the noise. But Quito-X leaves a secret value in the prompt in 98.1 percent of cases, and DARK in none.",
  "All published methods sit on the right, at 92.6 to 100 percent. And the prompts have the same length: DARK uses 48.9 percent of the log, Quito-X 50.0 percent."
 ],
 "cost": [
  "⏱ 15:20–16:30",
  "Hiding has a price. Compared with sending the whole log with the real account, DARK loses 0.114 F1.",
  "Almost all of it, 0.093, comes from hiding the account; only 0.021 comes from cutting the log in half. Then we tested the zero leaks directly.",
  "We gave a model each prompt and asked it to find any account, e-mail or phone number. From the original log it found 36.4 percent of the secret values.",
  "From DARK's prompt it found none."
 ],
 "when": [
  "⏱ 16:30–17:40",
  "The average hides two kinds of questions. Some questions name an ordinary record number: which device is in record 0266?",
  "The record number is not secret, so nothing in the question must be hidden. Here DARK beats every published method by 0.12 to 0.42 F1, and matches sending the whole log, at half the length.",
  "Other questions name the secret itself: which device belongs to Alan? Here some methods score higher than DARK, but every one of them leaks, in 89.5 to 100 percent of those cases."
 ],
 "sec4": [
  "⏱ 17:40–17:50",
  "Part four: scope and limits."
 ],
 "recall": [
  "⏱ 17:50–19:05",
  "Two things break DARK, and we measured both. First, very long records.",
  "DARK keeps the whole record, and the record must fit in the budget. Past about twenty lines, the record fills the budget by itself and the answer falls outside: on account questions F1 drops from 0.370 to 0.257.",
  "Second, a missed value. DARK only hides values that are on the secret list.",
  "Here is an example: Alan's name and e-mail are on the list and get renamed, but his phone number was missed, so it goes to the chatbot as it is. If the detector misses one value in a hundred, 7.8 percent of cases leak; one in ten, 58.4 percent."
 ],
 "future": [
  "⏱ 19:05–19:45",
  "Two next steps, one for each problem. For long records: keep only the part of the record that the question needs, instead of the whole record, so the answer always fits in the budget.",
  "For missed values: add a final check that scans the outgoing prompt for anything that still looks like an account, an e-mail or a phone number, and hides it before it leaves. And all our results so far are on constructed logs, so the next test should use real, consented device logs."
 ],
 "conclusion": [
  "⏱ 19:45–20:20",
  "To conclude. One: the secret value is also the question's pointer, so blacking it out breaks the question and compression drops the answer.",
  "Two: DARK keeps the whole record and renames the secret with one keyed map, in the log and in the question. Three: at half the length, DARK matches the best published method on answer quality, with no leaks."
 ],
 "thanks": [
  "⏱ 20:20–20:35",
  "Thank you. The code, prompts and all per-case results are on GitHub.",
  "We are happy to take questions."
 ],
 "refs": [
  "⏱ backup",
  "Backup slide: references in IEEE style, numbered in order of first citation on the slides."
 ],
 "credits": [
  "⏱ backup",
  "Backup slide: full attribution for the photographs."
 ]
};

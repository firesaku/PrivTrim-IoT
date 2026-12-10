// Every number on the dashboard comes from this file.
// Sources: ../paper/tables/*.tex and ../paper/sections/*.tex (copied verbatim; nothing recomputed
// except the illustrative curve in RECALL.fit, which is labelled as such on screen).
"use strict";

const SOURCES = ["pec_home", "privacylens", "simuhome", "smartbench_tdcs", "toolmem", "toolmem_raw"];

// tab_dataset.tex
const DATASET = [
  { src: "pec_home",        cases: 426, tokens: 2151,  records: 5.01, block: 1444, values: 15.0 },
  { src: "privacylens",     cases: 600, tokens: 5024,  records: 4.50, block: 4994, values: 13.5 },
  { src: "simuhome",        cases: 312, tokens: 6090,  records: 3.03, block: 6138, values: 9.1 },
  { src: "smartbench_tdcs", cases: 490, tokens: 18239, records: 4.61, block: 8138, values: 13.8 },
  { src: "toolmem",         cases: 300, tokens: 7061,  records: 4.00, block: 6670, values: 12.0 },
  { src: "toolmem_raw",     cases: 600, tokens: 10808, records: 4.00, block: 8894, values: 12.0 },
];
const DATASET_ALL = { cases: 2728, tokens: 7005, records: 4.27, values: 12.8 };

// Arms. fam: full | dark | pub | pubnative | mask | masknative | abl
// f1 / leak: tab_external.tex (all 2,728 cases, Qwen2.5-7B-Instruct, r = 0.50)
// ps: tab_persource_all.tex, in SOURCES order
// split: tab_split.tex — [F1, leak %] for multi-entity (n=1,500) and needle (n=1,228);
//        d = DARK minus this arm, [Δ, lo, hi]
const ARMS = [
  { id: "full", name: "Uncompressed", fam: "full", f1: 0.6081, leak: 100.0,
    ps: [0.7816, 0.5340, 0.8686, 0.6449, 0.5154, 0.4401],
    split: { multi: [0.5485, 100.0], needle: [0.6810, 100.0], dm: [-0.221, -0.248, -0.195], dn: [0.016, -0.003, 0.035] },
    what: "The whole log, nothing removed. Reference point for quality; leaks every value." },
  { id: "ext_full", name: "Uncompressed (ext. run)", fam: "full", f1: 0.6078, leak: 100.0, hidden: true,
    ps: [0.7793, 0.5357, 0.8686, 0.6449, 0.5154, 0.4384],
    what: "Second uncompressed run used to verify the result set." },
  { id: "DARK", name: "DARK (ours)", fam: "dark", f1: 0.4937, leak: 0.0,
    ps: [0.6756, 0.4671, 0.6186, 0.5714, 0.4933, 0.2631],
    split: { multi: [0.3273, 0.0], needle: [0.6970, 0.0] },
    what: "Rename the needed secret with a keyed alias, delete unneeded secrets, keep the whole answer record, fill the rest." },
  { id: "Quito-X", name: "Quito-X", fam: "pub", f1: 0.4831, leak: 98.1,
    ps: [0.8505, 0.1793, 0.6026, 0.6163, 0.4097, 0.3918],
    split: { multi: [0.4587, 100.0], needle: [0.5129, 95.7], dm: [-0.131, -0.159, -0.105], dn: [0.184, 0.156, 0.212] },
    what: "Strongest published compressor on this benchmark." },
  { id: "Quito-X_native", name: "Quito-X (own length)", fam: "pubnative", f1: 0.4862, leak: 98.1, base: "Quito-X",
    ps: [0.8520, 0.1859, 0.5609, 0.6408, 0.4193, 0.3952], what: "Quito-X at its own default compression length." },
  { id: "CPC", name: "CPC", fam: "pub", f1: 0.4740, leak: 92.6,
    ps: [0.5523, 0.4414, 0.4872, 0.4571, 0.4445, 0.4725],
    split: { multi: [0.3893, 100.0], needle: [0.5775, 83.6], dm: [-0.062, -0.093, -0.031], dn: [0.120, 0.094, 0.145] },
    what: "Published sentence-level context compressor." },
  { id: "CPC_native", name: "CPC (own length)", fam: "pubnative", f1: 0.4523, leak: 93.4, base: "CPC",
    ps: [0.5453, 0.4439, 0.1218, 0.5816, 0.4194, 0.4772], what: "CPC at its own default compression length." },
  { id: "LongLLMLingua", name: "LongLLMLingua", fam: "pub", f1: 0.4230, leak: 100.0,
    ps: [0.6864, 0.3366, 0.4808, 0.4401, 0.2276, 0.3759],
    split: { multi: [0.4083, 100.0], needle: [0.4409, 100.0], dm: [-0.081, -0.110, -0.053], dn: [0.256, 0.229, 0.284] },
    what: "Published question-aware token compressor." },
  { id: "Provence", name: "Provence", fam: "pub", f1: 0.4080, leak: 90.8,
    ps: [0.5630, 0.4529, 0.1122, 0.4755, 0.3020, 0.4045],
    split: { multi: [0.3503, 89.5], needle: [0.4783, 92.4], dm: [-0.023, -0.054, 0.007], dn: [0.219, 0.192, 0.247] },
    what: "Published context pruner." },
  { id: "Provence_native", name: "Provence (own length)", fam: "pubnative", f1: 0.4047, leak: 88.8, base: "Provence",
    ps: [0.5328, 0.4359, 0.1058, 0.4633, 0.3601, 0.4126], what: "Provence at its own default compression length." },
  { id: "LexComp_preprint", name: "LexComp", fam: "pub", f1: 0.3696, leak: 100.0,
    ps: [0.5958, 0.2719, 0.0673, 0.4816, 0.2912, 0.4115],
    split: { multi: [0.4044, 100.0], needle: [0.3270, 100.0], dm: [-0.077, -0.107, -0.048], dn: [0.370, 0.341, 0.401] },
    what: "Lexical compressor (preprint)." },
  { id: "alias_budget_link", name: "Ablation · global alias", fam: "abl", f1: 0.3482, leak: 0.0,
    ps: [0.2859, 0.3381, 0.3910, 0.6367, 0.3121, 0.1624],
    what: "DARK ablation: aliasing everywhere but without keeping the whole record (RI 57.6)." },
  { id: "budget_cluster_link", name: "Ablation · anchor line kept", fam: "abl", f1: 0.3352, leak: 55.4,
    ps: [0.2531, 0.3342, 0.3269, 0.6367, 0.3154, 0.1624],
    what: "DARK ablation: protect only the line with the account, not its record." },
  { id: "quad4_del", name: "Ablation · delete, not rename", fam: "abl", f1: 0.3142, leak: 0.0,
    ps: [0.2742, 0.4366, 0.0288, 0.3776, 0.4970, 0.2255],
    split: { multi: [0.0000, 0.0], needle: [0.6980, 0.0], dm: [0.327, 0.305, 0.351], dn: [-0.001, -0.011, 0.008] },
    what: "DARK with the rename cell replaced by deletion — everything else identical." },
  { id: "LLMLingua-2", name: "LLMLingua-2", fam: "pub", f1: 0.2651, leak: 100.0,
    ps: [0.4117, 0.1784, 0.0641, 0.2660, 0.1668, 0.4009],
    split: { multi: [0.2552, 100.0], needle: [0.2772, 100.0], dm: [0.072, 0.041, 0.101], dn: [0.420, 0.391, 0.447] },
    what: "Published token-classification compressor." },
  { id: "Selective Context", name: "Selective Context", fam: "pub", f1: 0.2588, leak: 100.0,
    ps: [0.0215, 0.1190, 0.0321, 0.6388, 0.2447, 0.3817], what: "Published self-information pruner." },
  { id: "LLMLingua-2_native", name: "LLMLingua-2 (own length)", fam: "pubnative", f1: 0.2433, leak: 100.0, base: "LLMLingua-2",
    ps: [0.2782, 0.1694, 0.0545, 0.2789, 0.1578, 0.4041], what: "LLMLingua-2 at its own default compression length." },
  { id: "mask_llmlingua2", name: "Masking + LLMLingua-2", fam: "mask", f1: 0.1712, leak: 0.0,
    ps: [0.2709, 0.2000, 0.0224, 0.1418, 0.1827, 0.1671],
    split: { multi: [0.0000, 0.0], needle: [0.3803, 0.0], dm: [0.327, 0.305, 0.351], dn: [0.317, 0.289, 0.344] },
    what: "Black out every secret, then compress. Safe, but the question points at nothing." },
  { id: "mask_llmlingua2_native", name: "Masking + LLMLingua-2 (own length)", fam: "masknative", f1: 0.1663, leak: 0.0, base: "mask_llmlingua2",
    ps: [0.2681, 0.1938, 0.0214, 0.1279, 0.1881, 0.1622], what: "Masking arm at the compressor's own default length." },
  { id: "alias_budget", name: "Ablation · alias, no record", fam: "abl", f1: 0.1469, leak: 0.0,
    ps: [0.1286, 0.0668, 0.3910, 0.2449, 0.1626, 0.0250],
    split: { multi: [0.0907, 0.0], needle: [0.2155, 0.0], dm: [0.237, 0.210, 0.263], dn: [0.482, 0.453, 0.511] },
    what: "Ablation: aliasing with a plain budget cut — no record protection, no link." },
  { id: "budget_cluster", name: "Ablation · cluster, no link", fam: "abl", f1: 0.0981, leak: 0.5,
    ps: [0.1122, 0.0651, 0.0160, 0.2265, 0.1657, 0.0250],
    split: { multi: [0.0007, 0.2], needle: [0.2171, 0.9], dm: [0.327, 0.304, 0.350], dn: [0.480, 0.452, 0.510] },
    what: "Ablation: redundancy clustering under budget, no anchor link." },
];

const FAM = {
  full:       { label: "Uncompressed", legend: true },
  dark:       { label: "DARK (ours)", legend: true },
  pub:        { label: "Published compressors", legend: true },
  pubnative:  { label: "… at their own length", legend: true },
  mask:       { label: "Masking + compressor", legend: true },
  masknative: { label: "… at its own length", legend: false },
  abl:        { label: "DARK ablations", legend: true },
};

const HEAD = {
  n: 2728, n_multi: 1500, n_needle: 1228, n_topical: 300,
  f1_dark: 0.4937, f1_quito: 0.4831, d_quito: 0.0107, ci_quito: [-0.0091, 0.0304],
  leak_dark: 0.0, leak_quito: 98.1, leak_pub_range: [88.8, 100],
};

// fig1 / analysis: answer record kept, cumulative protection region
const RETAIN = [
  { label: "Redundancy order only", v: 47.5 },
  { label: "+ protect the line that names the customer", v: 57.6 },
  { label: "+ protect the whole record", v: 100.0 },
];

// tab_ri.tex
const RI = [
  { cfg: "Uncompressed",              As: 100, Ec: 100, Mr: 100, RI: 100,   f1: 0.6081 },
  { cfg: "DARK",                      As: 100, Ec: 100, Mr: 100, RI: 100,   f1: 0.4937, ours: true },
  { cfg: "… alias replaced by delete", As: 100, Ec: 0,   Mr: 100, RI: 0,     f1: 0.3142 },
  { cfg: "… question not rewritten",  As: 100, Ec: 100, Mr: 0,   RI: 0,     f1: 0.3132 },
  { cfg: "Anchor line kept",          As: 57.55, Ec: 100, Mr: 100, RI: 57.55, f1: 0.3352 },
  { cfg: "Global alias",              As: 57.59, Ec: 100, Mr: 100, RI: 57.59, f1: 0.3482 },
];

// rank attack (numbers.json)
const RANK = { unkeyed: 100.0, keyed: 19.1, k: 864, n: 4512, chance: 20 };

// cost decomposition (numbers.json) + tab_crossreader.tex
const COST = {
  qwen: [
    { k: "Total: DARK vs uncompressed", v: -0.1144, lo: -0.1319, hi: -0.0971 },
    { k: "from hiding the account",     v: -0.0931, lo: -0.1085, hi: -0.0780 },
    { k: "from halving the length",     v: -0.0213, lo: -0.0394, hi: -0.0031 },
  ],
  readers: [
    { reader: "Qwen2.5-7B-Instruct",     n: 2728, full: 0.6081, darkF1: 0.4937, v: -0.1144, lo: -0.1317, hi: -0.0972 },
    { reader: "Granite-3.1-8B-Instruct", n: 2728, full: 0.5764, darkF1: 0.4647, v: -0.1118, lo: -0.1298, hi: -0.0941 },
  ],
  diff: { v: 0.0026, lo: -0.0197, hi: 0.0249 },
};

// extraction attack (numbers.json)
const EXTRACT = { full: 36.4, dark: 0.0, dark_ub: 0.1 };

// tab_budget.tex (main set, n = 112)
const BUDGET = {
  ratios: [0.10, 0.15, 0.25, 0.50, 0.75],
  tokens: [656, 1033, 1913, 3869, 5830],
  full: { f1: 0.7189, tokens: 7964 },
  series: [
    { id: "DARK",      name: "DARK",                      v: [0.4357, 0.4681, 0.5116, 0.6366, 0.6158] },
    { id: "quad4_del", name: "Delete, not rename",        v: [0.3297, 0.3788, 0.3955, 0.5205, 0.5086] },
    { id: "BCL",       name: "Anchor line kept",          v: [0.2304, 0.2052, 0.2310, 0.4308, 0.5576] },
    { id: "ABL",       name: "Global alias",              v: [0.2304, 0.2052, 0.2488, 0.4219, 0.5512] },
  ],
};

// tab_ablation_alias.tex: rename vs delete, everything else fixed
const RENAME = [
  { k: "IoT logs · all",                 n: 2728, v: 0.1795, lo: 0.1643, hi: 0.1945, grp: "all" },
  { k: "… question names an account",    n: 1500, v: 0.3273, lo: 0.3040, hi: 0.3513, grp: "acct" },
  { k: "… question names a record ID",   n: 1228, v: -0.0010, lo: -0.0105, hi: 0.0086, grp: "none", ns: true },
  { k: "Main set (112 cases)",           n: 112,  v: 0.1161, lo: 0.0446, hi: 0.1875, grp: "acct" },
  { k: "LongBench · topical (names nothing)", n: 300, v: 0.0013, lo: -0.0002, hi: 0.0042, grp: "none", ns: true },
  { k: "LongBench · single-hop",         n: 300,  v: 0.7933, lo: 0.7430, hi: 0.8426, grp: "acct" },
  { k: "LongBench · two-hop",            n: 300,  v: 0.6733, lo: 0.6200, hi: 0.7256, grp: "acct" },
];

// tab_factorial.tex
const FACTORIAL = {
  rows: ["Window (account ± 2 lines)", "Whole record"],
  alias: [0.4144, 0.4934], del: [0.2570, 0.3142],
  aliasEffect: [[0.1574, 0.1434, 0.1714], [0.1792, 0.1640, 0.1944]],
  blockEffect: { alias: [0.0790, 0.0638, 0.0937], del: [0.0572, 0.0457, 0.0685] },
  interaction: [0.0217, 0.0106, 0.0325],
};

// 09_discussion.tex: detector recall sweep (500 cases)
const RECALL = {
  n: 500,
  points: [ { miss: 0, leak: 0.0 }, { miss: 1, leak: 7.8 }, { miss: 5, leak: 36.4 }, { miss: 10, leak: 58.4 } ],
  f1Range: [0.491, 0.510],
};

// 08_analysis.tex: anchor block size
const BLOCK = [
  { q: "Names an account", small: 0.370, large: 0.257 },
  { q: "Names a record ID", small: 0.724, large: 0.395 },
];

// tab_scope.tex
const SCOPE = [
  { c: "Question names no entity (topical)", b: "Rule not needed", m: "+0.0013 (n.s.)", ok: true },
  { c: "Anchor is not itself protected", b: "Operation barely matters", m: "0.6416 vs 0.6473", ok: true },
  { c: "Answer outside the fallback window", b: "Refill order decides", m: "0.6733 two-hop", ok: true },
  { c: "Anchor record longer than 20 lines", b: "Record spends the budget", m: "0.257 multi", ok: true },
  { c: "Anchor and answer in different records", b: "Routing keeps wrong record", m: null },
  { c: "Two entities share one identifier", b: "Anchor is ambiguous", m: null },
  { c: "Alias map disclosed to the reader", b: "Full recovery by design", m: null },
  { c: "Many prompts seen by one provider", b: "Cross-prompt linkage", m: null },
];


// Short labels for the scope tiles (tab_scope.tex)
const SCOPE_SHORT = ["No account in the question", "Account is not secret", "Answer outside the window", "Record over 20 lines",
  "Answer in another record", "Two users, one ID", "Alias map leaked", "Many prompts, one provider"];

// Prior work, placed by what each approach keeps (conceptual map; numbers on click come from tab_external.tex)
const PRIOR = [
  { id: "full", name: "Send everything", secret: 0, pointer: 1, kind: "full", what: "No protection, no shortening." },
  { id: "mask_llmlingua2", name: "Masking / redaction", secret: 1, pointer: 0, kind: "mask", what: "Black out every secret, then compress." },
  { id: "Quito-X", name: "Quito-X", secret: 0, pointer: 1, kind: "pub", what: "Keeps lines that look relevant." },
  { id: "CPC", name: "CPC", secret: 0, pointer: 1, kind: "pub", what: "Keeps sentences that look relevant." },
  { id: "LongLLMLingua", name: "LongLLMLingua", secret: 0, pointer: 1, kind: "pub", what: "Drops tokens, question-aware." },
  { id: "LLMLingua-2", name: "LLMLingua-2", secret: 0, pointer: 1, kind: "pub", what: "Drops tokens with a small classifier." },
  { id: "Provence", name: "Provence", secret: 0, pointer: 1, kind: "pub", what: "Prunes context with a trained model." },
  { id: "Selective Context", name: "Selective Context", secret: 0, pointer: 1, kind: "pub", what: "Drops low-information text." },
  { id: "LexComp_preprint", name: "LexComp", secret: 0, pointer: 1, kind: "pub", what: "Lexical compression (preprint)." },
  { id: "DARK", name: "DARK (ours)", secret: 1, pointer: 1, kind: "dark", what: "Rename the secret, keep its record." },
];

// Talk plan: 25:00 in total. group = part label shown in the side rail.
const SECTIONS = [
  { id: "title",    title: "Title",                   min: 0.75, group: "" },
  { id: "devices",  title: "Device logs",    min: 1.25, group: "Problem" },
  { id: "threat",   title: "Who sees it",        min: 1.0,  group: "Problem" },
  { id: "jobs",     title: "One value, two jobs", min: 1.0,  group: "Problem" },
  { id: "demo",     title: "Four prompts", min: 2.0,  group: "Problem", clip: "clip1_problem" },
  { id: "fixes",    title: "Both fixes fail",         min: 1.0,  group: "Problem" },
  { id: "prior",    title: "Prior work",              min: 1.25, group: "Problem" },
  { id: "rule",     title: "The DARK rule",           min: 1.5,  group: "Method", clip: "clip2_method" },
  { id: "fit",      title: "What fill means",         min: 1.0,  group: "Method" },
  { id: "record",   title: "Whole record",   min: 1.25, group: "Method" },
  { id: "alias",    title: "Keyed aliases",           min: 1.25, group: "Method" },
  { id: "setup",    title: "How we test",             min: 1.5,  group: "Evidence" },
  { id: "frontier", title: "Main result",      min: 1.75, group: "Evidence", clip: "clip3_evidence" },
  { id: "persrc",   title: "Per log source",          min: 1.25, group: "Evidence" },
  { id: "cost",     title: "What it costs",           min: 1.25, group: "Evidence" },
  { id: "extract",  title: "Extraction",       min: 1.0,  group: "Evidence" },
  { id: "budget",   title: "Any budget",              min: 1.0,  group: "Evidence" },
  { id: "when",     title: "When it matters",   min: 1.5,  group: "Scope", clip: "clip4_scope" },
  { id: "design",   title: "Design choices",      min: 0.75, group: "Scope" },
  { id: "recall",   title: "Detection limit",        min: 1.25, group: "Scope" },
  { id: "limits",   title: "Other limits",            min: 1.0,  group: "Scope" },
  { id: "wrap",     title: "Take-aways",              min: 1.0,  group: "" },
];

// Speaker notes while a game is open inside its talk page (G opens it, Esc returns to the slide).
const LIVE_NOTES = {
  rule: [
    "Let us try the rule together. I play the rule, and you tell me what to do.",
    "I press Start. A piece of the log appears. Two questions: is it sensitive? Does the question need it?",
    "Call it out: rename, delete, keep, or fill. I press 1, 2, 3 or 4. There is no clock in live mode.",
    "If someone says delete for the account: see the result. No leak, but the question points nowhere. That is why we rename.",
    "After four or five pieces, I press 'Let the rule finish' to save time.",
    "Now the four checks. The secret stays in. The question still points. The answer is kept. The prompt fits the budget.",
  ],
  crack: [
    "Now you are the attacker. You know the list of customers, and you caught one stand-in with its real name.",
    "Round A, no key. I press the sorting attack. Every line is straight. All names are recovered: 100 percent.",
    "Now I switch to the secret key and try the same attack.",
    "The clue does not help any more. We get about one in five right, the same as guessing.",
    "I press 'Run 1,000 keys'. It settles near 20 percent. On the real benchmark we measured 19.1 percent.",
  ],
  catch: [
    "Now you are the detector. Can I have a volunteer? Or call out the secrets, and I will click.",
    "Log lines move to the chatbot on the right. Click every account number and every name before it crosses the wall.",
    "Record IDs, devices and readings are not secret. Clicking them is a false alarm.",
    "Live mode is 25 seconds.",
    "Here is the result. The miss rate turns into cases that leak. Missing even a few secrets leaks many cases.",
    "And the answer score does not change. That is why the detector must be very good.",
  ],
};

// Speaker notes: short, plain sentences that are easy to read aloud (about 2,300 words in total).
const NOTES = {
  title: [
    "Hello everyone, and thank you for coming.",
    "This is joint work by Yukun Wen and Shijie Zeng, at Khalifa University.",
    "Our title is: Keeping the Referent in the DARK.",
    "In simple words: how can we ask a chatbot about a log, without sending the customer's account to the chatbot?",
    "Here are the four numbers we will explain today.",
    "Zero leaks. Almost the same answer quality as the best compressor. The answer record is always kept. And we tested this on 2,728 cases.",
  ],
  devices: [
    "Let us start with where the data comes from.",
    "Think of a smart home. A speaker, a camera, a doorbell, a smart lock, a thermostat, lights, a plug, and a Wi-Fi router.",
    "Every one of these devices writes a log. A log is a list of events, one line at a time.",
    "Let me click on a device. You can see its log line being written.",
    "Look at the end of the line. It names the customer, here Alan. In our real test logs it is an account ID, an e-mail or a phone number.",
    "That is normal. The vendor needs to know which customer owns which device.",
    "The log goes from the home to the vendor's cloud. Then it is stored in an operations log.",
    "Then an engineer reads it, for example to fix a problem.",
    "And today, the engineer often asks a chatbot for help. That is the last step, on the right.",
  ],
  threat: [
    "So who can see the log?",
    "Everything in the dashed box is inside the company. The company is allowed to see Alan's name.",
    "But the chatbot runs outside the company. It belongs to another provider.",
    "Without protection, Alan's real name crosses this line. You can see it in the red chip.",
    "Now I switch to 'With DARK'. Only 'User A' crosses the line.",
    "What is User A? A stand-in name. DARK swaps the real name out before the prompt leaves. The map back to Alan stays inside the company.",
    "Who might attack? Four kinds. The prompt reader reads every prompt and looks for secrets. This is our main attacker, and we also let a model help him.",
    "The rank attacker knows the real names, and tries to work out who each stand-in is. We test him on the alias page.",
    "Two attackers are out of scope. A linker collects many prompts and links the ones about the same person. A map thief steals the Alan to User A map from inside the company.",
  ],
  jobs: [
    "Here is the heart of the problem. The name Alan has two jobs at once.",
    "Job one: it is a secret. It must not leave the company.",
    "Job two: it is a pointer. The question needs it to find Alan's record among the three.",
    "Let me press Play. First, send it as is. The question finds record one, so the answer is right: porch camera. But Alan's name leaves the company. Job one fails.",
    "Second, black it out. Nothing leaks. But now all three records look the same, so the question points nowhere. The model guesses: hall lamp. Job two fails.",
    "Third, DARK renames Alan to User A, in the question and in the log. The question still finds record one, and the chatbot never sees the real name. Both jobs are done.",
    "This example is made up. In our test set the secrets are account IDs, e-mails and phone numbers, but the problem is exactly the same.",
  ],
  demo: [
    "Here is a longer example. It is made up, but it looks like a real log, with three customers: Alan, Bob and Carol.",
    "The question is: which device belongs to Alan?",
    "The answer is on line 6: porch camera.",
    "First, the original log. The model can answer. But look at the red values. The names and e-mails are all sent out.",
    "Second, black out. Every secret is replaced with black boxes. Now nothing leaks.",
    "But look at the question. It also has a black box. Three records now look the same. So the question points nowhere. The model just guesses.",
    "Third, shorten. The log must be cut to half its length. A normal compressor keeps lines that look important, like warnings and errors.",
    "The device line looks boring, so it is cut. The model gives a wrong answer. And Alan's name still leaks.",
    "Now let me press 'Watch DARK work'. There are five steps.",
    "Step one: find the secrets. Step two: rename Alan in the question. He becomes User A. The log uses the same new name.",
    "Step three: delete the other secrets, like Bob, Carol and all the e-mails, because the question does not need them.",
    "Step four: keep Alan's whole record. Step five: fill the rest of the space, up to half the length.",
    "Now all four checks are green. The secret stays inside. The question points to the right record. The answer is kept. And the prompt fits the budget.",
  ],
  fixes: [
    "These are the measured numbers, on all 2,728 test cases.",
    "Let me reveal them one by one.",
    "Black out: zero percent of cases leak. Good. But the answer quality, F1, is only 0.17. Very low.",
    "Shorten, with Quito-X, the best compressor we tested: F1 is 0.48. Good. But 98 percent of cases leak.",
    "DARK: F1 is 0.49, and zero percent leak.",
    "One more point. Every method still gives an answer. The model never says 'I cannot find the account'. So the user gets no warning.",
  ],
  prior: [
    "Let me place prior work on a simple map.",
    "Left to right: does the secret leak, or does it stay inside?",
    "Top to bottom: does the question keep its pointer to the right record?",
    "Compressors are at the top left. They keep the pointer, because they keep the account. But that means they leak it.",
    "We tested seven of them. Click any box to see its numbers. For example, LLMLingua-2: F1 0.27, and 100 percent leak.",
    "Masking is at the bottom right. Safe, but the pointer is lost.",
    "No method was in the top right corner. That is the gap we fill. DARK is the only box there.",
  ],
  rule: [
    "So how does DARK work? It is one simple rule.",
    "For every piece of the log, we ask two questions.",
    "First: is it sensitive? Is it on the secret list, like a name or an e-mail?",
    "Second: is it needed? Is it inside the record the question asks about?",
    "That gives four cells. Let me press Play.",
    "Sensitive and needed: rename it. Alan becomes User A, in the question and in the log. So they still match.",
    "Sensitive and not needed: delete it. Bob is another customer, and the question does not ask about him.",
    "Needed and harmless: keep it. That is Alan's whole record, where the answer, porch camera, lives.",
    "Harmless and not needed, like 'status: online': fill. Fill means optional. It goes in only if space is left. The next page shows how.",
    "The rule needs no training and no extra model. It runs before the prompt is sent.",
    "Now press G, and let us play the rule together.",
  ],
  fit: [
    "What does 'fill' mean exactly? It happens in two steps.",
    "In step four, Act, every line gets a mark. R for rename, D for delete, K for keep, and F for fill. Fill means: harmless, and the question does not need it.",
    "In step five, Fit, we pack the budget. Here it is half the log. Let me press 'Pack it'.",
    "First, Alan's record goes in. These lines are never dropped.",
    "Then the fill lines go in, one by one, until the budget is full.",
    "Whatever is left is left out.",
    "Let me drag the budget slider down. At a small budget, Alan's record alone no longer fits. That is one of the two ways DARK can fail, and we come back to it at the end.",
  ],
  record: [
    "Why do we keep the whole record, and not just one line?",
    "In these logs, the answer is usually a few lines below the customer's name.",
    "Click 'Nothing'. If we only rank lines, the record with the answer survives in 47.5 percent of cases. Less than half.",
    "Click 'Name line'. Protecting only that one line helps a little: 57.6 percent.",
    "Click 'Whole record'. Now the answer record is kept in 100 percent of cases.",
    "The table below shows three links. The answer must survive. Different people must stay different. And the question must match the log.",
    "DARK keeps all three. If we break any one link, F1 falls to between 0.31 and 0.35.",
  ],
  alias: [
    "Now, how is the map made, and why does it need a secret key?",
    "At the top: step one, the names in this log. Step two, hand out letters. Step three, the map. Step four, the same map is used in the question and in the log.",
    "Without a key, the letters go in alphabetical order. Alan gets User A, Bob gets User B, and so on.",
    "That is predictable. An attacker who knows the names can just sort them. Every line is straight. Every name is recovered: 100 percent.",
    "Now I switch to a secret key. The key shuffles the order. Press 'New key' a few times: the map changes, and the lines cross.",
    "The map and the key never leave the company.",
    "Let me run 1,000 keys. The attacker now gets about 20 percent right. That is a random guess, one in five.",
    "On the real benchmark, we measured 19.1 percent.",
    "Now press G. Your turn to be the attacker.",
  ],
  setup: [
    "Now let us look at the experiments. Here is how one test works. You can click each box.",
    "We start with an IoT log. The median length is about 7,000 tokens.",
    "Then we have a question. It names one account, or one record ID.",
    "Then every method shortens the log to the same budget: half the length.",
    "Then a language model reads the short log and answers. We use Qwen 2.5 7B. We also check with a second model, Granite 3.1 8B.",
    "Finally we score two things. F1 tells us how good the answer is. Leak tells us if any protected value can still be recovered from the prompt.",
    "Below are the six log sources. In total, 2,728 test cases. Some sources have short logs, around 2,000 tokens. One has logs over 18,000 tokens.",
  ],
  frontier: [
    "This is our main result. Let me build it step by step.",
    "The x-axis is leak. Left is good. The y-axis is answer quality. Up is good. So the best place is the top left.",
    "Step one: send everything. High quality, but 100 percent leak.",
    "Step two: the published compressors. All of them are on the right. They leak in about 89 to 100 percent of cases.",
    "Step three: masking. It is on the left, so no leak. But it is near the bottom.",
    "Step four: DARK. It is at zero leak, and at the same height as the best compressor, Quito-X.",
    "On the right you see the numbers. The difference is about 0.01 F1. The 95 percent interval goes from below zero to above zero. So we cannot say one is better. They are equal within the noise.",
    "If I click 'Names an account', Quito-X looks better. But that is because it sends the account in the clear.",
    "If I click 'Names a record ID', DARK is clearly better.",
  ],
  persrc: [
    "Does this hold on every log source?",
    "Each row is a method. Each column is a source. Darker blue means a higher score.",
    "I can sort by any column. Let me click a row to compare that method with DARK.",
    "On the right, each line connects DARK, in blue, with the other method.",
    "The scores move a lot between sources. Some logs are simply harder.",
    "But no source flips the order between DARK and the best method that does not leak.",
  ],
  cost: [
    "Protection is not free. Let us be honest about the cost.",
    "Sending the whole log openly gives F1 0.61. DARK gives 0.49. So we lose 0.11.",
    "The waterfall splits this loss into two parts.",
    "Hiding the account costs 0.09. That is most of it.",
    "Making the log half as long costs only 0.02.",
    "So the price is privacy, not compression.",
    "Let me switch to the second model, Granite. The total cost is almost the same: 0.11.",
    "The small chart on the right shows both costs. The difference between them is close to zero.",
  ],
  extract: [
    "We also attacked the prompts directly.",
    "We asked a language model to find the hidden account numbers. Let me run the attack.",
    "Each square is one percent of the protected values.",
    "On the original log, the model finds 36 percent of them.",
    "On DARK prompts, it finds none. Zero percent. The 95 percent upper bound is 0.1 percent.",
  ],
  budget: [
    "What if we change the budget? Let me drag the slider.",
    "At 10 percent of the log, DARK is on top.",
    "At 25, 50 and 75 percent, DARK is still on top.",
    "The best point for DARK is 50 percent. After that, the extra text is mostly noise.",
    "Note: this chart uses our smaller main set, with 112 cases.",
  ],
  when: [
    "Now, when does renaming really matter?",
    "We split the test cases by the type of question.",
    "On the left, the question names a hidden account. On the right, it names a normal record ID, which is not secret.",
    "Right of the zero line means DARK is ahead.",
    "On the left, most compressors are ahead of DARK. Why? Because they send the real account in the clear. That is exactly the leak we want to stop.",
    "On the right, DARK is ahead of every published compressor.",
    "Let me switch to the second tab: rename versus delete, with everything else fixed.",
    "When the question names the hidden account, renaming wins by 0.33 F1.",
    "When the question names nothing secret, there is no difference.",
    "On LongBench two-hop questions, deleting gives F1 zero, even though the answer text is still there 96 percent of the time. The model cannot tell which record is meant.",
  ],
  design: [
    "We made two design choices: keep the whole record, and rename instead of delete.",
    "Here we cross the two choices.",
    "Both lines go up, so keeping the whole record helps.",
    "The blue line is always above the grey line, so renaming helps.",
    "Renaming helps two to three times more than the record choice. Together they add up, with a small extra gain.",
  ],
  recall: [
    "Now the limits. The first one is important.",
    "Our zero leak depends on one thing: we must find every secret first.",
    "If the detector misses a secret, that secret is not renamed. So it leaks.",
    "Let me drag the slider. If the detector misses one secret in a hundred, about 8 out of 100 cases leak.",
    "If it misses one in twenty, 36 cases leak. One in ten, 58 cases leak.",
    "And the answer quality barely changes, from 0.49 to 0.51. So you would not notice it from the score.",
    "The message: in a real system, the detector must be very good.",
    "Now press G. Can I have a volunteer to be the detector?",
  ],
  limits: [
    "The second limit is large records.",
    "If a record is longer than about 20 lines, the record uses up the budget by itself.",
    "Then the answer can fall outside. For account questions, F1 drops from 0.37 to 0.26.",
    "On the right are eight conditions. Four are measured. Four are not measured yet.",
    "For example: two users sharing one ID, or the alias map being leaked.",
    "We list them on purpose, so the claim is clear.",
    "Finally, all tests use built logs, one question at a time. We have not tested real customer data.",
  ],
  wrap: [
    "Let me sum up with three points.",
    "One: rename, don't delete. A keyed alias keeps the question pointing to the right record. We got the same quality as the best compressor, with zero leaks.",
    "Two: keep the whole record. Then the answer record is kept every time.",
    "Three: know the limits. Detection must be very good, very large records are hard, and we only tested built logs.",
    "The account was the obstacle. But it was also the pointer to the answer.",
    "The paper, the video and the demo are linked on this page.",
    "Thank you. We are happy to take your questions.",
  ],
  play: [
    "Bonus page, for after the talk or for anyone reading the dashboard alone. During the talk, press G on slides 7, 9 and 18 to play the same games live.",
    "Level one: you are the rule. Sort twelve pieces of the log into rename, delete, keep or fill, against the clock.",
    "Then the prompt is sent, and you see if the secret stayed in, the question still points to the record, the answer survived, and it fits the budget.",
    "Level two: you are the attacker. Match aliases to real accounts. Without a key, sorting wins every time. With a key, you are back to guessing, about one in five.",
    "Level three: you are the detector. Click every secret before its log line reaches the chatbot. Each one you miss is a leak, and the answer score would not warn you.",
  ],
};

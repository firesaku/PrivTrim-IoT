# DARK talk dashboard (25 minutes, 20 pages)

Open `index.html` in Chrome or Edge. It works offline and has no dependencies. Keep this folder at
`PrivTrim-IoT/final-pre/Dashboard/`, because the paper, video and demo links on the last page are relative.

The page shows little text: headlines, labels and numbers. What to say lives in the speaker notes (press `N`) and
in **`speaker_script.md`**, which has short, plain sentences, about 2,250 words, about 90–110 words per minute.

## Pages

| # | Page | Time | What you can do |
|---|---|---|---|
| 1 | Title | 0:45 | The key numbers count up; **Start the talk** also starts the timer |
| 2 | Device logs | 1:15 | Click a device photo: its log line types out and travels home → cloud → log → engineer → LLM |
| 3 | Who sees it | 1:15 | Toggle *Without / With DARK*: the real account or only the alias crosses the company line; attacker cards jump to their results |
| 4 | Four prompts | 2:00 | Original / Black out / Shorten / DARK, plus **Watch DARK work** (5 steps you can step through) |
| 5 | Both fixes fail | 1:00 | Click each column to reveal its leak ring and F1 bar (good for asking the audience to guess first) |
| 6 | Prior work | 1:15 | 2×2 map (secret kept × pointer kept); click any method for its numbers |
| 7 | The DARK rule | 1:45 | Click a cell, or **Play**, to light up rename / delete / keep / fill in the log |
| 8 | Whole record | 1:15 | Switch what is protected: the record diagram, big % and 100-square waffle update |
| 9 | Keyed aliases | 1:15 | No key vs secret key line diagram; **Run 1,000 keys** converges to about 20% |
| 10 | How we test | 1:30 | Click the pipeline boxes; bars for the six log sources |
| 11 | Main result | 1:45 | Build the scatter in 4 steps; split by question type; DARK vs Quito-X panel |
| 12 | Per log source | 1:15 | Sortable heatmap; click a row to compare with DARK per source |
| 13 | What it costs | 1:15 | Waterfall: send everything → hide → halve → DARK; Qwen / Granite toggle |
| 14 | Extraction | 1:00 | **Run the attack**: 36.4% of squares turn red on the original log, none on DARK |
| 15 | Any budget | 1:00 | Slider (or click the chart) across 10–75% budgets |
| 16 | When it matters | 1:30 | Tabs: Δ by question type, and rename vs delete |
| 17 | Design choices | 0:45 | Animated 2×2 interaction plot |
| 18 | Detection limit | 1:15 | Drag the miss-rate slider (or click the chart); 100-case waffle |
| 19 | Other limits | 1:00 | Record-size slope; measured vs not-measured tiles (hover for details) |
| 20 | Take-aways | 1:00 | Three numbers, links, thank you, image credits |

Pages 4, 7, 11 and 16 each have an optional 1-minute video clip (`V`). Play one only if you are ahead of time.

## Keyboard

| Key | Action |
|---|---|
| `←` / `→` | Previous / next page |
| `Home` / `End` | First / last page |
| `T` | Start or pause the talk timer |
| `N` | Show or hide speaker notes |
| `V` | Play this page's clip |
| `D` | Dark mode |
| `F` | Full screen |

Charts have a **Table** button that shows the same numbers as a table.

## Data

All numbers are in `data.js`, copied from `../paper/tables/*.tex` and `../paper/sections/*.tex`. Some things on the
pages are not measurements:

- **The dashed curve on page 18** is a fit to the three measured points. The page labels it as illustrative.
- **The page-4 log and the model replies** are synthetic, and the page says so.
- **The prior-work map on page 6** places each method by what it does (concept), not by its measurements. The numbers you get when you click a method are measured.

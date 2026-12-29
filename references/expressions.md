# 20 Character Expressions Reference (`kit/heroWorlds.ts`)

Visual sheet rendered directly from the live `drawWorldHero` canvas engine: **[expressions_sheet.jpg](./expressions_sheet.jpg)**  
Re-render anytime: `cd engine && npx.cmd remotion still src/index.ts expressions-sheet ../references/expressions_sheet.jpg --image-format=jpeg --frame=0`

## Rules for Expressive Acting
- **Hard 0–2 frame snaps on stressed words:** Never crossfade between expressions. Snap directly on the stressed syllable of the narration or actor dialogue (`t < 8.4 ? "smug" : "shock"`).
- **Pair with arm + look + mouth:** Every `HeroExpr` works cleanly both silent (idle mouth) and talking (`visemeAt(t, speaker)`).
- **Multi-character reactions:** While Speaker A delivers a line, Speaker B listens with silent reactive expressions (`skeptic` → `angry` → `shock` → `deadpan`).

## Complete 20-Expression Catalogue (`HeroExpr`)

| # | Name | Eyes & Brows | Emotional Accents & Mouth | Best Story Beat |
|---|---|---|---|---|
| 01 | `smile` | Glossy ink eyes, relaxed curved brows | Warm cheek blush, gentle upward smile | Friendly intro, calm listening |
| 02 | `grin` | Glossy ink eyes, lifted brows | Warm blush, wide white-tooth grin | Triumph, proud reveal, callback punchline |
| 03 | `smug` | Half-lidded slanted upper lids | Cocky lopsided smirk | Overconfident rival, "easy money" brag |
| 04 | `stern` | Glossy eyes, furrowed inward brows | Tight flat serious line | Warning, stakes, authority/boss |
| 05 | `wow` | Large white oval eyes, high brows | Open vertical `O` mouth | First sight of scale / awe |
| 06 | `focus` | Slanted determined lids, angled brows | Tight tilted smirk | Inspecting gauge, lining up a move |
| 07 | `laugh` | Happy `^ ^` closed squint arcs | Cheek blush, big open laugh + tongue | Mocking rival, comedic payoff |
| 08 | `shock` | Giant wide eyes, pinpoint pupils, high brows | Blue sweat drop, huge open `O` | Sudden failure, physics collapse begins |
| 09 | `angry` | Slanted sharp sclera, hard V-brows | Red anger vein tick, clenched teeth | Frustration, heated rival retort |
| 10 | `sad` | Watery glossy highlight eyes, droopy inner brows | Downturned frown | Defeat, loss, empathy beat |
| 11 | `confused` | One big eye + one squinted eye, uneven brows | Crooked wavy mouth | Paradox hook ("wait, how?") |
| 12 | `skeptic` | Flat half-lids glancing sideways, 1 raised brow | Flat unimpressed line | Calling BS on a bold claim |
| 13 | `panic` | Asymmetrical jittering wide eyes, high brows | Dual sweat drops, wide panicked teeth box | Mid-collapse chaos, fleeing debris |
| 14 | `whisper` | Shifty side-glancing narrow eyes | Small offset `o` mouth | Secret reveal, sly aside |
| 15 | `proud` | Closed happy `^ ^` eyes, puffed high brows | Warm blush, beaming toothy grin | Master builder vindicated |
| 16 | `exhausted` | Heavy low lids, sagged droopy brows | Purple under-eye bags, downturned line | Aftermath of disaster, worn out |
| 17 | `idea` | Bright wide eyes with gold star glints | Yellow 4-point spark gleam, excited grin | "Aha!" engineering breakthrough |
| 18 | `evil` | Sharp slanted lids, wicked V-brows | Sly lopsided toothy sneer | Mischievous sabotage / pulling keystone |
| 19 | `cringe` | Tightly squeezed `> <` eyes, pinched brows | Zig-zag grimace | Bracing for impact / flying debris |
| 20 | `deadpan` | Heavy flat horizontal lids, flat brows | Straight flat line | Dry comedic button / humiliated rival |

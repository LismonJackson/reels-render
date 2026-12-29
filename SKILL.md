---
name: ag-cartoon-world-studio
license: MIT
description: Make narrated cartoon videos in the "2D outlined cast inside a 3D miniature world" style, end to end in code - researched script, local voice with word-timed captions and lip-sync, procedural 3D sets, synthesized score and effects, finished MP4. Built for Instagram reels (9:16, 1080x1920, 90 to 120 s) and also does 16:9. Use when someone asks for a cartoon explainer, a history or science reel, a narrated short for Instagram, TikTok or YouTube Shorts in this style, a batch of such reels, or names this skill.
---

# ag-cartoon-world-studio 7.1

A studio in a folder. A yellow-outlined 2D narrator walks through small 3D sets while a voice tells a true story,
with word-by-word captions. Everything is made here: no stock footage, no image or video models, no downloaded music.

Two ways to make a video. Pick by the request.

| | Reel pipeline (default) | Classic pipeline |
|---|---|---|
| Use for | Instagram reels, shorts, batches, anything made in Claude's cloud workspace | a single showpiece world dressed with downloaded CC0 models |
| Sets | procedural, written with `engine/src/reel/kit.ts` | Poly Haven and poly.pizza models |
| Renderer | `tools/reel_render.mjs` (headless Chrome, software WebGL, parallel, resumable) | Remotion |
| Needs | Node 20+, Chrome, ffmpeg, Python 3. No GPU, no asset hosts | a GPU or a lot of patience, plus polyhaven.com / poly.pizza access |
| Read | this file, then `references/reel-kit.md` | `references/classic-pipeline.md` |

The rest of this file is the reel pipeline.

## Ground rules

1. **True stories only, checked before the voice is recorded.** Fetch a source page for every script and put its URL
   in a `# source:` line. Every number, date and name in the script must be on that page. If the page disagrees with
   the popular version of the story, the page wins. Current events get a search first, however well known they seem.
2. **Nothing is spent without being asked.** The voice is local Kokoro. If a paid voice service is connected, do not
   use it unless the person asks for it by name.
3. **Look before you render.** One contact sheet per reel (`--cuts`), read it, fix once. A full render costs minutes
   per reel; a sheet costs 15 seconds.
4. **Say what is draft and what is final.** Draft = 3D at 720x1280, 12.5 drawings a second. Final = `--q high` at
   `--fps 60` (or 25/30 if the person prefers smaller files).
5. **Real people appear only as generic cartoon figures** with a name label. No likenesses, no invented quotes.
6. **When working unattended** (the person is asleep or said not to ask): choose the reasonable reading, write the
   choice at the top of the report, keep `STATE.md` current so a restarted session can carry on.

## Setup (once per workspace)

```bash
tools/reel_doctor.sh --fix        # checks node, ffmpeg, Chrome, npm and pip packages; prints RESULT: PASS
```

The first voice run downloads the Kokoro model (340 MB) from the kokoro-onnx GitHub release into `models/`.
Work in a copy of this folder, never inside the installed skill: installed skill files are read-only.

## One reel, start to finish

```bash
ID=tesla
# 1. script (see "Writing the script")                      reels/$ID/script.txt
# 2. voice, word timings, cue times, lip-sync
python3 -X utf8 tools/reel_voice.py reels/$ID/script.txt --out engine/public/reels/$ID
# 3. the world (see "Building the world")                   engine/src/reel/reels/$ID.ts
python3 tools/reel_index.py && (cd engine && npx tsc --noEmit)
# 4. contact sheet: one still 0.6 s after every cut -> engine/out/reels/$ID/sheet.jpg  (READ IT)
node tools/reel_render.mjs $ID --cuts --cols 9 --tile 200
# 5. render, soundtrack, final MP4 with a format and loudness check -> out/$ID.mp4
tools/reel_make.sh $ID                    # draft: add nothing.  final: tools/reel_make.sh $ID --q high --fps 60
```

`reel_voice.py`, `reel_render.mjs`, `reel_audio.py` and `reel_assemble.py` each end with a `RESULT: PASS|FAIL` line.
Do not move on after a FAIL.

Thirty finished examples live in `reels/*/script.txt` and `engine/src/reel/reels/*.ts`. Copy the nearest one.

## Writing the script

```
# title: The night Tesla made his own lightning
# mood: wonder                      wonder | tension | playful | epic | mystery | calm  (picks the score)
# source: https://en.wikipedia.org/wiki/...
@hook sfx=zap
In {1899|eighteen ninety nine}, Nikola Tesla built a machine that made its own lightning.
@lab 0.4 sfx=tick,boom+0.6
...
```

- `@name` starts a shot; the world file has one `R.shot("name", ...)` for each. Optional number = extra pause in
  seconds before it. `sfx=` plays effects at the cue: `whoosh zap boom thunder rumble pop ding splash tick riser
  crackle wind crash beep chirp bubble drum`, each with an optional `+seconds` offset.
- `{shown|spoken}` shows one thing in the captions and says another. Use it for years, symbols and names the voice
  would mangle. Spell every other number in words.
- **Length:** 250 to 275 spoken words gives 92 to 107 s at the default pace. Under 245 words risks dropping below 1:30.
- **Shape:** 13 to 15 cues, one idea each, 5 to 9 s. The first sentence is the hook and must work with the sound
  off. Prefer the specific number to the adjective. End on a line that turns the story, not a summary.
- One fact per sentence, short sentences, no brackets, no lists of three adjectives. The voice reads full stops as
  beats, so use them.

## Building the world

A reel is one TypeScript file exporting a `ReelDef`. Read `references/reel-kit.md` before the first one: it has
the whole API on two pages. The conventions that prevent most bad frames:

- **Stage:** keep |x| < 1.5, z 0 to 6 empty for the narrator. Put the subject around z -6 to -14. Backdrop beyond -16.
- **A 9:16 frame is narrow.** At 10 m it is only about 4 m wide. Place characters by screen position
  (`sx` -1..1, `sd` metres from camera), not world x. Stack things vertically.
- **Cameras:** start from the `view.*` templates. `dist` is the camera's z, not the distance to the subject.
- **Sets carry state.** Give each set a `reset(T)` that hides and rewinds every prop; each shot's `act` then turns on
  only what it needs. A prop left visible by an earlier shot is the most common bug.
- **Labels:** at most one per shot, under 30 characters, facts only (date, place, name, number).
- **Glows wash out.** Keep `glowBall` halos small (1 to 3) unless the shot is about the flash. Printed textures
  (paper, maps, screens) use `MeshBasicMaterial` so room light cannot bleach them.

### Reading the contact sheet

Fix anything on this list, then re-check only the affected stills (`--stills 12,40`):

- a head or a prop cut by the frame edge, or the narrator hiding the subject
- a label sitting on a face or on the subject (captions avoid faces by themselves; check they do not hide the subject)
- a held prop cut off in mid-air (the character sprite has margins for props; a prop longer than about 400 design units needs more)
- a frame that is mostly one colour (camera inside an object, fog, a halo, a blown-out light)
- text on a prop that cannot be read at phone size
- a shot that looks the same as the one before it
- the first frame: it is the cover, it must show the subject and the narrator

## Rendering

| Setting | 3D size | Drawings/s | Time for a 95 s reel |
|---|---|---|---|
| `--q draft` (default) | 720x1280, scaled to 1080x1920 | 12.5, blended to 25 | about 12 min on 2 cores |
| `--q high --fps 25` | 1080x1920 | 25 | about 60 core-minutes (estimated from measured frame times) |
| `--q high --fps 60` | 1080x1920 | 60, characters redrawn every frame | about 2.3 core-hours (same estimate, 2.4 times the frames) |

Captions and labels are always drawn at 1080x1920. Renders are cut into 8-second segments and resume after a stop.
Each browser uses one core: `--workers` defaults to the core count.

**Many reels:** append ids to `logs/queue.txt` and start `tools/reel_queue.sh` in the background; it renders them one
by one and skips finished ones. In a cloud workspace background jobs stop a few minutes after the reply ends, so keep
working (or wait) while the queue runs, and restart it on the next turn.

**A big machine:** `tools/reel_premix.sh` stores each soundtrack as `engine/public/reels/<id>/mix.m4a`; `tools/package.sh`
builds `dist/reels-render-bundle.zip`. Unzip it on the machine, then: `bash tools/cloud_render.sh setup` (installs Node,
Chrome, ffmpeg), `bash tools/cloud_render.sh sheets` (a contact sheet per reel in `out/sheets/`, look at them first) and
`bash tools/cloud_render.sh render` (60 fps at 1080x1920 by default, `JOBS` reels at a time with `PER` workers each, into
`out/final/`). Thirty 100 s reels at 60 fps are about 70 core-hours.

**Captions never sit on a face.** For every shot the kit samples where each head (narrator, cast, extras) is on screen
and picks one caption position for the whole shot: the usual low centre line, else beside the head at the same height
(two lines if needed), else one step higher. `node tools/reel_render.mjs <id> --plan` prints the choice per shot
without drawing anything (`C` centre, `R`/`L` beside a head, `@0.565` = moved up).

## Delivering

`reel_assemble.py` verifies 1080x1920, H.264 High, yuv420p, the frame rate asked for, AAC 48 kHz, about -14 LUFS, peak under -1.5 dBFS.
Send each MP4 with a one-line caption. With each reel also give: a caption for the post, the source link, and one
sentence on anything simplified. Captions sit at 74% of the frame height or higher and labels at 20 to 30%, which
leaves the top and bottom edges clear for the Instagram interface.

## Files

```
SKILL.md                      this file
references/reel-kit.md        API for writing reel worlds (read before building)
references/classic-pipeline.md  the downloaded-asset / Remotion workflow
references/style.md, expressions.md, kit-api.md, set-dressing.md, realism-audio-direction.md   classic-pipeline detail
reels/<id>/script.txt         30 example scripts with sources
engine/src/reel/kit.ts        the reel kit        engine/src/reel/reels/<id>.ts   30 example worlds
engine/fast/                  page driver, caption overlay, Remotion shim for the fast renderer
tools/reel_voice.py  reel_render.mjs  reel_audio.py  reel_assemble.py  reel_make.sh     the pipeline
tools/reel_queue.sh  reel_premix.sh  cloud_render.sh  reel_doctor.sh  reel_index.py     batch and setup
tools/studio.py and the rest  classic pipeline
```

## Limits worth stating to the person

- The voice is a local neural voice (Kokoro). It is clear and steady, not an actor. A studio voice changes the feel
  more than any other single upgrade; offer it, do not assume it.
- Music and effects are synthesized. They suit the format and carry no licence risk, and they are simple.
- Extras are flat 2D figures; hands do not grip props; there is no dialogue between characters.
- Software rendering has no hardware anti-aliasing: thin bright lines can shimmer at draft quality.

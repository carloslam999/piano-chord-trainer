# Build tools

These scripts turned the Mutopia LilyPond scores into the song files in `songs/`. They were written for the two current pieces, so treat them as a starting point for new ones, not a finished pipeline.

## Files

- `parse_cdl.py`: parses a LilyPond score (`\parallelMusic`, english note names) into notes with timing, pitch and spelling, plus clef and 8va changes. Prints a check that every bar has the right length.
- `parse_noc.py`: the same for the Nocturne's simpler two-staff score, reusing `parse_cdl.py`.
- `build_cdl.py` + `cdl_addon.py`: earlier one-off build of the Clair de Lune page; holds its chord list (`C = {...}`), chord spellings and section notes.
- `build_site.py`: builds the site: `assets/trainer.js`, `assets/trainer.css`, `songs/*.js`, each song page and `index.html`. It reads the frozen pages in `base/` and the parsed notes in `src/`.
- `make_preview.py`: draws `assets/preview.png`, the image shown when a link is shared (needs Pillow).
- `src/`: the original Mutopia scores and the parsed note data.

## Re-running and publishing

Everything the build needs is in this folder: `base/` (the frozen first pages), `src/` (scores and parsed notes) and `src/imported/` (the output of `import_midi.py` for each imported piece, with a few hand-fixed chord spellings, so don't re-import an existing piece unless you mean to change it).

```bash
tools/publish.sh --dry-run          # rebuild everything, publish nothing
tools/publish.sh "Add a new piece"  # rebuild, commit and push, and upload the public copy if one is set up
```

`publish.sh` rebuilds the pages in this repo (the GitHub copy, hidden from search engines). If `tools/public.local.json` exists on the computer (it is not in git), it also builds a public copy for another domain into `tools/build-public/site`, with that domain's addresses and an email link instead of GitHub, and uploads it to Cloudflare with `wrangler` (needs Node.js and a one-time `npx wrangler login`).

## Adding a piece

1. Find the piece on the Mutopia Project and download its `.ly` file into `src/`.
2. Parse it and check the bar-length report is clean.
3. Write the chord list for each bar (symbol, Roman numeral, length in eighth notes) and the sections.
4. Write `songs/<id>.js` in the same shape as the existing ones, copy a song page to `<id>.html`, and add a card to `SONGS` in `index.html`.

## Importing from MIDI (newer pieces)

`import_midi.py` reads a Mutopia MIDI file (and the `.ly` file, only for the pickup length), splits the hands, spells notes in the key, adds clef changes, and suggests a chord for each bar, half bar or beat:

```bash
python3 import_midi.py src/new/fur-elise.mid src/new/fur-elise.ly out.json --show
```

Add `--key=major` or `--key=minor` when the key signature is ambiguous (Gymnopédie No. 1 is D major, the Moonlight Sonata is C♯ minor). Check the printed chord list, then add the piece to `PIECES` in `songs_extra.py` with its text, level, era and mood. `symmap` there corrects individual chord names.

## The Learn (beta) page

`learn.html` is built by `tools/learn_page.py` from the files in `tools/learn/`:

- `course.json`: units, lessons and steps. Step types: `info`, `free`, `note`, `meet`, `find`, `ear`, `switch`, `song` (a song moment: `song` id plus `from`/`to` bar numbers; the melody plays and waits for the learner's chords).
- `learn.js`, `learn.css`, `learn.html`: the page itself. Colours come from `theme.py`, so it matches the song pages.

A lesson's `teaches` list decides which songs unlock: a piece unlocks once every chord in it (reduced to its triad, so G7 counts as G) has been taught.
Progress lives in the browser's `localStorage` under `pct-learn`.

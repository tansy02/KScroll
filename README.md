# Kscroll

A swipeable feed for learning to read and speak tourist Korean: ordering food and drinks, cafés, paying, greetings, getting around and reading Hangul from zero. Same idea as [QuantScroll](https://github.com/tansy02/QuantScroll), different subject.

**Open it:** https://tansy02.github.io/KScroll/

## Install

- **iPad or iPhone:** open the link in Safari, tap Share, then **Add to Home Screen**.
- **Android:** open it in Chrome, then menu, **Add to Home screen** or **Install app**.
- **Computer:** open it in Chrome or Edge and use the install icon in the address bar.

Open it once while online. After that it works offline, audio included.

## What is in it

| Tab | What it does |
|---|---|
| Discover | 48 cards. Phrase cards have Say, Read (split any block into letters), Swap and Reply. Quick checks follow a few cards later |
| Read | 12-lesson Hangul course: hear, watch and trace each letter, then read blocks and menu words. Letter chart, block builder and weakest-first review |
| Explore | Topics and a searchable phrasebook |
| Practice | Spaced review, plus speaking, listening, reading, staff-question and price drills |
| Order | A sample Korean menu that builds your order as a sentence, plays it, or shows it to staff |
| You | Progress, saved cards, settings, and a code to move progress between devices |

Progress stays on the device. There is no account, server or tracking.

## Develop

Plain HTML, CSS and JavaScript, with no packages to install.

```bash
node tests/content.mjs   # checks sound guides and recordings
python3 build.py         # src/ -> docs/
python3 -m http.server -d docs 8000
```

Edit files in `src/`, never in `docs/`. To release, build, commit and push to `main`: GitHub Pages serves `docs/`, and installed copies offer the update. A new Korean line in `src/data.js` also needs a recording in `src/audio.json` (`[text, base64 MP3]`, one per line).

## Notes

- Voices are synthetic, made with [Supertonic 3](https://huggingface.co/Supertone/supertonic-3). The Korean has not been checked by a native speaker.
- Sound guides are simplified to match speech, so they can differ from official romanisation.
- Fonts: Do Hyeon and Gothic A1, SIL Open Font License (see `src/fonts`).

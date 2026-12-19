# guitar-theory

A free web app that teaches guitar theory through games. Hosted on GitHub Pages (use relative paths only). Currently HTML/CSS/JS (ES modules) with no build step.

## Commands

- Run: `python3 -m http.server 8000`, then open http://localhost:8000
- Test: `node --test`

## Layout

- `index.html`: home page (`css/home.css`, `js/home.js` for animation). `fretboard.html`: the Fretboard Notes game. `scales.html`: the Scales explorer (`js/scales.js`). `chords.html`: the Chords page (`js/chords.js`). `js/setup.js`: the neck settings the three neck pages share.
- `css/header.css`, `js/header.js`: the header (Learn/Practice menus, GitHub stars, finish picker), buttons, wave edges and decorations, shared by all four pages. Keep the header markup the same on every page, and start header-only CSS selectors with `header` so they cannot hit page elements.
- Colour themes ("finishes") are blocks of tokens at the top of `css/style.css`; the saved finish is applied by a one-line script in each page's `<head>`.
- `js/theory.js`, `js/game.js`: pure logic, tested. `js/fretboard.js`, `js/main.js`: DOM. `js/sound.js`, `js/storage.js`: audio and saving (`sanitize` is tested).
- Design tokens (colours, spacing, motion) are at the top of `css/style.css`. The headline font is in `fonts/`.

## Design

- Use any technology, library or tool that makes the site look better; you are not limited to HTML and CSS.
- Simple and lively: colour bands, wavy edges, chunky buttons, JS animation welcome.
- Short copy: each sentence fits on one line on desktop.
- Decorations are only picks and effect pedals. No mascot.
- Respect reduced motion.

## Skills

- Visual design or restyling: `frontend-design`.
- Checking a page for accessibility and UX problems: `web-design-guidelines`.
- Reviewing changes before a commit: `code-review`.

## Working rules

- Keep changes small and simple; this never rules out a tool that improves the design.
- Non-trivial logic (notes, intervals, scales, chords, fretboard positions) gets a test.
- Commit or push only when asked. Work on a branch, not directly on `main`.
- Never commit secrets (`.env`, keys, tokens).

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- When graphify-out/graph.json exists, use the graph before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. For a precise structural lookup, run a terse `file:line` command — `graphify def NAME`, `graphify callers NAME` / `graphify callees NAME` (add `--depth 3` for callers of callers), `graphify chain FROM TO`, `graphify importers FILE`, `graphify tests NAME`, or `graphify outline FILE`; `callers` already cross-checks with rg, so do not grep again to confirm. Use `graphify query "<question>"` for a broad question about how a feature spans files. Read raw files only for the lines these commands point to. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. When the answer is under a Markdown heading, `graphify section "<heading>"` prints that section's text, so the .md need not be opened. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.

## Notes

Plans and reminders live in NOTES.md (imported below). Update it when a task is finished or a new idea comes up.

@NOTES.md

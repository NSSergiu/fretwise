# guitar-theory

A free web app that teaches guitar theory through games. Plain HTML/CSS/JS (ES modules), no build step, no dependencies, hosted on GitHub Pages (use relative paths only).

## Commands

- Run: `python3 -m http.server 8000`, then open http://localhost:8000
- Test: `node --test`

## Layout

- `js/theory.js`, `js/game.js`: pure logic, tested. `js/fretboard.js`, `js/main.js`: DOM. `js/sound.js`, `js/storage.js`: audio and saving (`sanitize` is tested).
- Design tokens (colours, spacing, motion) are at the top of `css/style.css`.

## Working rules

- Keep changes small and simple; add no structure or dependencies before they are needed.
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

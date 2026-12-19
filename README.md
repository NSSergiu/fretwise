# Fretwise

**Learn guitar theory by playing.** Free games and tools for the notes, scales and chords on your neck.

No account, no ads, nothing to install. Open it and play.

Live site: https://nssergiu.github.io/fretwise/

![The Fretwise home page](docs/screenshots/index.png)

## The idea

Most guitar theory is taught on paper: staff notation, circles of fifths, long lists of rules.
But guitarists think in shapes on the neck.

Fretwise puts theory right on the fretboard, and turns it into short games.
One minute a round is enough to learn a little more each day.
You can play on 6, 7 or 8-string guitar or 4 or 5-string bass, in many tunings.

## What's inside

### Fretboard Notes (game)

Learn where every note lives on the neck.

- **Find the note**: the game names a note and a string. Click the right fret.
- **Name the note**: the game marks a fret. Say which note it is.
- Turn strings on or off to practise one string at a time.
- Hear each note with real guitar or bass samples.
- Score, streak and best streak keep you going.

![The Fretboard Notes game](docs/screenshots/fretboard.png)

### Scales

See any of 20 scales in any key, across the whole neck.

- Pick a root and a scale: major, minor, modes, pentatonics, blues and more.
- Show the notes or the scale degrees (1, ♭3, 5 …).
- See the notes and the whole and half steps of the scale.
- **Chords in this scale**: every chord the scale makes, with roman numerals and playable shapes.

![The Scales page](docs/screenshots/scales.png)

### Chords

Every chord on a root, with shapes you can actually play.

- Pick a root and one of 30 chord types.
- Step through playable shapes, or show the chord on the whole neck.
- Show the note names or the intervals.

![The Chords page](docs/screenshots/chords.png)

### For every page

- **Your instrument**: 6, 7 or 8-string guitar, 4 or 5-string bass, 12 or 24 frets.
- **Tunings**: Standard, Half step down, Drop D, DADGAD, Open G and more.
- **Finishes**: five colour themes named after guitar finishes: Lake Placid Blue, Sunburst, Goldtop, Olympic White, Black & cream.
- Your settings are saved in your browser.

## How to use it

1. Open the [live site](https://nssergiu.github.io/fretwise/).
2. Pick **Practice** to play a game, or **Learn** to explore scales and chords.
3. Set your instrument and tuning under the neck.
4. Turn the sound on to hear the notes.

## Run it locally

You need Python 3 (to serve the files) and Node.js (only for the tests).

```sh
python3 -m http.server 8000   # then open http://localhost:8000
node --test                   # run the tests
```

There is no build step and there are no dependencies.

## How it's built

Plain HTML, CSS and JavaScript (ES modules), hosted on GitHub Pages.

- `index.html`, `fretboard.html`, `scales.html`, `chords.html`: the four pages.
- `js/theory.js`, `js/game.js`: notes, intervals, scales, chords and game rules. Pure logic, with tests in `test/`.
- `js/fretboard.js`, `js/main.js`, `js/scales.js`, `js/chords.js`: drawing the neck and running each page.
- `js/header.js`, `css/header.css`: the shared header, menus and finish picker.
- `css/style.css`: colours, spacing and the five finishes.

## Coming next

- An interval ear-training game.
- A chord builder game.
- More finishes: Seafoam, Cherry, Candy Apple Red and more.

Ideas and bug reports are welcome in the [issues](https://github.com/NSSergiu/fretwise/issues).
If you like Fretwise, give it a ★ on GitHub.

## Credits

Headline font: Bricolage Grotesque, see [fonts/OFL.txt](fonts/OFL.txt) (SIL OFL 1.1).

Guitar samples: see [sounds/CREDITS.md](sounds/CREDITS.md) (CC BY 3.0).

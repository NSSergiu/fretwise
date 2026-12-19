# guitar-theory

Free games for learning the music theory guitar players need, starting with the notes on the fretboard.

Live site (once GitHub Pages is enabled): https://nssergiu.github.io/Guitar-theory/

## Pages

- `index.html`: the home page (two future games are placeholders).
- `fretboard.html`: the Fretboard Notes game.
- `scales.html`: every note of a scale on the neck, in any key, with the chords in it.
- `chords.html`: every chord on a root, with playable shapes.

Every page shares one header: Learn and Practice menus, a GitHub star button and a picker for five guitar-finish colour themes.

## Run locally

```sh
python3 -m http.server 8000   # then open http://localhost:8000
node --test                   # run the tests
```

No build step and no dependencies.

## Credits

Headline font: Bricolage Grotesque, see [fonts/OFL.txt](fonts/OFL.txt) (SIL OFL 1.1).

Guitar samples: see [sounds/CREDITS.md](sounds/CREDITS.md) (CC BY 3.0).

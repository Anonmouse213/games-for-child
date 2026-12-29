# Games for children

Free browser games for ages 2 to 10. No ads, accounts or tracking.

**Play:** https://anonmouse213.github.io/games-for-child/

The first page shows every game as a big picture tile. To install it as an app called My Games, open the link above and:

- **iPad (Safari):** tap Share, then Add to Home Screen.
- **Android (Chrome):** tap the three dots, then Add to home screen or Install.

It works offline. A game's pictures are saved about a minute after it is first opened.

## Add a game

1. Make a folder with the game's `index.html`, and link `../manifest.webmanifest` so it belongs to the same app.
2. Add a square `cover.webp` (900 by 900) to the folder. It should show what the game is without words.
3. Add its own `sw.js` so it works offline. `colour-tile/sw.js` is a good example. Start its cache names with the folder name.
4. Give it a home button that links to `../`.
5. Add its name and folder to `games.json`.

`python tools/icons.py` draws the app icon.

## Colour Tile

A colour-by-number game. Pick a numbered colour, its tiles light up, and tap or drag to fill them in.
There are 315 pictures (cartoon characters, animals and outdoor scenes), each in four sizes.

### Run it on a computer

There is no build step for the game itself. From this folder:

```
python -m http.server 8123
```

Then open http://localhost:8123/.

### Add pictures

This needs Python with Pillow and numpy. `WORK` is any folder outside the repo.

1. Add subjects to `colour-tile/tools/subjects.json`, then run `python tools/find_photos.py WORK/photos` from `colour-tile`.
   It downloads only CC0 and public domain photos and makes contact sheets.
2. Look at every sheet. Labelled wildlife photos include dead animals and photos with people in them.
3. Add the good ones to `tools/picks.json` as `"number@x,y,size|Title"`, where x and y are the middle of the crop
   (0 to 1) and size is its share of the shorter side.
4. For cartoon characters, edit `tools/cartoons.json` and run `python tools/cartoons.py WORK/toons`.
5. Run `python tools/build.py WORK/photos WORK/toons WORK/review` and look at the review sheets.

`tools/build.py` writes `pictures.json`, `img/`, `thumb/` and `CREDITS.md`, so don't edit those by hand.
`tools/cover.py` draws the picture for the games page.

### Picture sources

Characters are Microsoft's [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) (MIT licence). Photos are CC0 or
public domain, from iNaturalist and Openverse. See [CREDITS.md](colour-tile/CREDITS.md). The Grandstander font is under
the [Open Font Licence](colour-tile/fonts/LICENSE.txt).

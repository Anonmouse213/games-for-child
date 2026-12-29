# Games for children

Free browser games for ages 2 to 10. No ads, accounts or tracking.

**Play:** https://anonmouse213.github.io/games-for-child/

## Colour Tile

A colour-by-number game. Pick a numbered colour, its tiles light up, and tap or drag to fill them in.
There are 315 pictures (cartoon characters, animals and outdoor scenes), each in four sizes.

To install it, open https://anonmouse213.github.io/games-for-child/colour-tile/ and:

- **iPad (Safari):** tap Share, then Add to Home Screen.
- **Android (Chrome):** tap the three dots, then Add to home screen or Install.

It works offline once the pictures have been saved, about a minute after first opening it.

### Run it on a computer

There is no build step for the game itself. From this folder:

```
python -m http.server 8123
```

Then open http://localhost:8123/colour-tile/.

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

### Picture sources

Characters are Microsoft's [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) (MIT licence). Photos are CC0 or
public domain, from iNaturalist and Openverse. See [CREDITS.md](colour-tile/CREDITS.md). The Grandstander font is under
the [Open Font Licence](colour-tile/fonts/LICENSE.txt).

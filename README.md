# Games for children

Free browser games for ages 2 to 10. No ads, accounts or tracking.

**Play:** https://anonmouse213.github.io/games-for-child/

The first page shows every game as a big picture tile. To install it as an app called My Games, open the link above and:

- **iPad (Safari):** tap Share, then Add to Home Screen.
- **Android (Chrome):** tap the three dots, then Add to home screen or Install.

It works offline. A game's pictures are saved about a minute after it is first opened.

## Run it on a computer

There is no build step for the games. From this folder:

```
python -m http.server 8123
```

Then open http://localhost:8123/.

## Add a game

1. Make a folder with the game's `index.html`, and link `../manifest.webmanifest` so it belongs to the same app.
2. Add a square `cover.webp` (900 by 900) to the folder. It should show what the game is without words.
3. Add its own `sw.js` so it works offline. `colour-tile/sw.js` is a good example. Start its cache names with the folder name.
4. Give it a home button that links to `../`.
5. Add its name and folder to `games.json`.

`python tools/icons.py` draws the app icon.

## The voice

Every game but Colour Tile and Jigsaw talks, with a made-up voice called Emma. Everything it says was recorded ahead with
[Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0 licence), so there is nothing to run while playing. A game
calls `say` in `tracing/js/voice.js`, which plays the recording from `voice/emma`. Cake orders and other long lines are
joined from several. Anything without a recording is said by the device's own voice instead, which sounds different.

After changing what a game says:

1. Change `voice/tools/lines.mjs` to match, and run `node voice/tools/lines.mjs`. It writes `voice/<game>.json`, the lines
   each game needs, and checks that every cake order can be put together from them.
2. Run `python voice/tools/make.py KOKORO` to record the new lines. The top of that file says what goes in the `KOKORO`
   folder. Lines that would be said wrong, such as "Brrr!", have their sounds written out there.

A new game that talks also needs `../voice/<game>.json` in the list of files in its `sw.js`.

## Colour Tile

A colour-by-number game. Pick a numbered colour, its tiles light up, and tap or drag to fill them in.
There are 315 pictures (cartoon characters, animals and outdoor scenes), each in four sizes.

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

## Jigsaw

Drag the pieces onto the board and they snap into place. It uses Colour Tile's 315 pictures, each cut into 4, 9, 25 or 49
pieces. A piece dropped in the wrong place goes back to the others, and after two wrong tries its place lights up.
Pieces that do not fit on the screen wait, and come out as others are placed. The tray must not scroll, because the
browser would then take a sideways drag for a scroll and the piece would not lift.

It also uses Colour Tile's `style.css`, font, sounds and confetti, so check both games after changing those.
`jigsaw/js/cut.js` makes the piece shapes, `jigsaw/js/table.js` handles the board and dragging, and
`python jigsaw/tools/cover.py` draws the picture for the games page.

## Tracing

Trace the numbers 0 to 10, capital letters and small letters with a finger, in the order and direction they are written.
Each has three stars, and each star gives less help: arrows, then just the path, then just dots. Numbers come with things
to count, and letters with a picture. The voice says them out loud.

It uses Colour Tile's characters, `style.css`, font, sounds and confetti, so check it too after changing those.
`tracing/js/glyphs.js` holds the shape of every number and letter as SVG paths, which is the place to change one to match
a school's style. `tracing/js/board.js` handles the paper and following the finger, and `python tracing/tools/cover.py`
draws the picture for the games page.

## Pairs

Turn over two cards at a time to find the ones that go together, with 4 to 20 cards. There are three kinds: two pictures
the same, a capital with its small letter, and a number with that many things to count. The eye button shows every card
for a moment. All the letters, numbers and pictures come up before any comes round again.

It uses Colour Tile's characters, `style.css`, font, sounds and confetti, and Tracing's letter shapes and voice, so check
it too after changing those. `pairs/js/cards.js` holds what is on the cards, `pairs/js/app.js` plays the game, and
`python pairs/tools/cover.py` draws the picture for the games page.

## Dot to Dot

Join the dots in order and a character appears. There are 76 pictures in four kinds: numbers to 10, numbers to 20, capital
letters and small letters. Drag from dot to dot or tap each one. Every number or letter is said out loud, and the next
dot glows after two wrong ones or a long pause.

It uses Colour Tile's characters, `style.css`, font, sounds and confetti, and Tracing's voice, so check it too after
changing those. `python dots/tools/outlines.py REVIEW` makes `dots/pictures.json` from the characters and puts sheets of
every puzzle in the `REVIEW` folder to look at. It needs Pillow and numpy. `dots/js/page.js` draws the dots and follows
the finger, and `python dots/tools/cover.py` draws the picture for the games page.

## First Words

Look at a picture and put the letters in place to spell it, by dragging or tapping. There are 43 words with 3 to 6 letters.
Each has three stars, and each star gives less help: letters to copy, then empty spaces, then three extra letters too.
The voice says each letter's name, then the whole word.

It uses Colour Tile's characters, `style.css`, font, sounds and confetti, and Tracing's voice, so check it too after
changing those. `words/js/words.js` holds the words and their pictures, `words/js/table.js` handles moving the letters,
and `python words/tools/cover.py` draws the picture for the games page.

## Listen and Find

Hear what to look for, then tap it in the scene. There are nine scenes, and what is in them changes each time.
Each has three stars: 7 things to look through, then 10, then 12 with two things to remember at once.
A wrong tap says what was tapped. With the sound off, or if nothing can be said, the word is written down.

It uses Colour Tile's characters, `style.css`, font, sounds and confetti, and Tracing's voice and letter words, so check
it too after changing those. `find/js/scenes.js` holds the scenes and what is in them, and `python find/tools/cover.py`
draws the picture for the games page.

## Feed the Animals

Give each of the 12 animals exactly as much food as it asks for, by dragging or tapping. The voice counts along.
Each has three stars: places to fill, up to 5; then deciding when there is enough, up to 9; then adding, such as 3 and 2 more.

It uses Colour Tile's characters, `style.css`, font, sounds and confetti, and Tracing's voice, so check it too after
changing those. `feed/js/animals.js` holds the animals and how much they ask for, `feed/js/table.js` handles moving the
food, `feed/img` holds the food, drawn for this game, and `feed/tools/cover.html` is the picture for the games page.

## Sticker Scenes

Pick one of eight backgrounds and add stickers to it, by dragging or tapping. Two fingers, or the buttons, make a sticker
bigger, smaller or turn it. There are no wrong answers. Each picture is saved on the device as it is made, and the
grown-ups page can save one as an image or delete it.

A new picture is wide, tall or square, whichever is biggest on the screen it is started on, and keeps that shape. Pictures
made before there were shapes are square, and keep the plainer `bg-<name>.svg` backgrounds, so leave those files in place.

It uses Colour Tile's characters, `style.css`, font, sounds and confetti, Tracing's voice, and the food from Feed the
Animals, so check it too after changing those. `stickers/js/things.js` lists the backgrounds and stickers,
`stickers/js/scene.js` handles the picture, `stickers/js/tray.js` the stickers to choose from, and
`stickers/tools/cover.html` is the picture for the games page. In `stickers/img`, files starting `e-` are Fluent Emoji,
fetched by `python -I stickers/tools/stickers.py <work folder>` after adding their names to `things.js`, and
`python stickers/tools/scenes.py` draws the backgrounds in each shape. The rest were drawn for this game.
Taking a sticker out of `things.js` also takes it out of pictures already made.

## Shape Builder

Turn and slide squares, rectangles, triangles and parts of circles to build one of 16 pictures. Each has three stars:
lines to show where every shape goes, then shapes that have to be turned, then only the outside edge, where any way of
filling it is right. The voice says each shape's name.

It uses Colour Tile's `style.css`, font, sounds and confetti, and Tracing's voice, so check it too after changing those.
`shapes/js/pictures.js` holds the shapes and pictures and works out what covers what, `shapes/js/table.js` handles moving
and turning them, and `shapes/tools/cover.html` is the picture for the games page.

## Cake Maker

Mix, bake and decorate cakes, cupcakes, muffins, doughnuts, pizza and ice cream, then blow out the candles and eat it all
up with an animal friend. There are two ways to play. In My kitchen there are no wrong answers, and everything made is kept
on the shelf. In Birthday orders each of the 12 animals asks for something, and each of its three stars asks for more.
There are no nuts, and the pizza toppings have no meat. The voice says what to do once at each step, and has its own off
button that leaves the other sounds on.

It uses Colour Tile's characters, `style.css`, font, sounds and confetti, and Tracing's voice, so check it too after
changing those. `cakes/js/foods.js` lists the foods, choices and toppings, `cakes/js/draw.js` draws the food,
`cakes/js/toppings.js` everything that goes on it, `cakes/js/kitchen.js` the bowl and the oven, `cakes/js/board.js` handles
decorating, `cakes/js/orders.js` what the animals ask for, and `cakes/tools/cover.html` is the picture for the games page.
Taking something out of `foods.js` or `toppings.js` also takes it off food already saved.

## Car Park

The cars are stuck. Each can only drive the way its arrow points, so tap one with nothing in its way, which makes room for
others, until the car park is empty. It is not possible to get stuck. There are 12 car parks, and each has three stars with
more cars: up to 6, then 10, then 16 with buses and trucks. After three stars there is a new puzzle every time. A car
tapped too soon bumps the one in its way, and after a few bumps or a long pause one that can leave rocks and glows.

It uses Colour Tile's `style.css`, font, sounds and confetti, and Tracing's voice, so check it too after changing those.
`parking/js/levels.js` holds the car parks and vehicles and makes the puzzles, `parking/js/draw.js` draws them,
`parking/js/lot.js` handles tapping and driving, `parking/js/noises.js` makes the engine and horn, and
`parking/tools/cover.html` is the picture for the games page.
After changing `levels.js`, run `node parking/tools/check.mjs`, which checks that every puzzle can be finished.

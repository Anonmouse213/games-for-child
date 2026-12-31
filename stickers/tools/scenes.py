"""Draw the backgrounds, each in three shapes: wide, square and tall.

    python stickers/tools/scenes.py

Saves stickers/img/bg-<scene>-<shape>.svg. The sizes match SHAPES in js/scene.js.
The backgrounds without a shape in their name belong to pictures made before there
were shapes, so those are left alone.
"""
from pathlib import Path

SHAPES = {"wide": (1333, 1000), "square": (1000, 1000), "tall": (1000, 1200)}
OUT = Path(__file__).parents[1] / "img"


def fade(ident, top, bottom):
    return (f'<linearGradient id="{ident}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{top}"/>'
            f'<stop offset="1" stop-color="{bottom}"/></linearGradient>')


def at(x, y, inside, scale=1, turn=0):
    return f'<g transform="translate({x:.0f} {y:.0f}) rotate({turn}) scale({scale})">{inside}</g>'


def path(d, fill, more=""):
    return f'<path fill="{fill}" {more} d="{d}"/>'


def line(d, colour, width, more=""):
    return f'<path fill="none" stroke="{colour}" stroke-width="{width}" stroke-linecap="round" {more} d="{d}"/>'


def circle(x, y, r, fill, more=""):
    return f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{r}" fill="{fill}" {more}/>'


def oval(x, y, rx, ry, fill, more=""):
    return f'<ellipse cx="{x:.0f}" cy="{y:.0f}" rx="{rx:.0f}" ry="{ry:.0f}" fill="{fill}" {more}/>'


def box(x, y, w, h, fill, r=0, more=""):
    return f'<rect x="{x:.0f}" y="{y:.0f}" width="{w:.0f}" height="{h:.0f}" rx="{r}" fill="{fill}" {more}/>'


# ---- things in more than one scene ----

def cloud(x, y, s, clear=.92):
    return at(x, y, path("M24 78C10 78 2 69 3 58 4 48 12 42 21 42 23 28 34 19 48 19 60 19 70 26 74 37 87 36 97 45 97 57 97 70 88 78 76 78Z",
                         "#fff", f'opacity="{clear}"'), s)


def sun(x, y):
    return circle(x, y, 105, "#fff3b0", 'opacity=".55"') + circle(x, y, 66, "#ffe066")


def tree(x, y, s, green):
    return at(x, y, box(-7, -34, 14, 38, "#a9764a", 5) + circle(-22, -56, 26, green) + circle(22, -56, 26, green)
              + circle(0, -80, 32, green) + circle(-9, -88, 13, "#fff", 'opacity=".16"'), s)


def daisy(x, y, colour, s=1.0):
    petals = "".join(f'<ellipse cy="-10" rx="6.5" ry="10" fill="{colour}" transform="rotate({a})"/>' for a in range(0, 360, 72))
    return at(x, y, line("M0 0V34", "#3f9140", 5) + petals + circle(0, 0, 6, "#ffd93b"), s)


def tuft(x, y, colour="#4a9c41"):
    return at(x, y, line("M0 0q-4-22-16-32M0 0v-40M0 0q4-22 16-32", colour, 7))


def star(x, y, s, colour="#fff6c9"):
    return at(x, y, path("M0-48Q4-4 48 0 4 4 0 48-4 4-48 0-4-4 0-48Z", colour), s)


# ---- the scenes; X and Y turn a part of the picture into a place on it ----

def meadow(W, H, X, Y):
    posts = "".join(box(x, Y(.565), 15, 74, "#fff6e6", 6) for x in range(int(X(.60)), W + 40, 62))
    rails = "".join(box(X(.59), Y(.565) + down, W, 11, "#fff6e6") for down in (16, 44))
    return (fade("k", "#7fcdf7", "#e4f6fd") + fade("a", "#b5e58c", "#8ed06c") + fade("b", "#94d874", "#5fb450"), [
        box(0, 0, W, H, "url(#k)"), sun(X(.87), Y(.13)),
        cloud(X(.05), Y(.06), 2.1), cloud(X(.40), Y(.03), 1.5, .8), cloud(X(.60), Y(.19), 1.8),
        path(f"M0 {Y(.50)}Q{X(.13)} {Y(.34)} {X(.28)} {Y(.46)}T{X(.58)} {Y(.43)} {X(.85)} {Y(.41)} {W} {Y(.47)}V{H}H0Z", "#a9d8c4"),
        path(f"M0 {Y(.55)}Q{X(.2)} {Y(.43)} {X(.43)} {Y(.53)}T{X(.78)} {Y(.49)} {W} {Y(.52)}V{H}H0Z", "#c9ecb0"),
        tree(X(.07), Y(.53), 1.15, "#86c878"), tree(X(.15), Y(.51), .95, "#79bf6c"),
        tree(X(.80), Y(.52), 1, "#86c878"), tree(X(.93), Y(.53), 1.25, "#79bf6c"),
        path(f"M0 {Y(.62)}Q{X(.26)} {Y(.53)} {X(.54)} {Y(.61)}T{W} {Y(.59)}V{H}H0Z", "url(#a)"), posts, rails,
        path(f"M0 {Y(.80)}Q{X(.22)} {Y(.72)} {X(.52)} {Y(.80)}T{W} {Y(.75)}V{H}H0Z", "url(#b)"),
        path(f"M{X(.522)} {Y(.606)}C{X(.42)} {Y(.70)} {X(.58)} {Y(.75)} {X(.49)} {Y(.84)}S{X(.41)} {Y(.94)} {X(.40)} {H}H{X(.59)}"
             f"C{X(.59)} {Y(.92)} {X(.68)} {Y(.86)} {X(.61)} {Y(.76)}S{X(.50)} {Y(.68)} {X(.545)} {Y(.609)}Z", "#efd9a4"),
        oval(X(.17), Y(.89), X(.13), 52, "#7cc6ea"), oval(X(.16), Y(.883), X(.10), 33, "#a9def5"),
        daisy(X(.36), Y(.90), "#ff8d7a"), daisy(X(.33), Y(.955), "#fff"), daisy(X(.04), Y(.79), "#c3a6f5"),
        daisy(X(.74), Y(.95), "#fff"), daisy(X(.80), Y(.90), "#ff8d7a"), daisy(X(.95), Y(.94), "#c3a6f5"), daisy(X(.92), Y(.80), "#fff", .8),
        tuft(X(.28), Y(.79)), tuft(X(.86), Y(.97)), tuft(X(.71), Y(.86)), tuft(X(.05), Y(.98)),
    ])


def beach(W, H, X, Y):
    frond = "M0 0Q-60-70-150-30-84-34-52-2-92 8-112 62-60 20 0 0Z"
    leaves = (path(frond, "#4db35c") + f'<g transform="scale(-1 1)">{path(frond, "#5fc26a")}</g>'
              + path("M0 0Q-50-96-6-150-8-80 0 0ZM0 0Q64-90 96-118 58-46 0 0Z", "#3f9f50"))
    palm = line("M0 0Q-34-130 12-300", "#b98552", 30) + line("M-15-60l26-6M-17-120l28-4M-12-180l28-2M-2-240l26-1", "#9a6a3d", 6) + at(12, -300, leaves)
    shade = (line("M0 0V-170", "#fff", 10) + path("M-130-150Q-110-262 0-268 110-262 130-150 98-172 65-150 33-172 0-150-33-172-65-150-98-172-130-150Z", "#ff6f59")
             + path("M-65-150Q-58-240 0-268 58-240 65-150 33-172 0-150-33-172-65-150Z", "#fff3dc") + path("M-22-157Q-20-230 0-268 20-230 22-157 0-150-22-157Z", "#ff6f59"))
    fish = path("M0-30L9-9 31-9 14 5 20 28 0 15-20 28-14 5-31-9-9-9Z", "#ff9f5a", 'stroke="#ff9f5a" stroke-width="9" stroke-linejoin="round"')
    return (fade("k", "#6fc6f5", "#e4f6fd") + fade("a", "#3fb3dd", "#7fdcea") + fade("b", "#fbe6b0", "#edc985"), [
        box(0, 0, W, H, "url(#k)"), sun(X(.16), Y(.14)), cloud(X(.32), Y(.07), 1.7), cloud(X(.62), Y(.12), 2.1), cloud(X(.88), Y(.03), 1.3, .8),
        path(f"M{X(.58)} {Y(.435)}Q{X(.63)} {Y(.37)} {X(.70)} {Y(.39)}T{X(.86)} {Y(.435)}Z", "#7cc08a"),
        tree(X(.655), Y(.395), .5, "#5fae72"), tree(X(.70), Y(.40), .6, "#6bb87c"),
        box(0, Y(.43), W, Y(.34), "url(#a)"),
        line(f"M{X(.10)} {Y(.50)}h130M{X(.44)} {Y(.48)}h90M{X(.70)} {Y(.53)}h170M{X(.32)} {Y(.57)}h150M{X(.86)} {Y(.60)}h100M{X(.05)} {Y(.62)}h110M{X(.58)} {Y(.63)}h80", "#fff", 9, 'stroke-opacity=".55"'),
        path(f"M0 {Y(.69)}Q{X(.25)} {Y(.64)} {X(.5)} {Y(.69)}T{W} {Y(.67)}V{Y(.80)}H0Z", "#fff"),
        path(f"M0 {Y(.715)}Q{X(.25)} {Y(.665)} {X(.5)} {Y(.715)}T{W} {Y(.695)}V{H}H0Z", "url(#b)"),
        path(f"M{X(.70)} {H}Q{X(.80)} {Y(.86)} {W} {Y(.84)}V{H}Z", "#f7dc9c"),
        at(X(.93), Y(.93), palm, 1.15), at(X(.17), Y(.86), shade, .95, -8),
        at(X(.29), Y(.91), path("M-90 0L60-14 100 34-60 50Z", "#7cc3f5") + path("M-52-4L-22-7 16 43-22 46ZM22-11L60-14 100 34 62 38Z", "#fff")),
        at(X(.45), Y(.94), fish, .8, 12), at(X(.66), Y(.80), fish, .55, -20),
        *(circle(X(x), Y(y), r, "#d9b06a") for x, y, r in ((.05, .95, 8), (.38, .82, 7), (.52, .86, 6), (.60, .95, 8), (.75, .89, 7), (.34, .97, 6), (.83, .78, 6))),
        tuft(X(.79), Y(.96), "#8fb860"), tuft(X(.98), Y(.99), "#8fb860"),
    ])


def sea(W, H, X, Y):
    def weed(x, y, tall, green):
        return at(x, y, line(f"M0 0q-40 {-tall * .25} 0 {-tall * .5}t0 {-tall * .5}M46 0q34 {-tall * .2} 0 {-tall * .38}t4 {-tall * .34}", green, 20))

    def coral(x, y, s, colour):
        return at(x, y, line("M0 0V-70M0-30Q-40-40-42-86M0-30Q40-40 44-92M0-66Q-18-80-18-118M0-66Q18-80 20-122M-42-70Q-64-78-66-104M44-74Q64-80 68-108", colour, 17), s)

    chest = (path("M-62-40Q-62-84 0-84T62-40Z", "#b5763d") + box(-62, -42, 124, 60, "#9a5f2e", 7)
             + path("M-50-42Q-34-64-18-46-2-68 14-46 32-64 50-42Z", "#ffd93b") + box(-62, -42, 124, 9, "#ffd93b") + box(-12, -46, 24, 26, "#ffd93b", 5))
    return (fade("k", "#8fe3f5", "#1f7fc0") + fade("b", "#f8e3ab", "#e2bf78"), [
        box(0, 0, W, H, "url(#k)"),
        path(f"M{X(.15)} 0H{X(.29)}L{X(.18)} {H}H{X(-.08)}ZM{X(.43)} 0H{X(.52)}L{X(.54)} {H}H{X(.36)}ZM{X(.70)} 0H{X(.86)}L{X(1.04)} {H}H{X(.76)}Z", "#fff", 'opacity=".13"'),
        path(f"M0 {Y(.66)}Q{X(.12)} {Y(.52)} {X(.26)} {Y(.64)}T{X(.56)} {Y(.62)} {X(.82)} {Y(.56)} {W} {Y(.64)}V{H}H0Z", "#2f93b8", 'opacity=".45"'),
        path(f"M{X(.58)} {Y(.88)}Q{X(.56)} {Y(.62)} {X(.68)} {Y(.56)}Q{X(.80)} {Y(.50)} {X(.92)} {Y(.58)}Q{X(1.03)} {Y(.64)} {X(1.02)} {Y(.90)}Z"
             f"M{X(.70)} {Y(.88)}H{X(.90)}Q{X(.91)} {Y(.68)} {X(.80)} {Y(.67)}Q{X(.69)} {Y(.68)} {X(.70)} {Y(.88)}Z", "#2a7fa6", 'fill-rule="evenodd"'),
        weed(X(.10), Y(.90), 330, "#2f9b78"), weed(X(.60), Y(.89), 210, "#2f9b78"),
        path(f"M0 {Y(.86)}Q{X(.26)} {Y(.80)} {X(.54)} {Y(.855)}T{W} {Y(.835)}V{H}H0Z", "url(#b)"),
        coral(X(.27), Y(.88), 1.25, "#ff8d7a"), coral(X(.93), Y(.90), 1.35, "#f59bc8"), coral(X(.42), Y(.865), .8, "#c3a6f5"),
        weed(X(.03), Y(.97), 260, "#35a877"), at(X(.70), Y(.885), chest, 1.15),
        *(circle(X(x), Y(y), r, "#c9a45f") for x, y, r in ((.36, .95, 9), (.52, .92, 7), (.85, .96, 10), (.17, .95, 7))),
        '<g fill="#fff" fill-opacity=".25" stroke="#fff" stroke-opacity=".7" stroke-width="7">'
        + "".join(f'<circle cx="{X(x)}" cy="{Y(y)}" r="{r}"/>' for x, y, r in ((.25, .16, 26), (.30, .10, 15), (.74, .28, 24), (.70, .22, 14), (.48, .46, 17), (.90, .42, 13), (.09, .40, 16))) + "</g>",
    ])


def jungle(W, H, X, Y):
    def fern(x, y, s, turn, green):
        return at(x, y, path("M0 0Q-70-90-40-230 30-130 0 0Z", green) + path("M0 0Q-130-50-190-150-60-130 0 0Z", green)
                  + path("M0 0Q30-120 130-180 110-60 0 0Z", green) + line("M-2-16Q-34-100-38-200M-10-10Q-80-60-160-134M8-12Q50-80 112-160", "#fff", 5, 'stroke-opacity=".25"'), s, turn)

    def bloom(x, y, s, colour):
        return at(x, y, "".join(f'<ellipse cy="-24" rx="15" ry="24" fill="{colour}" transform="rotate({a})"/>' for a in range(0, 360, 72)) + circle(0, 0, 12, "#ffd93b"), s)

    step = W / 10
    scallop = "".join(f"Q{W - (i + .5) * step} {Y(.20 if i % 2 else .16)} {W - (i + 1) * step} {Y(.09)}" for i in range(10))
    return (fade("k", "#c5f0b6", "#f3fcd6") + fade("a", "#e9d08c", "#cfae63") + fade("b", "#5fbf62", "#2c8f4c") + fade("w", "#d8f5fd", "#7ccdee"), [
        box(0, 0, W, H, "url(#k)"),
        path(f"M0 {Y(.26)}Q{X(.14)} {Y(.10)} {X(.30)} {Y(.22)}T{X(.60)} {Y(.19)} {X(.84)} {Y(.22)} {W} {Y(.16)}V{Y(.70)}H0Z", "#9adb93"),
        path(f"M{X(.36)} {Y(.30)}Q{X(.50)} {Y(.25)} {X(.64)} {Y(.30)}L{X(.68)} {Y(.66)}H{X(.32)}Z", "#9c9a7c"),
        path(f"M{X(.44)} {Y(.29)}Q{X(.50)} {Y(.27)} {X(.56)} {Y(.29)}L{X(.58)} {Y(.64)}H{X(.42)}Z", "url(#w)"),
        line(f"M{X(.47)} {Y(.32)}V{Y(.60)}M{X(.505)} {Y(.31)}V{Y(.62)}M{X(.535)} {Y(.33)}V{Y(.58)}", "#fff", 8, 'stroke-opacity=".7"'),
        path(f"M0 {Y(.40)}Q{X(.16)} {Y(.27)} {X(.36)} {Y(.46)}Q{X(.41)} {Y(.54)} {X(.40)} {Y(.70)}H0Z", "#6dc277"),
        path(f"M{W} {Y(.36)}Q{X(.82)} {Y(.27)} {X(.65)} {Y(.46)}Q{X(.59)} {Y(.54)} {X(.60)} {Y(.70)}H{W}Z", "#6dc277"),
        path(f"M0 {Y(.64)}Q{X(.30)} {Y(.59)} {X(.60)} {Y(.63)}T{W} {Y(.62)}V{H}H0Z", "url(#a)"),
        oval(X(.5), Y(.665), X(.17), 46, "#7ccdee"), oval(X(.5), Y(.655), X(.13), 28, "#b9e9f8"),
        path(f"M{X(.44)} {Y(.69)}Q{X(.36)} {Y(.80)} {X(.50)} {Y(.86)}T{X(.56)} {H}H{X(.74)}Q{X(.72)} {Y(.86)} {X(.60)} {Y(.80)}T{X(.56)} {Y(.69)}Z", "#7ccdee"),
        *(oval(X(x), Y(y), 46, 20, "#a99d7c") for x, y in ((.38, .74), (.66, .75), (.47, .93), (.76, .95))),
        path(f"M0 0H{W}V{Y(.09)}{scallop}Z", "url(#b)"),
        line(f"M{X(.13)} {Y(.12)}Q{X(.17)} {Y(.26)} {X(.12)} {Y(.40)}M{X(.27)} {Y(.12)}Q{X(.25)} {Y(.20)} {X(.28)} {Y(.27)}M{X(.76)} {Y(.12)}Q{X(.79)} {Y(.20)} {X(.75)} {Y(.29)}M{X(.88)} {Y(.12)}Q{X(.85)} {Y(.27)} {X(.90)} {Y(.36)}", "#2c8f4c", 12),
        fern(X(.02), Y(.70), 1, 14, "#4fae5c"), fern(X(.99), Y(.69), 1, -20, "#4fae5c"),
        fern(X(.03), Y(1.01), 1.5, 22, "#359850"), fern(X(.97), Y(1.01), 1.5, -14, "#359850"),
        bloom(X(.15), Y(.93), 1, "#ff6fa8"), bloom(X(.21), Y(.97), .7, "#ff9f5a"), bloom(X(.84), Y(.95), .9, "#c08af0"), bloom(X(.90), Y(.72), .6, "#ff6fa8"),
        bloom(X(.12), Y(.405), .6, "#ff9f5a"), bloom(X(.90), Y(.365), .6, "#ff6fa8"),
        tuft(X(.30), Y(.88), "#6aa84c"), tuft(X(.80), Y(.82), "#6aa84c"), tuft(X(.24), Y(.76), "#6aa84c"),
    ])


def snow(W, H, X, Y):
    def pine(x, y, s, green="#4d9a80"):
        layers = "".join(path(f"M0 {top}L{wide} {top + 78}Q0 {top + 94} {-wide} {top + 78}Z", green)
                         + path(f"M0 {top}L{wide * .55:.0f} {top + 43}Q{wide * .28:.0f} {top + 36} {wide * .14:.0f} {top + 48} 0 {top + 36} {-wide * .18:.0f} {top + 48} {-wide * .3:.0f} {top + 38} {-wide * .55:.0f} {top + 43}Z", "#fff")
                         for top, wide in ((-120, 66), (-165, 54), (-205, 40)))
        return at(x, y, box(-9, -44, 18, 46, "#97683f", 4) + layers, s)

    cabin = (box(-78, -96, 156, 98, "#b87a48", 4) + line("M-74-72H74M-74-48H74M-74-24H74", "#a0673a", 5) + box(38, -186, 26, 56, "#93684c")
             + path("M-104-88L0-176 104-88Q88-74 70-86 52-70 34-86 14-70-4-86-24-70-42-86-60-72-76-86-92-74-104-88Z", "#fff")
             + box(-20, -58, 38, 60, "#7a4a28", 6) + box(-64, -62, 32, 32, "#ffe28a", 4) + box(32, -62, 32, 32, "#ffe28a", 4))
    flakes = ((.09, .11, 12), (.23, .06, 9), (.40, .17, 12), (.55, .07, 9), (.70, .10, 11), (.88, .18, 13), (.80, .30, 9), (.12, .30, 10),
              (.95, .06, 8), (.33, .34, 9), (.50, .28, 8), (.62, .22, 10), (.05, .47, 8), (.96, .42, 9))
    return (fade("k", "#8fbdf0", "#e9f4ff") + fade("a", "#ffffff", "#d5e6f7"), [
        box(0, 0, W, H, "url(#k)"),
        path(f"M0 {Y(.56)}L{X(.21)} {Y(.25)} {X(.37)} {Y(.47)} {X(.56)} {Y(.18)} {X(.80)} {Y(.51)} {X(.90)} {Y(.40)} {W} {Y(.54)}V{Y(.70)}H0Z", "#a9c5e6"),
        path(f"M{X(.21)} {Y(.25)}L{X(.268)} {Y(.33)} {X(.225)} {Y(.318)} {X(.195)} {Y(.345)} {X(.156)} {Y(.33)}ZM{X(.56)} {Y(.18)}L{X(.64)} {Y(.29)} {X(.59)} {Y(.275)} {X(.555)} {Y(.31)} {X(.49)} {Y(.289)}Z", "#fff"),
        path(f"M0 {Y(.60)}Q{X(.26)} {Y(.50)} {X(.52)} {Y(.59)}T{W} {Y(.56)}V{H}H0Z", "#dcebfa"),
        *(pine(X(x), Y(y), s, "#6fae9b") for x, y, s in ((.06, .60, .7), (.13, .585, .85), (.40, .59, .6), (.94, .60, .85), (.87, .59, .65))),
        path(f"M0 {Y(.70)}Q{X(.28)} {Y(.58)} {X(.56)} {Y(.67)}T{W} {Y(.65)}V{H}H0Z", "#f2f8ff"),
        at(X(.73), Y(.70), cabin, 1.1), path(f"M{X(.71)} {Y(.70)}Q{X(.66)} {Y(.78)} {X(.72)} {Y(.84)}H{X(.80)}Q{X(.73)} {Y(.77)} {X(.745)} {Y(.70)}Z", "#d3e3f3"),
        path(f"M0 {Y(.82)}Q{X(.34)} {Y(.72)} {X(.66)} {Y(.80)}T{W} {Y(.78)}V{H}H0Z", "url(#a)"),
        oval(X(.36), Y(.89), X(.20), 62, "#a9d6f0"), oval(X(.36), Y(.885), X(.175), 47, "#c9e9fa"),
        line(f"M{X(.27)} {Y(.885)}q60-16 110 0M{X(.40)} {Y(.90)}q40-12 80 0", "#fff", 7, 'stroke-opacity=".9"'),
        pine(X(.07), Y(.86), 1.35), pine(X(.94), Y(.88), 1.45),
        *(circle(X(x), Y(y), r, "#fff") for x, y, r in flakes),
    ])


def space(W, H, X, Y):
    stars = ((.09, .12, .48), (.30, .07, .28), (.47, .19, .40), (.60, .06, .32), (.93, .10, .52), (.18, .36, .28), (.86, .42, .36), (.60, .40, .26),
             (.05, .58, .36), (.40, .52, .30), (.95, .60, .28), (.70, .57, .34), (.27, .60, .24), (.50, .33, .22))
    dots = ((.15, .22), (.38, .10), (.55, .27), (.72, .34), (.80, .05), (.33, .43), (.12, .47), (.52, .60), (.90, .30), (.78, .50), (.02, .30), (.65, .15))
    craters = ((.12, .87, 80, 24), (.44, .80, 60, 17), (.70, .90, 100, 30), (.36, .95, 66, 20), (.90, .82, 54, 16), (.57, .97, 46, 13))
    return (fade("k", "#1b2358", "#5a50a8") + fade("a", "#cdb8f3", "#8a74c9"), [
        box(0, 0, W, H, "url(#k)"),
        at(X(.45), Y(.36), oval(0, 0, X(.52), 105, "#8d6be0", 'opacity=".22"') + oval(40, 14, X(.36), 58, "#ff8fc7", 'opacity=".18"'), 1, -18),
        *(circle(X(x), Y(y), 4, "#fff", 'opacity=".8"') for x, y in dots), *(star(X(x), Y(y), s) for x, y, s in stars),
        circle(X(.77), Y(.21), 88, "#58b8ec"), at(X(.77), Y(.21), path("M-70-52Q-30-92 14-72 34-40-4-26-24 6-54-6-84-24-70-52ZM18 0Q62-20 76 14 62 62 22 66-6 34 18 0ZM-46 34Q-22 30-16 56-34 68-52 52Z", "#7ed08a")
                                                + path("M-88 0A88 88 0 0 0 88 0 96 96 0 0 1-88 0Z", "#1b2358", 'opacity=".16"')),
        at(X(.17), Y(.27), circle(0, 0, 58, "#ffb36b") + line("M-50-18Q0-2 52-16M-56 12Q0 30 54 14", "#ff9a4d", 11)
           + line("M-54-22Q-116 6-96 22-60 44 32 12 104-16 92-34 84-46 54-34", "#ffe0a8", 11), 1),
        path(f"M0 {Y(.74)}Q{X(.10)} {Y(.62)} {X(.20)} {Y(.70)}T{X(.44)} {Y(.70)} {X(.72)} {Y(.66)} {W} {Y(.72)}V{H}H0Z", "#7565bd"),
        path(f"M0 {Y(.80)}Q{X(.5)} {Y(.66)} {W} {Y(.78)}V{H}H0Z", "url(#a)"),
        *(oval(X(x), Y(y), rx, ry, "#7a63ba") + oval(X(x), Y(y) + 5, rx * .84, ry * .72, "#9480cf") for x, y, rx, ry in craters),
        *(at(X(x), Y(y), path("M-40 0Q-44-44-8-48 36-48 40 0Z", "#a08bda") + path("M-26-10Q-26-34-6-36", "none", 'stroke="#d9c9f8" stroke-width="7" stroke-linecap="round"'), s)
          for x, y, s in ((.23, .80, .9), (.82, .77, .7), (.95, .97, 1.4), (.03, .99, 1.2))),
    ])


def bedroom(W, H, X, Y):
    floor = Y(.69)
    paper = "".join(circle(X(x / 100), Y(y / 100), 13, "#ffc3d5") for row, y in enumerate(range(7, 66, 12)) for x in range(4 + row % 2 * 6, 100, 12))
    books = ((0, 60, 20, "#ff6f59"), (23, 70, 17, "#3f97e6"), (43, 54, 22, "#ffd93b"), (68, 66, 18, "#4cba62"), (89, 58, 20, "#8f63e0"))
    shelf = ("".join(box(x, -h, w, h, colour, 3) for x, h, w, colour in books) + circle(150, -26, 26, "#ff8d7a") + path("M126-32Q150-18 174-32", "none", 'stroke="#fff" stroke-width="6"')
             + box(-18, 0, 220, 16, "#b98052", 6))
    window = (box(-165, -165, 330, 330, "#fff", 16) + box(-140, -140, 280, 280, "#8fd3f8") + cloud(-110, -120, .9) + circle(90, -86, 28, "#ffe066")
              + path("M-140 75Q-5 15 140 75V140H-140Z", "#a5dc8a") + line("M0-145V145M-145 0H145", "#fff", 16)
              + path("M-195-195H-95Q-85 5-190 195H-205ZM95-195H195L205 195H190Q85 5 95-195Z", "#8f63e0") + path("M-178 40Q-150 62-126 40L-130 58Q-150 76-182 58ZM178 40Q150 62 126 40L130 58Q150 76 182 58Z", "#ffd93b")
              + box(-225, -210, 450, 22, "#b98052", 11))
    frame = box(-70, -58, 140, 116, "#ffd93b", 8) + box(-56, -44, 112, 88, "#dff4fd") + path("M-56 44V20L-22-14 6 14 24-4 56 26V44Z", "#8ed06c") + circle(30, -24, 11, "#ffb36b")
    toys = (circle(-34, -98, 30, "#3f97e6") + path("M-62-106Q-34-84-6-106", "none", 'stroke="#fff" stroke-width="7"') + box(8, -126, 48, 48, "#4cba62", 6)
            + box(-86, -84, 172, 86, "#ff8d7a", 10) + box(-94, -92, 188, 20, "#ff6f59", 8) + star(0, -36, .6, "#ffe066"))
    lamp = box(-7, -250, 14, 250, "#b98052", 5) + oval(0, 0, 50, 13, "#97683f") + path("M-42-340H42L68-240H-68Z", "#ffe28a") + path("M-68-240H68L150 0H-150Z", "#fff3b0", 'opacity=".28"')
    boards = "".join(line(f"M0 {floor + down:.0f}H{W}", "#b97d45", 4, 'stroke-opacity=".5"') for down in (70, 150, 240))
    return (fade("k", "#ffe3ec", "#ffd3e0") + fade("a", "#e2ad76", "#c68a50"), [
        box(0, 0, W, H, "url(#k)"), paper, box(0, floor, W, H - floor, "url(#a)"), boards, box(0, floor - 18, W, 30, "#fff"),
        at(X(.50), Y(.30), window), at(X(.05), Y(.24), shelf, X(.00092)), at(X(.13), Y(.42), frame, X(.0009)),
        at(X(.84), Y(.24), frame.replace("#8ed06c", "#7cc3f5").replace("#ffd93b", "#4cba62"), X(.0009)),
        at(X(.90), Y(.745), lamp, 1.05), at(X(.12), Y(.76), toys, 1.1),
        oval(X(.52), Y(.87), X(.33), 92, "#7cc3f5"), oval(X(.52), Y(.87), X(.27), 69, "#b5e0fb"), oval(X(.52), Y(.87), X(.16), 40, "#dff2fd"),
    ])


def party(W, H, X, Y):
    flags, colours = [], ("#f2504b", "#3f97e6", "#4cba62", "#8f63e0", "#ff6fa8")

    def bunting(left, right, top, sag, first):
        count = max(round((right - left) / 118), 3)
        for i in range(count):
            t = (i + .5) / count
            x, y = left + (right - left) * t, top + 4 * sag * t * (1 - t) / 2
            lean = 28 * (1 - 2 * t) * sag / 160
            flags.append(at(x, y, path("M-42-4H42L0 92Z", colours[(i + first) % 5]) + path("M-42-4H42L37 8H-37Z", "#fff", 'opacity=".35"'), 1, round(lean / 2)))
        return line(f"M{left} {top}Q{(left + right) / 2} {top + sag} {right} {top}", "#8a93ad", 6)

    strings = bunting(-10, W / 2, Y(.05), 150, 0) + bunting(W / 2, W + 10, Y(.05), 150, 2)

    def balloons(x, y, trio, s):
        one = lambda dx, dy, colour: (line(f"M{dx} {dy + 62}Q{dx * .4:.0f} {dy + 170} 0 250", "#8a93ad", 4) + oval(dx, dy, 50, 60, colour)
                                      + path(f"M{dx - 9} {dy + 70}H{dx + 9}L{dx} {dy + 56}Z", colour) + oval(dx - 17, dy - 20, 10, 16, "#fff", 'opacity=".45"'))
        return at(x, y, one(-52, 22, trio[0]) + one(54, 10, trio[1]) + one(0, -44, trio[2]), s)

    bits = ((.18, .30), (.30, .42), (.44, .30), (.56, .40), (.70, .31), (.62, .53), (.36, .56), (.50, .50), (.25, .57), (.76, .47), (.46, .62), (.68, .62), (.32, .26), (.58, .24))
    confetti = "".join(at(X(x), Y(y), box(-12, -7, 24, 14, colours[i % 5], 3), 1, i * 47 % 180) for i, (x, y) in enumerate(bits))
    edge = "".join(f"q{W / 24:.1f} 46 {W / 12:.1f} 0" for _ in range(12))
    spots = "".join(circle(X(x), Y(y), 15, "#fff", 'opacity=".5"') for x, y in ((.06, .91), (.18, .95), (.30, .90), (.42, .96), (.54, .91), (.66, .95), (.78, .90), (.90, .95)))
    return (fade("k", "#fff3c4", "#ffe08f") + fade("a", "#7fd0ee", "#4aa9da"), [
        box(0, 0, W, H, "url(#k)"),
        *(path(f"M{X(i / 6)} 0H{X(i / 6 + 1 / 12)}V{H}H{X(i / 6)}Z", "#fff", 'opacity=".28"') for i in range(6)),
        strings, *flags, '<g opacity=".85">' + confetti + "</g>",
        balloons(X(.10), Y(.43), ("#ff6fa8", "#3f97e6", "#ffd93b"), 1.05), balloons(X(.90), Y(.43), ("#4cba62", "#f2504b", "#8f63e0"), 1.05),
        box(0, Y(.72), W, H, "url(#a)"), spots, path(f"M0 {Y(.72)}H{W}V{Y(.78)}{edge.replace('q', 'q-').replace(' 46 ', ' 46 -')}Z", "#fff"),
        box(0, Y(.72), W, 12, "#dbe8f2"),
    ])


def main():
    for scene in (meadow, beach, sea, jungle, snow, space, bedroom, party):
        for shape, (w, h) in SHAPES.items():
            defs, parts = scene(w, h, lambda part, w=w: round(part * w, 1), lambda part, h=h: round(part * h, 1))
            (OUT / f"bg-{scene.__name__}-{shape}.svg").write_text(
                f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}"><defs>{defs}</defs>{"".join(parts)}</svg>\n',
                encoding="utf-8", newline="\n")


if __name__ == "__main__":
    main()

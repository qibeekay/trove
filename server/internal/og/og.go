package og

import (
	"bytes"
	"fmt"
	"html"
	"image"
	"image/color"
	"image/draw"
	"image/png"
	"math"
	"strings"
	"sync"

	"golang.org/x/image/font"
	"golang.org/x/image/font/gofont/gobold"
	"golang.org/x/image/font/gofont/gomono"
	"golang.org/x/image/font/gofont/goregular"
	"golang.org/x/image/font/opentype"
	"golang.org/x/image/math/fixed"

	"trove-server/internal/model"
)

const (
	CardW = 1200
	CardH = 630
)

var (
	fontOnce    sync.Once
	faceTitle   font.Face
	faceHeading font.Face
	faceBody    font.Face
	faceMono    font.Face
	faceSmall   font.Face
)

func initFonts() {
	fontOnce.Do(func() {
		boldTTF, _ := opentype.Parse(gobold.TTF)
		regTTF, _ := opentype.Parse(goregular.TTF)
		monoTTF, _ := opentype.Parse(gomono.TTF)

		faceTitle, _ = opentype.NewFace(boldTTF, &opentype.FaceOptions{Size: 62, DPI: 72, Hinting: font.HintingFull})
		faceHeading, _ = opentype.NewFace(boldTTF, &opentype.FaceOptions{Size: 34, DPI: 72, Hinting: font.HintingFull})
		faceBody, _ = opentype.NewFace(regTTF, &opentype.FaceOptions{Size: 26, DPI: 72, Hinting: font.HintingFull})
		faceMono, _ = opentype.NewFace(monoTTF, &opentype.FaceOptions{Size: 22, DPI: 72, Hinting: font.HintingFull})
		faceSmall, _ = opentype.NewFace(boldTTF, &opentype.FaceOptions{Size: 22, DPI: 72, Hinting: font.HintingFull})
	})
}

type palette struct {
	bgTop, bgBot color.RGBA
	cardBg       color.RGBA
	cardShadow   color.RGBA
	ink          color.RGBA
	muted        color.RGBA
	cardInk      color.RGBA
	accent       color.RGBA
	badgeBg      color.RGBA
	badgeInk     color.RGBA
	subtitle     string
}

func themePalette(t model.ThemeID) palette {
	switch t {
	case model.ThemeReceipt:
		return palette{
			bgTop:      rgb(0xff, 0x5c, 0x9a),
			bgBot:      rgb(0xee, 0x3f, 0x82),
			cardBg:     rgb(0xfb, 0xfa, 0xf2),
			cardShadow: rgb(0xc9, 0x2a, 0x66),
			ink:        rgb(0x14, 0x11, 0x0e),
			muted:      rgb(0x4a, 0x12, 0x28),
			cardInk:    rgb(0x14, 0x11, 0x0e),
			accent:     rgb(0xb9, 0xf5, 0x3d),
			badgeBg:    rgb(0xb9, 0xf5, 0x3d),
			badgeInk:   rgb(0x14, 0x11, 0x0e),
			subtitle:   "2026 RECEIPT · RING UP A MEMORY, WISH OR PLAYLIST",
		}
	case model.ThemePaper:
		return palette{
			bgTop:      rgb(0xf5, 0xf0, 0xe6),
			bgBot:      rgb(0xec, 0xe4, 0xd6),
			cardBg:     rgb(0xff, 0xb8, 0x1c),
			cardShadow: rgb(0xd4, 0x9b, 0x27),
			ink:        rgb(0x16, 0x13, 0x10),
			muted:      rgb(0x5c, 0x53, 0x47),
			cardInk:    rgb(0x16, 0x13, 0x10),
			accent:     rgb(0xbc, 0x5b, 0xff),
			badgeBg:    rgb(0x16, 0x13, 0x10),
			badgeInk:   rgb(0xff, 0xfd, 0xf8),
			subtitle:   "PAPER DESK · PIN A STICKY NOTE, CLUE OR PLAYLIST",
		}
	case model.ThemeMixtape:
		return palette{
			bgTop:      rgb(0x11, 0x10, 0x12),
			bgBot:      rgb(0x1c, 0x19, 0x20),
			cardBg:     rgb(0x24, 0x20, 0x28),
			cardShadow: rgb(0xec, 0x6c, 0xa6),
			ink:        rgb(0xf4, 0xf0, 0xe8),
			muted:      rgb(0xc9, 0x95, 0x5b),
			cardInk:    rgb(0xf4, 0xf0, 0xe8),
			accent:     rgb(0xec, 0x6c, 0xa6),
			badgeBg:    rgb(0xec, 0x6c, 0xa6),
			badgeInk:   rgb(0x16, 0x0a, 0x10),
			subtitle:   "MIXTAPE · SIDE A MEMORIES, SIDE B WISHES & SPOTIFY DROPS",
		}
	default: // lanterns
		return palette{
			bgTop:      rgb(0x0a, 0x2a, 0x2e),
			bgBot:      rgb(0x17, 0x4c, 0x4a),
			cardBg:     rgb(0xfb, 0xee, 0xd6),
			cardShadow: rgb(0x06, 0x1a, 0x1d),
			ink:        rgb(0xfb, 0xee, 0xd6),
			muted:      rgb(0xc3, 0xd9, 0xcb),
			cardInk:    rgb(0x1d, 0x10, 0x14),
			accent:     rgb(0xff, 0x85, 0x52),
			badgeBg:    rgb(0xff, 0x85, 0x52),
			badgeInk:   rgb(0x1d, 0x10, 0x14),
			subtitle:   "NIGHT LANTERNS · LIGHT A 2027 WISH OR SPOTIFY PLAYLIST",
		}
	}
}

func RenderSpacePNG(space *model.SpacePublic, originHost string, linkKind string) ([]byte, error) {
	if linkKind == "mixtape" {
		return renderMixtapeOGPNG(space, originHost)
	}
	initFonts()
	theme := model.ThemeLanterns
	if space != nil && model.ValidTheme(space.Theme) {
		theme = space.Theme
	}
	pal := themePalette(theme)

	img := image.NewRGBA(image.Rect(0, 0, CardW, CardH))

	// Vertical gradient background
	for y := 0; y < CardH; y++ {
		t := float64(y) / float64(CardH)
		rowColor := lerpColor(pal.bgTop, pal.bgBot, t)
		for x := 0; x < CardW; x++ {
			img.SetRGBA(x, y, rowColor)
		}
	}

	// Theme-specific decorative backdrop art
	switch theme {
	case model.ThemeLanterns:
		fillCircle(img, 980, 175, 110, rgb(0xcf, 0xe3, 0xc4))
		fillCircle(img, 1020, 420, 56, rgb(0xff, 0x85, 0x52))
		fillCircle(img, 1020, 420, 34, rgb(0xff, 0xc8, 0x90))
	case model.ThemePaper:
		gridCol := color.RGBA{112, 89, 54, 24}
		for x := 0; x < CardW; x += 56 {
			fillRect(img, x, 0, 1, CardH, gridCol)
		}
		for y := 0; y < CardH; y += 56 {
			fillRect(img, 0, y, CardW, 1, gridCol)
		}
	case model.ThemeReceipt:
		for i := 0; i < 90; i++ {
			fx := (i * 137) % CardW
			fy := (i * 251) % CardH
			fillRect(img, fx, fy, 12, 6, rgb(0xc9, 0x2a, 0x66))
		}
	case model.ThemeMixtape:
		fillCircle(img, 985, 315, 220, rgb(0x1b, 0x18, 0x20))
		strokeCircle(img, 985, 315, 190, pal.accent)
		strokeCircle(img, 985, 315, 155, pal.muted)
		strokeCircle(img, 985, 315, 120, pal.accent)
		fillCircle(img, 985, 315, 64, pal.accent)
		fillCircle(img, 985, 315, 14, rgb(0x11, 0x10, 0x12))
	}

	// Editorial double hairline side rails
	rail := color.RGBA{pal.ink.R, pal.ink.G, pal.ink.B, 65}
	for _, rx := range []int{26, 34, CardW - 35, CardW - 27} {
		fillRect(img, rx, 0, 2, CardH, rail)
	}

	// Top brand bar
	drawText(img, faceHeading, 76, 76, "Trove", pal.ink)
	drawText(img, faceMono, 945, 74, "2026 -> 2027", pal.muted)

	// Main tactile card slab
	cx, cy, cw, ch := 76, 120, 820, 430
	fillRect(img, cx+14, cy+14, cw, ch, pal.cardShadow)
	fillRect(img, cx, cy, cw, ch, pal.cardBg)

	// Accent top strip on card
	fillRect(img, cx, cy, cw, 12, pal.accent)

	if space == nil {
		drawText(img, faceMono, cx+44, cy+66, "YEAR-END WISHES, CLUES & SPOTIFY PLAYLISTS", pal.cardInk)
		drawText(img, faceTitle, cx+44, cy+156, "Somebody left a light", pal.cardInk)
		drawText(img, faceTitle, cx+44, cy+228, "on for your 2027.", pal.cardInk)
		drawText(img, faceBody, cx+44, cy+296, "Claim your link in 10 seconds. No sign-in required.", pal.cardInk)
		fillRect(img, cx+44, cy+334, 340, 56, pal.badgeBg)
		drawText(img, faceSmall, cx+68, cy+370, "Claim your Trove link ->", pal.badgeInk)
	} else {
		drawText(img, faceMono, cx+44, cy+64, pal.subtitle, pal.cardInk)

		headline := fmt.Sprintf("Leave a note for %s", space.DisplayName)
		if len([]rune(headline)) > 24 {
			headline = string([]rune(headline)[:24])
		}
		drawText(img, faceTitle, cx+44, cy+152, headline, pal.cardInk)

		stats := fmt.Sprintf(
			"%d wishes, memories & clues collected so far",
			space.Activity.Total,
		)
		drawText(img, faceBody, cx+44, cy+222, stats, pal.cardInk)
		drawText(img, faceBody, cx+44, cy+266, "Send anonymously, drop a secret clue, or sign your name.", pal.cardInk)

		linkLabel := fmt.Sprintf("%s/%s", cleanHost(originHost), space.Handle)
		if len(linkLabel) > 38 {
			linkLabel = linkLabel[:38]
		}
		badgeW := 110 + len(linkLabel)*14
		if badgeW > cw-88 {
			badgeW = cw - 88
		}
		fillRect(img, cx+44, cy+322, badgeW, 62, pal.badgeBg)
		drawText(img, faceMono, cx+68, cy+361, linkLabel, pal.badgeInk)
	}

	var buf bytes.Buffer
	if err := png.Encode(&buf, img); err != nil {
		return nil, err
	}
	return buf.Bytes(), nil
}

// renderMixtapeOGPNG generates a completely distinct 1200x630 Vinyl & Spotify Mixtape social card
// when the owner shares /:handle/mixtape on WhatsApp Status, X, Instagram, or Telegram.
func renderMixtapeOGPNG(space *model.SpacePublic, originHost string) ([]byte, error) {
	initFonts()
	img := image.NewRGBA(image.Rect(0, 0, CardW, CardH))

	bgTop := rgb(0x11, 0x10, 0x13)
	bgBot := rgb(0x1e, 0x19, 0x24)
	for y := 0; y < CardH; y++ {
		t := float64(y) / float64(CardH)
		rowColor := lerpColor(bgTop, bgBot, t)
		for x := 0; x < CardW; x++ {
			img.SetRGBA(x, y, rowColor)
		}
	}

	spotifyGreen := rgb(0x1d, 0xb9, 0x54)
	rosePink := rgb(0xec, 0x6c, 0xa6)
	warmGold := rgb(0xff, 0xb8, 0x1c)
	cream := rgb(0xf5, 0xf1, 0xe7)
	ink := rgb(0x16, 0x13, 0x10)

	// Right-side concentric grooved vinyl record peeking out from behind Polaroid sleeve
	vcx, vcy := 980, 325
	fillCircle(img, vcx, vcy, 210, rgb(0x14, 0x12, 0x15))
	for r := 196; r >= 86; r -= 14 {
		col := rosePink
		if (r/14)%2 == 0 {
			col = warmGold
		}
		strokeCircle(img, vcx, vcy, r, col)
	}
	fillCircle(img, vcx, vcy, 68, warmGold)
	fillCircle(img, vcx, vcy, 16, rgb(0x11, 0x10, 0x12))

	// Cream Polaroid record sleeve card on right-center
	sx, sy, sw, sh := 695, 130, 290, 370
	fillRect(img, sx+12, sy+12, sw, sh, rgb(0x08, 0x07, 0x09))
	fillRect(img, sx, sy, sw, sh, cream)
	fillRect(img, sx+20, sy+20, sw-40, sw-40, warmGold)

	// Waveform equalizer pill bars inside sleeve
	barHeights := []int{34, 68, 46, 98, 62, 86, 44, 92, 54, 70}
	for i, bh := range barHeights {
		bx := sx + 44 + i*21
		by := sy + 180 - bh
		fillRect(img, bx, by, 12, bh, ink)
	}
	drawText(img, faceMono, sx+34, sy+52, "SIDE A  2027", ink)
	drawText(img, faceSmall, sx+34, sy+248, "2027 MIXTAPE", ink)
	drawText(img, faceMono, sx+24, sy+342, "SPOTIFY DROP", ink)

	// Left editorial text block
	drawText(img, faceHeading, 68, 86, "Trove Mixtape", cream)
	fillRect(img, 68, 124, 340, 40, spotifyGreen)
	drawText(img, faceMono, 84, 152, "SPOTIFY PLAYLIST DROP", rgb(0x05, 0x1b, 0x0c))

	ownerName := "your friend"
	handle := "demo"
	count := 0
	if space != nil {
		ownerName = space.DisplayName
		handle = space.Handle
		count = space.Activity.Playlists
	}

	headline := fmt.Sprintf("Queue a song for %s", ownerName)
	if len([]rune(headline)) > 22 {
		headline = string([]rune(headline)[:22])
	}
	drawText(img, faceTitle, 68, 250, headline, cream)
	drawText(img, faceBody, 68, 316, "Drop a Spotify song, album, or playlist", rgb(0xd4, 0xce, 0xc4))
	drawText(img, faceBody, 68, 356, fmt.Sprintf("and sign the liner notes (%d pressed so far).", count), rgb(0xd4, 0xce, 0xc4))

	linkLabel := fmt.Sprintf("%s/%s/mixtape", cleanHost(originHost), handle)
	if len(linkLabel) > 36 {
		linkLabel = linkLabel[:36]
	}
	badgeW := 60 + len(linkLabel)*14
	if badgeW > 590 {
		badgeW = 590
	}
	fillRect(img, 68, 434, badgeW, 64, rosePink)
	drawText(img, faceMono, 90, 474, linkLabel, rgb(0x16, 0x0a, 0x10))

	var buf bytes.Buffer
	if err := png.Encode(&buf, img); err != nil {
		return nil, err
	}
	return buf.Bytes(), nil
}

func InjectMetaHTML(baseHTML string, space *model.SpacePublic, origin string, linkKind string) string {
	title := "Trove — 2026 → 2027 Wishes, Memories & Playlists"
	desc := "Claim your personal link, morph your ritual theme, and collect year-end wishes, clues, and Spotify playlists."
	imgURL := origin + "/og/default.png"
	pageURL := origin + "/"

	if space != nil {
		if linkKind == "mixtape" {
			title = fmt.Sprintf("Drop a Spotify song or playlist on %s’s 2027 Mixtape — Trove", space.DisplayName)
			desc = fmt.Sprintf(
				"Recommend a Spotify song, album, or playlist for %s’s 2027 Mixtape (%d pressed so far) and sign the liner notes.",
				space.DisplayName,
				space.Activity.Playlists,
			)
			imgURL = fmt.Sprintf("%s/og/%s/mixtape.png?theme=%s&p=%d", origin, space.Handle, space.Theme, space.Activity.Playlists)
			pageURL = fmt.Sprintf("%s/%s/mixtape", origin, space.Handle)
		} else {
			themeLabel := map[model.ThemeID]string{
				model.ThemeLanterns: "night sky",
				model.ThemeReceipt:  "2026 receipt tab",
				model.ThemePaper:    "paper desk",
				model.ThemeMixtape:  "2027 crate",
			}[space.Theme]
			if themeLabel == "" {
				themeLabel = "Trove"
			}
			title = fmt.Sprintf("Leave a 2027 wish or secret clue for %s — Trove", space.DisplayName)
			desc = fmt.Sprintf(
				"Send an anonymous note, playful clue, or 2026 memory to %s’s %s (%d notes so far).",
				space.DisplayName,
				themeLabel,
				space.Activity.Total,
			)
			imgURL = fmt.Sprintf("%s/og/%s.png?kind=message&theme=%s&n=%d", origin, space.Handle, space.Theme, space.Activity.Total)
			pageURL = fmt.Sprintf("%s/%s", origin, space.Handle)
		}
	}

	eTitle := html.EscapeString(title)
	eDesc := html.EscapeString(desc)
	eImg := html.EscapeString(imgURL)
	eURL := html.EscapeString(pageURL)

	metaBlock := fmt.Sprintf(`
    <title>%s</title>
    <meta name="description" content="%s" />
    <meta property="og:title" content="%s" />
    <meta property="og:description" content="%s" />
    <meta property="og:type" content="website" />
    <meta property="og:url" content="%s" />
    <meta property="og:image" content="%s" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="%s" />
    <meta name="twitter:description" content="%s" />
    <meta name="twitter:image" content="%s" />`,
		eTitle, eDesc, eTitle, eDesc, eURL, eImg, eTitle, eDesc, eImg,
	)

	// Strip default static title/og tags if present in index.html and inject fresh block before </head>
	cleaned := baseHTML
	if start := strings.Index(cleaned, "<title>"); start != -1 {
		if end := strings.Index(cleaned, `<link rel="preconnect"`); end != -1 && end > start {
			cleaned = cleaned[:start] + cleaned[end:]
		}
	}
	return strings.Replace(cleaned, "</head>", metaBlock+"\n  </head>", 1)
}

func cleanHost(origin string) string {
	s := strings.TrimPrefix(origin, "https://")
	s = strings.TrimPrefix(s, "http://")
	s = strings.TrimSuffix(s, "/")
	if s == "" {
		return "trove.app"
	}
	return s
}

func rgb(r, g, b uint8) color.RGBA {
	return color.RGBA{R: r, G: g, B: b, A: 255}
}

func lerpColor(a, b color.RGBA, t float64) color.RGBA {
	return color.RGBA{
		R: uint8(float64(a.R) + (float64(b.R)-float64(a.R))*t),
		G: uint8(float64(a.G) + (float64(b.G)-float64(a.G))*t),
		B: uint8(float64(a.B) + (float64(b.B)-float64(a.B))*t),
		A: 255,
	}
}

func fillRect(img *image.RGBA, x0, y0, w, h int, c color.RGBA) {
	rect := image.Rect(x0, y0, x0+w, y0+h).Intersect(img.Bounds())
	draw.Draw(img, rect, &image.Uniform{C: c}, image.Point{}, draw.Over)
}

func fillCircle(img *image.RGBA, cx, cy, r int, c color.RGBA) {
	r2 := r * r
	for y := cy - r; y <= cy+r; y++ {
		if y < 0 || y >= CardH {
			continue
		}
		for x := cx - r; x <= cx+r; x++ {
			if x < 0 || x >= CardW {
				continue
			}
			dx, dy := x-cx, y-cy
			if dx*dx+dy*dy <= r2 {
				img.SetRGBA(x, y, c)
			}
		}
	}
}

func strokeCircle(img *image.RGBA, cx, cy, r int, c color.RGBA) {
	steps := int(2 * math.Pi * float64(r))
	for i := 0; i < steps; i++ {
		ang := 2 * math.Pi * float64(i) / float64(steps)
		x := cx + int(math.Round(float64(r)*math.Cos(ang)))
		y := cy + int(math.Round(float64(r)*math.Sin(ang)))
		fillRect(img, x, y, 2, 2, c)
	}
}

func drawText(img *image.RGBA, face font.Face, x, y int, text string, col color.RGBA) {
	if face == nil {
		return
	}
	d := &font.Drawer{
		Dst:  img,
		Src:  image.NewUniform(col),
		Face: face,
		Dot:  fixed.P(x, y),
	}
	d.DrawString(text)
}

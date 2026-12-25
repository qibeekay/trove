package og

import (
	"bytes"
	"embed"
	"fmt"
	"html"
	"image"
	"image/color"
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

//go:embed fonts/*.ttf
var fontFS embed.FS

const (
	CardW = 1200
	CardH = 630
)

var (
	fontOnce      sync.Once
	faceHero      font.Face
	faceTitle     font.Face
	faceBrand     font.Face
	faceChinTitle font.Face
	faceBody      font.Face
	faceKicker    font.Face
	faceMono      font.Face
)

func initFonts() {
	fontOnce.Do(func() {
		medBytes, errMed := fontFS.ReadFile("fonts/sans-medium.ttf")
		boldBytes, errBold := fontFS.ReadFile("fonts/sans-bold.ttf")
		xboldBytes, errXBold := fontFS.ReadFile("fonts/sans-extrabold.ttf")

		if errMed != nil {
			medBytes = goregular.TTF
		}
		if errBold != nil {
			boldBytes = gobold.TTF
		}
		if errXBold != nil {
			xboldBytes = boldBytes
		}

		medTTF, _ := opentype.Parse(medBytes)
		boldTTF, _ := opentype.Parse(boldBytes)
		xboldTTF, _ := opentype.Parse(xboldBytes)
		monoTTF, _ := opentype.Parse(gomono.TTF)

		faceHero, _ = opentype.NewFace(xboldTTF, &opentype.FaceOptions{Size: 52, DPI: 72, Hinting: font.HintingFull})
		faceTitle, _ = opentype.NewFace(xboldTTF, &opentype.FaceOptions{Size: 44, DPI: 72, Hinting: font.HintingFull})
		faceBrand, _ = opentype.NewFace(boldTTF, &opentype.FaceOptions{Size: 28, DPI: 72, Hinting: font.HintingFull})
		faceChinTitle, _ = opentype.NewFace(xboldTTF, &opentype.FaceOptions{Size: 22, DPI: 72, Hinting: font.HintingFull})
		faceBody, _ = opentype.NewFace(medTTF, &opentype.FaceOptions{Size: 22, DPI: 72, Hinting: font.HintingFull})
		faceKicker, _ = opentype.NewFace(boldTTF, &opentype.FaceOptions{Size: 17, DPI: 72, Hinting: font.HintingFull})
		faceMono, _ = opentype.NewFace(monoTTF, &opentype.FaceOptions{Size: 18, DPI: 72, Hinting: font.HintingFull})
	})
}

type fcol struct {
	r, g, b float64
}

func hexCol(hex uint32) fcol {
	return fcol{
		r: float64((hex>>16)&0xff) / 255.0,
		g: float64((hex>>8)&0xff) / 255.0,
		b: float64(hex&0xff) / 255.0,
	}
}

func (c fcol) toRGBA(alpha float64) color.RGBA {
	a := clamp01(alpha)
	return color.RGBA{
		R: uint8(math.Round(clamp01(c.r) * a * 255)),
		G: uint8(math.Round(clamp01(c.g) * a * 255)),
		B: uint8(math.Round(clamp01(c.b) * a * 255)),
		A: uint8(math.Round(a * 255)),
	}
}

func lerpCol(a, b fcol, t float64) fcol {
	t = clamp01(t)
	return fcol{
		r: a.r + (b.r-a.r)*t,
		g: a.g + (b.g-a.g)*t,
		b: a.b + (b.b-a.b)*t,
	}
}

func clamp01(v float64) float64 {
	if v < 0 {
		return 0
	}
	if v > 1 {
		return 1
	}
	return v
}

func smoothstep(edge0, edge1, x float64) float64 {
	if edge0 == edge1 {
		if x < edge0 {
			return 0
		}
		return 1
	}
	t := clamp01((x - edge0) / (edge1 - edge0))
	return t * t * (3 - 2*t)
}

func blendPixel(img *image.RGBA, x, y int, c fcol, alpha float64) {
	if x < 0 || x >= CardW || y < 0 || y >= CardH || alpha <= 0.001 {
		return
	}
	a := clamp01(alpha)
	idx := img.PixOffset(x, y)
	dr := float64(img.Pix[idx]) / 255.0
	dg := float64(img.Pix[idx+1]) / 255.0
	db := float64(img.Pix[idx+2]) / 255.0

	or := c.r*a + dr*(1-a)
	og := c.g*a + dg*(1-a)
	ob := c.b*a + db*(1-a)

	img.Pix[idx] = uint8(math.Round(clamp01(or) * 255))
	img.Pix[idx+1] = uint8(math.Round(clamp01(og) * 255))
	img.Pix[idx+2] = uint8(math.Round(clamp01(ob) * 255))
	img.Pix[idx+3] = 255
}

func sdRoundedBox(px, py, hw, hh, r float64) float64 {
	qx := math.Abs(px) - hw + r
	qy := math.Abs(py) - hh + r
	ox := math.Max(qx, 0)
	oy := math.Max(qy, 0)
	outside := math.Hypot(ox, oy)
	inside := math.Min(math.Max(qx, qy), 0)
	return outside + inside - r
}

func rotatePt(px, py, cx, cy, angleRad float64) (float64, float64) {
	dx := px - cx
	dy := py - cy
	ca := math.Cos(-angleRad)
	sa := math.Sin(-angleRad)
	return dx*ca - dy*sa, dx*sa + dy*ca
}

func RenderSpacePNG(space *model.SpacePublic, originHost string, linkKind string) ([]byte, error) {
	initFonts()

	theme := model.ThemeLanterns
	if space != nil && model.ValidTheme(space.Theme) {
		theme = space.Theme
	}

	if linkKind == "mixtape" || theme == model.ThemeMixtape {
		return renderRecordMixOGPNG(space, originHost, linkKind)
	}
	if theme == model.ThemeReceipt {
		return renderReceiptOGPNG(space, originHost)
	}
	return renderPeeledStickyOGPNG(space, originHost, theme == model.ThemePaper)
}

// renderPeeledStickyOGPNG renders the gallery-grade left-aligned 3D peeled sticky note
// over either the warm Paper Desk graph grid (Image 3) or dark atmospheric Night Glow + rings (Image 2).
func renderPeeledStickyOGPNG(space *model.SpacePublic, originHost string, isPaper bool) ([]byte, error) {
	img := image.NewRGBA(image.Rect(0, 0, CardW, CardH))

	paperTop := hexCol(0xF6F1E7)
	paperBot := hexCol(0xEFE8DA)
	darkTop := hexCol(0x14110B)
	darkBot := hexCol(0x091618)
	amberGlow := hexCol(0xDA9426)
	tealGlow := hexCol(0x18766C)
	goldRing := hexCol(0xE1AE54)

	for y := 0; y < CardH; y++ {
		fy := float64(y)
		ty := fy / float64(CardH)
		for x := 0; x < CardW; x++ {
			fx := float64(x)
			var base fcol
			if isPaper {
				base = lerpCol(paperTop, paperBot, ty)
				if x%56 == 0 || y%56 == 0 {
					base = lerpCol(base, hexCol(0x705936), 0.08)
				}
			} else {
				base = lerpCol(darkTop, darkBot, ty)
				d1 := math.Hypot(fx-250, fy-120) / 520.0
				if d1 < 1 {
					base = lerpCol(base, amberGlow, (1-d1)*(1-d1)*0.28)
				}
				d2 := math.Hypot(fx-980, fy-510) / 520.0
				if d2 < 1 {
					base = lerpCol(base, tealGlow, (1-d2)*(1-d2)*0.30)
				}
				// Delicate anti-aliased concentric halo rings top-right (Image 2)
				dr := math.Hypot(fx-1060, fy-105)
				for i := 0; i < 8; i++ {
					rad := 90.0 + float64(i)*38.0
					dist := math.Abs(dr - rad)
					if dist < 1.6 {
						a := (1.0 - dist/1.6) * 0.15
						base = lerpCol(base, goldRing, a)
					}
				}
			}
			idx := img.PixOffset(x, y)
			img.Pix[idx] = uint8(math.Round(clamp01(base.r) * 255))
			img.Pix[idx+1] = uint8(math.Round(clamp01(base.g) * 255))
			img.Pix[idx+2] = uint8(math.Round(clamp01(base.b) * 255))
			img.Pix[idx+3] = 255
		}
	}

	// Editorial double hairline side rails on Paper theme
	if isPaper {
		railCol := hexCol(0xA88444)
		for _, rx := range []int{24, 32, CardW - 33, CardW - 25} {
			for y := 0; y < CardH; y++ {
				blendPixel(img, rx, y, railCol, 0.34)
			}
		}
	}

	// Tilted vibrant Marigold Sticky Note (-1.4 deg) with 3D peeled bottom-right corner
	cx, cy := 600.0, 318.0
	hw, hh := 455.0, 206.0
	angle := -0.024
	peel := 46.0

	noteCol := hexCol(0xFFA800)
	foldUnder := hexCol(0xFFE5A8)
	foldCrease := hexCol(0xCF8000)
	shadowCol := hexCol(0x050403)

	// Render drop shadow + peeled sticky note body + 3D curled flap + top frosted masking tape
	for y := 55; y < CardH-20; y++ {
		fy := float64(y)
		for x := 80; x < CardW-80; x++ {
			fx := float64(x)

			// Soft drop shadow offset down
			sx, sy := rotatePt(fx, fy-16, cx, cy, angle)
			sDist := sdRoundedBox(sx, sy, hw, hh, 14)
			if sDist < 26 {
				sa := (1.0 - smoothstep(-6, 26, sDist)) * 0.34
				if isPaper {
					sa *= 0.65
				}
				blendPixel(img, x, y, shadowCol, sa)
			}

			// Rotated local note coordinates
			lx, ly := rotatePt(fx, fy, cx, cy, angle)
			bDist := sdRoundedBox(lx, ly, hw, hh, 14)
			peelCut := (lx - hw) + (ly - hh) + peel
			noteDist := math.Max(bDist, peelCut)

			if noteDist < 1.0 {
				aa := 1.0 - smoothstep(-0.8, 0.8, noteDist)
				blendPixel(img, x, y, noteCol, aa)

				// Subtle shadow cast by the curled flap onto the note just left of fold
				flapPlane := (lx - (hw - peel)) - (ly - (hh - peel))
				if peelCut > -12 && peelCut < 0 && math.Abs(lx-(hw-peel/2)) < peel {
					_ = flapPlane
					blendPixel(img, x, y, shadowCol, (1.0+peelCut/12.0)*0.14*aa)
				}
			}

			// 3D curled paper underside triangle: vertices (hw-peel, hh), (hw, hh-peel), (hw-peel+3, hh-peel+3)
			// Inside box reflection across line peelCut == 0:
			// Point is inside curl if peelCut <= 0.8 AND lx >= hw - peel + 2 AND ly >= hh - peel + 2
			if peelCut <= 0.8 && lx >= hw-peel+2 && ly >= hh-peel+2 {
				dLeft := lx - (hw - peel + 2)
				dTop := ly - (hh - peel + 2)
				dDiag := -peelCut
				minEdge := math.Min(dLeft, math.Min(dTop, dDiag))
				if minEdge > -0.8 {
					aa := smoothstep(-0.8, 0.8, minEdge)
					tGrad := clamp01((dLeft + dTop) / peel)
					cFlap := lerpCol(foldUnder, foldCrease, tGrad*0.65)
					blendPixel(img, x, y, cFlap, aa)
				}
			}

			// Top translucent washi masking tape centered on top edge
			tx, tyLocal := rotatePt(fx, fy, cx, cy-hh, 0.012)
			tDist := sdRoundedBox(tx, tyLocal, 92, 18, 2)
			if tDist < 0.8 {
				aa := 1.0 - smoothstep(-0.8, 0.8, tDist)
				if isPaper {
					blendPixel(img, x, y, hexCol(0xDAD4C8), 0.72*aa)
				} else {
					blendPixel(img, x, y, hexCol(0xFFFFFF), 0.26*aa)
				}
			}
		}
	}

	topInk := hexCol(0xFFFFFF).toRGBA(1)
	topMuted := hexCol(0xB8C0BE).toRGBA(1)
	if isPaper {
		topInk = hexCol(0x161310).toRGBA(1)
		topMuted = hexCol(0x5C5347).toRGBA(1)
	}

	// Top Brand Bar
	drawText(img, faceBrand, 74, 58, "Trove", topInk)
	drawTextRight(img, faceMono, CardW-74, 56, "NOTES · CLUES · MIX", topMuted)

	// Left-aligned editorial typography inside the sticky note
	noteInk := hexCol(0x14110A).toRGBA(1)
	noteMuted := hexCol(0x4A3608).toRGBA(1)
	textX := int(cx-hw) + 64

	if space == nil {
		drawText(img, faceKicker, textX, 178, "HONEST NOTES, SECRET CLUES & SPOTIFY MIXTAPES", noteMuted)
		drawText(img, faceHero, textX, 258, "Somebody left a light on", noteInk)
		drawText(img, faceHero, textX, 320, "for you.", noteInk)
		drawText(img, faceBody, textX, 396, "Claim your personal link in 10 seconds — quick open or login.", noteMuted)
		drawTextCenter(img, faceMono, CardW/2, 594, cleanHost(originHost), topInk)
	} else {
		kicker := fmt.Sprintf("FOR %s  ·  FULL CHEST OR HIDE FACE", strings.ToUpper(space.DisplayName))
		drawText(img, faceKicker, textX, 176, truncateRunes(kicker, 48), noteMuted)

		drawText(img, faceHero, textX, 254, "Tell me something honest", noteInk)
		drawText(img, faceHero, textX, 316, "(or drop a small clue).", noteInk)

		sub1 := fmt.Sprintf("Drop a good wish, sweet memory, or secret gist (%d sent so far).", space.Activity.Total)
		drawText(img, faceBody, textX, 396, truncateRunes(sub1, 72), noteMuted)

		linkLabel := fmt.Sprintf("%s/%s", cleanHost(originHost), space.Handle)
		drawTextCenter(img, faceKicker, CardW/2, 578, truncateRunes(linkLabel, 48), topInk)
		drawTextCenter(img, faceMono, CardW/2, 606, "Tap the link on my status to leave a note", topMuted)
	}

	var buf bytes.Buffer
	if err := png.Encode(&buf, img); err != nil {
		return nil, err
	}
	return buf.Bytes(), nil
}

// renderRecordMixOGPNG renders the Record Mix aesthetic (Reference Image 4):
// Deep moody teal-obsidian studio vignette, tilted cream Polaroid record sleeve,
// gleaming metallic bronze-gold concentric grooved vinyl disc peeking out on the right,
// and sleek minimal player progress bar below.
func renderRecordMixOGPNG(space *model.SpacePublic, originHost string, linkKind string) ([]byte, error) {
	img := image.NewRGBA(image.Rect(0, 0, CardW, CardH))

	bgTop := hexCol(0x071114)
	bgMid := hexCol(0x0E2025)
	bgBot := hexCol(0x050B0D)
	spotTeal := hexCol(0x225862)
	spotWarm := hexCol(0xD49E62)

	// Geometry for centered Polaroid Sleeve + Peeking Metallic Vinyl Disc
	sleeveCx, sleeveCy := 512.0, 298.0
	sleeveHW, sleeveHH := 210.0, 234.0
	sleeveAngle := -0.036
	discCx, discCy, discR := 672.0, 302.0, 206.0

	// Conic metallic bronze-gold stops
	bronzeDark := hexCol(0x2E2015)
	bronzeMid := hexCol(0x8F6842)
	goldBright := hexCol(0xF3DBC0)
	labelDark := hexCol(0x12100E)
	shadowCol := hexCol(0x020405)

	for y := 0; y < CardH; y++ {
		fy := float64(y)
		ty := fy / float64(CardH)
		for x := 0; x < CardW; x++ {
			fx := float64(x)
			var base fcol
			if ty < 0.5 {
				base = lerpCol(bgTop, bgMid, ty*2)
			} else {
				base = lerpCol(bgMid, bgBot, (ty-0.5)*2)
			}
			d1 := math.Hypot(fx-480, fy-240) / 480.0
			if d1 < 1 {
				base = lerpCol(base, spotTeal, (1-d1)*(1-d1)*0.34)
			}
			d2 := math.Hypot(fx-760, fy-310) / 420.0
			if d2 < 1 {
				base = lerpCol(base, spotWarm, (1-d2)*(1-d2)*0.18)
			}

			idx := img.PixOffset(x, y)
			img.Pix[idx] = uint8(math.Round(clamp01(base.r) * 255))
			img.Pix[idx+1] = uint8(math.Round(clamp01(base.g) * 255))
			img.Pix[idx+2] = uint8(math.Round(clamp01(base.b) * 255))
			img.Pix[idx+3] = 255

			// Vinyl Disc Drop Shadow
			dsDist := math.Hypot(fx-(discCx+10), fy-(discCy+18)) - discR
			if dsDist < 26 {
				blendPixel(img, x, y, shadowCol, (1.0-smoothstep(-4, 26, dsDist))*0.62)
			}

			// Gleaming Metallic Bronze/Gold Concentric Grooved Vinyl Disc
			dDist := math.Hypot(fx-discCx, fy-discCy)
			if dDist < discR+1.0 {
				aaOuter := 1.0 - smoothstep(discR-0.9, discR+0.9, dDist)
				var vCol fcol
				if dDist < discR*0.06 {
					vCol = bgTop
				} else if dDist < discR*0.35 {
					vCol = labelDark
					if math.Abs(dDist-discR*0.29) < 1.3 {
						vCol = lerpCol(labelDark, goldBright, 0.35)
					}
				} else {
					// Conic specular metallic bronze-gold sheen
					ang := math.Atan2(fy-discCy, fx-discCx) + 0.55
					sheen := 0.5 + 0.5*math.Cos(ang*2.0)
					sheen2 := 0.5 + 0.5*math.Sin(ang*4.0-0.6)
					vCol = lerpCol(bronzeDark, bronzeMid, sheen)
					vCol = lerpCol(vCol, goldBright, math.Pow(sheen, 3.2)*0.78+math.Pow(sheen2, 5.0)*0.22)

					// Fine concentric micro-grooves
					groove := math.Sin(dDist * 2.35)
					if groove > 0.3 {
						vCol = lerpCol(vCol, goldBright, 0.14)
					} else if groove < -0.2 {
						vCol = lerpCol(vCol, bronzeDark, 0.32)
					}
				}
				blendPixel(img, x, y, vCol, aaOuter)
			}
		}
	}

	// Render Tilted Cream Polaroid Vinyl Sleeve (-3.8 deg) + Inner Dark Studio Cover Window
	cream := hexCol(0xF4EFE6)
	artTop := hexCol(0x0C2027)
	artBot := hexCol(0x081115)
	artGlow := hexCol(0xE09B54)

	artPad := 16.0
	artW := (sleeveHW - artPad) * 2
	artH := artW * 0.91
	artCenterY := -sleeveHH + artPad + artH/2

	for y := 30; y < CardH-20; y++ {
		fy := float64(y)
		for x := 220; x < 820; x++ {
			fx := float64(x)

			// Sleeve shadow
			sx, sy := rotatePt(fx-10, fy-20, sleeveCx, sleeveCy, sleeveAngle)
			sDist := sdRoundedBox(sx, sy, sleeveHW, sleeveHH, 6)
			if sDist < 28 {
				blendPixel(img, x, y, shadowCol, (1.0-smoothstep(-4, 28, sDist))*0.58)
			}

			// Sleeve cream body
			lx, ly := rotatePt(fx, fy, sleeveCx, sleeveCy, sleeveAngle)
			bDist := sdRoundedBox(lx, ly, sleeveHW, sleeveHH, 6)
			if bDist < 0.9 {
				aa := 1.0 - smoothstep(-0.8, 0.8, bDist)
				blendPixel(img, x, y, cream, aa)

				// Inner artwork square window
				aDist := sdRoundedBox(lx, ly-artCenterY, artW/2, artH/2, 3)
				if aDist < 0.8 {
					aaArt := 1.0 - smoothstep(-0.8, 0.8, aDist)
					u := clamp01((lx + artW/2) / artW)
					v := clamp01((ly - artCenterY + artH/2) / artH)
					cArt := lerpCol(artTop, artBot, v)
					gd := math.Hypot(u-0.72, v-0.28)
					if gd < 0.85 {
						cArt = lerpCol(cArt, artGlow, (1-gd/0.85)*0.28)
					}
					// Studio diagonal neon tube highlight (positioned cleanly below top link badge)
					beamDist := math.Abs((v - 0.30) + (u-0.28)*0.16)
					if u > 0.22 && beamDist < 0.011 {
						cArt = lerpCol(cArt, hexCol(0xFFFFFF), (1-beamDist/0.011)*0.72)
					}
					blendPixel(img, x, y, cArt, aaArt*aa)
				}

				// Top-left white rounded icon badge inside cover window
				iconX := -artW/2 + 24
				iconY := artCenterY - artH/2 + 26
				iDist := sdRoundedBox(lx-iconX, ly-iconY, 9, 9, 3)
				if iDist < 0.8 {
					hole := math.Hypot(lx-iconX, ly-iconY)
					if hole > 4.2 {
						blendPixel(img, x, y, hexCol(0xFFFFFF), (1.0-smoothstep(-0.8, 0.8, iDist))*aa)
					}
				}

				// Mini album thumb square + gold waveform bars in bottom-left of Polaroid chin strip
				chinY := artCenterY + artH/2 + 37
				thumbX := -artW/2 + 25
				tDist := sdRoundedBox(lx-thumbX, ly-chinY, 24, 24, 3)
				if tDist < 0.8 {
					aaT := (1.0 - smoothstep(-0.8, 0.8, tDist)) * aa
					tCol := hexCol(0x131B20)
					relX := lx - (thumbX - 15)
					relY := ly - (chinY + 13)
					if relX >= 0 && relX <= 30 {
						bi := int(relX / 6.5)
						rem := math.Mod(relX, 6.5)
						heights := [5]float64{10, 20, 14, 24, 16}
						if bi >= 0 && bi < 5 && rem < 3.6 && relY <= 0 && relY >= -heights[bi] {
							tCol = hexCol(0xE6A95C)
						}
					}
					blendPixel(img, x, y, tCol, aaT)
				}
			}
		}
	}

	// Top Brand Bar
	creamRGBA := cream.toRGBA(1)
	mutedRGBA := hexCol(0x9BAAB0).toRGBA(1)
	drawText(img, faceBrand, 64, 54, "Trove", creamRGBA)
	drawTextRight(img, faceMono, CardW-64, 52, "RECORD MIX", mutedRGBA)

	ownerName := "Trove"
	handle := "demo"
	plCount := 0
	if space != nil {
		ownerName = space.DisplayName
		handle = space.Handle
		plCount = space.Activity.Playlists
	}

	suffix := ""
	if linkKind == "mixtape" {
		suffix = "/mixtape"
	}
	linkLabel := fmt.Sprintf("%s/%s%s", cleanHost(originHost), handle, suffix)

	// Text inside the Polaroid cover window + Polaroid chin strip
	whiteRGBA := hexCol(0xFFFFFF).toRGBA(1)
	softWhite := hexCol(0xCBD7DC).toRGBA(1)
	darkInk := hexCol(0x141210).toRGBA(1)
	chinMuted := hexCol(0x5B564F).toRGBA(1)

	drawText(img, faceKicker, 354, 114, truncateRunes(linkLabel, 30), whiteRGBA)
	drawText(img, faceBody, 334, 344, "Drop a Spotify track or playlist", softWhite)
	drawText(img, faceHero, 334, 404, truncateRunes(ownerName, 14), whiteRGBA)

	// Chin strip text
	chinTitle := "The Mixtape"
	chinSub := fmt.Sprintf("%d records · Add yours", plCount)
	if linkKind != "mixtape" && space != nil {
		chinTitle = "Liner Notes"
		chinSub = fmt.Sprintf("%d notes · Add yours", space.Activity.Total)
	}
	drawText(img, faceChinTitle, 386, 472, chinTitle, darkInk)
	drawText(img, faceKicker, 386, 496, chinSub, chinMuted)
	drawTextRight(img, faceKicker, 704, 474, "Side A", darkInk)

	// Minimal Player Track Progress Bar Below Sleeve (01  ━━──────  08   ▶)
	barY := 582
	drawText(img, faceMono, 412, barY+6, "01", creamRGBA)
	for i := 0; i < 8; i++ {
		segX := 456 + i*34
		col := hexCol(0xF4EFE6)
		alpha := 0.24
		if i == 0 {
			alpha = 0.95
		}
		for py := barY - 1; py <= barY+2; py++ {
			for px := segX; px < segX+24; px++ {
				blendPixel(img, px, py, col, alpha)
			}
		}
	}
	drawText(img, faceMono, 738, barY+6, "08", mutedRGBA)

	var buf bytes.Buffer
	if err := png.Encode(&buf, img); err != nil {
		return nil, err
	}
	return buf.Bytes(), nil
}

func renderReceiptOGPNG(space *model.SpacePublic, originHost string) ([]byte, error) {
	img := image.NewRGBA(image.Rect(0, 0, CardW, CardH))

	roseTop := hexCol(0xFF5C9A)
	roseBot := hexCol(0xE43879)
	fleck := hexCol(0xB81856)

	for y := 0; y < CardH; y++ {
		ty := float64(y) / float64(CardH)
		row := lerpCol(roseTop, roseBot, ty)
		for x := 0; x < CardW; x++ {
			idx := img.PixOffset(x, y)
			img.Pix[idx] = uint8(math.Round(row.r * 255))
			img.Pix[idx+1] = uint8(math.Round(row.g * 255))
			img.Pix[idx+2] = uint8(math.Round(row.b * 255))
			img.Pix[idx+3] = 255
		}
	}
	for i := 0; i < 85; i++ {
		fx := (i * 157) % (CardW - 14)
		fy := (i * 263) % (CardH - 8)
		for py := fy; py < fy+5; py++ {
			for px := fx; px < fx+11; px++ {
				blendPixel(img, px, py, fleck, 0.28)
			}
		}
	}

	cx, cy := 600.0, 320.0
	hw, hh := 450.0, 206.0
	angle := -0.016
	shade := hexCol(0xC22360)
	paper := hexCol(0xFBFAF2)

	for y := 60; y < CardH-20; y++ {
		fy := float64(y)
		for x := 90; x < CardW-90; x++ {
			fx := float64(x)
			sx, sy := rotatePt(fx-14, fy-14, cx, cy, angle)
			if sdRoundedBox(sx, sy, hw, hh, 4) < 0.8 {
				blendPixel(img, x, y, shade, 1)
			}
			lx, ly := rotatePt(fx, fy, cx, cy, angle)
			d := sdRoundedBox(lx, ly, hw, hh, 4)
			if d < 0.8 {
				blendPixel(img, x, y, paper, 1.0-smoothstep(-0.8, 0.8, d))
			}
		}
	}

	ink := hexCol(0x14110E).toRGBA(1)
	muted := hexCol(0x5E5A52).toRGBA(1)

	drawText(img, faceBrand, 74, 58, "Trove", ink)
	drawTextRight(img, faceMono, CardW-74, 56, "NO REFUNDS", ink)

	ownerName := "YOUR"
	handle := "demo"
	total := 0
	if space != nil {
		ownerName = strings.ToUpper(space.DisplayName) + "’S"
		handle = space.Handle
		total = space.Activity.Total
	}

	tx := int(cx-hw) + 58
	drawText(img, faceKicker, tx, 174, fmt.Sprintf("%s TAB  ·  NO REFUNDS, NO STORIES", ownerName), muted)
	drawText(img, faceHero, tx, 252, "Tell me something honest", ink)
	drawText(img, faceHero, tx, 314, "(full chest or hide face).", ink)
	drawText(img, faceBody, tx, 386, fmt.Sprintf("Ring up a wish, sweet memory, or secret clue (%d items on tab).", total), muted)

	linkLabel := fmt.Sprintf("%s/%s", cleanHost(originHost), handle)
	drawText(img, faceMono, tx, 464, truncateRunes(linkLabel, 48), ink)
	drawTextCenter(img, faceMono, CardW/2, 594, truncateRunes(linkLabel, 48), ink)

	var buf bytes.Buffer
	if err := png.Encode(&buf, img); err != nil {
		return nil, err
	}
	return buf.Bytes(), nil
}

func InjectMetaHTML(baseHTML string, space *model.SpacePublic, origin string, linkKind string) string {
	title := "Trove — Honest Notes, Secret Clues & Spotify Mixtapes"
	desc := "Claim your personal link, morph your theme, and collect honest wishes, secret clues, and Spotify playlists."
	imgURL := origin + "/og/default.png?v=4"
	pageURL := origin + "/"

	if space != nil {
		if linkKind == "mixtape" {
			title = fmt.Sprintf("Drop a Spotify song or playlist on %s’s Mixtape — Trove", space.DisplayName)
			desc = fmt.Sprintf(
				"Recommend a Spotify song, album, or playlist for %s’s Mixtape (%d pressed so far) and sign the liner notes.",
				space.DisplayName,
				space.Activity.Playlists,
			)
			imgURL = fmt.Sprintf("%s/og/%s/mixtape.png?v=4&theme=%s&p=%d", origin, space.Handle, space.Theme, space.Activity.Playlists)
			pageURL = fmt.Sprintf("%s/%s/mixtape", origin, space.Handle)
		} else {
			themeLabel := map[model.ThemeID]string{
				model.ThemeLanterns: "night sky",
				model.ThemeReceipt:  "receipt tab",
				model.ThemePaper:    "paper desk",
				model.ThemeMixtape:  "cassette crate",
			}[space.Theme]
			if themeLabel == "" {
				themeLabel = "Trove"
			}
			title = fmt.Sprintf("Leave an honest note or secret clue for %s — Trove", space.DisplayName)
			desc = fmt.Sprintf(
				"Talk am with full chest, drop a small clue, or hide face on %s’s %s (%d notes so far).",
				space.DisplayName,
				themeLabel,
				space.Activity.Total,
			)
			imgURL = fmt.Sprintf("%s/og/%s.png?v=4&kind=message&theme=%s&n=%d", origin, space.Handle, space.Theme, space.Activity.Total)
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
    <link rel="canonical" href="%s" />
    <meta property="og:site_name" content="Trove" />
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
		eTitle, eDesc, eURL, eTitle, eDesc, eURL, eImg, eTitle, eDesc, eImg,
	)

	cleaned := baseHTML
	if start := strings.Index(cleaned, "<title>"); start != -1 {
		if end := strings.Index(cleaned, `<script type="application/ld+json">`); end != -1 && end > start {
			cleaned = cleaned[:start] + cleaned[end:]
		} else if end2 := strings.Index(cleaned, `<link rel="preconnect"`); end2 != -1 && end2 > start {
			cleaned = cleaned[:start] + cleaned[end2:]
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

func truncateRunes(s string, max int) string {
	r := []rune(s)
	if len(r) <= max {
		return s
	}
	return string(r[:max-1]) + "…"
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

func drawTextRight(img *image.RGBA, face font.Face, rightX, y int, text string, col color.RGBA) {
	if face == nil {
		return
	}
	adv := font.MeasureString(face, text).Ceil()
	drawText(img, face, rightX-adv, y, text, col)
}

func drawTextCenter(img *image.RGBA, face font.Face, centerX, y int, text string, col color.RGBA) {
	if face == nil {
		return
	}
	adv := font.MeasureString(face, text).Ceil()
	drawText(img, face, centerX-adv/2, y, text, col)
}

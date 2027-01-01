# Answer board artwork

## Off the clock

The [seven performance stills](../../public/board/takes/) are unmodified 360 × 640 JPEG covers from [@epein5](https://www.instagram.com/epein5/). [The list of takes](../../src/data/performances.ts) uses each original Reel ID for both its filename and Instagram link. The handwritten labels follow the visible covers. “Close-up” describes the untitled still. The page only loads the JPEGs and links out for playback.

The [black HEX electric guitar](../../public/board/hex.jpg) is the original `Drawn-Guitar-05/keys/hex.jpg` reference from Aayush’s avatar library.

## The Lore

The [archive](../../public/board/sketches/) contains Aayush’s 17 public drawings from [@pein70](https://www.instagram.com/pein70/). Each JPEG is the unmodified 640 × 640 profile image for one post. [Sketchbook.tsx](../../src/components/filmstrip/Sketchbook.tsx) displays seven of them in The Lore.

## Other topics

The built-in imagegen tool created the [transparent sprite sheet](../../public/board/illustrations.webp) from the prompt below. The site uses a 1254 × 1254 WebP with nine 418 × 418 cells. The positions in [answer-board.css](../../src/components/answer-board.css) follow the rows in the prompt.

## Generation prompt

```text
Use case: illustration-story
Asset type: One square transparent 3 by 3 sprite atlas for the sketchbook of a comic-book-style developer portfolio.
Draw a perfectly aligned 3 by 3 sheet of nine isolated, striking, hand-inked spot illustrations as if from the same artist’s field notebook. Give each a strong readable silhouette and a few expressive black hand-drawn accent marks. High quality fine dark brush outlines with line weight variation, hand drawn details, a touch of crosshatching, graphic cel shading with beautiful saturated but earthy colors, slightly worn vintage screen print texture. Modern editorial manga with a playful loose quality. No text, letters, words, numbers, labels, boxes, frames, grid lines, logos, white outlines, ground, panels, colored blob backgrounds, people, or watermarks. True transparent background.
Square canvas, mathematically even layout, EXACTLY THREE columns by THREE rows. Each subject centered INSIDE its own equal square cell, consistent scale. Fit the entire object AND accent marks inside the inner 83% of its cell, leaving generous completely transparent gutters between objects. Nothing crosses into adjacent cells.
TOP ROW left to right: a beautiful warm honey-orange acoustic guitar tilted diagonally, large body lower left, neck to upper right with tuning pegs, black pickguard and strings and two small floating black music notes | an angled white spiral sketchbook showing a beautiful ink mountain study on its page with a long yellow pencil resting diagonally across one edge | one heavy charcoal gunmetal dumbbell with red-orange trim and chrome handle in a dynamic three-quarter perspective.
MIDDLE ROW left to right: a three-quarter view open silver laptop displaying a dark code editor with colorful abstract line marks on screen and a tiny orange sticker on the palm rest | a teal and navy friendly little retro tin robot head with two bright yellow eyes, small antenna, bolts and orange ear pieces | three miniature navy server units in a stack, amber and green lights, one short yellow cable.
BOTTOM ROW left to right: three thick books stacked askew in brick red, blue and mustard with a bookmark | a yellow manila folder with white papers poking out and a shiny red paperclip | an expressive white paper airplane with ink fold lines and a tiny dotted loop trail.
```

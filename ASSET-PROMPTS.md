# Asset prompts

Built-in image_gen used (not CLI).

## public/xinshu/cartoon-xin.png
Inputs: the supplied original corridor illustration as style reference, and the four supplied photographs of Xin Shu as identity references.
Prompt: New full-body transparent cartoon character sprite; simple sparse clean graphite/ink line cartoon, off-white flat opaque interior, no shading or realistic texture. Preserve recognizable short straight dark side-swept hair, rectangular thin glasses, face shape and friendly appearance. Front-facing, smiling subtly, one hand raised in greeting and other hand in pocket. Casual jacket over T-shirt, loose straight trousers, sneakers. Natural slender proportions, slightly enlarged cartoon head. Isolated character only, no text/background/rectangle; transparent outside silhouette, monochrome clothing, dark hair, full head-to-shoes composition.

## public/xinshu/doors.png
Prompt: Flat orthographic texture of two equal closed narrow wooden door leaves, center seam, edge-to-edge, no frame/wall/floor/handles. Pale ivory-gray pencil woodgrain and panels. Small muted colored scrapbook stickers: left camera, guitar, UK Big Ben, Italy Colosseum, JS; right Dubai Burj Khalifa, Finland lake/forest, dumbbell, Python, Figma, Unity, React. Stickers entirely inside each leaf, nothing crossing seam. No additional lettering except location/technology labels.

## Animated dog
Authored as articulated Canvas paths in Dachshund.jsx rather than a static image. Original first generated detailed dachshund PNG is retained but not rendered. Pose, pupils, tail pivot and line art are independently controlled.

## Revision: 2026-11-01
- dachshund-poses.png: transparent two-pose long-haired dachshund sheet, short legs, long torso, head right, tail left, simple ink outlines. Canvas animates pupils and tail; alpha threshold removes exterior halo.
- window-xin.png: dedicated waist-up line portrait based on existing character, preserved square aspect ratio.
- favicon-black.png: supplied mark, blue replaced with charcoal, white removed to transparency, yellow accent retained.

## Revision 3
- dachshund-front.png: front-facing version of the long-haired dachshund, full paws and visible left tail, transparent background; cursor-following eyes and tail animation retained.
- academic-door.png: original door composition with hand-drawn Google Scholar, ACM, CHI, IUI, UIST badges; grayscale variant for reveal effect.
- researcher-painting.png: pencil drawing of a young researcher with guitar, camera, interface sketches, laptop and dachshund; northern landscape through a window. Personal artistic impression, not a biographical scene.

## Publication artwork
Studio door: retain wood panel geometry, ten handdrawn badges Scholar, ACM, CHI, IUI, UIST, DIS, NIME, IJHCS, IJHCI, AIED.
Third corridor frame: graphite and muted ochre guitar island observatory, dachshund, telescope, constellations as music.

## Replacement: The Borrowed Moon
Quiet second-hand bookshop, a moon on a floor-lamp stand, empty reading chair, loose pages becoming birds outside an arched window. Spare graphite and pale yellow, generous negative space. Chosen as an independent surreal composition, not based on owner hobbies. Replaces third corridor painting.

## FretCase suitcase
Beside the corridor cabinet. Textures in public/textures/corridor/fretcase/ are drawn by scripts/draw-fretcase.mjs; the hum is an original tune synthesised by scripts/make-fretcase-hum.mjs from src/components/canvas/corridor/fretcase/melody.js. No image generation or recordings used. The article link is FRETCASE_ARTICLE_URL in FretCase.jsx.

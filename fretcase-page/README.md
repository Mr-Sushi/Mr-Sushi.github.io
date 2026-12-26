# The FretCase page

https://xinshu.info/fretcase/ is a page of its own, without React. It is served as it is from `public/fretcase`.

- `public/fretcase/index.html`: the page's words around the case, and the screen of the iPad in the lid.
- `public/fretcase/app.js` with `music.js`, `story.js`, `paper.js`, `draw.js`, `map.js`, `data.js`: what runs on that screen. The music is played note by note, the jokes and the paper are made here. `data.js` holds the sample walk.
- `public/fretcase/outline.js`, `band.js`, `ink.js`: for a photo of one's own. They find the line in it, choose the band from what it looks like, and draw the pictures behind the joke. All of it happens in the browser, the photo is not sent anywhere. The bands of the eight sample photos in `data.js` were made by the same `band.js`.
- `public/fretcase/stage.js`: the 3D side, made from the files in this folder. Do not edit it by hand.
  - `stage.js`: camera, hands, opening and shutting, and how the screen is laid into the lid
  - `case.js`: loads the case, gives it its light, and knows what turns about what
  - `room.js`, `tex.js`: the desk, the sun through the window, the room far behind
  - `things.js`: the phone, the paper and the zines, the scent
  - `guide.js`: the tour, the names of the parts, the video tab and the credits
- `public/fretcase/case.bin`, `light.jpg`, `light.json`: the case itself. It is the printed design of 25 December 2026, with every carved line, and the light on it with the lid open and shut. `room.jpg` is the room behind the desk, `env.jpg` what shiny parts mirror. All of them come from `tools/`.
- `public/fretcase/fretcase-demo.mp4` and `.jpg`: the video under the Video tab and its cover. https://xinshu.info/fretcase/#video opens it. For a new version replace the files and keep their names; the build adds a mark to their addresses, so that no browser mixes old and new. The file must be able to start before it is all there: `ffmpeg -i in.mp4 -c copy -movflags +faststart out.mp4`.

After a change in this folder:

    cd fretcase-page
    npm ci
    npm run build

This writes `public/fretcase/stage.js`. Then build the site as usual: `scripts/prepare-pages.mjs` puts a mark behind the name of every script of this page, so that no browser runs a new page with an old script. `mark.js` does the same for the case and its light. The folder has its own `package.json`, because the page uses a newer three.js than the rest of the site.

While working with `npm run dev`, open `/fretcase/index.html`.

The little suitcase in the corridor opens the page once it stands still: `src/components/canvas/corridor/fretcase/FretCase.jsx`.

## When the design of the case changes

`tools/` turns the design into the files above. It needs Python with numpy, SciPy, Shapely and OpenCV, a C compiler, and Blender's Python module (`bpy`) for the room. `FRETCASE` is a folder with the design: `open.json` and `shut.json` (its shapes with the lid open and shut) and `project/` (its part files, for the colours).

    export FRETCASE=/path/to/design WORK=/tmp/fretcase
    cd fretcase-page/tools && npm ci
    gcc -O3 -march=native -ffast-math -fopenmp trace.c -o trace -lm
    gcc -O3 -march=native -ffast-math -fopenmp seen.c -o seen -lm
    python3 room.py -- 512 96 env                 # the room's light, 1 minute
    python3 room.py -- 2048 40 back --nodesk      # the room as a picture, 5 minutes
    python3 geo.py bake 512 case                  # the light on the case, 15 minutes on two cores
    python3 pack.py case                          # writes case.bin, light.jpg, room.jpg, env.jpg and mark.js

If a part moves differently or stands somewhere else, change the places at the top of `case.js` too.

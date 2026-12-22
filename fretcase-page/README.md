# The FretCase page

https://xinshu.info/fretcase/ is a page of its own, without React. It is served as it is from `public/fretcase`.

- `public/fretcase/index.html`: the page's words around the case, and the screen of the iPad in the lid.
- `public/fretcase/app.js` with `music.js`, `story.js`, `paper.js`, `draw.js`, `map.js`, `data.js`: what runs on that screen. The music is played note by note, the jokes and the paper are made here. `data.js` holds the sample walk.
- `public/fretcase/stage.js`: the 3D side, made from the files in this folder. Do not edit it by hand.
  - `stage.js`: camera, light, hands and sound of the parts, and how the screen is laid into the lid
  - `case.js`, `tex.js`, `things.js`: the suitcase, its materials, the phone, the paper and the scent, all built in code
  - `guide.js`: the tour, the names of the parts and the credits

After a change in this folder:

    cd fretcase-page
    npm ci
    npm run build

This writes `public/fretcase/stage.js`. Then build the site as usual. The folder has its own `package.json`, because the page uses a newer three.js than the rest of the site.

While working with `npm run dev`, open `/fretcase/index.html`.

The little suitcase in the corridor opens the page once it stands still: `src/components/canvas/corridor/fretcase/FretCase.jsx`.

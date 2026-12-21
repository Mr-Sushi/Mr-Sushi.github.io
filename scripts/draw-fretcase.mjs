/**
 * Draws the pencil textures of the FretCase suitcase (public/textures/corridor/fretcase/).
 * Every line is a slightly wobbly, uneven ink stroke, to sit next to the other corridor sketches.
 *
 * Usage: node scripts/draw-fretcase.mjs
 * The lettering uses public/fonts/CabinSketch-Bold.ttf, which must be installed as a system font.
 * To replace a texture by a hand-drawn one, keep the file name and the aspect ratio.
 */
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
import { CASE, sideLayout } from '../src/components/canvas/corridor/fretcase/caseShape.js';

const OUT = 'public/textures/corridor/fretcase';
const INK = '#1d1d1d';
const PAPER = '#fdfdfb';
const YELLOW = '#f4ee3c';
const BLUE = '#8fb4d9';

let seed = 7;
const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
};
const between = (a, b) => a + rnd() * (b - a);
const f = (n) => n.toFixed(1);

/** Smooth 1D noise in [-1, 1]. */
const noise = () => {
    const v = Array.from({ length: 256 }, () => between(-1, 1));
    return (x) => {
        const i = Math.floor(x);
        const t = x - i;
        const s = t * t * (3 - 2 * t);
        return v[i & 255] * (1 - s) + v[(i + 1) & 255] * s;
    };
};

const BOLD = 1.4; // the case is drawn small on screen, so its lines need some weight

/** An uneven ink stroke along a polyline, as a filled shape. */
const ink = (pts, w = 4, { wobble = 1.6, taper = 0, color = INK, opacity = 1 } = {}) => {
    const out = [];
    let total = 0;
    for (let i = 1; i < pts.length; i++) {
        const [ax, ay] = pts[i - 1];
        const [bx, by] = pts[i];
        const len = Math.hypot(bx - ax, by - ay);
        const n = Math.max(1, Math.round(len / 7));
        for (let k = i === 1 ? 0 : 1; k <= n; k++) out.push([ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n, total + (len * k) / n]);
        total += len;
    }
    const nx = noise();
    const ny = noise();
    const nw = noise();
    const L = [];
    const R = [];
    out.forEach(([x, y, s], i) => {
        const p = out[Math.max(0, i - 1)];
        const q = out[Math.min(out.length - 1, i + 1)];
        const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
        const tx = (q[0] - p[0]) / l;
        const ty = (q[1] - p[1]) / l;
        const ends = taper ? Math.min(1, s / (total * taper), (total - s) / (total * taper)) : 1;
        const half = (w / 2) * BOLD * (0.82 + 0.3 * nw(s / 23)) * (0.25 + 0.75 * ends);
        const cx = x + nx(s / 42) * wobble;
        const cy = y + ny(s / 42) * wobble;
        L.push([cx - ty * half, cy + tx * half]);
        R.push([cx + ty * half, cy - tx * half]);
    });
    const d = [...L, ...R.reverse()].map(([x, y], i) => `${i ? 'L' : 'M'}${f(x)} ${f(y)}`).join('');
    return `<path d="${d}Z" fill="${color}" opacity="${opacity}"/>`;
};
const line = (x1, y1, x2, y2, w, o) => ink([[x1, y1], [x2, y2]], w, o);
const arc = (cx, cy, rx, ry, a0 = 0, a1 = Math.PI * 2, n = 40) =>
    Array.from({ length: n + 1 }, (_, i) => {
        const a = a0 + ((a1 - a0) * i) / n;
        return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
    });
const roundRect = (x, y, w, h, r) => [
    ...arc(x + r, y + r, r, r, Math.PI, Math.PI * 1.5, 10),
    ...arc(x + w - r, y + r, r, r, Math.PI * 1.5, Math.PI * 2, 10),
    ...arc(x + w - r, y + h - r, r, r, 0, Math.PI / 2, 10),
    ...arc(x + r, y + h - r, r, r, Math.PI / 2, Math.PI, 10),
    [x, y + r],
];
const fill = (pts, color = PAPER, opacity = 1) =>
    `<path d="${pts.map(([x, y], i) => `${i ? 'L' : 'M'}${f(x)} ${f(y)}`).join('')}Z" fill="${color}" opacity="${opacity}"/>`;
const shape = (pts, w = 4, color = PAPER, o) => fill(pts, color) + ink(pts, w, o);

/** Short parallel pencil strokes. */
const hatch = (x, y, w, h, { step = 9, slant = 0.5, weight = 1.6, opacity = 0.55, color = INK } = {}) => {
    let s = '';
    for (let i = 0; i < w; i += step * between(0.75, 1.3)) {
        const len = h * between(0.7, 1);
        const y0 = y + between(0, h - len);
        s += line(x + i, y0 + len, x + i + len * slant, y0, weight, { taper: 0.35, opacity, color });
    }
    return s;
};
/** Running stitches along a polyline. */
const stitches = (pts, gap = 17, len = 9, w = 2.4) => {
    let s = '';
    let next = 0;
    let total = 0;
    for (let i = 1; i < pts.length; i++) {
        const [ax, ay] = pts[i - 1];
        const [bx, by] = pts[i];
        const l = Math.hypot(bx - ax, by - ay);
        while (next < total + l) {
            const t = (next - total) / l;
            const x = ax + (bx - ax) * t;
            const y = ay + (by - ay) * t;
            s += line(x, y, x + ((bx - ax) / l) * len, y + ((by - ay) / l) * len, w, { wobble: 0.5, taper: 0.2 });
            next += gap;
        }
        total += l;
    }
    return s;
};
/** Sparse leather creases. */
const leather = (x, y, w, h, n) => {
    let s = '';
    for (let i = 0; i < n; i++) {
        const cx = x + between(0, w);
        const cy = y + between(0, h);
        const l = between(14, 60);
        const bend = between(-5, 5);
        s += ink([[cx, cy], [cx + l / 2, cy + bend], [cx + l, cy + between(-3, 3)]], between(1.2, 2.1), { taper: 0.4, opacity: between(0.35, 0.75) });
    }
    for (let i = 0; i < n * 2; i++) {
        s += `<circle cx="${f(x + between(0, w))}" cy="${f(y + between(0, h))}" r="${f(between(0.8, 1.9))}" fill="${INK}" opacity="0.5"/>`;
    }
    return s;
};
const rivet = (x, y, r = 7) => shape(arc(x, y, r, r, 0, Math.PI * 2, 16), 2.6, PAPER, { wobble: 0.6 }) + line(x - r * 0.4, y + r * 0.3, x + r * 0.4, y - r * 0.3, 1.8, { wobble: 0.2 });

const save = async (name, w, h, body, bg = PAPER) => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${bg ? `<rect width="${w}" height="${h}" fill="${bg}"/>` : ''}${body}</svg>`;
    const info = await sharp(Buffer.from(svg)).webp({ quality: 88, alphaQuality: 95 }).toFile(`${OUT}/${name}.webp`);
    console.log(name, `${w}x${h}`, `${Math.round(info.size / 1024)} kB`);
};

await mkdir(OUT, { recursive: true });
const PX = 1240; // texture pixels per world unit

// ---------------------------------------------------------------- lid, outside
{
    const w = Math.round(CASE.width * PX);
    const h = Math.round(CASE.depth * PX);
    const r = CASE.radius * PX;
    let s = leather(40, 40, w - 80, h - 80, 46);
    s += hatch(26, h - 74, w - 60, 48, { opacity: 0.35 });
    // Leather straps, continued on the sides
    for (const x of [-CASE.strapX, CASE.strapX]) {
        const cx = w / 2 + x * PX;
        const half = (CASE.strapWidth * PX) / 2;
        s += fill([[cx - half, 0], [cx + half, 0], [cx + half, h], [cx - half, h]]);
        s += line(cx - half, 0, cx - half, h, 4.4) + line(cx + half, 0, cx + half, h, 4.4);
        s += stitches([[cx - half + 9, 4], [cx - half + 9, h]], 19, 10, 2) + stitches([[cx + half - 9, 4], [cx + half - 9, h]], 19, 10, 2);
        s += hatch(cx - half + 12, h * 0.35, half * 2 - 34, 50, { step: 8, opacity: 0.35 });
    }
    // Name plate
    const px = w / 2 - 176;
    const py = h / 2 - 74;
    s += shape(roundRect(px, py, 352, 130, 20), 5);
    s += ink(roundRect(px + 11, py + 11, 330, 108, 13), 2.2);
    s += `<text x="${w / 2}" y="${py + 87}" font-family="CabinSketch" font-weight="700" font-size="75" text-anchor="middle" fill="${INK}">FretCase</text>`;
    s += rivet(px + 22, py + 65, 5) + rivet(px + 330, py + 65, 5);
    // Travel stickers
    s += `<g transform="translate(${w * 0.135} ${h * 0.35}) rotate(-9)">`;
    s += fill(roundRect(-60, -56, 120, 112, 6), PAPER);
    for (let i = 0; i < 17; i++) s += line(-56, -46 + i * 6.2, 55 + between(-6, 3), -52 + i * 6.2, 7.5, { color: YELLOW, taper: 0.04, wobble: 1 });
    s += ink(roundRect(-60, -56, 120, 112, 6), 3.8);
    s += fill(arc(-15, 24, 15, 11), INK) + line(-1, 22, -1, -34, 4.6) + ink([[-1, -34], [12, -22], [24, -14], [22, 2]], 5.5, { taper: 0.2 });
    s += '</g>';
    s += `<g transform="translate(${w * 0.868} ${h * 0.6}) rotate(8)">`;
    s += shape(arc(0, 0, 60, 60), 4) + ink(arc(0, 0, 51, 51), 2);
    s += ink([[-42, 22], [-16, -20], [2, 8], [16, -10], [42, 22]], 3.6) + ink([[-23, -9], [-16, -3], [-9, -9]], 2.2);
    for (let i = 0; i < 4; i++) s += ink(arc(0, 28 + i * 6, 38 - i * 7, 2.5, Math.PI, Math.PI * 2, 12), 2.6, { color: i % 2 ? INK : BLUE });
    s += ink(arc(21, -27, 8, 8, 0, Math.PI * 2, 16), 2.4);
    s += '</g>';
    // Corner caps
    for (const [cx, cy, sx, sy] of [[0, 0, 1, 1], [w, 0, -1, 1], [0, h, 1, -1], [w, h, -1, -1]]) {
        const q = arc(0, 0, 138, 138, 0, Math.PI / 2, 24).map(([x, y]) => [cx + x * sx, cy + y * sy]);
        s += fill([[cx, cy], ...q]) + ink(q, 4.4) + stitches(arc(0, 0, 126, 126, 0.05, Math.PI / 2, 24).map(([x, y]) => [cx + x * sx, cy + y * sy]), 18, 10, 2);
        s += rivet(cx + sx * 74, cy + sy * 74, 8);
        for (let i = 0; i < 7; i++) s += line(cx + sx * (30 + i * 9), cy + sy * (58 - i * 3), cx + sx * (42 + i * 9), cy + sy * (34 - i * 3), 1.6, { taper: 0.4, opacity: 0.55 });
    }
    s += ink(roundRect(6, 6, w - 12, h - 12, r - 6), 6);
    await save('lid', w, h, s);
}

// ---------------------------------------------------------------- sides, unrolled from the back seam round the front
const side = async (name, height, isLid) => {
    const { perimeter, frontX, corners } = sideLayout();
    const w = Math.round(perimeter * PX);
    const h = Math.round(height * PX);
    const seam = isLid ? h : 0;
    const at = (x) => frontX(x) * PX;
    let s = leather(0, 14, w, h - 28, 46);
    s += hatch(0, isLid ? 14 : h - 62, w, 46, { step: 11, opacity: 0.35 });
    // Corner caps
    for (const [a, b] of corners) {
        const x0 = a * PX - 34;
        const x1 = b * PX + 34;
        s += fill([[x0, 0], [x1, 0], [x1, h], [x0, h]]) + line(x0, 0, x0, h, 4.2) + line(x1, 0, x1, h, 4.2);
        s += stitches([[x0 + 11, 4], [x0 + 11, h]], 18, 10, 2) + stitches([[x1 - 11, 4], [x1 - 11, h]], 18, 10, 2);
        s += hatch(x0 + 30, 12, x1 - x0 - 80, h - 24, { step: 12, slant: 0.12, opacity: 0.4 });
    }
    // Straps, front and back
    const half = (CASE.strapWidth * PX) / 2;
    for (const x of [-CASE.strapX, CASE.strapX]) {
        const back = ((-x / PX) * PX + perimeter) % perimeter;
        for (const cx of [at(x), back * PX]) {
            s += fill([[cx - half, 0], [cx + half, 0], [cx + half, h], [cx - half, h]]);
            s += line(cx - half, 0, cx - half, h, 4.2) + line(cx + half, 0, cx + half, h, 4.2);
            s += stitches([[cx - half + 9, 4], [cx - half + 9, h]], 18, 10, 2) + stitches([[cx + half - 9, 4], [cx + half - 9, h]], 18, 10, 2);
        }
        // Brass latch across the seam
        const cx = at(x);
        if (isLid) {
            s += shape(roundRect(cx - 28, h - 62, 56, 80, 9), 4.2) + rivet(cx, h - 40, 6);
        } else {
            s += shape(roundRect(cx - 34, -24, 68, 104, 10), 4.4) + shape(roundRect(cx - 17, 8, 34, 44, 8), 3.4);
            s += line(cx, 20, cx, 36, 4) + rivet(cx - 22, 66, 4.5) + rivet(cx + 22, 66, 4.5);
        }
    }
    // Edge, seam and piping
    const edge = isLid ? 0 : h;
    s += line(0, edge + (isLid ? 5 : -5), w, edge + (isLid ? 5 : -5), 6);
    s += line(0, edge + (isLid ? 20 : -20), w, edge + (isLid ? 20 : -20), 2.2);
    s += line(0, Math.abs(seam - 6), w, Math.abs(seam - 6), 8);
    await save(name, w, h, s);
};
await side('lid-side', CASE.lidHeight, true);
await side('base-side', CASE.baseHeight, false);

// ---------------------------------------------------------------- inside of the lid: the screen
{
    const w = 760;
    const h = Math.round((w * CASE.depth) / CASE.width);
    let s = '';
    for (let i = -h; i < w; i += 42) {
        s += line(i, 0, i + h, h, 1.8, { opacity: 0.45 }) + line(i + h, 0, i, h, 1.8, { opacity: 0.45 });
    }
    const x = 92;
    const y = 74;
    const sw = w - 184;
    const sh = h - 148;
    s += shape(roundRect(x, y, sw, sh, 26), 7, '#3a3a3a') + shape(roundRect(x + 22, y + 22, sw - 44, sh - 44, 12), 4);
    // A song on the screen: staff, notes and a waveform
    for (let i = 0; i < 5; i++) s += line(x + 52, y + 74 + i * 17, x + sw - 52, y + 74 + i * 17, 2);
    [[0, 3], [1, 1], [2, 0], [3, 2], [4, 1], [5, 4]].forEach(([i, p]) => {
        const nx = x + 98 + i * 72;
        const ny = y + 74 + p * 17;
        s += fill(arc(nx, ny, 12, 9), INK) + line(nx + 11, ny, nx + 11, ny - 46, 3.6);
    });
    for (let i = 0; i < 42; i++) {
        const a = 7 + 34 * Math.abs(Math.sin(i * 0.42) * Math.cos(i * 0.17));
        const bx = x + 60 + i * ((sw - 120) / 41);
        s += line(bx, y + sh - 84 - a, bx, y + sh - 84 + a, 5, { wobble: 0.6, color: i < 25 ? '#6f9bc7' : '#9a9a9a' });
    }
    s += ink(roundRect(6, 6, w - 12, h - 12, 90), 8);
    await save('lid-inside', w, h, s, '#e9e9e6');
}

// ---------------------------------------------------------------- inside of the base: the control panel
{
    const w = 760;
    const h = Math.round((w * CASE.depth) / CASE.width);
    let s = '';
    for (let i = 0; i < 26; i++) {
        const y = 16 + i * (h / 26);
        s += ink([[14, y], [w * 0.3, y + between(-7, 7)], [w * 0.7, y + between(-7, 7)], [w - 14, y + between(-4, 4)]], between(1.6, 2.6), { opacity: 0.55, wobble: 3 });
    }
    for (let i = 0; i < 4; i++) {
        const cx = 145 + i * 157;
        s += shape(arc(cx, 128, 45, 45), 5.5) + ink(arc(cx, 128, 31, 31), 2.6);
        const a = -2.4 + i * 0.95;
        s += line(cx + Math.cos(a) * 10, 128 + Math.sin(a) * 10, cx + Math.cos(a) * 31, 128 + Math.sin(a) * 31, 6);
    }
    for (let i = 0; i < 6; i++) s += shape(roundRect(98 + i * 97, 222, 76, 60, 11), 5, i === 2 ? YELLOW : PAPER);
    s += hatch(20, h - 200, w - 100, 170, { step: 8, weight: 3, opacity: 0.6 });
    s += ink(roundRect(6, 6, w - 12, h - 12, 90), 9);
    await save('base-inside', w, h, s, '#dededa');
}

// ---------------------------------------------------------------- luggage tag
{
    let s = shape([[70, 8], [118, 52], [118, 236], [10, 236], [10, 52], [70, 8]], 6);
    s += shape(arc(66, 46, 11, 11, 0, Math.PI * 2, 18), 4, '#cfcfcc');
    s += ink(roundRect(26, 82, 77, 134, 7), 2.4);
    for (let i = 0; i < 9; i++) s += line(33, 98 + i * 12.4, 96, 92 + i * 12.4, 11, { color: YELLOW, taper: 0.04 });
    s += fill(arc(50, 186, 13, 10), INK) + fill(arc(84, 176, 13, 10), INK) + line(62, 184, 62, 118, 5) + line(96, 174, 96, 108, 5) + line(61, 120, 98, 109, 10);
    await save('tag', 128, 244, s, null);
}

// ---------------------------------------------------------------- music notes
{
    let s = fill(arc(46, 142, 31, 23), INK) + line(74, 138, 74, 22, 9) + ink([[74, 22], [92, 48], [116, 62], [110, 98]], 13, { taper: 0.25 });
    await save('note-1', 128, 176, s, null);
    s = fill(arc(38, 146, 28, 21), INK) + fill(arc(130, 128, 28, 21), INK) + line(63, 142, 63, 34, 8) + line(155, 124, 155, 16, 8) + line(60, 38, 158, 19, 20);
    await save('note-2', 176, 176, s, null);
}

// ---------------------------------------------------------------- scribbled shadow
{
    let s = '';
    for (let i = 0; i < 44; i++) {
        const t = (i + 0.5) / 44;
        const x = 20 + t * 472;
        const half = Math.sqrt(1 - (2 * t - 1) ** 2) * 108;
        s += line(x - half * 0.35, 128 + half * between(0.8, 1), x + half * 0.35, 128 - half * between(0.8, 1), between(3, 5.5), { taper: 0.3, opacity: 0.6, wobble: 3 });
    }
    await save('shadow', 512, 256, s, null);
}

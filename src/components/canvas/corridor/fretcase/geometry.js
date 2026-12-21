import * as THREE from 'three';
import { CASE, outline } from './caseShape';

const build = (position, uv, index) => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.setIndex(index);
    return geometry;
};

/** Walls through a list of rings [inset, y, v]. Faces point outwards when the rings go up. */
const walls = (rings) => {
    const position = [];
    const uv = [];
    const index = [];
    const loops = rings.map(([inset]) => outline(inset));
    const n = loops[0].length;
    loops.forEach((loop, r) => loop.forEach((p) => {
        position.push(p.x, rings[r][1], p.z);
        uv.push(p.u, rings[r][2]);
    }));
    for (let r = 0; r < rings.length - 1; r++) {
        for (let i = 0; i < n - 1; i++) {
            const a = r * n + i;
            index.push(a, a + 1, a + n + 1, a, a + n + 1, a + n);
        }
    }
    return build(position, uv, index);
};

/** A flat rounded-rectangle panel. `flipU` / `flipV` choose which way its drawing reads. */
const panel = (inset, y, up, flipU = false, flipV = false) => {
    const loop = outline(inset);
    const position = [0, y, 0];
    const uv = [0.5, 0.5];
    const index = [];
    loop.forEach(({ x, z }, i) => {
        position.push(x, y, z);
        uv.push(0.5 + (flipU ? -x : x) / CASE.width, 0.5 + (flipV ? -z : z) / CASE.depth);
        if (i) index.push(...(up ? [0, i, i + 1] : [0, i + 1, i]));
    });
    return build(position, uv, index);
};

const LINE = 0.006; // ink outline, in world units

const handleCurve = new THREE.CatmullRomCurve3([
    [-0.092, 0, 0], [-0.092, 0, 0.038], [-0.07, 0, 0.066], [0, 0, 0.072], [0.07, 0, 0.066], [0.092, 0, 0.038], [0.092, 0, 0],
].map((p) => new THREE.Vector3(...p)));

const create = () => {
    const { baseHeight: B, lidHeight: L, wall } = CASE;
    return {
        baseSide: walls([[0.008, 0, 0], [0, 0.012, 0.06], [0, B, 1]]),
        baseBottom: panel(0.008, 0, false),
        baseRim: walls([[0, B, 0], [wall, B, 0]]),
        baseInner: walls([[wall, B, 0], [wall, 0.11, 1]]),
        baseInside: panel(wall, 0.11, true, false, true),
        baseLine: walls([[-LINE, -LINE, 0], [-LINE, B, 1]]),
        baseLineBottom: panel(-LINE, -LINE, false),

        lidSide: walls([[0, 0, 0], [0, L - 0.014, 0.88], [0.01, L, 1]]),
        lidTop: panel(0.01, L, true, true, false),
        lidRim: walls([[wall, 0, 0], [0, 0, 0]]),
        lidInner: walls([[wall, 0.07, 0], [wall, 0, 1]]),
        lidInside: panel(wall, 0.07, false),
        lidLine: walls([[-LINE, 0, 0], [-LINE, L + LINE, 1]]),
        lidLineTop: panel(-LINE, L + LINE, true),

        handle: new THREE.TubeGeometry(handleCurve, 28, 0.013, 8),
        handleLine: new THREE.TubeGeometry(handleCurve, 28, 0.013 + LINE, 8),
        ball: new THREE.SphereGeometry(1, 24, 16),
        leg: new THREE.CylinderGeometry(0.011, 0.011, 1, 8).translate(0, -0.5, 0),
        plane: new THREE.PlaneGeometry(1, 1),
    };
};

let cache;
/** Geometry shared by every FretCase in the corridor. */
export const caseGeometry = () => (cache ??= create());

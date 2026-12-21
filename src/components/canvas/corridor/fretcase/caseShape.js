/**
 * Shape of the FretCase suitcase, lying flat with its hinge at the back (-Z) and its handle at the front (+Z).
 * Shared by the 3D model and by scripts/draw-fretcase.mjs, so the drawn straps and corners always line up.
 */
export const CASE = {
    width: 0.7,
    depth: 0.5,
    radius: 0.085,
    baseHeight: 0.2,
    lidHeight: 0.12,
    wall: 0.022,
    strapX: 0.215,
    strapWidth: 0.066,
};

/** Lengths along the unrolled side, which starts at the middle of the back and passes the front at its centre. */
export const sideLayout = () => {
    const { width, depth, radius: r } = CASE;
    const halfW = width / 2 - r;
    const straightD = depth - 2 * r;
    const corner = (Math.PI / 2) * r;
    const perimeter = 4 * halfW + 2 * straightD + 4 * corner;
    const c1 = halfW;
    const c2 = c1 + corner + straightD;
    const c3 = c2 + corner + 2 * halfW;
    const c4 = c3 + corner + straightD;
    return {
        perimeter,
        frontX: (x) => perimeter / 2 + x,
        corners: [c1, c2, c3, c4].map((c) => [c, c + corner]),
    };
};

/**
 * Points of a rounded rectangle on the floor plane, pulled in by `inset`.
 * Order: back centre → left → front (left to right) → right → back centre. `u` runs 0–1 along the way.
 */
export const outline = (inset = 0, steps = 7) => {
    const { width, depth, radius } = CASE;
    const { perimeter, corners } = sideLayout();
    const r = Math.max(0.004, radius - inset);
    const x = width / 2 - radius;
    const z = depth / 2 - radius;
    const points = [{ x: 0, z: -depth / 2 + inset, u: 0 }];
    const centres = [[-x, -z, -Math.PI / 2], [-x, z, -Math.PI], [x, z, -Math.PI * 1.5], [x, -z, -Math.PI * 2]];
    centres.forEach(([cx, cz, a0], i) => {
        for (let k = 0; k <= steps; k++) {
            const a = a0 - ((Math.PI / 2) * k) / steps;
            const [c0, c1] = corners[i];
            points.push({ x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r, u: (c0 + ((c1 - c0) * k) / steps) / perimeter });
        }
    });
    points.push({ x: 0, z: -depth / 2 + inset, u: 1 });
    return points;
};

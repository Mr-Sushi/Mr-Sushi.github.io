import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import gsap from 'gsap';
import { useAudio } from '../../../../context/AudioManager';
import { useScene } from '../../../../context/SceneContext';
import { CASE } from './caseShape';
import { caseGeometry } from './geometry';
import { BAR, BARS, LOOP, mouthAt, noteAt } from './melody';

/**
 * FretCase — a small singing suitcase beside the corridor cabinet.
 *
 * Awake: lies flat on two little feet, hops in waltz time and opens its lid like a mouth to hum.
 * Clicked: shuts its mouth, flips upright and leans quietly by the wall, an ordinary suitcase.
 * Once it stands still, its own page opens. It is awake again when the visitor comes back.
 */
export const FRETCASE_PAGE = '/fretcase/'; // public/fretcase, see fretcase-page/README.md
const PAGE_COLOUR = '#d9b9a1'; // the ground of that page, so that one picture fades into the next
const FADE = 450; // ms

const T = '/textures/corridor/fretcase/';
export const FRETCASE_TEXTURES = ['lid', 'lid-side', 'lid-inside', 'base-side', 'base-inside', 'tag', 'note-1', 'note-2', 'shadow']
    .map((name) => `${T}${name}.webp`);

// Keeps the pencil lines crisp on surfaces seen at an angle
const sharpen = (maps) => maps.forEach((map) => { map.anisotropy = 8; });

const PAPER = '#e0e0e0'; // the tint every corridor drawing uses
const INK = '#222222';
const LEG = 0.085;
const LEAN = 0.15;
const UPRIGHT = -(Math.PI / 2 - LEAN);
const MOUTH = 0.72; // widest opening, radians
const HEAR_FROM = 15;
const NOTE_POOL = 5;

// One entry per bar of the tune: hop height and where it lands, [height, x, z]
const HOPS = [
    [0.15, -0.1, 0.06], [0.19, -0.24, 0.16], [0.13, -0.16, 0.26], [0.24, 0, 0.16],
    [0.15, 0.06, 0.02], [0.19, -0.08, -0.08], [0.13, -0.2, 0], [0.36, -0.1, 0.1],
    [0, -0.1, 0.1], [0, -0.1, 0.1], [0.12, -0.04, 0.04], [0.1, 0, 0],
];
const TWIRL_BAR = 7;

// The corridor repeats, so all its suitcases share one mood
const shared = { resting: false, leaving: false, fetched: false };

// The page is on its way while the suitcase still settles
const fetchPage = () => {
    if (shared.fetched) return;
    shared.fetched = true;
    fetch(FRETCASE_PAGE)
        .then((page) => page.text())
        .then((html) => {
            for (const [, file] of html.matchAll(/<script src="([^"]+)"/g)) {
                document.head.append(Object.assign(document.createElement('link'), { rel: 'prefetch', href: FRETCASE_PAGE + file }));
            }
        })
        .catch(() => {});
};

const openPage = () => {
    if (shared.leaving) return;
    shared.leaving = true;
    const curtain = document.createElement('div');
    curtain.style.cssText = `position:fixed;inset:0;z-index:2147483647;background:${PAGE_COLOUR};opacity:0;transition:opacity ${FADE}ms ease`;
    document.body.append(curtain);
    void curtain.offsetWidth; // the fade needs a first frame to start from
    curtain.style.opacity = 1;
    setTimeout(() => window.location.assign(FRETCASE_PAGE), FADE + 30);
    // Lifted when the Back button brings this page back as it was left, or when the next page never came
    const lift = () => {
        clearTimeout(late);
        window.removeEventListener('pageshow', lift);
        curtain.remove();
        shared.leaving = false;
        shared.resting = false;
    };
    const late = setTimeout(lift, 8000);
    window.addEventListener('pageshow', lift);
};

const { clamp, lerp, damp, smoothstep } = THREE.MathUtils;
const AWAKE = { rest: 0, stand: 0, feet: 1, eyes: 1, alive: 1, jump: 0, squash: 0, gulp: 0 };
const ASLEEP = { rest: 1, stand: 1, feet: 0, eyes: 0, alive: 0, jump: 0, squash: 0, gulp: 0 };

const Ink = ({ geometry, ...props }) => (
    <mesh geometry={geometry} {...props}><meshBasicMaterial color={INK} side={THREE.BackSide} /></mesh>
);
const Drawn = ({ geometry, map, color = PAPER, ...props }) => (
    <mesh geometry={geometry} {...props}><meshBasicMaterial color={color} map={map} /></mesh>
);
const Ball = ({ geometry, size, line = 0.0075, color = PAPER, ...props }) => (
    <group {...props}>
        <mesh geometry={geometry} scale={size}><meshBasicMaterial color={color} /></mesh>
        <Ink geometry={geometry} scale={size.map((s) => s + line)} />
    </group>
);

/**
 * @param home      [x, floorY, z] where it hops around
 * @param resting   { x, z, yaw } where it leans after a click
 */
const FretCase = ({ home, resting }) => {
    const [lidMap, lidSideMap, lidInsideMap, baseSideMap, baseInsideMap, tagMap, note1, note2, shadowMap] = useTexture(FRETCASE_TEXTURES, sharpen);
    const geo = caseGeometry();
    const { play } = useAudio();
    const { hasEntered, isInRoom, isTeleporting } = useScene();
    const reduced = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);

    const root = useRef();
    const body = useRef();
    const flip = useRef();
    const lid = useRef();
    const eyes = useRef();
    const pupils = useRef([]);
    const feet = useRef([]);
    const handle = useRef();
    const tag = useRef();
    const shadow = useRef();
    const notes = useRef([]);

    const pose = useRef(null);
    pose.current ??= { ...(shared.resting ? ASLEEP : AWAKE) };
    const state = useRef({ resting: shared.resting, time: 0, note: -1, nextNote: 0, blinkIn: 2, blink: 0, yaw: 0, hover: 0, hovered: false, swing: 0, swingSpeed: 0, lastY: 0 });
    const timeline = useRef();
    const hum = useRef(null);
    const flags = useRef({});
    useEffect(() => { flags.current = { play, canSing: hasEntered && !isInRoom && !isTeleporting }; }, [play, hasEntered, isInRoom, isTeleporting]);

    const hush = () => {
        hum.current?.stop();
        hum.current = null;
    };
    useEffect(() => {
        const onHide = () => { if (document.hidden) hush(); };
        document.addEventListener('visibilitychange', onHide);
        return () => {
            document.removeEventListener('visibilitychange', onHide);
            timeline.current?.kill();
            hush();
            if (state.current.hovered) document.body.style.cursor = 'auto';
        };
    }, []);

    const settle = () => {
        const p = pose.current;
        timeline.current?.kill();
        const tl = timeline.current = gsap.timeline({
            onComplete: () => {
                // Only the suitcase that was clicked leads on, and only while its visitor is still in the corridor
                if (state.current.clicked && flags.current.canSing) openPage();
                state.current.clicked = false;
            },
        });
        // Caught! Mouth shut, a gulp, then a somersault to the wall
        tl.to(p, { alive: 0, duration: 0.16, ease: 'power2.out' }, 0)
            .to(p, { gulp: 1, squash: 0.16, duration: 0.14, ease: 'power2.out' }, 0)
            .to(p, { gulp: 0, squash: -0.1, duration: 0.16 }, 0.34)
            .to(p, { jump: 0.42, duration: 0.3, ease: 'power2.out' }, 0.42)
            .to(p, { jump: 0, duration: 0.3, ease: 'power2.in' }, 0.72)
            .to(p, { rest: 1, stand: 1, duration: 0.58, ease: 'sine.inOut' }, 0.43)
            .to(p, { feet: 0, duration: 0.14, ease: 'power2.in' }, 0.42)
            .to(p, { eyes: 0, duration: 0.26, ease: 'power2.in' }, 0.5)
            .to(p, { squash: 0.13, duration: 0.07 }, 1.01)
            .to(p, { squash: 0, duration: 0.7, ease: 'elastic.out(1, 0.35)' }, 1.08);
    };
    const wake = () => {
        const p = pose.current;
        timeline.current?.kill();
        const tl = timeline.current = gsap.timeline();
        tl.to(p, { squash: 0.14, duration: 0.18, ease: 'power2.out' }, 0)
            .to(p, { squash: -0.1, duration: 0.14 }, 0.18)
            .to(p, { jump: 0.4, duration: 0.28, ease: 'power2.out' }, 0.2)
            .to(p, { jump: 0, duration: 0.28, ease: 'power2.in' }, 0.48)
            .to(p, { rest: 0, stand: 0, duration: 0.54, ease: 'sine.inOut' }, 0.2)
            .to(p, { feet: 1, duration: 0.2 }, 0.5)
            .to(p, { squash: 0.16, duration: 0.07 }, 0.76)
            .to(p, { squash: 0, duration: 0.6, ease: 'elastic.out(1, 0.35)' }, 0.83)
            .to(p, { eyes: 1, duration: 0.45, ease: 'back.out(3)' }, 0.8)
            .to(p, { alive: 1, duration: 0.5 }, 1.25);
    };

    useFrame(({ camera, pointer }, rawDelta) => {
        if (!root.current) return;
        const s = state.current;
        const p = pose.current;
        const delta = Math.min(rawDelta, 0.05);

        if (s.resting !== shared.resting) {
            s.resting = shared.resting;
            if (s.resting) settle(); else { s.time = LOOP - BAR * 2; wake(); }
        }

        const dx = camera.position.x - home[0];
        const dz = camera.position.z - home[2];
        const distance = Math.hypot(dx, dz);

        // --- Voice: fades in as you walk up, stops once you have passed ---
        const near = !s.resting && flags.current.canSing && dz > -1.5 && distance < HEAR_FROM && p.alive > 0.5;
        if (near) {
            const volume = 0.75 * smoothstep(HEAR_FROM - distance, 0, HEAR_FROM - 3.5);
            hum.current ??= flags.current.play('fretcase-hum', { loop: true, volume, from: s.time % LOOP });
            hum.current.setVolume(volume);
        } else if (hum.current) hush();
        if (distance > 50) return;

        // --- Clock: follows the recording while it plays, so mouth and voice stay together ---
        s.time += delta;
        const heard = hum.current?.time() ?? null;
        if (heard !== null) {
            let drift = heard - (s.time % LOOP);
            if (drift > LOOP / 2) drift -= LOOP;
            if (drift < -LOOP / 2) drift += LOOP;
            s.time += Math.abs(drift) > 0.25 ? drift : drift * 0.12;
            if (s.time < 0) s.time += LOOP;
        }
        const barTime = (s.time % LOOP) / BAR;
        const bar = Math.floor(barTime) % BARS;
        const beat = barTime - Math.floor(barTime);

        // --- Hops: one per bar, squashing on landing ---
        const from = HOPS[(bar + BARS - 1) % BARS];
        const [height, toX, toZ] = HOPS[bar];
        const air = clamp(beat / 0.62, 0, 1);
        const travel = reduced ? 0 : 1;
        const hop = height * 4 * air * (1 - air) * p.alive * travel;
        const land = beat > 0.62 && height ? Math.exp(-(beat - 0.62) * 16) * Math.cos((beat - 0.62) * 34) : 0;
        const crouch = beat > 0.86 ? smoothstep(beat, 0.86, 1) * (HOPS[(bar + 1) % BARS][0] ? 1 : 0) : 0;
        const move = smoothstep(air, 0, 1);
        const wander = p.alive * travel * (1 - p.rest);
        const squash = p.squash + (land * 0.13 + crouch * 0.1 - (air < 1 && height ? 0.07 * Math.sin(air * Math.PI) : 0)) * p.alive * travel;

        const x = lerp(home[0] + lerp(from[1], toX, move) * wander, resting.x, p.rest);
        const z = lerp(home[2] + lerp(from[2], toZ, move) * wander, resting.z, p.rest);

        // --- Turn to face you ---
        const sway = Math.sin(s.time * 1.7) * 0.07 * p.alive;
        const facing = clamp(Math.atan2(camera.position.x - x, camera.position.z - z), -1.9, 1.2) + sway;
        s.yaw = damp(s.yaw, facing, 5, delta);
        const twirl = bar === TWIRL_BAR && p.alive > 0.9 && travel ? smoothstep(air, 0.05, 0.95) * Math.PI * 2 : 0;
        root.current.position.set(x, home[1], z);
        root.current.rotation.y = lerp(s.yaw + twirl, resting.yaw, p.rest);

        // --- Body: lying flat ↔ standing on its hinge side ---
        const angle = p.stand * UPRIGHT;
        const tall = CASE.baseHeight + CASE.lidHeight;
        const lift = -Math.min(0, tall * Math.cos(angle)) + (CASE.depth / 2) * Math.abs(Math.sin(angle));
        const y = hop + p.jump + LEG * p.feet;
        body.current.position.y = y;
        body.current.scale.set(1 + squash * 0.45, 1 - squash, 1 + squash * 0.45);
        body.current.rotation.z = Math.sin(s.time * Math.PI / BAR) * 0.035 * p.alive;
        flip.current.position.y = lift;
        flip.current.rotation.x = angle;

        // --- Mouth ---
        s.hover = damp(s.hover, s.hovered && !s.resting ? 1 : 0, 10, delta);
        const singing = mouthAt(s.time) * p.alive;
        lid.current.rotation.x = -MOUTH * Math.max(singing, s.hover * 0.22 * p.alive);

        // --- Eyes: follow the pointer, blink, go wide when caught ---
        s.blinkIn -= delta;
        if (s.blinkIn < 0) { s.blink = 1; s.blinkIn = 1.6 + Math.random() * 3.2; }
        s.blink = Math.max(0, s.blink - delta * 6.5);
        const open = p.eyes * (1 + p.gulp * 0.28 + s.hover * 0.1);
        const happy = singing > 0.62 ? 0.72 : 1;
        eyes.current.visible = p.eyes > 0.02;
        eyes.current.scale.set(open, Math.max(0.02, open * happy * (1 - Math.sin(s.blink * Math.PI) * 0.92)), open);
        eyes.current.position.y = CASE.lidHeight - 0.05 + 0.085 * p.eyes;
        eyes.current.rotation.x = -lid.current.rotation.x * 0.7; // keep looking at you while the lid tips back
        const lookX = clamp(pointer.x, -1, 1) * 0.026;
        const lookY = clamp(pointer.y, -1, 1) * 0.022 + 0.012;
        pupils.current.forEach((pupil) => {
            if (!pupil) return;
            pupil.position.x = damp(pupil.position.x, lookX, 9, delta);
            pupil.position.y = damp(pupil.position.y, lookY, 9, delta);
        });

        // --- Feet dangle in the air ---
        const airborne = clamp((hop + p.jump) * 6, 0, 1);
        feet.current.forEach((foot, i) => {
            if (!foot) return;
            foot.visible = p.feet > 0.05;
            foot.scale.setScalar(Math.max(0.01, p.feet));
            foot.position.y = y + 0.012;
            foot.rotation.x = airborne * (i ? 0.75 : -0.45) * (bar % 2 ? 1 : -1);
        });

        // --- Handle and luggage tag swing with the hops ---
        const worldY = y + lift;
        const velocity = (worldY - s.lastY) / Math.max(delta, 0.001);
        s.lastY = worldY;
        s.swingSpeed += (-s.swing * 130 - s.swingSpeed * 7 - clamp(velocity, -3, 3) * 9) * delta;
        s.swing = clamp(s.swing + s.swingSpeed * delta, -0.7, 0.7);
        handle.current.rotation.x = lerp(0.8 + s.swing * 0.8, 0, p.stand);
        tag.current.position.set(0.128, lerp(0.125, tall + 0.012, p.stand), CASE.depth / 2 + lerp(0.026, 0.03, p.stand));
        tag.current.scale.x = p.stand > 0.5 ? -1 : 1; // its drawn side faces out in both poses
        tag.current.rotation.set(-angle * (Math.PI / 2 / -UPRIGHT) + lerp(0, 0.04, p.stand), 0, s.swing * 0.5 + 0.08);

        // --- Shadow stays on the floor ---
        const shrink = 1 - clamp(worldY - LEG * p.feet, 0, 0.6) * 0.75;
        shadow.current.scale.set(0.98 * shrink, lerp(0.66, 0.42, p.stand) * shrink, 1);
        shadow.current.position.z = lerp(0.02, -0.2, p.stand);
        shadow.current.material.opacity = 0.75 * shrink;

        // --- Music notes leave the mouth, one per sung note ---
        const current = p.alive > 0.5 ? noteAt(s.time) : -1;
        if (current !== s.note) {
            s.note = current;
            const sprite = notes.current[s.nextNote];
            if (current >= 0 && sprite && distance < 24) {
                s.nextNote = (s.nextNote + 1) % NOTE_POOL;
                Object.assign(sprite.userData, { age: 0, side: current % 2 ? 1 : -1, spin: Math.random() * 6 });
            }
        }
        notes.current.forEach((sprite) => {
            if (!sprite) return;
            const d = sprite.userData;
            if (d.age === undefined || d.age > 1.9) { sprite.visible = false; return; }
            d.age += delta * (s.resting ? 3 : 1);
            const t = d.age / 1.9;
            const grow = Math.min(1, d.age * 5);
            sprite.visible = true;
            sprite.position.set(d.side * (0.1 + t * 0.3) + Math.sin(d.age * 4 + d.spin) * 0.045, 0.36 + t * 0.78, 0.26 - t * 0.12);
            sprite.rotation.z = Math.sin(d.age * 3.2 + d.spin) * 0.24;
            sprite.scale.set(d.width * grow, d.height * grow, 1);
            sprite.material.opacity = 1 - smoothstep(t, 0.55, 1);
        });
    });

    const onClick = (e) => {
        e.stopPropagation();
        if (e.delta > 8 || timeline.current?.isActive()) return;
        fetchPage();
        if (shared.resting) { openPage(); return; }
        state.current.clicked = true;
        shared.resting = true;
    };
    const onEnter = (e) => {
        e.stopPropagation();
        state.current.hovered = true;
        document.body.style.cursor = 'pointer';
    };
    const onLeave = () => {
        state.current.hovered = false;
        document.body.style.cursor = 'auto';
    };

    return (
        <group ref={root} position={home}>
            <mesh ref={shadow} geometry={geo.plane} position={[0, 0.006, 0.02]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
                <meshBasicMaterial color={PAPER} map={shadowMap} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
            </mesh>

            {/* One generous invisible target, so the pointer never slips between the parts */}
            <mesh position={[0, 0.3, 0]} onClick={onClick} onPointerEnter={onEnter} onPointerLeave={onLeave}>
                <boxGeometry args={[0.82, 0.62, 0.62]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
            </mesh>

            {[-0.17, 0.17].map((x, i) => (
                <group key={x} ref={(el) => { feet.current[i] = el; }} position={[x, LEG, 0.09]}>
                    <mesh geometry={geo.leg} scale={[1, LEG - 0.02, 1]}><meshBasicMaterial color={INK} /></mesh>
                    <Ball geometry={geo.ball} size={[0.05, 0.03, 0.076]} position={[0, -LEG + 0.028, 0.03]} />
                </group>
            ))}

            <group ref={body}>
                <group ref={flip}>
                    <Drawn geometry={geo.baseSide} map={baseSideMap} />
                    <Drawn geometry={geo.baseBottom} />
                    <Drawn geometry={geo.baseRim} />
                    <Drawn geometry={geo.baseInner} color="#6d6d6b" />
                    <Drawn geometry={geo.baseInside} map={baseInsideMap} color="#c9c9c9" />
                    <Ink geometry={geo.baseLine} />
                    <Ink geometry={geo.baseLineBottom} />
                    <Ball geometry={geo.ball} size={[0.115, 0.034, 0.135]} line={0.007} color="#d99a92" position={[0, 0.165, 0.085]} />

                    <group ref={handle} position={[0, 0.125, CASE.depth / 2]}>
                        <Drawn geometry={geo.handle} />
                        <Ink geometry={geo.handleLine} />
                        {[-0.092, 0.092].map((x) => <Ball key={x} geometry={geo.ball} size={[0.03, 0.026, 0.012]} position={[x, 0, 0]} />)}
                    </group>
                    <group ref={tag}>
                        <mesh geometry={geo.plane} position={[0, -0.082, 0.004]} scale={[0.078, 0.149, 1]}>
                            <meshBasicMaterial color={PAPER} map={tagMap} transparent alphaTest={0.4} side={THREE.DoubleSide} />
                        </mesh>
                    </group>

                    <group position={[0, CASE.baseHeight, -CASE.depth / 2]}>
                        <group ref={lid}>
                            <group position={[0, 0, CASE.depth / 2]}>
                                <Drawn geometry={geo.lidSide} map={lidSideMap} />
                                <Drawn geometry={geo.lidTop} map={lidMap} />
                                <Drawn geometry={geo.lidRim} />
                                <Drawn geometry={geo.lidInner} color="#6d6d6b" />
                                <Drawn geometry={geo.lidInside} map={lidInsideMap} color="#d4d4d4" />
                                <Ink geometry={geo.lidLine} />
                                <Ink geometry={geo.lidLineTop} />
                            </group>
                            <group ref={eyes} position={[0, CASE.lidHeight, CASE.depth - 0.085]}>
                                {[-0.1, 0.1].map((x, i) => (
                                    <group key={x} position={[x, 0.03, 0]}>
                                        <Ball geometry={geo.ball} size={[0.082, 0.09, 0.062]} color="#efefed" />
                                        <group ref={(el) => { pupils.current[i] = el; }} position={[0, 0.012, 0.05]}>
                                            <mesh geometry={geo.ball} scale={[0.04, 0.048, 0.022]}><meshBasicMaterial color={INK} /></mesh>
                                            <mesh geometry={geo.ball} position={[-0.013, 0.018, 0.018]} scale={[0.012, 0.014, 0.008]}><meshBasicMaterial color="#ffffff" /></mesh>
                                        </group>
                                    </group>
                                ))}
                            </group>
                        </group>
                    </group>
                </group>
            </group>

            {Array.from({ length: NOTE_POOL }, (_, i) => (
                <mesh key={i} ref={(el) => { notes.current[i] = el; }} geometry={geo.plane} visible={false} raycast={() => null}
                    userData={i % 2 ? { width: 0.17, height: 0.17 } : { width: 0.115, height: 0.158 }}>
                    <meshBasicMaterial color={PAPER} map={i % 2 ? note2 : note1} transparent depthWrite={false} side={THREE.DoubleSide} />
                </mesh>
            ))}
        </group>
    );
};

export default FretCase;

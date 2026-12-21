/**
 * Sings the FretCase tune into public/sounds/fretcase-hum.mp3 (a small synthetic voice, no recording used).
 * Usage: node scripts/make-fretcase-hum.mjs   (needs ffmpeg)
 */
import { writeFile, rm } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { BEAT, LOOP, NOTES } from '../src/components/canvas/corridor/fretcase/melody.js';

const RATE = 44100;
const total = Math.round(LOOP * RATE);
const dry = new Float32Array(total);
const TRANSPOSE = -12;
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
const bell = (f, centre, width) => Math.exp(-(((f - centre) / width) ** 2));
// Mouth shapes: closed "mm" → rounded "oo" → open "ah"
const mm = (f) => bell(f, 280, 260) + 0.05 * bell(f, 1100, 500);
const oo = (f) => bell(f, 380, 260) + 0.42 * bell(f, 850, 260) + 0.05 * bell(f, 2700, 500);
const ah = (f) => 0.9 * bell(f, 780, 330) + 0.55 * bell(f, 1250, 330) + 0.12 * bell(f, 2900, 600);

let seed = 3;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;

NOTES.forEach(([start, length, midi, open], index) => {
    const previous = NOTES[index - 1];
    const legato = previous && previous[0] + previous[1] >= start - 0.01;
    const target = hz(midi + TRANSPOSE);
    const from = legato ? hz(previous[2] + TRANSPOSE) : target * 0.94;
    const seconds = length * BEAT;
    const n0 = Math.round(start * BEAT * RATE);
    const count = Math.round((seconds + 0.09) * RATE);
    let phase = 0;
    let breath = 0;
    for (let i = 0; i < count && n0 + i < total; i++) {
        const t = i / RATE;
        const glide = 1 - Math.exp(-t / 0.035);
        const vibrato = 1 + 0.011 * Math.min(1, Math.max(0, (t - 0.16) / 0.25)) * Math.sin(2 * Math.PI * 5.6 * t);
        const freq = (from + (target - from) * glide) * vibrato;
        phase += freq / RATE;
        const attack = Math.min(1, t / 0.045);
        const release = Math.min(1, Math.max(0, (seconds + 0.09 - t) / 0.13));
        const env = Math.sin((Math.PI / 2) * attack) * Math.sin((Math.PI / 2) * release) * (0.82 + 0.18 * Math.exp(-t / 0.2));
        const shape = Math.min(1, t / 0.09) * release * open; // "m" opening into a vowel
        let v = 0;
        for (let h = 1; h * freq < 4200; h++) {
            const f = h * freq;
            const gain = shape < 0.5 ? mm(f) * (1 - shape * 2) + oo(f) * shape * 2 : oo(f) * (2 - shape * 2) + ah(f) * (shape * 2 - 1);
            v += (gain / h ** 0.55) * Math.sin(2 * Math.PI * h * phase);
        }
        breath += (rnd() - breath) * 0.22;
        dry[n0 + i] += env * (v * 0.34 + breath * 0.025);
    }
});

// A little corridor around the voice; tails wrap round so the loop has no seam
const wet = Float32Array.from(dry);
for (const [ms, gain] of [[31, 0.2], [47, 0.17], [73, 0.13], [109, 0.1], [167, 0.07], [241, 0.045]]) {
    const d = Math.round((ms / 1000) * RATE);
    let low = 0;
    for (let i = 0; i < total; i++) {
        low += (dry[(i - d + total) % total] - low) * 0.3;
        wet[i] += low * gain;
    }
}
const peak = wet.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
const pcm = Int16Array.from(wet, (v) => Math.round((v / peak) * 0.5 * 32767));
const header = Buffer.alloc(44);
header.write('RIFF', 0); header.writeUInt32LE(36 + pcm.byteLength, 4); header.write('WAVEfmt ', 8);
header.writeUInt32LE(16, 16); header.writeUInt16LE(1, 20); header.writeUInt16LE(1, 22); header.writeUInt32LE(RATE, 24);
header.writeUInt32LE(RATE * 2, 28); header.writeUInt16LE(2, 32); header.writeUInt16LE(16, 34);
header.write('data', 36); header.writeUInt32LE(pcm.byteLength, 40);
await writeFile('fretcase-hum.wav', Buffer.concat([header, Buffer.from(pcm.buffer)]));
execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', 'fretcase-hum.wav', '-c:a', 'libmp3lame', '-b:a', '96k', 'public/sounds/fretcase-hum.mp3']);
await rm('fretcase-hum.wav');
console.log(`fretcase-hum.mp3 ${LOOP.toFixed(2)} s`);

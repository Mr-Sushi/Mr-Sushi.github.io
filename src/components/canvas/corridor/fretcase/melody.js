/**
 * The little waltz FretCase hums: an original tune in C major, 3/4, in the key and tempo of the corridor music.
 * Shared by scripts/make-fretcase-hum.mjs (which sings it into public/sounds/fretcase-hum.mp3)
 * and by the suitcase, which opens its lid on the same notes.
 */
export const BEAT = 60 / 161.5;
export const BAR = BEAT * 3;
export const BARS = 12; // 8 bars of tune, 4 bars of breath
export const LOOP = BAR * BARS;

// [beat, length in beats, MIDI pitch, how wide the mouth opens]
export const NOTES = [
    [0, 2, 76, 0.75], [2, 1, 79, 0.6],
    [3, 2, 81, 1], [5, 1, 79, 0.6],
    [6, 1, 76, 0.7], [7, 1, 74, 0.5], [8, 1, 76, 0.65],
    [9, 2.6, 72, 0.8],
    [12, 2, 74, 0.7], [14, 1, 76, 0.6],
    [15, 1, 79, 0.95], [16, 1, 76, 0.65], [17, 1, 74, 0.55],
    [18, 1, 76, 0.7], [19, 1, 74, 0.5], [20, 1, 69, 0.55],
    [21, 2.8, 72, 1],
    [30, 0.7, 79, 0.7], [31, 1.4, 84, 0.9],
];

/** How open the mouth is, 0–1, at `time` seconds into the loop. */
export const mouthAt = (time) => {
    const beat = (((time % LOOP) + LOOP) % LOOP) / BEAT;
    for (const [start, length, , open] of NOTES) {
        const t = beat - start;
        if (t < 0 || t > length) continue;
        const attack = Math.min(1, t / 0.28);
        const release = Math.min(1, (length - t) / 0.38);
        return open * Math.min(attack, release) * (0.88 + 0.12 * Math.cos(t * 5));
    }
    return 0;
};

/** Index of the note sounding at `time`, or -1. */
export const noteAt = (time) => {
    const beat = (((time % LOOP) + LOOP) % LOOP) / BEAT;
    return NOTES.findIndex(([start, length]) => beat >= start && beat < start + length);
};

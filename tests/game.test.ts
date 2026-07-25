import assert from "node:assert/strict";
import test from "node:test";
import {
  ACTIVITIES,
  playPop,
  poseWrists,
  popTouchedBubbles,
  type Bubble,
  type PosePoint,
} from "../app/game.ts";

test("offers the original game and every routine activity", () => {
  assert.deepEqual(
    ACTIVITIES.map(({ id, title }) => [id, title]),
    [
      ["bubbles", "Bubble Pop"],
      ["hair", "Wash Hair"],
      ["teeth", "Brush Teeth"],
      ["tidy", "Tidy Up"],
      ["hands", "Wash Hands"],
      ["laundry", "Sort Laundry"],
      ["bed", "Make the Bed"],
      ["cooking", "Cook Together"],
      ["garden", "Grow a Garden"],
      ["windows", "Clean Windows"],
      ["schoolbag", "Pack a School Bag"],
    ],
  );
  assert.ok(ACTIVITIES.every(({ targetIcons }) => targetIcons.length > 0));
});

const bubbles: Bubble[] = [
  { id: 1, x: 0.25, y: 0.25, radius: 0.08, speed: 0.04, hue: 190 },
  { id: 2, x: 0.75, y: 0.75, radius: 0.08, speed: 0.04, hue: 320 },
];

test("pops only bubbles touched by a confident pose point", () => {
  const hands: PosePoint[] = [
    { x: 0.26, y: 0.24, confidence: 0.9 },
    { x: 0.75, y: 0.75, confidence: 0.2 },
  ];

  assert.deepEqual(popTouchedBubbles(bubbles, hands), {
    remaining: [bubbles[1]],
    popped: [bubbles[0]],
  });
});

test("a miss leaves every bubble alone", () => {
  assert.deepEqual(
    popTouchedBubbles(bubbles, [{ x: 0, y: 0, confidence: 1 }]),
    { remaining: bubbles, popped: [] },
  );
});

test("plays a short descending pop tone", () => {
  const frequencies: number[] = [];
  const starts: number[] = [];
  const stops: number[] = [];
  const oscillator = {
    type: "sine",
    frequency: {
      setValueAtTime(value: number) {
        frequencies.push(value);
      },
      exponentialRampToValueAtTime(value: number) {
        frequencies.push(value);
      },
    },
    connect() {},
    start(at: number) {
      starts.push(at);
    },
    stop(at: number) {
      stops.push(at);
    },
  };
  const gain = {
    gain: {
      setValueAtTime() {},
      exponentialRampToValueAtTime() {},
    },
    connect() {},
  };

  playPop({
    currentTime: 2,
    destination: {},
    createOscillator: () => oscillator,
    createGain: () => gain,
  } as unknown as AudioContext);

  assert.deepEqual(frequencies, [560, 140]);
  assert.deepEqual(starts, [2]);
  assert.deepEqual(stops, [2.1]);
});

test("tracks both wrists for two people", () => {
  const person = (leftX: number, rightX: number) =>
    Array.from({ length: 17 }, (_, index) => ({
      x: index === 15 ? leftX : index === 16 ? rightX : 0,
      y: 0.5,
      visibility: 0.9,
      presence: 0.8,
    }));

  assert.deepEqual(poseWrists([person(0.125, 0.25), person(0.5, 0.75)]), [
    { x: 0.875, y: 0.5, confidence: 0.8 },
    { x: 0.75, y: 0.5, confidence: 0.8 },
    { x: 0.5, y: 0.5, confidence: 0.8 },
    { x: 0.25, y: 0.5, confidence: 0.8 },
  ]);
});

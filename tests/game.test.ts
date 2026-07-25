import assert from "node:assert/strict";
import test from "node:test";
import {
  popTouchedBubbles,
  type Bubble,
  type PosePoint,
} from "../app/game.ts";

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

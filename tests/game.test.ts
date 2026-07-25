import assert from "node:assert/strict";
import test from "node:test";
import {
  ACTIVITIES,
  advanceBubble,
  bubbleExpired,
  duckHit,
  makeBubble,
  kickTouchesBall,
  moleWhacked,
  movingPoints,
  parsePlayMode,
  playPop,
  posePlayers,
  poseWrists,
  popTouchedBubbles,
  roadCenter,
  steeringAmount,
  truckOnRoad,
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
      ["moles", "Whack-a-Mole"],
      ["dressing", "Dress for the Day"],
      ["football", "Kick the Football"],
      ["truck", "Drive the Truck"],
    ],
  );
  assert.ok(ACTIVITIES.every(({ goal, seconds }) => goal > 0 && seconds >= 45));
});

test("two hands tilt a truck steering wheel", () => {
  assert.equal(
    steeringAmount([
      { x: 0.35, y: 0.5, confidence: 1 },
      { x: 0.65, y: 0.5, confidence: 1 },
    ]),
    0,
  );
  assert.ok(
    steeringAmount([
      { x: 0.35, y: 0.4, confidence: 1 },
      { x: 0.65, y: 0.6, confidence: 1 },
    ]) > 0,
  );
  assert.equal(
    steeringAmount([{ x: 0.5, y: 0.5, confidence: 1 }]),
    0,
  );
});

test("the truck road winds left and right as distance advances", () => {
  assert.equal(roadCenter(0), 0.5);
  assert.ok(roadCenter(8) > 0.5);
  assert.ok(roadCenter(24) < roadCenter(8));
  assert.ok(
    Array.from({ length: 100 }, (_, distance) => roadCenter(distance)).every(
      (center) => center >= 0.3 && center <= 0.7,
    ),
  );
});

test("the truck only advances when steered into the winding lane", () => {
  assert.equal(truckOnRoad(roadCenter(8), 8), true);
  assert.equal(truckOnRoad(0.5, 8), false);
});

test("the POV truck hits a duck only when it reaches the cab", () => {
  assert.equal(duckHit(0.5, { x: 0.55, depth: 0.92 }), true);
  assert.equal(duckHit(0.5, { x: 0.7, depth: 0.92 }), false);
  assert.equal(duckHit(0.5, { x: 0.5, depth: 0.5 }), false);
});

test("a moving foot can kick the football into the goal", () => {
  const ball = { x: 0.5, y: 0.8 };
  assert.equal(
    kickTouchesBall(
      ball,
      [{ x: 0.5, y: 0.86, confidence: 1 }],
      [{ x: 0.5, y: 0.79, confidence: 1 }],
    ),
    true,
  );
  assert.equal(
    kickTouchesBall(
      ball,
      [{ x: 0.5, y: 0.79, confidence: 1 }],
      [{ x: 0.5, y: 0.79, confidence: 1 }],
    ),
    false,
  );
});

test("a mole is whacked by either player's confident hand", () => {
  const mole = { x: 0.5, y: 0.5 };
  assert.equal(
    moleWhacked(mole, [
      { x: 0.1, y: 0.1, confidence: 1 },
      { x: 0.52, y: 0.48, confidence: 0.9 },
    ]),
    true,
  );
  assert.equal(
    moleWhacked(mole, [{ x: 0.5, y: 0.5, confidence: 0.2 }]),
    false,
  );
});

test("only restores a valid remembered play mode", () => {
  assert.equal(parsePlayMode("camera"), "camera");
  assert.equal(parsePlayMode("pointer"), "pointer");
  assert.equal(parsePlayMode("anything-else"), null);
  assert.equal(parsePlayMode(null), null);
});

test("creates and advances rising bubbles", () => {
  const bubble = makeBubble(1, false, () => 0.5);
  assert.ok(Math.abs(bubble.y - 1.14) < 1e-12);
  assert.deepEqual({ ...bubble, y: 1.14 }, {
    id: 1,
    x: 0.5,
    y: 1.14,
    radius: 0.0675,
    speed: 0.095,
    hue: 150,
  });
  assert.ok(advanceBubble(bubble).y < bubble.y);
  assert.ok(bubbleExpired({ ...bubble, y: -0.08 }));
});

test("camera play only counts hands that are actively moving", () => {
  const previous = [
    { x: 0.5, y: 0.5, confidence: 1 },
    { x: 0.2, y: 0.2, confidence: 1 },
  ];
  const current = [
    { x: 0.505, y: 0.5, confidence: 1 },
    { x: 0.25, y: 0.2, confidence: 1 },
    { x: 0.8, y: 0.8, confidence: 1 },
  ];

  assert.deepEqual(movingPoints(previous, current), [current[1], current[2]]);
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

test("locates each player's head and mouth for routine gestures", () => {
  const person = Array.from({ length: 17 }, (_, index) => ({
    x:
      index === 11
        ? 0.35
        : index === 12
          ? 0.65
          : index === 15
            ? 0.2
            : index === 16
              ? 0.8
              : 0.5,
    y: index === 0 ? 0.2 : index === 11 || index === 12 ? 0.5 : 0.4,
    visibility: 0.9,
    presence: 0.8,
  }));

  const [player] = posePlayers([person]);
  assert.deepEqual(player.hands, [
    { x: 0.8, y: 0.4, confidence: 0.8 },
    { x: 0.19999999999999996, y: 0.4, confidence: 0.8 },
  ]);
  assert.ok(Math.abs(player.head.x - 0.5) < Number.EPSILON);
  assert.equal(player.head.y, 0.2);
  assert.ok(Math.abs(player.head.radius - 0.126) < Number.EPSILON);
  assert.ok(Math.abs(player.mouth.y - 0.254) < Number.EPSILON);
  assert.deepEqual(player.feet, []);
});

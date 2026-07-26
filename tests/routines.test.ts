import assert from "node:assert/strict";
import test from "node:test";
import {
  GARDEN_PATCH_EFFORT,
  ROUTINE_STAGES,
  bodyGestureGain,
  circularMotion,
  dressingZones,
  gardenGrowth,
  updateCarryItems,
  wipeSmudges,
  type CarryItem,
  type CarryZone,
} from "../app/routines.ts";

test("one clear action tends a garden patch", () => {
  const [patch] = wipeSmudges(
    [{ id: 1, x: 0.5, y: 0.5, dirt: GARDEN_PATCH_EFFORT }],
    { x: 0.4, y: 0.5, confidence: 1 },
    { x: 0.6, y: 0.5, confidence: 1 },
  );
  assert.equal(patch.dirt, 0);
});

test("garden success visibly grows from seed to sprout to flower", () => {
  assert.equal(gardenGrowth(0), "seed");
  assert.equal(gardenGrowth(699), "seed");
  assert.equal(gardenGrowth(700), "sprout");
  assert.equal(gardenGrowth(1700), "flower");
});

test("dressing places clothes on body-relative zones", () => {
  const zones = dressingZones({
    hands: [],
    feet: [],
    head: { x: 0.5, y: 0.25, radius: 0.12 },
    mouth: { x: 0.5, y: 0.3, radius: 0.06 },
    torso: { x: 0.5, y: 0.52, radius: 0.18 },
  });
  assert.deepEqual(
    zones.map(({ id }) => id),
    ["hat", "glasses", "shirt", "umbrella"],
  );
  assert.ok(zones[0].y < 0.25);
  assert.deepEqual(
    { x: zones[2].x, y: zones[2].y },
    { x: 0.5, y: 0.52 },
  );
});

const zones = {
  heads: [{ x: 0.5, y: 0.28, radius: 0.16 }],
  mouths: [{ x: 0.5, y: 0.43, radius: 0.1 }],
};

test("hair washing only advances for moving hands around a head", () => {
  assert.ok(
    bodyGestureGain(
      "hair",
      [{ x: 0.42, y: 0.28, confidence: 1 }],
      [{ x: 0.5, y: 0.28, confidence: 1 }],
      zones,
    ) > 0,
  );
  assert.equal(
    bodyGestureGain(
      "hair",
      [{ x: 0.1, y: 0.8, confidence: 1 }],
      [{ x: 0.2, y: 0.8, confidence: 1 }],
      zones,
    ),
    0,
  );
});

test("tooth brushing advances for movement around the mouth", () => {
  assert.ok(
    bodyGestureGain(
      "teeth",
      [{ x: 0.45, y: 0.43, confidence: 1 }],
      [{ x: 0.55, y: 0.43, confidence: 1 }],
      zones,
    ) > 0,
  );
});

test("hand washing requires two moving hands close together", () => {
  assert.ok(
    bodyGestureGain(
      "hands",
      [
        { x: 0.4, y: 0.55, confidence: 1 },
        { x: 0.6, y: 0.55, confidence: 1 },
      ],
      [
        { x: 0.46, y: 0.55, confidence: 1 },
        { x: 0.54, y: 0.55, confidence: 1 },
      ],
      zones,
    ) > 0,
  );
  assert.equal(
    bodyGestureGain(
      "hands",
      [
        { x: 0.2, y: 0.55, confidence: 1 },
        { x: 0.8, y: 0.55, confidence: 1 },
      ],
      [
        { x: 0.25, y: 0.55, confidence: 1 },
        { x: 0.75, y: 0.55, confidence: 1 },
      ],
      zones,
    ),
    0,
  );
});

test("carry items must be grabbed and placed in an accepting destination", () => {
  const item: CarryItem = {
    id: "toy",
    emoji: "🧸",
    x: 0.2,
    y: 0.2,
    homeX: 0.2,
    homeY: 0.2,
    target: "box",
  };
  const box: CarryZone = {
    id: "box",
    label: "Toy box",
    emoji: "🧺",
    x: 0.8,
    y: 0.8,
    radius: 0.14,
  };
  const grabbed = updateCarryItems([item], [box], [
    { x: 0.2, y: 0.2, confidence: 1 },
  ]);
  assert.equal(grabbed.items[0].heldBy, 0);

  assert.deepEqual(
    updateCarryItems(grabbed.items, [box], [
      { x: 0.8, y: 0.8, confidence: 1 },
    ]),
    { items: [], completed: ["toy"], rejected: [] },
  );
});

test("items placed in the wrong destination return home", () => {
  const item: CarryItem = {
    id: "shirt",
    emoji: "👕",
    x: 0.2,
    y: 0.2,
    homeX: 0.2,
    homeY: 0.2,
    target: "lights",
    heldBy: 0,
  };
  const darks: CarryZone = {
    id: "darks",
    label: "Darks",
    emoji: "🧺",
    x: 0.8,
    y: 0.8,
    radius: 0.14,
  };

  assert.deepEqual(
    updateCarryItems([item], [darks], [
      { x: 0.8, y: 0.8, confidence: 1 },
    ]),
    {
      items: [{ ...item, x: 0.2, y: 0.2, heldBy: undefined }],
      completed: [],
      rejected: ["shirt"],
    },
  );
});

test("cooking recognises circular stirring around the bowl", () => {
  assert.ok(
    Math.abs(
      circularMotion(
        { x: 0.5, y: 0.5 },
        { x: 0.6, y: 0.5 },
        { x: 0.5, y: 0.6 },
      ) -
        Math.PI / 2,
    ) < 1e-10,
  );
  assert.equal(
    circularMotion(
      { x: 0.5, y: 0.5 },
      { x: 0.9, y: 0.9 },
      { x: 0.8, y: 0.9 },
    ),
    0,
  );
});

test("window dirt fades only when crossed by a wiping stroke", () => {
  const smudges = [{ id: 1, x: 0.5, y: 0.5, dirt: 2 }];
  assert.deepEqual(
    wipeSmudges(
      smudges,
      { x: 0.4, y: 0.5, confidence: 1 },
      { x: 0.6, y: 0.5, confidence: 1 },
    ),
    [{ id: 1, x: 0.5, y: 0.5, dirt: 1 }],
  );
  assert.deepEqual(
    wipeSmudges(
      smudges,
      { x: 0.4, y: 0.5, confidence: 1 },
      { x: 0.4, y: 0.5, confidence: 1 },
    ),
    smudges,
  );
});

test("cooking and gardening have real ordered stages", () => {
  assert.deepEqual(ROUTINE_STAGES.cooking, [
    "ingredients",
    "chop",
    "stir",
    "serve",
  ]);
  assert.deepEqual(ROUTINE_STAGES.garden, [
    "dig",
    "plant",
    "water",
    "grow",
  ]);
});

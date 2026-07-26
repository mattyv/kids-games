import type { PlayerPose, PosePoint } from "./game";

export type Circle = { x: number; y: number; radius: number };
export type BodyZones = { heads: Circle[]; mouths: Circle[] };

export type CarryItem = {
  id: string;
  emoji: string;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  target: string;
  heldBy?: number;
  label?: string;
};

export type CarryZone = Circle & {
  id: string;
  label: string;
  emoji: string;
};

export type Smudge = {
  id: number;
  x: number;
  y: number;
  dirt: number;
};

export const ROUTINE_STAGES = {
  cooking: ["ingredients", "chop", "stir", "serve"],
  garden: ["dig", "plant", "water", "grow"],
} as const;

export const GARDEN_PATCH_EFFORT = 1;

export function gardenGrowth(elapsedMs: number) {
  return elapsedMs < 700 ? "seed" : elapsedMs < 1700 ? "sprout" : "flower";
}

export function dressingZones(player: PlayerPose): CarryZone[] {
  const { head, torso } = player;
  return [
    {
      id: "hat",
      label: "Hat",
      emoji: "🎩",
      x: head.x,
      y: Math.max(0.08, head.y - head.radius * 0.85),
      radius: head.radius,
    },
    {
      id: "glasses",
      label: "Sunglasses",
      emoji: "🕶️",
      x: head.x,
      y: head.y + head.radius * 0.2,
      radius: head.radius * 0.8,
    },
    {
      id: "shirt",
      label: "Shirt",
      emoji: "👕",
      ...torso,
    },
    {
      id: "umbrella",
      label: "Umbrella",
      emoji: "☂️",
      x: Math.min(0.9, head.x + head.radius * 1.7),
      y: Math.max(0.1, head.y - head.radius * 0.8),
      radius: head.radius * 1.1,
    },
  ];
}

function distance(a: Pick<PosePoint, "x" | "y">, b: Pick<PosePoint, "x" | "y">) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function inside(point: PosePoint, circles: Circle[]) {
  return circles.some((circle) => distance(point, circle) <= circle.radius);
}

export function bodyGestureGain(
  kind: "hair" | "teeth" | "hands",
  previous: PosePoint[],
  current: PosePoint[],
  zones: BodyZones,
) {
  if (kind === "hands") {
    for (let left = 0; left < current.length; left += 1) {
      for (let right = left + 1; right < current.length; right += 1) {
        if (
          current[left].confidence >= 0.55 &&
          current[right].confidence >= 0.55 &&
          distance(current[left], current[right]) <= 0.22
        ) {
          const movement =
            distance(previous[left] ?? current[left], current[left]) +
            distance(previous[right] ?? current[right], current[right]);
          if (movement >= 0.018) return Math.min(5, movement * 32);
        }
      }
    }
    return 0;
  }

  const actionZones = kind === "hair" ? zones.heads : zones.mouths;
  return current.reduce((gain, point, index) => {
    const prior = previous[index];
    if (!prior || point.confidence < 0.55 || !inside(point, actionZones)) {
      return gain;
    }
    const movement =
      kind === "teeth"
        ? Math.abs(point.x - prior.x) + Math.abs(point.y - prior.y) * 0.35
        : distance(prior, point);
    return movement < 0.008 ? gain : gain + Math.min(4, movement * 28);
  }, 0);
}

export function updateCarryItems(
  items: CarryItem[],
  zones: CarryZone[],
  hands: PosePoint[],
) {
  const completed: string[] = [];
  const rejected: string[] = [];
  const claimedHands = new Set(
    items.flatMap(({ heldBy }) => (heldBy === undefined ? [] : [heldBy])),
  );

  const nextItems = items.flatMap((item) => {
    if (item.heldBy !== undefined) {
      const hand = hands[item.heldBy];
      if (!hand || hand.confidence < 0.55) {
        return [{ ...item, heldBy: undefined }];
      }
      const moved = { ...item, x: hand.x, y: hand.y };
      const destination = zones.find(
        (zone) => distance(hand, zone) <= zone.radius,
      );
      if (!destination) return [moved];
      if (destination.id === item.target) {
        completed.push(item.id);
        return [];
      }
      rejected.push(item.id);
      return [
        {
          ...item,
          x: item.homeX,
          y: item.homeY,
          heldBy: undefined,
        },
      ];
    }

    const handIndex = hands.findIndex(
      (hand, index) =>
        !claimedHands.has(index) &&
        hand.confidence >= 0.55 &&
        distance(hand, item) <= 0.09,
    );
    if (handIndex < 0) return [item];
    claimedHands.add(handIndex);
    return [{ ...item, heldBy: handIndex }];
  });

  return { items: nextItems, completed, rejected };
}

export function circularMotion(
  center: Pick<PosePoint, "x" | "y">,
  previous: Pick<PosePoint, "x" | "y">,
  current: Pick<PosePoint, "x" | "y">,
) {
  const previousRadius = distance(center, previous);
  const currentRadius = distance(center, current);
  if (
    previousRadius < 0.04 ||
    previousRadius > 0.25 ||
    currentRadius < 0.04 ||
    currentRadius > 0.25
  ) {
    return 0;
  }
  let angle =
    Math.atan2(current.y - center.y, current.x - center.x) -
    Math.atan2(previous.y - center.y, previous.x - center.x);
  if (angle > Math.PI) angle -= Math.PI * 2;
  if (angle < -Math.PI) angle += Math.PI * 2;
  return Math.abs(angle);
}

function segmentDistance(
  point: Pick<PosePoint, "x" | "y">,
  start: Pick<PosePoint, "x" | "y">,
  end: Pick<PosePoint, "x" | "y">,
) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  if (dx === 0 && dy === 0) return distance(point, start);
  const amount = Math.max(
    0,
    Math.min(
      1,
      ((point.x - start.x) * dx + (point.y - start.y) * dy) /
        (dx * dx + dy * dy),
    ),
  );
  return distance(point, {
    x: start.x + amount * dx,
    y: start.y + amount * dy,
  });
}

export function wipeSmudges(
  smudges: Smudge[],
  previous: PosePoint,
  current: PosePoint,
) {
  if (
    current.confidence < 0.55 ||
    distance(previous, current) < 0.015
  ) {
    return smudges;
  }
  return smudges.map((smudge) =>
    smudge.dirt > 0 &&
    segmentDistance(smudge, previous, current) <= 0.075
      ? { ...smudge, dirt: smudge.dirt - 1 }
      : smudge,
  );
}

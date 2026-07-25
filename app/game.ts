export type Bubble = {
  id: number;
  x: number;
  y: number;
  radius: number;
  speed: number;
  hue: number;
};

export type PosePoint = {
  x: number;
  y: number;
  confidence: number;
};

export function popTouchedBubbles(
  bubbles: Bubble[],
  points: PosePoint[],
  reach = 0.045,
) {
  // ponytail: normalized hit circles suit this full-screen game; use pixel
  // geometry if very unusual screen shapes ever need exact collision edges.
  const popped = bubbles.filter((bubble) =>
    points.some(
      (point) =>
        point.confidence >= 0.55 &&
        Math.hypot(point.x - bubble.x, point.y - bubble.y) <=
          bubble.radius + reach,
    ),
  );
  const poppedIds = new Set(popped.map(({ id }) => id));

  return {
    remaining: bubbles.filter(({ id }) => !poppedIds.has(id)),
    popped,
  };
}

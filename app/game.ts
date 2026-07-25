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

export type PoseLandmark = {
  x: number;
  y: number;
  visibility?: number;
  presence?: number;
};

export function poseWrists(poses: PoseLandmark[][]): PosePoint[] {
  return poses.flatMap((pose) =>
    [pose[15], pose[16]]
      .filter((landmark): landmark is PoseLandmark => Boolean(landmark))
      .map((landmark) => ({
        x: 1 - landmark.x,
        y: landmark.y,
        confidence: Math.min(
          landmark.visibility ?? 1,
          landmark.presence ?? 1,
        ),
      })),
  );
}

export function playPop(context: AudioContext) {
  const now = context.currentTime;
  const oscillator = context.createOscillator();
  const gain = context.createGain();

  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(560, now);
  oscillator.frequency.exponentialRampToValueAtTime(140, now + 0.08);
  gain.gain.setValueAtTime(0.22, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(now);
  oscillator.stop(now + 0.1);
}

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

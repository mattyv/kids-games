export type Bubble = {
  id: number;
  x: number;
  y: number;
  radius: number;
  speed: number;
  hue: number;
  hits?: number;
  maxHits?: number;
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

export type Activity = {
  id: string;
  title: string;
  icon: string;
  target: string;
  targetIcons: string[];
  action: string;
  eyebrow: string;
  instructions: string;
  hint: string;
  result: string;
  hue: number;
  count: number;
  goal: number;
  hits: number;
  motion: "rise" | "fall" | "still";
  zone: [number, number, number, number];
  points?: Array<[number, number]>;
  scene: string;
};

export const ACTIVITIES: Activity[] = [
  {
    id: "bubbles",
    title: "Bubble Pop",
    icon: "🫧",
    target: "bubble",
    targetIcons: ["🫧"],
    action: "Pop",
    eyebrow: "Move • reach • pop!",
    instructions: "Pop the bubbles before the timer runs out.",
    hint: "Reach out and pop every bubble you can!",
    result: "bubbles popped",
    hue: 190,
    count: 8,
    goal: 20,
    hits: 1,
    motion: "rise",
    zone: [0.08, 0.92, 0.16, 0.88],
    scene: "☁️",
  },
  {
    id: "hair",
    title: "Wash Hair",
    icon: "🧴",
    target: "foam spot",
    targetIcons: ["🫧", "🧴"],
    action: "Scrub",
    eyebrow: "Lather • scrub • rinse!",
    instructions: "Reach for the shampoo and scrub away every foam spot.",
    hint: "Use both hands to scrub the foamy spots!",
    result: "foam spots washed",
    hue: 205,
    count: 6,
    goal: 8,
    hits: 3,
    motion: "still",
    zone: [0.18, 0.82, 0.13, 0.42],
    scene: "🚿",
  },
  {
    id: "teeth",
    title: "Brush Teeth",
    icon: "🪥",
    target: "sugar bug",
    targetIcons: ["🦠", "🪥"],
    action: "Brush",
    eyebrow: "Brush • sparkle • smile!",
    instructions: "Brush away the silly sugar bugs to make every tooth shine.",
    hint: "Reach left, right, up and down to brush!",
    result: "sugar bugs brushed",
    hue: 175,
    count: 6,
    goal: 10,
    hits: 2,
    motion: "still",
    zone: [0.3, 0.7, 0.25, 0.5],
    scene: "😁",
  },
  {
    id: "tidy",
    title: "Tidy Up",
    icon: "🧸",
    target: "toy",
    targetIcons: ["🧸", "🚗", "⚽", "🧱"],
    action: "Put away",
    eyebrow: "Find • reach • tidy!",
    instructions: "Catch the toys and put them back in their toy box.",
    hint: "Catch every toy as it falls toward the basket!",
    result: "toys tidied",
    hue: 35,
    count: 7,
    goal: 12,
    hits: 1,
    motion: "fall",
    zone: [0.08, 0.92, 0.12, 0.76],
    scene: "🧺",
  },
  {
    id: "hands",
    title: "Wash Hands",
    icon: "🧼",
    target: "soap bubble",
    targetIcons: ["🧼", "🫧", "💧"],
    action: "Wash",
    eyebrow: "Soap • scrub • rinse!",
    instructions: "Scrub through the soap and water until your hands sparkle.",
    hint: "Use both hands and scrub every soapy spot!",
    result: "soapy spots washed",
    hue: 195,
    count: 5,
    goal: 8,
    hits: 3,
    motion: "still",
    zone: [0.22, 0.78, 0.42, 0.78],
    scene: "🙌",
  },
  {
    id: "laundry",
    title: "Sort Laundry",
    icon: "🧺",
    target: "clothing item",
    targetIcons: ["👕", "🧦", "👖", "🩳"],
    action: "Sort",
    eyebrow: "Catch • match • sort!",
    instructions: "Catch each piece of clean laundry and sort it into the basket.",
    hint: "Catch every piece of clothing as it falls!",
    result: "clothes sorted",
    hue: 285,
    count: 7,
    goal: 12,
    hits: 1,
    motion: "fall",
    zone: [0.08, 0.92, 0.12, 0.72],
    scene: "🧺",
  },
  {
    id: "bed",
    title: "Make the Bed",
    icon: "🛏️",
    target: "bedding item",
    targetIcons: ["🛏️", "🛌", "⭐"],
    action: "Place",
    eyebrow: "Stretch • smooth • tuck!",
    instructions: "Reach wide to place the pillows and smooth the blankets.",
    hint: "Stretch to every corner of the bed!",
    result: "bed pieces placed",
    hue: 245,
    count: 4,
    goal: 8,
    hits: 3,
    motion: "still",
    zone: [0.18, 0.82, 0.25, 0.78],
    points: [
      [0.18, 0.25],
      [0.82, 0.25],
      [0.18, 0.78],
      [0.82, 0.78],
    ],
    scene: "🛏️",
  },
  {
    id: "cooking",
    title: "Cook Together",
    icon: "🥣",
    target: "ingredient",
    targetIcons: ["🥕", "🥦", "🍅", "🧀"],
    action: "Add",
    eyebrow: "Reach • add • stir!",
    instructions: "Catch the tasty ingredients and add them to the mixing bowl.",
    hint: "Catch every ingredient as it falls toward the bowl!",
    result: "ingredients added",
    hue: 15,
    count: 6,
    goal: 10,
    hits: 1,
    motion: "fall",
    zone: [0.18, 0.82, 0.12, 0.68],
    scene: "🥣",
  },
  {
    id: "garden",
    title: "Grow a Garden",
    icon: "🌻",
    target: "garden item",
    targetIcons: ["🌱", "💧", "🌻", "🥕"],
    action: "Tend",
    eyebrow: "Plant • water • grow!",
    instructions: "Plant seeds, catch water drops and help the flowers grow.",
    hint: "Reach for everything your garden needs!",
    result: "garden jobs done",
    hue: 115,
    count: 6,
    goal: 10,
    hits: 2,
    motion: "still",
    zone: [0.12, 0.88, 0.58, 0.82],
    scene: "🌿",
  },
  {
    id: "windows",
    title: "Clean Windows",
    icon: "🧽",
    target: "window smudge",
    targetIcons: ["🧽", "✨", "💦"],
    action: "Wipe",
    eyebrow: "Reach • wipe • shine!",
    instructions: "Wipe every smudge until the whole window sparkles.",
    hint: "Make big wiping movements across the window!",
    result: "smudges cleaned",
    hue: 200,
    count: 9,
    goal: 12,
    hits: 2,
    motion: "still",
    zone: [0.12, 0.88, 0.16, 0.82],
    points: [
      [0.2, 0.22],
      [0.5, 0.22],
      [0.8, 0.22],
      [0.2, 0.5],
      [0.5, 0.5],
      [0.8, 0.5],
      [0.2, 0.78],
      [0.5, 0.78],
      [0.8, 0.78],
    ],
    scene: "🪟",
  },
  {
    id: "schoolbag",
    title: "Pack a School Bag",
    icon: "🎒",
    target: "school item",
    targetIcons: ["📕", "✏️", "🍎", "📏"],
    action: "Pack",
    eyebrow: "Find • reach • pack!",
    instructions: "Catch the school things and pack them safely in the bag.",
    hint: "Catch every school item as it falls toward the bag!",
    result: "school items packed",
    hue: 340,
    count: 7,
    goal: 12,
    hits: 1,
    motion: "fall",
    zone: [0.14, 0.86, 0.12, 0.7],
    scene: "🎒",
  },
];

export function makeTarget(
  activity: Activity,
  id: number,
  starting = false,
  random = Math.random,
): Bubble {
  const [minX, maxX, minY, maxY] = activity.zone;
  const fixed = activity.points?.[(id - 1) % activity.points.length];
  let y = fixed?.[1] ?? minY + random() * (maxY - minY);

  if (!starting && activity.motion === "rise") {
    y = 1.08 + random() * 0.12;
  } else if (!starting && activity.motion === "fall") {
    y = -0.08 - random() * 0.12;
  }

  return {
    id,
    x: fixed?.[0] ?? minX + random() * (maxX - minX),
    y,
    radius: 0.055 + random() * 0.025,
    speed: 0.07 + random() * 0.05,
    hue: Math.round(activity.hue + (random() - 0.5) * 50),
    hits: activity.hits,
    maxHits: activity.hits,
  };
}

export function advanceTarget(
  target: Bubble,
  activity: Activity,
  seconds = 0.05,
): Bubble {
  if (activity.motion === "still") return target;
  return {
    ...target,
    y:
      target.y +
      target.speed * seconds * (activity.motion === "fall" ? 1 : -1),
  };
}

export function targetExpired(target: Bubble, activity: Activity) {
  return activity.motion === "fall"
    ? target.y > 1 + target.radius
    : activity.motion === "rise"
      ? target.y < -target.radius
      : false;
}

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

export function movingPoints(
  previous: PosePoint[],
  current: PosePoint[],
  minimumDistance = 0.012,
) {
  return current.filter(
    (point, index) =>
      !previous[index] ||
      Math.hypot(
        point.x - previous[index].x,
        point.y - previous[index].y,
      ) >= minimumDistance,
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
  const { remaining, completed } = touchTargets(bubbles, points, reach);
  return { remaining, popped: completed };
}

export function touchTargets(
  targets: Bubble[],
  points: PosePoint[],
  reach = 0.045,
) {
  // ponytail: normalized hit circles suit this full-screen game; use pixel
  // geometry if very unusual screen shapes ever need exact collision edges.
  const completed: Bubble[] = [];
  const remaining = targets.flatMap((target) => {
    const touches = points.filter(
      (point) =>
        point.confidence >= 0.55 &&
        Math.hypot(point.x - target.x, point.y - target.y) <=
          target.radius + reach,
    ).length;
    if (!touches) return [target];
    if ((target.hits ?? 1) <= touches) {
      completed.push(target);
      return [];
    }
    return [{ ...target, hits: (target.hits ?? 1) - touches }];
  });

  return { remaining, completed };
}

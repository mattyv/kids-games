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
    hint: "Reach for every toy before it floats away!",
    result: "toys tidied",
    hue: 35,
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
    hint: "Reach for every piece of clothing!",
    result: "clothes sorted",
    hue: 285,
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
    hint: "Add every ingredient to the bowl!",
    result: "ingredients added",
    hue: 15,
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
    hint: "Reach for every school item!",
    result: "school items packed",
    hue: 340,
  },
];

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

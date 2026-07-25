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

export type PlayMode = "camera" | "pointer";

export function parsePlayMode(value: string | null): PlayMode | null {
  return value === "camera" || value === "pointer" ? value : null;
}

export type PoseLandmark = {
  x: number;
  y: number;
  visibility?: number;
  presence?: number;
};

export type PlayerPose = {
  hands: PosePoint[];
  feet: PosePoint[];
  head: { x: number; y: number; radius: number };
  mouth: { x: number; y: number; radius: number };
  torso: { x: number; y: number; radius: number };
};

export type Activity = {
  id: string;
  title: string;
  icon: string;
  eyebrow: string;
  instructions: string;
  hint: string;
  result: string;
  hue: number;
  goal: number;
  seconds: number;
  players?: 1;
};

export const ACTIVITIES: Activity[] = [
  {
    id: "bubbles",
    title: "Bubble Pop",
    icon: "🫧",
    eyebrow: "Move • reach • pop!",
    instructions: "Pop the bubbles before the timer runs out.",
    hint: "Reach out and pop every bubble you can!",
    result: "bubbles popped",
    hue: 190,
    goal: 20,
    seconds: 45,
  },
  {
    id: "hair",
    title: "Wash Hair",
    icon: "🧴",
    eyebrow: "Lather • scrub • rinse!",
    instructions:
      "Wet your hair, scrub shampoo around your head, then rinse it clean.",
    hint: "Move your hands around your real head to wash your hair.",
    result: "hair washed",
    hue: 205,
    goal: 100,
    seconds: 60,
  },
  {
    id: "teeth",
    title: "Brush Teeth",
    icon: "🪥",
    eyebrow: "Brush • sparkle • smile!",
    instructions:
      "Move a hand around your mouth to brush the left, front and right teeth.",
    hint: "Brush back and forth beside your real mouth.",
    result: "teeth brushed",
    hue: 175,
    goal: 100,
    seconds: 60,
  },
  {
    id: "tidy",
    title: "Tidy Up",
    icon: "🧸",
    eyebrow: "Find • reach • tidy!",
    instructions: "Pick up every toy and carry it into the toy box.",
    hint: "Touch a toy, carry it with your hand, then drop it in the box.",
    result: "toys tidied",
    hue: 35,
    goal: 6,
    seconds: 90,
  },
  {
    id: "hands",
    title: "Wash Hands",
    icon: "🧼",
    eyebrow: "Soap • scrub • rinse!",
    instructions: "Bring both hands together, add soap, rub, then rinse.",
    hint: "Hold both hands close together and rub them.",
    result: "hands washed",
    hue: 195,
    goal: 100,
    seconds: 60,
  },
  {
    id: "laundry",
    title: "Sort Laundry",
    icon: "🧺",
    eyebrow: "Catch • match • sort!",
    instructions:
      "Pick up each item and carry it into the matching lights or darks basket.",
    hint: "Carry light and dark clothes into the correct baskets.",
    result: "clothes sorted",
    hue: 285,
    goal: 6,
    seconds: 90,
  },
  {
    id: "bed",
    title: "Make the Bed",
    icon: "🛏️",
    eyebrow: "Stretch • smooth • tuck!",
    instructions:
      "Stretch the four sheet corners into place, then put both pillows on the bed.",
    hint: "Carry each sheet corner and pillow to its marked place.",
    result: "bed pieces placed",
    hue: 245,
    goal: 6,
    seconds: 90,
  },
  {
    id: "cooking",
    title: "Cook Together",
    icon: "🥣",
    eyebrow: "Reach • add • stir!",
    instructions:
      "Add ingredients to the bowl, chop them, stir the mixture, then serve it.",
    hint: "Follow the recipe: add, chop, stir and serve.",
    result: "recipe completed",
    hue: 15,
    goal: 100,
    seconds: 120,
  },
  {
    id: "garden",
    title: "Grow a Garden",
    icon: "🌻",
    eyebrow: "Plant • water • grow!",
    instructions: "Dig three holes, plant the seeds, water them and grow flowers.",
    hint: "Follow the garden steps: dig, plant, water and grow.",
    result: "garden grown",
    hue: 115,
    goal: 100,
    seconds: 120,
  },
  {
    id: "windows",
    title: "Clean Windows",
    icon: "🧽",
    eyebrow: "Reach • wipe • shine!",
    instructions:
      "Wipe back and forth across the real window pane until every dirt mark fades.",
    hint: "Use broad wiping strokes across the dirty glass.",
    result: "window cleaned",
    hue: 200,
    goal: 100,
    seconds: 90,
  },
  {
    id: "schoolbag",
    title: "Pack a School Bag",
    icon: "🎒",
    eyebrow: "Find • reach • pack!",
    instructions:
      "Choose the five school things and carry them into the bag; leave silly extras out.",
    hint: "Pack only the things needed for school.",
    result: "school items packed",
    hue: 340,
    goal: 5,
    seconds: 90,
  },
  {
    id: "moles",
    title: "Whack-a-Mole",
    icon: "🔨",
    eyebrow: "Watch • reach • whack!",
    instructions: "Whack each mole before it ducks back into its hole.",
    hint: "Watch the holes and whack the mole as soon as it appears.",
    result: "moles whacked",
    hue: 85,
    goal: 15,
    seconds: 60,
  },
  {
    id: "dressing",
    title: "Dress for the Day",
    icon: "👕",
    eyebrow: "Choose • carry • dress!",
    instructions:
      "Carry the shirt, hat, sunglasses and umbrella onto the matching body places.",
    hint: "Put each item onto the highlighted place on your body.",
    result: "clothes and accessories placed",
    hue: 325,
    goal: 4,
    seconds: 90,
  },
  {
    id: "football",
    title: "Kick the Football",
    icon: "⚽",
    eyebrow: "Aim • kick • goal!",
    instructions: "Move one foot into the ball and kick eight shots into the goal.",
    hint: "One player: swing a foot into the ball. Click the ball in pointer mode.",
    result: "goals scored",
    hue: 125,
    goal: 8,
    seconds: 75,
    players: 1,
  },
  {
    id: "truck",
    title: "Drive the Truck",
    icon: "🚚",
    eyebrow: "Hold • steer • drive!",
    instructions:
      "Hold an imaginary wheel with both hands, follow the winding road and hit the rubber ducks.",
    hint: "One player: tilt both hands to steer and line up with the ducks.",
    result: "road completed",
    hue: 40,
    goal: 100,
    seconds: 90,
    players: 1,
  },
];

export function makeBubble(
  id: number,
  starting = false,
  random = Math.random,
): Bubble {
  return {
    id,
    x: 0.1 + random() * 0.8,
    y: starting ? 0.18 + random() * 0.7 : 1.08 + random() * 0.12,
    radius: 0.055 + random() * 0.025,
    speed: 0.07 + random() * 0.05,
    hue: Math.round(random() * 300),
  };
}

export function advanceBubble(bubble: Bubble, seconds = 0.05): Bubble {
  return { ...bubble, y: bubble.y - bubble.speed * seconds };
}

export function bubbleExpired(bubble: Bubble) {
  return bubble.y < -bubble.radius;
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

export function posePlayers(poses: PoseLandmark[][]): PlayerPose[] {
  return poses.flatMap((pose) => {
    const nose = pose[0];
    const leftShoulder = pose[11];
    const rightShoulder = pose[12];
    if (!nose || !leftShoulder || !rightShoulder) return [];
    const shoulderWidth = Math.abs(leftShoulder.x - rightShoulder.x);
    const confidence = (landmark: PoseLandmark) =>
      Math.min(landmark.visibility ?? 1, landmark.presence ?? 1);
    const hands = [pose[15], pose[16]]
      .filter((landmark): landmark is PoseLandmark => Boolean(landmark))
      .map((landmark) => ({
        x: 1 - landmark.x,
        y: landmark.y,
        confidence: confidence(landmark),
      }));
    const feet = [pose[27], pose[28]]
      .filter((landmark): landmark is PoseLandmark => Boolean(landmark))
      .map((landmark) => ({
        x: 1 - landmark.x,
        y: landmark.y,
        confidence: confidence(landmark),
      }));
    const torsoX = 1 - (leftShoulder.x + rightShoulder.x) / 2;
    const torsoY =
      (leftShoulder.y + rightShoulder.y) / 2 + shoulderWidth * 0.55;

    return [
      {
        hands,
        feet,
        head: {
          x: 1 - nose.x,
          y: nose.y,
          radius: Math.max(0.09, Math.min(0.18, shoulderWidth * 0.42)),
        },
        mouth: {
          x: 1 - nose.x,
          y: nose.y + shoulderWidth * 0.18,
          radius: Math.max(0.055, Math.min(0.1, shoulderWidth * 0.22)),
        },
        torso: {
          x: torsoX,
          y: torsoY,
          radius: Math.max(0.13, Math.min(0.24, shoulderWidth * 0.6)),
        },
      },
    ];
  });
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

export function moleWhacked(
  mole: Pick<PosePoint, "x" | "y">,
  hands: PosePoint[],
  reach = 0.1,
) {
  return hands.some(
    (hand) =>
      hand.confidence >= 0.55 &&
      Math.hypot(hand.x - mole.x, hand.y - mole.y) <= reach,
  );
}

export function kickTouchesBall(
  ball: Pick<PosePoint, "x" | "y">,
  previousFeet: PosePoint[],
  currentFeet: PosePoint[],
) {
  return currentFeet.some((foot, index) => {
    const previous = previousFeet[index];
    return (
      foot.confidence >= 0.55 &&
      Boolean(previous) &&
      Math.hypot(foot.x - ball.x, foot.y - ball.y) <= 0.12 &&
      Math.hypot(foot.x - previous.x, foot.y - previous.y) >= 0.018
    );
  });
}

export function steeringAmount(hands: PosePoint[]) {
  const confident = hands
    .filter(({ confidence }) => confidence >= 0.55)
    .sort((first, second) => first.x - second.x);
  if (confident.length < 2) return 0;
  return Math.max(
    -1,
    Math.min(1, (confident[1].y - confident[0].y) / 0.2),
  );
}

export function roadCenter(distance: number) {
  return 0.5 + Math.sin(distance / 8) * 0.18;
}

export function truckOnRoad(truckX: number, distance: number) {
  return Math.abs(truckX - roadCenter(distance)) < 0.08;
}

export function duckHit(
  truckX: number,
  duck: { x: number; depth: number },
) {
  return duck.depth >= 0.88 && Math.abs(truckX - duck.x) < 0.11;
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

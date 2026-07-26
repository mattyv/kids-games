"use client";

import {
  type CSSProperties,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  duckHit,
  kickTouchesBall,
  moleWhacked,
  movingPoints,
  roadCenter,
  steeringAmount,
  truckOnRoad,
  type PlayerPose,
  type PosePoint,
} from "./game";
import {
  GARDEN_PATCH_EFFORT,
  ROUTINE_STAGES,
  bodyGestureGain,
  circularMotion,
  dressingZones,
  gardenGrowth,
  updateCarryItems,
  wipeSmudges,
  type BodyZones,
  type CarryItem,
  type CarryZone,
  type Smudge,
} from "./routines";

type RoutineProps = {
  activityId: string;
  hands: PosePoint[];
  players: PlayerPose[];
  pointerMode: boolean;
  onProgress(value: number): void;
  onComplete(): void;
};

type ChildProps = Omit<RoutineProps, "activityId">;
const EMPTY_POINTS: PosePoint[] = [];

const CARRY_GAMES: Record<
  string,
  {
    instruction: string;
    items: CarryItem[];
    zones: CarryZone[];
    goal: number;
    backdrop: string;
  }
> = {
  tidy: {
    instruction: "Pick up each toy and carry it into the toy box.",
    goal: 6,
    backdrop: "playroom",
    zones: [
      {
        id: "box",
        label: "Toy box",
        emoji: "🧺",
        x: 0.5,
        y: 0.82,
        radius: 0.14,
      },
    ],
    items: [
      ["bear", "🧸", 0.16, 0.25],
      ["car", "🚗", 0.38, 0.32],
      ["ball", "⚽", 0.65, 0.25],
      ["blocks", "🧱", 0.84, 0.35],
      ["train", "🚂", 0.25, 0.58],
      ["book", "📕", 0.75, 0.58],
    ].map(([id, emoji, x, y]) => ({
      id: String(id),
      emoji: String(emoji),
      x: Number(x),
      y: Number(y),
      homeX: Number(x),
      homeY: Number(y),
      target: "box",
    })),
  },
  laundry: {
    instruction:
      "Carry light clothes to the white basket and dark clothes to the dark basket.",
    goal: 6,
    backdrop: "laundry",
    zones: [
      {
        id: "lights",
        label: "Lights",
        emoji: "🧺",
        x: 0.28,
        y: 0.8,
        radius: 0.14,
      },
      {
        id: "darks",
        label: "Darks",
        emoji: "🧺",
        x: 0.72,
        y: 0.8,
        radius: 0.14,
      },
    ],
    items: [
      ["white-shirt", "👕", 0.14, 0.25, "lights", "White shirt"],
      ["black-shirt", "🖤", 0.36, 0.32, "darks", "Dark shirt"],
      ["white-sock", "🧦", 0.58, 0.23, "lights", "White sock"],
      ["jeans", "👖", 0.82, 0.32, "darks", "Dark jeans"],
      ["towel", "⬜", 0.25, 0.53, "lights", "White towel"],
      ["shorts", "🩳", 0.72, 0.53, "darks", "Dark shorts"],
    ].map(([id, emoji, x, y, target, label]) => ({
      id: String(id),
      emoji: String(emoji),
      x: Number(x),
      y: Number(y),
      homeX: Number(x),
      homeY: Number(y),
      target: String(target),
      label: String(label),
    })),
  },
  bed: {
    instruction:
      "Stretch each sheet corner to its matching corner, then place both pillows.",
    goal: 6,
    backdrop: "bedroom",
    zones: [
      ["top-left", "Top left", "⌜", 0.25, 0.28],
      ["top-right", "Top right", "⌝", 0.75, 0.28],
      ["bottom-left", "Bottom left", "⌞", 0.25, 0.74],
      ["bottom-right", "Bottom right", "⌟", 0.75, 0.74],
      ["pillow-left", "Left pillow", "▭", 0.4, 0.35],
      ["pillow-right", "Right pillow", "▭", 0.6, 0.35],
    ].map(([id, label, emoji, x, y]) => ({
      id: String(id),
      label: String(label),
      emoji: String(emoji),
      x: Number(x),
      y: Number(y),
      radius: 0.1,
    })),
    items: [
      ["sheet-tl", "🔷", 0.12, 0.2, "top-left", "Top-left sheet corner"],
      ["sheet-tr", "🔷", 0.88, 0.2, "top-right", "Top-right sheet corner"],
      [
        "sheet-bl",
        "🔷",
        0.12,
        0.58,
        "bottom-left",
        "Bottom-left sheet corner",
      ],
      [
        "sheet-br",
        "🔷",
        0.88,
        0.58,
        "bottom-right",
        "Bottom-right sheet corner",
      ],
      ["pillow-a", "⬜", 0.1, 0.42, "pillow-left", "Left pillow"],
      ["pillow-b", "⬜", 0.9, 0.42, "pillow-right", "Right pillow"],
    ].map(([id, emoji, x, y, target, label]) => ({
      id: String(id),
      emoji: String(emoji),
      x: Number(x),
      y: Number(y),
      homeX: Number(x),
      homeY: Number(y),
      target: String(target),
      label: String(label),
    })),
  },
  schoolbag: {
    instruction:
      "Pack the five school things into the bag. Leave the silly extras out.",
    goal: 5,
    backdrop: "school",
    zones: [
      {
        id: "bag",
        label: "School bag",
        emoji: "🎒",
        x: 0.5,
        y: 0.8,
        radius: 0.14,
      },
    ],
    items: [
      ["book", "📕", 0.14, 0.22, "bag", "Book"],
      ["pencil", "✏️", 0.34, 0.3, "bag", "Pencil"],
      ["lunch", "🍎", 0.55, 0.22, "bag", "Lunch"],
      ["ruler", "📏", 0.76, 0.3, "bag", "Ruler"],
      ["notebook", "📒", 0.86, 0.52, "bag", "Notebook"],
      ["duck", "🦆", 0.22, 0.53, "not-bag", "Rubber duck"],
      ["pan", "🍳", 0.62, 0.54, "not-bag", "Frying pan"],
    ].map(([id, emoji, x, y, target, label]) => ({
      id: String(id),
      emoji: String(emoji),
      x: Number(x),
      y: Number(y),
      homeX: Number(x),
      homeY: Number(y),
      target: String(target),
      label: String(label),
    })),
  },
};

function pointDistance(
  first: Pick<PosePoint, "x" | "y">,
  second: Pick<PosePoint, "x" | "y">,
) {
  return Math.hypot(first.x - second.x, first.y - second.y);
}

function BodyRoutine({
  activityId,
  hands,
  players,
  pointerMode,
  onProgress,
  onComplete,
}: RoutineProps) {
  const [progress, setProgress] = useState(0);
  const progressRef = useRef(0);
  const previous = useRef<PosePoint[]>([]);
  const finished = useRef(false);
  const zones = useMemo<BodyZones>(() => {
    if (!pointerMode && players.length) {
      return {
        heads: players.map(({ head }) => head),
        mouths: players.map(({ mouth }) => mouth),
      };
    }
    return {
      heads: [{ x: 0.5, y: 0.3, radius: 0.17 }],
      mouths: [{ x: 0.5, y: 0.43, radius: 0.1 }],
    };
  }, [players, pointerMode]);

  useEffect(() => {
    let gain = bodyGestureGain(
      activityId as "hair" | "teeth" | "hands",
      previous.current,
      hands,
      zones,
    );
    if (activityId === "hands" && pointerMode && hands[0] && previous.current[0]) {
      const center = { x: 0.5, y: 0.56 };
      if (pointDistance(hands[0], center) <= 0.24) {
        gain = pointDistance(previous.current[0], hands[0]) * 30;
      }
    }
    previous.current = hands;
    if (!gain) return;
    const next = Math.min(100, progressRef.current + gain);
    progressRef.current = next;
    setProgress(next);
    onProgress(next);
    if (next === 100 && !finished.current) {
      finished.current = true;
      onComplete();
    }
  }, [activityId, hands, onComplete, onProgress, pointerMode, zones]);

  const stage =
    activityId === "hair"
      ? progress < 25
        ? ["Wet your hair", "🚿"]
        : progress < 75
          ? ["Scrub in the shampoo", "🧴"]
          : ["Rinse from top to bottom", "💧"]
      : activityId === "teeth"
        ? progress < 34
          ? ["Brush the left side", "↔️"]
          : progress < 67
            ? ["Brush the front teeth", "✨"]
            : ["Brush the right side", "↔️"]
        : progress < 34
          ? ["Soap your palms", "🧼"]
          : progress < 75
            ? ["Rub hands together", "🙌"]
            : ["Rinse clean", "💧"];
  const actionZones =
    activityId === "hair"
      ? zones.heads
      : activityId === "teeth"
        ? zones.mouths
        : [{ x: 0.5, y: 0.56, radius: 0.24 }];

  return (
    <section className={`routine-board body-routine ${activityId}`}>
      <div className="routine-instruction">
        <span aria-hidden="true">{stage[1]}</span>
        <strong>{stage[0]}</strong>
        <small>
          {activityId === "hands" && !pointerMode
            ? "Keep both hands together and rub."
            : "Move your hand back and forth in the highlighted area."}
        </small>
      </div>
      {activityId === "hands" && (
        <div className="sink" aria-hidden="true">
          <span>🚰</span>
          <i />
        </div>
      )}
      {actionZones.map((zone, index) => (
        <div
          className={`body-zone ${activityId === "teeth" ? "mouth-zone" : ""}`}
          key={index}
          style={
            {
              left: `${zone.x * 100}%`,
              top: `${zone.y * 100}%`,
              width: `${zone.radius * 200}vmin`,
              height: `${zone.radius * 200}vmin`,
            } as CSSProperties
          }
          aria-label={`${stage[0]} area`}
        >
          {activityId === "hair" && <span aria-hidden="true">🫧 🫧 🫧</span>}
          {activityId === "teeth" && <span aria-hidden="true">😁</span>}
        </div>
      ))}
      <RoutineProgress value={progress} label={`${stage[0]} progress`} />
    </section>
  );
}

function RoutineProgress({ value, label }: { value: number; label: string }) {
  return (
    <div className="routine-progress" aria-label={label}>
      <span style={{ width: `${Math.min(100, value)}%` }} />
      <strong>{Math.round(value)}%</strong>
    </div>
  );
}

function CarryRoutine({
  activityId,
  hands,
  onProgress,
  onComplete,
}: RoutineProps) {
  const setup = CARRY_GAMES[activityId];
  const [items, setItems] = useState(() => setup.items.map((item) => ({ ...item })));
  const itemsRef = useRef(items);
  const completed = useRef(0);
  const finished = useRef(false);
  const [selected, setSelected] = useState<string>();
  const [message, setMessage] = useState(setup.instruction);

  function recordCompleted(ids: string[]) {
    if (!ids.length) return;
    completed.current += ids.length;
    const progress = Math.min(setup.goal, completed.current);
    onProgress(progress);
    setMessage(
      progress === setup.goal
        ? "Everything is in the right place!"
        : `${progress} of ${setup.goal} put away correctly.`,
    );
    if (progress === setup.goal && !finished.current) {
      finished.current = true;
      onComplete();
    }
  }

  useEffect(() => {
    const result = updateCarryItems(itemsRef.current, setup.zones, hands);
    itemsRef.current = result.items;
    setItems(result.items);
    recordCompleted(result.completed);
    if (result.rejected.length) {
      setMessage("That belongs somewhere else—try another place.");
    }
  }, [hands, setup]);

  function chooseZone(zone: CarryZone) {
    if (!selected) return;
    const item = itemsRef.current.find(({ id }) => id === selected);
    if (!item) return;
    if (item.target === zone.id) {
      const next = itemsRef.current.filter(({ id }) => id !== item.id);
      itemsRef.current = next;
      setItems(next);
      recordCompleted([item.id]);
    } else {
      setMessage("That is not the right place for this item.");
    }
    setSelected(undefined);
  }

  return (
    <section className={`routine-board carry-routine ${setup.backdrop}`}>
      <p className="scene-instruction">{message}</p>
      {activityId === "bed" && <div className="made-bed" aria-hidden="true" />}
      {setup.zones.map((zone) => (
        <button
          className="drop-zone"
          key={zone.id}
          aria-label={`Put selected item in ${zone.label}`}
          onClick={() => chooseZone(zone)}
          style={{
            left: `${zone.x * 100}%`,
            top: `${zone.y * 100}%`,
          }}
        >
          <span aria-hidden="true">{zone.emoji}</span>
          <strong>{zone.label}</strong>
        </button>
      ))}
      {items.map((item) => (
        <button
          className={`carry-item ${item.heldBy !== undefined || selected === item.id ? "held" : ""}`}
          key={item.id}
          aria-label={`Pick up ${item.label ?? item.id}`}
          onClick={() => setSelected(item.id)}
          style={{
            left: `${item.x * 100}%`,
            top: `${item.y * 100}%`,
          }}
        >
          <span aria-hidden="true">{item.emoji}</span>
        </button>
      ))}
    </section>
  );
}

const COOKING_INGREDIENTS: CarryItem[] = [
  ["carrot", "🥕", 0.2],
  ["tomato", "🍅", 0.5],
  ["cheese", "🧀", 0.8],
].map(([id, emoji, x]) => ({
  id: String(id),
  emoji: String(emoji),
  x: Number(x),
  y: 0.26,
  homeX: Number(x),
  homeY: 0.26,
  target: "bowl",
}));

const BOWL: CarryZone = {
  id: "bowl",
  label: "Mixing bowl",
  emoji: "🥣",
  x: 0.5,
  y: 0.7,
  radius: 0.15,
};

function CookingRoutine({ hands, onProgress, onComplete }: ChildProps) {
  const [stage, setStage] =
    useState<(typeof ROUTINE_STAGES.cooking)[number]>("ingredients");
  const [ingredients, setIngredients] = useState(() =>
    COOKING_INGREDIENTS.map((item) => ({ ...item })),
  );
  const [selectedIngredient, setSelectedIngredient] = useState<string>();
  const ingredientRef = useRef(ingredients);
  const ingredientsDone = useRef(0);
  const [chops, setChops] = useState(0);
  const chopsRef = useRef(0);
  const [stirred, setStirred] = useState(0);
  const stirredRef = useRef(0);
  const [serve, setServe] = useState<CarryItem>({
    id: "meal",
    emoji: "🥣",
    x: 0.5,
    y: 0.58,
    homeX: 0.5,
    homeY: 0.58,
    target: "plate",
  });
  const [serveSelected, setServeSelected] = useState(false);
  const serveRef = useRef([serve]);
  const previous = useRef<PosePoint[]>([]);
  const finished = useRef(false);
  const plate: CarryZone = {
    id: "plate",
    label: "Dinner plate",
    emoji: "🍽️",
    x: 0.78,
    y: 0.72,
    radius: 0.14,
  };

  function addSelectedIngredient() {
    if (!selectedIngredient) return;
    const next = ingredientRef.current.filter(
      ({ id }) => id !== selectedIngredient,
    );
    if (next.length === ingredientRef.current.length) return;
    ingredientRef.current = next;
    setIngredients(next);
    setSelectedIngredient(undefined);
    ingredientsDone.current += 1;
    onProgress(ingredientsDone.current * 8);
    if (ingredientsDone.current === COOKING_INGREDIENTS.length) {
      setStage("chop");
      onProgress(25);
    }
  }

  function advanceChopping(gain: number) {
    const next = Math.min(100, chopsRef.current + gain);
    chopsRef.current = next;
    setChops(next);
    onProgress(25 + next * 0.25);
    if (next === 100) setStage("stir");
  }

  function advanceStirring(gain: number) {
    const next = Math.min(Math.PI * 4, stirredRef.current + gain);
    stirredRef.current = next;
    setStirred(next);
    onProgress(50 + (next / (Math.PI * 4)) * 35);
    if (next === Math.PI * 4) setStage("serve");
  }

  useEffect(() => {
    if (stage === "ingredients") {
      const result = updateCarryItems(ingredientRef.current, [BOWL], hands);
      ingredientRef.current = result.items;
      setIngredients(result.items);
      if (result.completed.length) {
        ingredientsDone.current += result.completed.length;
        onProgress(ingredientsDone.current * 8);
        if (ingredientsDone.current === COOKING_INGREDIENTS.length) {
          setStage("chop");
          onProgress(25);
        }
      }
    } else if (stage === "chop") {
      const board = { x: 0.5, y: 0.53 };
      const gain = hands.reduce((sum, hand, index) => {
        const prior = previous.current[index];
        return prior &&
          pointDistance(hand, board) < 0.22 &&
          pointDistance(prior, hand) > 0.015
          ? sum + pointDistance(prior, hand) * 22
          : sum;
      }, 0);
      if (gain) advanceChopping(gain);
    } else if (stage === "stir") {
      const gain = hands.reduce((sum, hand, index) => {
        const prior = previous.current[index];
        return prior ? sum + circularMotion(BOWL, prior, hand) : sum;
      }, 0);
      if (gain) advanceStirring(gain);
    } else if (stage === "serve") {
      const result = updateCarryItems(serveRef.current, [plate], hands);
      serveRef.current = result.items;
      if (result.items[0]) setServe(result.items[0]);
      if (result.completed.length && !finished.current) {
        finished.current = true;
        onProgress(100);
        onComplete();
      }
    }
    previous.current = hands;
  }, [hands, onComplete, onProgress, stage]);

  return (
    <section className="routine-board cooking-routine">
      <p className="scene-instruction">
        {stage === "ingredients"
          ? "Carry every ingredient into the mixing bowl."
          : stage === "chop"
            ? "Move your hand up and down over the board to chop."
            : stage === "stir"
              ? "Move your hand in circles around the bowl to stir."
              : "Carry the finished bowl to the dinner plate."}
      </p>
      <ol className="stage-list" aria-label="Recipe steps">
        {ROUTINE_STAGES.cooking.map((name) => (
          <li className={name === stage ? "current" : ""} key={name}>
            {name}
          </li>
        ))}
      </ol>
      {stage === "ingredients" && (
        <>
          <button
            className="cooking-bowl"
            onClick={addSelectedIngredient}
            aria-label="Put selected ingredient in mixing bowl"
            style={{ left: "50%", top: "70%" }}
          >
            🥣
          </button>
          {ingredients.map((item) => (
            <button
              className={`carry-item ingredient ${selectedIngredient === item.id ? "held" : ""}`}
              key={item.id}
              aria-label={`Add ${item.id} to bowl`}
              onClick={() => setSelectedIngredient(item.id)}
              style={{ left: `${item.x * 100}%`, top: `${item.y * 100}%` }}
            >
              {item.emoji}
            </button>
          ))}
        </>
      )}
      {stage === "chop" && (
        <button
          className="chopping-board"
          onClick={() => advanceChopping(8)}
        >
          <span aria-hidden="true">🔪 🥕</span>
          <strong>{Math.round(chops)}% chopped</strong>
        </button>
      )}
      {stage === "stir" && (
        <button
          className="stirring-bowl"
          onClick={() => advanceStirring(0.5)}
        >
          <span aria-hidden="true">🥣</span>
          <strong>{Math.round((stirred / (Math.PI * 4)) * 100)}% stirred</strong>
        </button>
      )}
      {stage === "serve" && (
        <>
          <button
            className={`carry-item meal ${serveSelected ? "held" : ""}`}
            aria-label="Pick up finished meal"
            onClick={() => setServeSelected(true)}
            style={{ left: `${serve.x * 100}%`, top: `${serve.y * 100}%` }}
          >
            🥣
          </button>
          <button
            className="drop-zone plate"
            aria-label="Serve selected meal on dinner plate"
            onClick={() => {
              if (serveSelected && !finished.current) {
                finished.current = true;
                onProgress(100);
                onComplete();
              }
            }}
            style={{ left: `${plate.x * 100}%`, top: `${plate.y * 100}%` }}
          >
            <span aria-hidden="true">🍽️</span>
            <strong>Serve here</strong>
          </button>
        </>
      )}
    </section>
  );
}

const GARDEN_POINTS = [
  { x: 0.28, y: 0.65 },
  { x: 0.5, y: 0.72 },
  { x: 0.72, y: 0.65 },
];

function GardenRoutine({ hands, onProgress, onComplete }: ChildProps) {
  const [stage, setStage] =
    useState<(typeof ROUTINE_STAGES.garden)[number]>("dig");
  const [patches, setPatches] = useState<Smudge[]>(() =>
    GARDEN_POINTS.map((point, index) => ({
      id: index,
      ...point,
      dirt: GARDEN_PATCH_EFFORT,
    })),
  );
  const [growth, setGrowth] = useState<ReturnType<typeof gardenGrowth>>("seed");
  const previous = useRef<PosePoint[]>([]);
  const finished = useRef(false);

  useEffect(() => {
    if (stage === "grow") {
      const started = performance.now();
      const animation = window.setInterval(
        () => setGrowth(gardenGrowth(performance.now() - started)),
        100,
      );
      const finish = window.setTimeout(() => {
        if (!finished.current) {
          finished.current = true;
          setGrowth("flower");
          onProgress(100);
          onComplete();
        }
      }, 3000);
      return () => {
        clearInterval(animation);
        clearTimeout(finish);
      };
    }

    let next = patches;
    hands.forEach((hand, index) => {
      const prior = previous.current[index];
      if (prior) next = wipeSmudges(next, prior, hand);
    });
    previous.current = hands;
    if (next !== patches) setPatches(next);
    const stageIndex = ROUTINE_STAGES.garden.indexOf(stage);
    const cleaned = next.reduce(
      (sum, patch) => sum + (GARDEN_PATCH_EFFORT - patch.dirt),
      0,
    );
    const stageProgress = cleaned / (next.length * GARDEN_PATCH_EFFORT);
    onProgress(Math.min(100, stageIndex * 33 + stageProgress * 33));
    if (next.every(({ dirt }) => dirt === 0)) {
      const nextStage = ROUTINE_STAGES.garden[stageIndex + 1];
      if (nextStage) {
        setStage(nextStage);
        setPatches(
          GARDEN_POINTS.map((point, index) => ({
            id: index,
            ...point,
            dirt: nextStage === "grow" ? 0 : GARDEN_PATCH_EFFORT,
          })),
        );
      }
    }
  }, [hands, onComplete, onProgress, patches, stage]);

  const stageEmoji =
    stage === "grow"
      ? { seed: "🌰", sprout: "🌱", flower: "🌻" }[growth]
      : { dig: "🪏", plant: "🌰", water: "💧" }[stage];
  return (
    <section className="routine-board garden-routine">
      <p className="scene-instruction">
        {stage === "dig"
          ? "Move the shovel over each soil patch to dig a hole."
          : stage === "plant"
            ? "Move the seeds into every prepared hole."
            : stage === "water"
              ? "Move the watering can over every seed."
              : growth === "seed"
                ? "The watered seeds are waking up…"
                : growth === "sprout"
                  ? "Look—the plants are sprouting!"
                  : "The flowers are blooming!"}
      </p>
      <ol className="stage-list" aria-label="Gardening steps">
        {ROUTINE_STAGES.garden.map((name) => (
          <li className={name === stage ? "current" : ""} key={name}>
            {name}
          </li>
        ))}
      </ol>
      <div className="garden-ground" aria-hidden="true" />
      {patches.map((patch) => (
        <button
          className={`garden-patch ${stage} ${stage === "grow" ? growth : ""} ${patch.dirt === 0 ? "complete" : ""}`}
          key={patch.id}
          aria-label={
            patch.dirt === 0 && stage !== "grow"
              ? `completed ${stage} garden patch ${patch.id + 1}`
              : `${stage} garden patch ${patch.id + 1}`
          }
          onClick={() =>
            setPatches((current) =>
              current.map((item) =>
                item.id === patch.id && item.dirt > 0
                  ? { ...item, dirt: item.dirt - 1 }
                  : item,
              ),
            )
          }
          style={{
            left: `${patch.x * 100}%`,
            top: `${patch.y * 100}%`,
            opacity: 1 - patch.dirt * 0.08,
          }}
        >
          <span aria-hidden="true">{stageEmoji}</span>
          {stage !== "grow" && (
            <i
              style={{
                width: `${((GARDEN_PATCH_EFFORT - patch.dirt) / GARDEN_PATCH_EFFORT) * 100}%`,
              }}
            />
          )}
        </button>
      ))}
    </section>
  );
}

const WINDOW_SMUDGES: Smudge[] = [
  [1, 0.22, 0.28],
  [2, 0.5, 0.25],
  [3, 0.78, 0.3],
  [4, 0.3, 0.5],
  [5, 0.68, 0.5],
  [6, 0.2, 0.72],
  [7, 0.5, 0.7],
  [8, 0.8, 0.72],
].map(([id, x, y]) => ({ id, x, y, dirt: 4 }));

function WindowRoutine({ hands, onProgress, onComplete }: ChildProps) {
  const [smudges, setSmudges] = useState(() =>
    WINDOW_SMUDGES.map((smudge) => ({ ...smudge })),
  );
  const previous = useRef<PosePoint[]>([]);
  const finished = useRef(false);

  useEffect(() => {
    let next = smudges;
    hands.forEach((hand, index) => {
      const prior = previous.current[index];
      if (prior) next = wipeSmudges(next, prior, hand);
    });
    previous.current = hands;
    if (next !== smudges) setSmudges(next);
    const total = WINDOW_SMUDGES.length * 4;
    const remaining = next.reduce((sum, smudge) => sum + smudge.dirt, 0);
    const progress = ((total - remaining) / total) * 100;
    onProgress(progress);
    if (remaining === 0 && !finished.current) {
      finished.current = true;
      onComplete();
    }
  }, [hands, onComplete, onProgress, smudges]);

  return (
    <section className="routine-board window-routine">
      <p className="scene-instruction">
        Wipe your hand back and forth across every dirty mark.
      </p>
      <div className="window-frame" aria-label="Dirty window">
        <i />
        <i />
      </div>
      {smudges.map((smudge) => (
        <button
          className="window-smudge"
          key={smudge.id}
          aria-label={`Wipe dirt mark ${smudge.id}`}
          onClick={() =>
            setSmudges((current) =>
              current.map((item) =>
                item.id === smudge.id && item.dirt > 0
                  ? { ...item, dirt: item.dirt - 1 }
                  : item,
              ),
            )
          }
          style={{
            left: `${smudge.x * 100}%`,
            top: `${smudge.y * 100}%`,
            opacity: smudge.dirt / 4,
            scale: `${0.75 + smudge.dirt * 0.08}`,
          }}
        />
      ))}
    </section>
  );
}

const MOLE_HOLES = [
  { x: 0.25, y: 0.4 },
  { x: 0.5, y: 0.38 },
  { x: 0.75, y: 0.4 },
  { x: 0.2, y: 0.62 },
  { x: 0.5, y: 0.6 },
  { x: 0.8, y: 0.62 },
  { x: 0.27, y: 0.82 },
  { x: 0.5, y: 0.8 },
  { x: 0.73, y: 0.82 },
];

function MoleRoutine({ hands, onProgress, onComplete }: ChildProps) {
  const [active, setActive] = useState(4);
  const [hits, setHits] = useState(0);
  const activeRef = useRef(active);
  const hitsRef = useRef(0);
  const previousHands = useRef<PosePoint[]>([]);
  const finished = useRef(false);

  function changeMole(next: number) {
    activeRef.current = next;
    setActive(next);
  }

  function whack() {
    if (activeRef.current < 0 || finished.current) return;
    changeMole(-1);
    const next = hitsRef.current + 1;
    hitsRef.current = next;
    setHits(next);
    onProgress(next);
    if (next === 15) {
      finished.current = true;
      onComplete();
    }
  }

  useEffect(() => {
    if (finished.current) return;
    const timer = window.setTimeout(
      () => {
        if (activeRef.current < 0) {
          changeMole(Math.floor(Math.random() * MOLE_HOLES.length));
        } else {
          changeMole(-1);
        }
      },
      active < 0 ? 180 : 900,
    );
    return () => clearTimeout(timer);
  }, [active]);

  useEffect(() => {
    const hole = MOLE_HOLES[active];
    const moving = movingPoints(previousHands.current, hands);
    previousHands.current = hands;
    if (hole && moleWhacked(hole, moving)) whack();
  }, [active, hands]);

  return (
    <section className="routine-board mole-board">
      <p className="scene-instruction">
        Whack the mole before it ducks! {hits} of 15
      </p>
      {MOLE_HOLES.map((hole, index) => (
        <button
          className={`mole-hole ${index === active ? "up" : ""}`}
          disabled={index !== active}
          key={index}
          onClick={whack}
          aria-label={
            index === active ? `Whack mole ${index + 1}` : `Empty hole ${index + 1}`
          }
          style={{ left: `${hole.x * 100}%`, top: `${hole.y * 100}%` }}
        >
          {index === active && <span aria-hidden="true">🐹</span>}
        </button>
      ))}
    </section>
  );
}

const DRESS_ITEMS: CarryItem[] = [
  ["hat", "🎩", 0.12, 0.25, "Hat"],
  ["glasses", "🕶️", 0.88, 0.25, "Sunglasses"],
  ["shirt", "👕", 0.12, 0.58, "Shirt"],
  ["umbrella", "☂️", 0.88, 0.58, "Umbrella"],
].map(([id, emoji, x, y, label]) => ({
  id: String(id),
  emoji: String(emoji),
  x: Number(x),
  y: Number(y),
  homeX: Number(x),
  homeY: Number(y),
  target: String(id),
  label: String(label),
}));

const POINTER_PERSON: PlayerPose = {
  hands: [],
  feet: [],
  head: { x: 0.5, y: 0.3, radius: 0.12 },
  mouth: { x: 0.5, y: 0.34, radius: 0.06 },
  torso: { x: 0.5, y: 0.56, radius: 0.18 },
};

function DressRoutine({
  hands,
  players,
  pointerMode,
  onProgress,
  onComplete,
}: ChildProps) {
  const people = useMemo(
    () => (!pointerMode && players.length ? players : [POINTER_PERSON]),
    [players, pointerMode],
  );
  const zoneSets = useMemo(() => people.map(dressingZones), [people]);
  const zones = useMemo(() => zoneSets.flat(), [zoneSets]);
  const [items, setItems] = useState(() =>
    DRESS_ITEMS.map((item) => ({ ...item })),
  );
  const itemsRef = useRef(items);
  const placedRef = useRef(new Map<string, number>());
  const [placed, setPlaced] = useState<Array<[string, number]>>([]);
  const [selected, setSelected] = useState<string>();
  const [message, setMessage] = useState(
    "Carry each item onto the matching place on the body.",
  );
  const finished = useRef(false);

  function recordPlaced(id: string, playerIndex: number) {
    if (placedRef.current.has(id)) return;
    placedRef.current.set(id, playerIndex);
    setPlaced([...placedRef.current]);
    const count = placedRef.current.size;
    onProgress(count);
    setMessage(`${count} of 4 items are in the right place.`);
    if (count === 4 && !finished.current) {
      finished.current = true;
      onComplete();
    }
  }

  useEffect(() => {
    const before = itemsRef.current;
    const result = updateCarryItems(before, zones, hands);
    itemsRef.current = result.items;
    setItems(result.items);
    result.completed.forEach((id) => {
      const heldBy = before.find((item) => item.id === id)?.heldBy ?? 0;
      recordPlaced(id, Math.min(people.length - 1, Math.floor(heldBy / 2)));
    });
    if (result.rejected.length) {
      setMessage("Try the highlighted place that matches this item.");
    }
  }, [hands, people.length, zones]);

  function chooseZone(zone: CarryZone, playerIndex: number) {
    if (!selected) return;
    const item = itemsRef.current.find(({ id }) => id === selected);
    if (!item) return;
    if (item.target === zone.id) {
      const next = itemsRef.current.filter(({ id }) => id !== selected);
      itemsRef.current = next;
      setItems(next);
      recordPlaced(selected, playerIndex);
    } else {
      setMessage("That item belongs on a different part of the body.");
    }
    setSelected(undefined);
  }

  return (
    <section className="routine-board dress-board">
      <p className="scene-instruction">{message}</p>
      {pointerMode && <div className="dress-silhouette" aria-hidden="true" />}
      {zoneSets.map((personZones, playerIndex) =>
        personZones.map((zone) => (
          <button
            className="dress-zone"
            key={`${playerIndex}-${zone.id}`}
            aria-label={`Put selected ${zone.label} on player ${playerIndex + 1}`}
            onClick={() => chooseZone(zone, playerIndex)}
            style={{ left: `${zone.x * 100}%`, top: `${zone.y * 100}%` }}
          >
            <span aria-hidden="true">{zone.emoji}</span>
            <small>{zone.label}</small>
          </button>
        )),
      )}
      {items.map((item) => (
        <button
          className={`carry-item dress-item ${selected === item.id || item.heldBy !== undefined ? "held" : ""}`}
          key={item.id}
          aria-label={`Pick up ${item.label}`}
          onClick={() => setSelected(item.id)}
          style={{ left: `${item.x * 100}%`, top: `${item.y * 100}%` }}
        >
          <span aria-hidden="true">{item.emoji}</span>
        </button>
      ))}
      {placed.map(([id, playerIndex]) => {
        const item = DRESS_ITEMS.find((choice) => choice.id === id);
        const zone = zoneSets[playerIndex]?.find((choice) => choice.id === id);
        return item && zone ? (
          <span
            className={`worn-item ${id}`}
            key={id}
            aria-label={`${item.label} placed`}
            style={{ left: `${zone.x * 100}%`, top: `${zone.y * 100}%` }}
          >
            {item.emoji}
          </span>
        ) : null;
      })}
    </section>
  );
}

function FootballRoutine({
  hands,
  players,
  pointerMode,
  onProgress,
  onComplete,
}: ChildProps) {
  const [ballX, setBallX] = useState(0.5);
  const [flying, setFlying] = useState(false);
  const hits = useRef(0);
  const previousFeet = useRef<PosePoint[]>([]);
  const timer = useRef(0);
  const finished = useRef(false);
  const feet = pointerMode ? hands : (players[0]?.feet ?? EMPTY_POINTS);

  function kick() {
    if (flying || finished.current) return;
    setFlying(true);
    const next = hits.current + 1;
    hits.current = next;
    timer.current = window.setTimeout(() => {
      if (next === 8) {
        finished.current = true;
        onProgress(8);
        onComplete();
      } else {
        onProgress(next);
        setBallX(0.32 + Math.random() * 0.36);
        setFlying(false);
      }
    }, 550);
  }

  useEffect(() => {
    if (
      !pointerMode &&
      kickTouchesBall(
        { x: ballX, y: 0.8 },
        previousFeet.current,
        feet,
      )
    ) {
      kick();
    }
    previousFeet.current = feet;
  }, [ballX, feet, pointerMode]);

  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <section className="routine-board football-board">
      <p className="scene-instruction">
        Swing one foot into the ball and score eight goals!
      </p>
      <div className="football-goal" aria-label="Football goal">
        <span>GOAL</span>
      </div>
      <button
        className={`football ${flying ? "flying" : ""}`}
        aria-label="Kick football into goal"
        disabled={flying}
        onClick={kick}
        style={{ left: `${flying ? 50 : ballX * 100}%` }}
      >
        ⚽
      </button>
      {!pointerMode &&
        feet.map((foot, index) => (
          <span
            className="tracked-foot"
            key={index}
            style={{ left: `${foot.x * 100}%`, top: `${foot.y * 100}%` }}
          >
            🦶
          </span>
        ))}
    </section>
  );
}

function TruckRoutine({
  hands,
  players,
  pointerMode,
  onProgress,
  onComplete,
}: ChildProps) {
  const [truckX, setTruckX] = useState(0.5);
  const truckRef = useRef(0.5);
  const [wheel, setWheel] = useState(0);
  const [distance, setDistance] = useState(0);
  const distanceRef = useRef(0);
  const [duck, setDuck] = useState({ offset: 0, depth: 0 });
  const duckRef = useRef(duck);
  const [ducksHit, setDucksHit] = useState(0);
  const ducksHitRef = useRef(0);
  const controlled = useRef(false);
  const finished = useRef(false);
  const cameraHands = players[0]?.hands ?? EMPTY_POINTS;

  useEffect(() => {
    const amount = pointerMode
      ? hands[0]
        ? Math.max(-1, Math.min(1, (hands[0].x - 0.5) * 2))
        : 0
      : steeringAmount(cameraHands);
    controlled.current = pointerMode ? Boolean(hands[0]) : cameraHands.length >= 2;
    setWheel(amount);
    const next = Math.max(0.24, Math.min(0.76, truckRef.current + amount * 0.025));
    truckRef.current = next;
    setTruckX(next);
  }, [cameraHands, hands, pointerMode]);

  useEffect(() => {
    const drive = window.setInterval(() => {
      if (
        !controlled.current ||
        !truckOnRoad(truckRef.current, distanceRef.current)
      ) {
        return;
      }
      const next = Math.min(100, distanceRef.current + 1);
      distanceRef.current = next;
      setDistance(next);
      let nextDuck = {
        ...duckRef.current,
        depth: duckRef.current.depth + 0.045,
      };
      const duckX =
        roadCenter(next + (1 - nextDuck.depth) * 28) + nextDuck.offset;
      if (nextDuck.depth >= 0.9) {
        if (duckHit(truckRef.current, { x: duckX, depth: nextDuck.depth })) {
          ducksHitRef.current += 1;
          setDucksHit(ducksHitRef.current);
        }
        nextDuck = { offset: (Math.random() - 0.5) * 0.1, depth: 0 };
      }
      duckRef.current = nextDuck;
      setDuck(nextDuck);
      onProgress(next);
      if (next === 100 && !finished.current) {
        finished.current = true;
        onComplete();
      }
    }, 150);
    return () => clearInterval(drive);
  }, [onComplete, onProgress]);

  const road = Array.from({ length: 20 }, (_, index) => {
    const depth = index / 19;
    const center =
      roadCenter(distance + (1 - depth) * 28) -
      (truckX - 0.5) * depth * 0.85;
    const halfWidth = 0.035 + Math.pow(depth, 1.35) * 0.47;
    return {
      center,
      left: center - halfWidth,
      right: center + halfWidth,
      y: 21 + depth * 79,
    };
  });
  const points = (side: "left" | "center" | "right", reverse = false) =>
    (reverse ? [...road].reverse() : road)
      .map((point) => `${point[side] * 100},${point.y}`)
      .join(" ");
  const roadPolygon = `${points("left")} ${points("right", true)}`;
  const direction = roadCenter(distance) - truckX;
  const duckX =
    roadCenter(distance + (1 - duck.depth) * 28) +
    duck.offset -
    (truckX - 0.5) * duck.depth * 0.85;
  const scenery = Array.from({ length: 8 }, (_, index) => {
    const depth = (index * 0.17 + distance * 0.025) % 1;
    const center =
      roadCenter(distance + (1 - depth) * 28) -
      (truckX - 0.5) * depth * 0.85;
    const edge = 0.05 + Math.pow(depth, 1.35) * 0.52;
    return {
      emoji: ["🌲", "🌳", "🏠", "🌲"][index % 4],
      x: center + (index % 2 ? edge : -edge),
      y: 20 + depth * 76,
      scale: 0.35 + depth * 1.35,
    };
  });

  return (
    <section className="routine-board truck-board">
      <p className="scene-instruction">
        POV driving: follow the winding road and line up with the rubber ducks.
      </p>
      <div className="pov-horizon" aria-hidden="true" />
      {scenery.map((item, index) => (
        <span
          className="roadside-scenery"
          key={index}
          style={{
            left: `${item.x * 100}%`,
            top: `${item.y}%`,
            scale: `${item.scale}`,
          }}
        >
          {item.emoji}
        </span>
      ))}
      <svg
        className="pov-road"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-label="Winding road from the truck cab"
      >
        <polygon points={roadPolygon} className="road-surface" />
        <polyline points={points("left")} className="road-edge" />
        <polyline points={points("right")} className="road-edge" />
        <polyline
          points={points("center")}
          className="road-center-line"
          style={{ strokeDashoffset: -distance * 2 }}
        />
      </svg>
      <span
        className="road-duck"
        aria-label="Rubber duck target"
        style={{
          left: `${duckX * 100}%`,
          top: `${21 + duck.depth * 72}%`,
          scale: `${0.25 + duck.depth * 1.35}`,
        }}
      >
        🦆
      </span>
      <div className={`steering-cue ${Math.abs(direction) < 0.08 ? "good" : ""}`}>
        {Math.abs(direction) < 0.08
          ? "On the road!"
          : direction < 0
            ? "Steer left"
            : "Steer right"}
      </div>
      <div className="truck-dashboard" aria-hidden="true">
        <span>{Math.round(distance)} km</span>
        <strong key={ducksHit}>🦆 {ducksHit} hit</strong>
        <i />
      </div>
      <div
        className="steering-wheel pov-wheel"
        aria-label="Steering wheel"
        style={{ rotate: `${wheel * 38}deg` }}
      >
        ◉
      </div>
    </section>
  );
}

export default function RoutineBoard(props: RoutineProps) {
  if (["hair", "teeth", "hands"].includes(props.activityId)) {
    return <BodyRoutine {...props} />;
  }
  if (props.activityId in CARRY_GAMES) {
    return <CarryRoutine {...props} />;
  }
  if (props.activityId === "cooking") {
    return <CookingRoutine {...props} />;
  }
  if (props.activityId === "garden") {
    return <GardenRoutine {...props} />;
  }
  if (props.activityId === "windows") {
    return <WindowRoutine {...props} />;
  }
  if (props.activityId === "moles") {
    return <MoleRoutine {...props} />;
  }
  if (props.activityId === "dressing") {
    return <DressRoutine {...props} />;
  }
  if (props.activityId === "football") {
    return <FootballRoutine {...props} />;
  }
  if (props.activityId === "truck") {
    return <TruckRoutine {...props} />;
  }
  return null;
}

"use client";

import {
  type CSSProperties,
  type PointerEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  ACTIVITIES,
  advanceBubble,
  bubbleExpired,
  makeBubble,
  movingPoints,
  parsePlayMode,
  playPop,
  popTouchedBubbles,
  posePlayers,
  type Activity,
  type Bubble,
  type PlayMode,
  type PlayerPose,
  type PosePoint,
} from "./game";
import RoutineBoard from "./RoutineBoard";

type GameStatus = "menu" | "ready" | "loading" | "playing" | "finished";
type PoseEngine = {
  close(): void;
  detectForVideo(
    video: HTMLVideoElement,
    timestamp: number,
  ): {
    landmarks: Array<
      Array<{ x: number; y: number; visibility?: number; presence?: number }>
    >;
  };
};

const BUBBLE_COUNT = 8;
const PLAY_MODE_KEY = "kids-games-play-mode";

export default function Home() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<AudioContext | null>(null);
  const previousScoreRef = useRef(0);
  const streamRef = useRef<MediaStream | null>(null);
  const poseRef = useRef<PoseEngine | null>(null);
  const frameRef = useRef(0);
  const trackingRef = useRef(false);
  const previousHandsRef = useRef<PosePoint[]>([]);
  const nextId = useRef(BUBBLE_COUNT + 1);
  const [status, setStatus] = useState<GameStatus>("menu");
  const [activity, setActivity] = useState<Activity>(ACTIVITIES[0]);
  const [mode, setMode] = useState<PlayMode>("pointer");
  const [preferredMode, setPreferredMode] = useState<PlayMode | null>(() => {
    try {
      return parsePlayMode(localStorage.getItem(PLAY_MODE_KEY));
    } catch {
      return null;
    }
  });
  const [autoStartMode, setAutoStartMode] = useState<PlayMode | null>(null);
  const [roundId, setRoundId] = useState(0);
  const [score, setScore] = useState(0);
  const [seconds, setSeconds] = useState(ACTIVITIES[0].seconds);
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const [hands, setHands] = useState<PosePoint[]>([]);
  const [players, setPlayers] = useState<PlayerPose[]>([]);
  const [message, setMessage] = useState(
    "Your camera stays on this device. Nothing is uploaded.",
  );

  const stopCamera = useCallback(() => {
    trackingRef.current = false;
    cancelAnimationFrame(frameRef.current);
    poseRef.current?.close();
    poseRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, []);

  const unlockAudio = useCallback(() => {
    if (!audioRef.current || audioRef.current.state === "closed") {
      audioRef.current = new AudioContext();
    }
    void audioRef.current.resume();
  }, []);

  const rememberMode = useCallback((playMode: PlayMode) => {
    setPreferredMode(playMode);
    try {
      localStorage.setItem(PLAY_MODE_KEY, playMode);
    } catch {
      // Storage can be unavailable in private browsing; the session still works.
    }
  }, []);

  const showMenu = useCallback(() => {
    stopCamera();
    setHands([]);
    setPlayers([]);
    setStatus("menu");
  }, [stopCamera]);

  const startRound = useCallback((playMode: PlayMode) => {
    nextId.current = BUBBLE_COUNT + 1;
    previousHandsRef.current = [];
    previousScoreRef.current = 0;
    setMode(playMode);
    setRoundId((value) => value + 1);
    setScore(0);
    setSeconds(activity.seconds);
    setHands([]);
    setPlayers([]);
    setBubbles(
      activity.id === "bubbles"
        ? Array.from({ length: BUBBLE_COUNT }, (_, index) =>
            makeBubble(index + 1, true),
          )
        : [],
    );
    setStatus("playing");
  }, [activity]);

  const touch = useCallback((points: PosePoint[]) => {
    if (!points.length) return;
    setBubbles((current) => {
      const { remaining, popped } = popTouchedBubbles(current, points);
      if (!popped.length) return remaining;

      setScore((value) => value + popped.length);
      return [
        ...remaining,
        ...popped.map(() => makeBubble(nextId.current++)),
      ];
    });
  }, []);

  const popBubble = useCallback((id: number) => {
    setBubbles((current) => {
      const target = current.find((bubble) => bubble.id === id);
      if (!target) return current;
      setScore((value) => value + 1);
      return [
        ...current.filter((bubble) => bubble.id !== id),
        makeBubble(nextId.current++),
      ];
    });
  }, []);

  const startPointerGame = useCallback(() => {
    unlockAudio();
    rememberMode("pointer");
    stopCamera();
    setMessage(`${activity.hint} Mouse and touch work too.`);
    startRound("pointer");
  }, [activity.hint, rememberMode, startRound, stopCamera, unlockAudio]);

  const startCameraGame = useCallback(async () => {
    unlockAudio();
    if (!navigator.mediaDevices?.getUserMedia) {
      setMessage("This browser cannot access a camera. Use pointer mode.");
      return;
    }

    setStatus("loading");
    setMessage("Starting the camera and CPU pose tracker…");

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: "user", width: 640, height: 480 },
      });
      streamRef.current = stream;

      const video = videoRef.current;
      if (!video) throw new Error("Camera preview is unavailable");
      video.srcObject = stream;
      await video.play();

      const { FilesetResolver, PoseLandmarker } = await import(
        "@mediapipe/tasks-vision"
      );
      const assetUrl = (path: string) =>
        new URL(`${import.meta.env.BASE_URL}${path}`, window.location.href).href;
      const vision = await FilesetResolver.forVisionTasks(assetUrl("wasm"));
      poseRef.current = (await PoseLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: assetUrl("pose_landmarker_lite.task"),
          delegate: "CPU",
        },
        runningMode: "VIDEO",
        numPoses: 2,
        minPoseDetectionConfidence: 0.5,
        minPosePresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      })) as PoseEngine;

      setMessage(`CPU pose is on • ${activity.hint}`);
      rememberMode("camera");
      startRound("camera");
      trackingRef.current = true;
      let lastDetection = 0;

      const trackPose = () => {
        if (!trackingRef.current || !poseRef.current) return;
        const now = performance.now();

        if (video.readyState >= 2 && now - lastDetection >= 70) {
          lastDetection = now;
          const detectedPlayers = posePlayers(
            poseRef.current.detectForVideo(video, now).landmarks,
          );
          const points = detectedPlayers.flatMap((player) => player.hands);
          const activePoints = movingPoints(previousHandsRef.current, points);
          previousHandsRef.current = points;
          setPlayers(detectedPlayers);
          setHands(points);
          if (activity.id === "bubbles") touch(activePoints);
        }

        frameRef.current = requestAnimationFrame(trackPose);
      };

      frameRef.current = requestAnimationFrame(trackPose);
    } catch {
      stopCamera();
      setStatus("ready");
      setMessage(
        "Camera or pose tracking could not start. You can still play below.",
      );
    }
  }, [
    activity.id,
    activity.hint,
    rememberMode,
    startRound,
    stopCamera,
    touch,
    unlockAudio,
  ]);

  useEffect(() => {
    if (status !== "ready" || !autoStartMode) return;
    const selectedMode = autoStartMode;
    setAutoStartMode(null);
    if (selectedMode === "camera") {
      void startCameraGame();
    } else {
      startPointerGame();
    }
  }, [autoStartMode, startCameraGame, startPointerGame, status]);

  useEffect(() => {
    const soundStep =
      activity.goal === 100 ? Math.floor(score / 10) : Math.floor(score);
    if (soundStep > previousScoreRef.current && audioRef.current) {
      playPop(audioRef.current);
    }
    previousScoreRef.current = soundStep;
  }, [activity.id, score]);

  useEffect(() => {
    if (status === "playing" && score >= activity.goal) {
      setStatus("finished");
      stopCamera();
    }
  }, [activity.goal, score, status, stopCamera]);

  useEffect(() => {
    if (status !== "playing") return;

    const motion = window.setInterval(() => {
      setBubbles((current) =>
        current.map((bubble) =>
          bubbleExpired(bubble)
            ? makeBubble(nextId.current++)
            : advanceBubble(bubble),
        ),
      );
    }, 50);

    const timer = window.setInterval(() => {
      setSeconds((current) => {
        if (current > 1) return current - 1;
        setStatus("finished");
        stopCamera();
        return 0;
      });
    }, 1000);

    return () => {
      clearInterval(motion);
      clearInterval(timer);
    };
  }, [status, stopCamera]);

  useEffect(
    () => () => {
      stopCamera();
      if (audioRef.current?.state !== "closed") {
        void audioRef.current?.close();
      }
    },
    [stopCamera],
  );

  function handlePointerMove(event: PointerEvent<HTMLElement>) {
    if (status !== "playing" || mode !== "pointer") return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const point = {
      x: (event.clientX - bounds.left) / bounds.width,
      y: (event.clientY - bounds.top) / bounds.height,
      confidence: 1,
    };
    setHands([point]);
    setPlayers([]);
    if (activity.id === "bubbles") touch([point]);
  }

  const updateRoutineProgress = useCallback(
    (value: number) => setScore(Math.min(activity.goal, value)),
    [activity.goal],
  );

  const finishRoutine = useCallback(() => {
    setScore(activity.goal);
    setStatus("finished");
    stopCamera();
  }, [activity.goal, stopCamera]);

  const playAgain = mode === "camera" ? startCameraGame : startPointerGame;

  return (
    <main
      className={`game ${status === "menu" ? "menu-open" : ""}`}
      onPointerMove={handlePointerMove}
      onPointerDown={handlePointerMove}
      style={{ "--accent": activity.hue } as CSSProperties}
    >
      <video
        ref={videoRef}
        className={`camera ${mode === "camera" && status === "playing" ? "camera-on" : ""}`}
        muted
        playsInline
        aria-label="Mirrored webcam preview"
      />
      <div className="sky" aria-hidden="true" />

      {status === "playing" && (
        <>
          <header className="scoreboard">
            <div className="brand">
              <span className="brand-icon" aria-hidden="true">
                {activity.icon}
              </span>
              {activity.title}
            </div>
            <button className="menu-button" onClick={showMenu}>
              Menu
            </button>
            <div className="stats" aria-live="polite">
              <span>
                <small>Done</small>
                <strong data-testid="score">
                  {activity.goal === 100
                    ? `${Math.round(score)}%`
                    : `${Math.min(Math.round(score), activity.goal)}/${activity.goal}`}
                </strong>
              </span>
              <span>
                <small>Time</small>
                <strong>{seconds}</strong>
              </span>
            </div>
          </header>
          <div
            className="task-progress"
            aria-label={`${Math.min(score, activity.goal)} of ${activity.goal} complete`}
          >
            <span
              style={{
                width: `${Math.min(100, (score / activity.goal) * 100)}%`,
              }}
            />
          </div>

          {activity.id === "bubbles" ? (
            <section
              className="playfield"
              aria-label={`${activity.title} play area`}
            >
              {bubbles.map((bubble) => (
                <button
                  className="bubble"
                  data-testid="bubble"
                  key={bubble.id}
                  aria-label={`Pop bubble ${bubble.id}`}
                  onPointerDown={(event) => {
                    if (mode === "pointer" && event.pointerType !== "mouse") {
                      popBubble(bubble.id);
                    }
                  }}
                  onClick={(event) => {
                    if (mode === "camera" || event.detail === 0) {
                      popBubble(bubble.id);
                    }
                  }}
                  style={
                    {
                      left: `${bubble.x * 100}%`,
                      top: `${bubble.y * 100}%`,
                      width: `${bubble.radius * 200}vmin`,
                      height: `${bubble.radius * 200}vmin`,
                      "--hue": bubble.hue,
                    } as CSSProperties
                  }
                >
                  <span className="bubble-shine" aria-hidden="true" />
                </button>
              ))}
            </section>
          ) : (
            <RoutineBoard
              activityId={activity.id}
              hands={hands}
              key={`${activity.id}-${roundId}`}
              onComplete={finishRoutine}
              onProgress={updateRoutineProgress}
              players={players}
              pointerMode={mode === "pointer"}
            />
          )}
          <div className="hand-layer" aria-hidden="true">
            {hands.map((hand, index) => (
              <span
                className="hand"
                key={index}
                style={{
                  left: `${hand.x * 100}%`,
                  top: `${hand.y * 100}%`,
                  opacity: hand.confidence,
                }}
              />
            ))}
          </div>

          <p className="game-hint">{message}</p>
        </>
      )}

      {status === "menu" && (
        <section className="activity-menu" aria-labelledby="menu-title">
          <p className="eyebrow">Move and play together</p>
          <h1 id="menu-title">Choose a game</h1>
          <p className="menu-lead">
            One or two players can use the camera, mouse or touchscreen.
            {preferredMode &&
              ` ${preferredMode === "camera" ? "Camera" : "Pointer"} mode is remembered.`}
          </p>
          <div className="activity-grid">
            {ACTIVITIES.map((choice) => (
              <button
                className="activity-card"
                key={choice.id}
                onClick={() => {
                  setActivity(choice);
                  setMessage(
                    "Your camera stays on this device. Nothing is uploaded.",
                  );
                  setStatus("ready");
                  if (preferredMode) {
                    unlockAudio();
                    setAutoStartMode(preferredMode);
                  }
                }}
                style={{ "--card-hue": choice.hue } as CSSProperties}
              >
                <span aria-hidden="true">{choice.icon}</span>
                <strong>{choice.title}</strong>
                <small>{choice.eyebrow}</small>
              </button>
            ))}
          </div>
        </section>
      )}

      {(status === "ready" || status === "loading") && (
        <section className="welcome" aria-labelledby="game-title">
          <div className="welcome-bubbles" aria-hidden="true">
            <i />
            <i />
            <i />
          </div>
          <p className="eyebrow">{activity.eyebrow}</p>
          <div className="welcome-icon" aria-hidden="true">
            {activity.icon}
          </div>
          <h1 id="game-title">{activity.title}</h1>
          <p className="lead">
            {activity.players === 1 ? "One player" : "One or two players"}:{" "}
            {activity.instructions}{" "}
            {activity.goal === 100
              ? "Complete all the steps"
              : `Finish ${activity.goal}`}{" "}
            before the {activity.seconds}-second timer ends.
          </p>
          <button
            className="primary"
            onClick={startCameraGame}
            disabled={status === "loading"}
          >
            {status === "loading" ? "Getting ready…" : "Start camera"}
          </button>
          <button
            className="secondary"
            onClick={startPointerGame}
            disabled={status === "loading"}
          >
            Play without camera
          </button>
          <button className="text-button" onClick={showMenu}>
            Back to games
          </button>
          <p className="privacy">{message}</p>
        </section>
      )}

      {status === "finished" && (
        <section className="welcome results" aria-labelledby="result-title">
          <p className="eyebrow">
            {score >= activity.goal ? "All done!" : "Time’s up!"}
          </p>
          <h1 id="result-title">
            {activity.goal === 100 ? `${Math.round(score)}%` : Math.round(score)}
          </h1>
          <p className="result-label">{activity.result}</p>
          <p className="lead">
            {score >= activity.goal
              ? "Superstar teamwork!"
              : "Great moving—have another go!"}
          </p>
          <button className="primary" onClick={playAgain}>
            Play again
          </button>
          <button className="secondary" onClick={showMenu}>
            Main menu
          </button>
        </section>
      )}
    </main>
  );
}

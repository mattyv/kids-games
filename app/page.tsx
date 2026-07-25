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
  playPop,
  poseWrists,
  popTouchedBubbles,
  type Bubble,
  type PosePoint,
} from "./game";

type GameStatus = "ready" | "loading" | "playing" | "finished";
type PlayMode = "camera" | "pointer";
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

const ROUND_SECONDS = 45;
const BUBBLE_COUNT = 8;

function makeBubble(id: number, starting = false): Bubble {
  return {
    id,
    x: 0.1 + Math.random() * 0.8,
    y: starting ? 0.18 + Math.random() * 0.7 : 1.08 + Math.random() * 0.16,
    radius: 0.055 + Math.random() * 0.025,
    speed: 0.045 + Math.random() * 0.035,
    hue: Math.round(Math.random() * 300),
  };
}

export default function Home() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<AudioContext | null>(null);
  const previousScoreRef = useRef(0);
  const streamRef = useRef<MediaStream | null>(null);
  const poseRef = useRef<PoseEngine | null>(null);
  const frameRef = useRef(0);
  const trackingRef = useRef(false);
  const nextId = useRef(BUBBLE_COUNT + 1);
  const [status, setStatus] = useState<GameStatus>("ready");
  const [mode, setMode] = useState<PlayMode>("pointer");
  const [score, setScore] = useState(0);
  const [seconds, setSeconds] = useState(ROUND_SECONDS);
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const [hands, setHands] = useState<PosePoint[]>([]);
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
    audioRef.current ??= new AudioContext();
    void audioRef.current.resume();
  }, []);

  const startRound = useCallback((playMode: PlayMode) => {
    nextId.current = BUBBLE_COUNT + 1;
    setMode(playMode);
    setScore(0);
    setSeconds(ROUND_SECONDS);
    setHands([]);
    setBubbles(
      Array.from({ length: BUBBLE_COUNT }, (_, index) =>
        makeBubble(index + 1, true),
      ),
    );
    setStatus("playing");
  }, []);

  const touch = useCallback((points: PosePoint[]) => {
    setBubbles((current) => {
      const { remaining, popped } = popTouchedBubbles(current, points);
      if (!popped.length) return current;

      setScore((value) => value + popped.length);
      return [
        ...remaining,
        ...popped.map(() => makeBubble(nextId.current++)),
      ];
    });
  }, []);

  const popBubble = useCallback((id: number) => {
    setBubbles((current) => {
      const popped = current.find((bubble) => bubble.id === id);
      if (!popped) return current;
      setScore((value) => value + 1);
      return [
        ...current.filter((bubble) => bubble.id !== id),
        makeBubble(nextId.current++),
      ];
    });
  }, []);

  const startPointerGame = useCallback(() => {
    unlockAudio();
    stopCamera();
    setMessage("Move the mouse, use touch, or click a bubble.");
    startRound("pointer");
  }, [startRound, stopCamera, unlockAudio]);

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

      setMessage("CPU pose is on • reach out with either hand");
      startRound("camera");
      trackingRef.current = true;
      let lastDetection = 0;

      const trackPose = () => {
        if (!trackingRef.current || !poseRef.current) return;
        const now = performance.now();

        if (video.readyState >= 2 && now - lastDetection >= 70) {
          lastDetection = now;
          const points = poseWrists(
            poseRef.current.detectForVideo(video, now).landmarks,
          );
          setHands(points);
          touch(points);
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
  }, [startRound, stopCamera, touch, unlockAudio]);

  useEffect(() => {
    if (score > previousScoreRef.current && audioRef.current) {
      playPop(audioRef.current);
    }
    previousScoreRef.current = score;
  }, [score]);

  useEffect(() => {
    if (status !== "playing") return;

    const motion = window.setInterval(() => {
      setBubbles((current) =>
        current.map((bubble) =>
          bubble.y < -bubble.radius
            ? makeBubble(nextId.current++)
            : { ...bubble, y: bubble.y - bubble.speed * 0.05 },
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
      void audioRef.current?.close();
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
    touch([point]);
  }

  const playAgain = mode === "camera" ? startCameraGame : startPointerGame;

  return (
    <main className="game" onPointerMove={handlePointerMove}>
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
              <span className="brand-bubble" aria-hidden="true" />
              Bubble Pop!
            </div>
            <div className="stats" aria-live="polite">
              <span>
                <small>Score</small>
                <strong data-testid="score">{score}</strong>
              </span>
              <span>
                <small>Time</small>
                <strong>{seconds}</strong>
              </span>
            </div>
          </header>

          <section className="playfield" aria-label="Bubble popping play area">
            {bubbles.map((bubble) => (
              <button
                className="bubble"
                data-testid="bubble"
                key={bubble.id}
                aria-label={`Pop bubble ${bubble.id}`}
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
                <span aria-hidden="true" />
              </button>
            ))}

            {hands.map((hand, index) => (
              <span
                className="hand"
                key={index}
                aria-hidden="true"
                style={{
                  left: `${hand.x * 100}%`,
                  top: `${hand.y * 100}%`,
                  opacity: hand.confidence,
                }}
              />
            ))}
          </section>

          <p className="game-hint">{message}</p>
        </>
      )}

      {(status === "ready" || status === "loading") && (
        <section className="welcome" aria-labelledby="game-title">
          <div className="welcome-bubbles" aria-hidden="true">
            <i />
            <i />
            <i />
          </div>
          <p className="eyebrow">Move • reach • pop!</p>
          <h1 id="game-title">Bubble Pop!</h1>
          <p className="lead">
            One or two players: pop bubbles with your hands before the
            45-second timer runs out.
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
          <p className="privacy">{message}</p>
        </section>
      )}

      {status === "finished" && (
        <section className="welcome results" aria-labelledby="result-title">
          <p className="eyebrow">Time&apos;s up!</p>
          <h1 id="result-title">{score} bubbles!</h1>
          <p className="lead">
            {score >= 20 ? "Bubble superstar!" : "Great moving—have another go!"}
          </p>
          <button className="primary" onClick={playAgain}>
            Play again
          </button>
          <button className="secondary" onClick={() => setStatus("ready")}>
            Main menu
          </button>
        </section>
      )}
    </main>
  );
}

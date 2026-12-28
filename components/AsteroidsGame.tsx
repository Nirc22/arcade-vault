"use client";

import { useEffect, useEffectEvent, useRef } from "react";
import { createPortal } from "react-dom";
import type { Phase } from "@/components/GamePlayer";
import TouchControls from "@/components/TouchControls";
import {
  createAsteroidsEngine,
  type Action,
  type AsteroidsEngine,
  type Stats,
} from "@/lib/asteroids/engine";

const KEY_ACTIONS: Record<string, Action> = {
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "thrust",
  Space: "fire",
};

const PAUSE_KEYS = ["KeyP", "Escape"];

// Las teclas que nacen en un control (botón, enlace, campo) son suyas.
const fromControl = (target: EventTarget | null) =>
  target instanceof Element &&
  target.closest("a, button, input, select, textarea") !== null;

type Props = {
  phase: Phase;
  touchSlot: HTMLElement | null; // dónde van los botones táctiles
  onStats: (stats: Stats) => void;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onGameOver: () => void;
};

export default function AsteroidsGame({
  phase,
  touchSlot,
  onStats,
  onStart,
  onPause,
  onResume,
  onGameOver,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<AsteroidsEngine | null>(null);
  // Con partida empezada, volver a "playing" la reanuda; si no, empieza otra.
  const startedRef = useRef(false);

  const notifyStats = useEffectEvent(onStats);
  const notifyGameOver = useEffectEvent(onGameOver);

  const handleKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (phase === "over" || fromControl(event.target)) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    if (PAUSE_KEYS.includes(event.code)) {
      if (phase === "ready" || event.repeat) return;
      event.preventDefault();
      if (phase === "playing") onPause();
      else onResume();
      return;
    }

    const action = KEY_ACTIONS[event.code];
    if (!action) return;

    if (phase === "ready") {
      if (action !== "fire") return;
      event.preventDefault();
      if (!event.repeat) onStart();
      return;
    }

    event.preventDefault(); // las flechas y Espacio no desplazan la página
    // Un disparo por pulsación: la repetición del teclado no cuenta.
    if (action === "fire" && event.repeat) return;
    engineRef.current?.press(action); // en pausa el motor la ignora
  });

  // Nadie pierde vidas sin estar mirando.
  const pauseIfPlaying = useEffectEvent(() => {
    if (phase === "playing") onPause();
  });

  // El motor vive lo que dura el efecto: Next.js lo limpia al ocultar la página.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = createAsteroidsEngine(canvas, {
      onStats: (stats) => notifyStats(stats),
      onGameOver: () => notifyGameOver(),
    });
    engineRef.current = engine;
    startedRef.current = false;

    const onKeyDown = (event: KeyboardEvent) => handleKeyDown(event);
    const onKeyUp = (event: KeyboardEvent) => {
      const action = KEY_ACTIONS[event.code];
      if (action) engine.release(action);
    };
    const onBlur = () => pauseIfPlaying();
    const onVisibilityChange = () => {
      if (document.hidden) pauseIfPlaying();
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  // La fase de React manda sobre el motor.
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;

    if (phase === "playing") {
      if (startedRef.current) {
        engine.resume();
      } else {
        startedRef.current = true;
        engine.start();
      }
    } else {
      engine.pause();
      if (phase === "over") startedRef.current = false;
    }

    // El foco vuelve al juego para que Espacio no repita el botón recién usado.
    if (phase === "playing" || phase === "paused") {
      canvasRef.current?.focus({ preventScroll: true });
    }
  }, [phase]);

  return (
    <>
      <canvas
        ref={canvasRef}
        className="game-canvas"
        role="img"
        aria-label="Campo de juego de ASTEROIDS"
        tabIndex={-1}
      />
      {/* Fuera del CRT, para no tapar el juego. */}
      {touchSlot &&
        createPortal(
          <TouchControls
            onPress={(action) => engineRef.current?.press(action)}
            onRelease={(action) => engineRef.current?.release(action)}
          />,
          touchSlot,
        )}
    </>
  );
}

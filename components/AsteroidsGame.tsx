"use client";

import { useEffect, useEffectEvent, useRef } from "react";
import {
  createAsteroidsEngine,
  type Action,
  type Stats,
} from "@/lib/asteroids/engine";

const KEY_ACTIONS: Record<string, Action> = {
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "thrust",
  Space: "fire",
};

// Las teclas que nacen en un control (botón, enlace, campo) son suyas.
const fromControl = (target: EventTarget | null) =>
  target instanceof Element &&
  target.closest("a, button, input, select, textarea") !== null;

export default function AsteroidsGame({
  onStats,
}: {
  onStats: (stats: Stats) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const notifyStats = useEffectEvent(onStats);

  // El motor vive lo que dura el efecto: Next.js lo limpia al ocultar la página.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = createAsteroidsEngine(canvas, {
      onStats: (stats) => notifyStats(stats),
      onGameOver: () => {},
    });

    const onKeyDown = (event: KeyboardEvent) => {
      const action = KEY_ACTIONS[event.code];
      if (!action || fromControl(event.target)) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      event.preventDefault(); // las flechas y Espacio no desplazan la página
      engine.press(action);
    };
    const onKeyUp = (event: KeyboardEvent) => {
      const action = KEY_ACTIONS[event.code];
      if (action) engine.release(action);
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    engine.start();

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      engine.destroy();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="game-canvas"
      role="img"
      aria-label="Campo de juego de ASTEROIDS"
    />
  );
}

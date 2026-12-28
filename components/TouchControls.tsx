"use client";

import type { PointerEvent } from "react";
import type { Action } from "@/lib/asteroids/engine";

type Props = {
  onPress: (action: Action) => void;
  onRelease: (action: Action) => void;
};

// Flecha que apunta hacia arriba; se gira para izquierda y derecha.
const arrow = (turn: number) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 4l9 15H3z" transform={`rotate(${turn} 12 12)`} />
  </svg>
);

export default function TouchControls({ onPress, onRelease }: Props) {
  // Cada botón sigue a su propio dedo, así se pueden mantener varios a la vez.
  const bind = (action: Action) => {
    const release = (event: PointerEvent<HTMLButtonElement>) => {
      delete event.currentTarget.dataset.pressed;
      onRelease(action);
    };
    return {
      type: "button" as const,
      onPointerDown: (event: PointerEvent<HTMLButtonElement>) => {
        event.preventDefault(); // no roba el foco al juego
        // Con la captura, soltar fuera del botón también lo libera.
        event.currentTarget.setPointerCapture(event.pointerId);
        event.currentTarget.dataset.pressed = "true";
        onPress(action);
      },
      onPointerUp: release,
      onPointerCancel: release,
      onLostPointerCapture: release,
      // Mantener pulsado no abre el menú del navegador.
      onContextMenu: (event: { preventDefault(): void }) =>
        event.preventDefault(),
    };
  };

  return (
    <div className="touch-controls">
      <div>
        <button {...bind("left")} aria-label="Girar a la izquierda">
          {arrow(-90)}
        </button>
        <button {...bind("right")} aria-label="Girar a la derecha">
          {arrow(90)}
        </button>
      </div>
      <div>
        <button {...bind("thrust")} className="thrust" aria-label="Propulsar">
          {arrow(0)}
        </button>
        <button {...bind("fire")} className="fire">
          FUEGO
        </button>
      </div>
    </div>
  );
}

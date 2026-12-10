"use client";

import Link from "next/link";
import type { MouseEvent } from "react";
import type { Game } from "@/lib/games";

const BUTTON_CLASS: Record<Game["color"], string> = {
  cyan: "btn",
  green: "btn",
  magenta: "btn magenta",
  yellow: "btn yellow",
};

function tilt(event: MouseEvent<HTMLAnchorElement>) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const card = event.currentTarget;
  const rect = card.getBoundingClientRect();
  const px = (event.clientX - rect.left) / rect.width - 0.5;
  const py = (event.clientY - rect.top) / rect.height - 0.5;
  card.style.transform = `translateY(-6px) rotateX(${-py * 6}deg) rotateY(${px * 8}deg)`;
}

function resetTilt(event: MouseEvent<HTMLAnchorElement>) {
  event.currentTarget.style.transform = "";
}

export default function GameCard({ game }: { game: Game }) {
  return (
    // Toda la tarjeta es un único enlace; JUGAR es solo su aspecto de botón.
    // Al hacer clic se quita la inclinación: la página se conserva oculta y volvería inclinada.
    <Link
      href={`/juegos/${game.id}`}
      className="card"
      onMouseMove={tilt}
      onMouseLeave={resetTilt}
      onClick={resetTilt}
    >
      <div className="cover">
        <div className={`cover-bg ${game.cover}`} aria-hidden="true"></div>
        <div className="label">{game.cat}</div>
      </div>
      <div className="meta">
        <h2 className="title">{game.title}</h2>
        <div className="desc">{game.short}</div>
        <div className="row">
          <div className="score-badge">
            <span>MEJOR PUNTUACIÓN</span>
            <b>{game.best.toLocaleString("es-ES")}</b>
          </div>
          <span className={BUTTON_CLASS[game.color]}>JUGAR</span>
        </div>
      </div>
    </Link>
  );
}

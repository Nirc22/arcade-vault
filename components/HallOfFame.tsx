"use client";

import Link from "next/link";
import { useState } from "react";
import { GAMES } from "@/lib/games";
import { seededScores, type ScoreRow } from "@/lib/scores";
import { useUser } from "@/lib/session";

const RANK_CLASS = [" top1", " top2", " top3"];
const YOU_STYLE = { color: "var(--yellow)" };

const formatRank = (rank: number) => String(rank).padStart(2, "0");

function PodiumSlot({ row, tone }: { row: ScoreRow; tone: "gold" | "silver" | "bronze" }) {
  const champion = tone === "gold";

  return (
    <div className={`podium-slot ${tone}`}>
      {champion && (
        <div className="pixel" style={{ fontSize: 9, color: "var(--gold)", letterSpacing: "0.18em" }}>CAMPEÓN</div>
      )}
      <div className="rank-num" style={champion ? { fontSize: 36, marginTop: 4 } : undefined}>{formatRank(row.rank)}</div>
      <div className="name">{row.name}</div>
      <div className="score" style={champion ? { fontSize: 20 } : undefined}>{row.score.toLocaleString("es-ES")}</div>
      <div className="date">{row.date}</div>
    </div>
  );
}

export default function HallOfFame() {
  const user = useUser();
  const [game, setGame] = useState(GAMES[0]);
  const rows = seededScores(game.id.length * 23 + 7, 12);

  // Marca de ejemplo del usuario con sesión; no sale de las puntuaciones guardadas.
  const youRank = 8 + (game.id.length % 4);
  const youScore = rows[5].score - 2400;

  return (
    <div className="av-hall fade-in">
      <div className="hall-head">
        <h1>SALÓN DE LA FAMA</h1>
        <p className="pixel" style={{ fontSize: 10 }}>LOS NOMBRES QUE NUNCA SE BORRAN DE LA PANTALLA</p>
      </div>

      <div className="hall-tabs" role="group" aria-label="Elegir juego">
        {GAMES.map((option) => (
          <button
            key={option.id}
            type="button"
            className={game.id === option.id ? "chip active" : "chip"}
            aria-pressed={game.id === option.id}
            onClick={() => setGame(option)}
          >
            {option.title}
          </button>
        ))}
      </div>

      <div className="podium">
        <PodiumSlot row={rows[1]} tone="silver" />
        <PodiumSlot row={rows[0]} tone="gold" />
        <PodiumSlot row={rows[2]} tone="bronze" />
      </div>

      <div className="hall-table" role="table" aria-label={`Puntuaciones de ${game.title}`}>
        <div className="th" role="row">
          <div role="columnheader">RANGO</div>
          <div role="columnheader">JUGADOR</div>
          <div role="columnheader">PUNTUACIÓN</div>
          <div role="columnheader">FECHA</div>
        </div>
        {rows.map((row, i) => (
          <div
            key={row.name + i}
            role="row"
            className={`tr${RANK_CLASS[i] ?? ""}`}
            style={{ animationDelay: `${i * 50}ms` }}
          >
            <div role="cell" className="rk">#{formatRank(row.rank)}</div>
            <div role="cell" className="pl">{row.name}</div>
            <div role="cell" className="sc">{row.score.toLocaleString("es-ES")}</div>
            <div role="cell" className="dt">{row.date}</div>
          </div>
        ))}
        {user && (
          <>
            <div className="tr you-label" role="row">
              <div role="cell">▸ TU MEJOR MARCA EN {game.title}</div>
            </div>
            <div className="tr you" role="row" style={{ animationDelay: `${rows.length * 50 + 50}ms` }}>
              <div role="cell" className="rk" style={YOU_STYLE}>#{formatRank(youRank)}</div>
              <div role="cell" className="pl" style={YOU_STYLE}>{user.name}</div>
              <div role="cell" className="sc" style={{ ...YOU_STYLE, textShadow: "0 0 6px rgba(245,255,0,0.5)" }}>
                {youScore.toLocaleString("es-ES")}
              </div>
              <div role="cell" className="dt">11/05/2026</div>
            </div>
          </>
        )}
      </div>

      <div style={{ textAlign: "center", marginTop: 32 }}>
        <Link href="/biblioteca" className="btn lg">VOLVER A LA BIBLIOTECA</Link>
      </div>
    </div>
  );
}

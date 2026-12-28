"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useState } from "react";
import AsteroidsGame from "@/components/AsteroidsGame";
import GameOverModal from "@/components/GameOverModal";
import type { Game } from "@/lib/games";
import { useUser } from "@/lib/session";

const TICK_MS = 220;
const INITIAL_RUN = { score: 0, lives: 3, level: 1 };

export default function GamePlayer({ game }: { game: Game }) {
  const user = useUser();
  // ASTEROIDS es el único juego real; el resto sigue con la partida simulada.
  const isAsteroids = game.id === "asteroids";
  const [run, setRun] = useState(INITIAL_RUN);
  const [paused, setPaused] = useState(false);
  const [over, setOver] = useState(false);
  // Iniciales escritas en el modal; mientras no haya, vale el usuario con sesión.
  const [alias, setAlias] = useState<string | null>(null);
  const name = alias ?? user?.name ?? "INVITADO";

  const restart = () => {
    setRun(INITIAL_RUN);
    setPaused(false);
    setOver(false);
  };

  // Partida simulada: la puntuación sube sola ni en pausa ni terminada.
  useEffect(() => {
    if (isAsteroids || paused || over) return;
    const timer = setInterval(() => {
      const points = Math.floor(10 + Math.random() * 90);
      setRun(({ score, lives, level }) => {
        const next = score + points;
        return {
          score: next,
          lives,
          level: next % 2500 < 100 ? level + 1 : level,
        };
      });
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [isAsteroids, paused, over]);

  // Next.js conserva oculta la página al salir; sin esto se volvería a la partida anterior.
  useLayoutEffect(() => {
    return () => {
      setRun(INITIAL_RUN);
      setPaused(false);
      setOver(false);
      setAlias(null);
    };
  }, []);

  return (
    <div className="av-player fade-in">
      <div className="player-hud">
        <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
          <div className="hud-stat">
            <div className="l">Jugador</div>
            <div className="v" style={{ color: "var(--ink)" }}>
              {name}
            </div>
          </div>
          <div className="hud-stat">
            <div className="l">Puntuación</div>
            <div className="v">{run.score.toLocaleString("es-ES")}</div>
          </div>
          <div className="hud-stat lives">
            <div className="l">Vidas</div>
            <div className="v">{"♥ ".repeat(run.lives).trim() || "—"}</div>
          </div>
          <div className="hud-stat level">
            <div className="l">Nivel</div>
            <div className="v">{String(run.level).padStart(2, "0")}</div>
          </div>
        </div>
        <div className="hud-actions">
          <button
            type="button"
            className="btn yellow"
            onClick={() => setPaused((value) => !value)}
          >
            {paused ? "REANUDAR" : "PAUSA"}
          </button>
          <button
            type="button"
            className="btn magenta"
            onClick={() => setOver(true)}
          >
            FIN
          </button>
          <Link href={`/juegos/${game.id}`} className="btn ghost">
            SALIR
          </Link>
        </div>
      </div>

      <div className="crt">
        <div className="crt-screen">
          {isAsteroids ? (
            <AsteroidsGame onStats={setRun} />
          ) : (
            <div className="game-arena" aria-hidden="true">
              <div className="grid-floor"></div>
              <div className="enemy e1"></div>
              <div className="enemy e2"></div>
              <div className="enemy e3"></div>
              <div className="player-ship"></div>
            </div>
          )}
          {paused && (
            <div
              role="status"
              className="crt-content"
              style={{ background: "rgba(0,0,0,0.6)", zIndex: 5 }}
            >
              <div>
                <div className="pixel neon-yellow" style={{ fontSize: 22 }}>
                  EN PAUSA
                </div>
                <div
                  className="mono"
                  style={{
                    fontSize: 11,
                    color: "var(--ink-dim)",
                    marginTop: 10,
                    letterSpacing: "0.16em",
                  }}
                >
                  PULSA REANUDAR PARA CONTINUAR
                </div>
              </div>
            </div>
          )}
        </div>
        <div className="crt-bottom">
          <span className="led">SEÑAL OK</span>
          <span>{game.title} · CRT-83 · 60 HZ</span>
          <span>CARGA · 1MB</span>
        </div>
      </div>

      {over && (
        <GameOverModal
          gameId={game.id}
          score={run.score}
          name={name}
          onNameChange={setAlias}
          onRestart={restart}
        />
      )}
    </div>
  );
}

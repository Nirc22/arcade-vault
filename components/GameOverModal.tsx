"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { saveScore } from "@/lib/scores";

type Props = {
  gameId: string;
  score: number;
  name: string;
  onNameChange: (name: string) => void;
  onRestart: () => void;
};

export default function GameOverModal({ gameId, score, name, onNameChange, onRestart }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const restartRef = useRef<HTMLButtonElement>(null);
  const [saved, setSaved] = useState(false);

  // showModal() encierra el foco en el modal y deja inerte el resto de la página.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  // Al guardar desaparece el formulario: el foco pasa a la siguiente acción.
  useLayoutEffect(() => {
    if (saved) restartRef.current?.focus();
  }, [saved]);

  const save = (event: FormEvent) => {
    event.preventDefault();
    saveScore({ game: gameId, score, name });
    setSaved(true);
  };

  return (
    <dialog
      ref={dialogRef}
      className="modal-bd"
      aria-labelledby="game-over-title"
      // El modal solo se cierra con sus botones. Algunos navegadores lo cierran
      // igualmente al repetir Escape, así que se vuelve a abrir.
      onCancel={(event) => event.preventDefault()}
      onClose={(event) => {
        if (!event.currentTarget.open) event.currentTarget.showModal();
      }}
    >
      <div className="modal">
        <h2 id="game-over-title">FIN DEL JUEGO</h2>
        <div className="final-label">PUNTUACIÓN FINAL</div>
        <div className="final">{score.toLocaleString("es-ES")}</div>
        {saved ? (
          <div className="toast-saved" role="status">▸ PUNTUACIÓN GUARDADA_</div>
        ) : (
          <form className="input-row" onSubmit={save}>
            <input
              value={name}
              onChange={(event) => onNameChange(event.target.value.toUpperCase().slice(0, 10))}
              placeholder="TUS INICIALES"
              aria-label="Tus iniciales"
            />
            <button type="submit" className="btn yellow">GUARDAR PUNTUACIÓN</button>
          </form>
        )}
        <div className="actions">
          <button ref={restartRef} type="button" className="btn" onClick={onRestart}>
            JUGAR DE NUEVO
          </button>
          <Link href="/biblioteca" className="btn magenta">
            VOLVER AL VAULT
          </Link>
        </div>
      </div>
    </dialog>
  );
}

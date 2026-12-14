"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { sendContactMessage } from "@/app/acerca/actions";
import {
  CONTACT_LIMITS,
  type ContactErrorCode,
  type ContactState,
  type ContactValues,
} from "@/lib/contact";

const INITIAL_STATE: ContactState = { status: "idle" };
const NO_VALUES: ContactValues = { name: "", email: "", message: "" };

const ERROR_MESSAGES: Record<ContactErrorCode, string> = {
  empty: "Debes completar los datos del formulario: nombre, correo y mensaje.",
  invalid_email:
    "El correo no tiene un formato válido. Ejemplo: jugador@vault.gg",
  too_long: `Algún campo es demasiado largo. Máximo: nombre ${CONTACT_LIMITS.name}, correo ${CONTACT_LIMITS.email} y mensaje ${CONTACT_LIMITS.message} caracteres.`,
  send_failed:
    "No se pudo enviar el mensaje. Inténtalo de nuevo en unos minutos.",
};

export default function ContactForm() {
  // useActionState no se puede reiniciar: cambiar la key remonta el formulario.
  const [attempt, setAttempt] = useState(0);

  return <Form key={attempt} onReset={() => setAttempt(attempt + 1)} />;
}

function Form({ onReset }: { onReset: () => void }) {
  const [state, formAction, pending] = useActionState(
    sendContactMessage,
    INITIAL_STATE,
  );
  const formRef = useRef<HTMLFormElement>(null);
  const handledState = useRef<ContactState>(INITIAL_STATE);
  const values = state.status === "error" ? state.values : NO_VALUES;

  useEffect(() => {
    const form = formRef.current;
    // Con cacheComponents el efecto se repite al volver a la página:
    // cada respuesta se atiende una sola vez.
    if (!form || handledState.current === state) return;
    handledState.current = state;
    if (state.status !== "error") return;

    // Quitar la clase y forzar el reflujo reinicia la animación.
    form.classList.remove("shake");
    void form.offsetWidth;
    form.classList.add("shake");

    if (state.code === "empty") {
      const field = (["name", "email", "message"] as const).find(
        (name) => !state.values[name].trim(),
      );
      if (field) form.querySelector<HTMLElement>(`[name="${field}"]`)?.focus();
    }
  }, [state]);

  return (
    <form
      ref={formRef}
      className="contact-form"
      action={formAction}
      // La validación es la del servidor, con sus mensajes.
      noValidate
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget) {
          event.currentTarget.classList.remove("shake");
        }
      }}
    >
      {state.status === "sent" ? (
        <div className="terminal-success">
          <div className="term-bar">
            <span className="dot r"></span>
            <span className="dot y"></span>
            <span className="dot g"></span>
            <span className="term-title">VAULT-OS // TERMINAL</span>
          </div>
          <div className="term-body">
            <div className="line">
              <span className="prompt">vault@arcade:~$</span> ./send_message
              --to=team
            </div>
            <div className="line dim">[OK] Conectando con servidor…</div>
            <div className="line dim">[OK] Validando contenido…</div>
            <div className="line dim">[OK] Transmitiendo paquete…</div>
            <div className="line success">
              &gt; MENSAJE RECIBIDO. TE RESPONDEREMOS PRONTO. GRACIAS,{" "}
              {state.name.toUpperCase()}.<span className="caret">_</span>
            </div>
            <div style={{ marginTop: 18 }}>
              <button className="btn ghost" type="button" onClick={onReset}>
                ENVIAR OTRO MENSAJE
              </button>
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="field">
            <label htmlFor="contact-name">NOMBRE</label>
            <input
              id="contact-name"
              name="name"
              autoComplete="name"
              placeholder="px_kai"
              defaultValue={values.name}
            />
          </div>
          <div className="field">
            <label htmlFor="contact-email">CORREO ELECTRÓNICO</label>
            <input
              id="contact-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="jugador@vault.gg"
              defaultValue={values.email}
            />
          </div>
          <div className="field">
            <label htmlFor="contact-message">MENSAJE</label>
            <textarea
              id="contact-message"
              name="message"
              rows={5}
              placeholder="Cuéntanos qué tienes en mente…"
              defaultValue={values.message}
            />
          </div>

          <div className="hp-field" aria-hidden="true">
            <label htmlFor="contact-website">Sitio web</label>
            <input
              id="contact-website"
              name="website"
              tabIndex={-1}
              autoComplete="off"
            />
          </div>

          {/* Se oculta durante el envío para que cada respuesta se anuncie. */}
          {state.status === "error" && !pending && (
            <p className="form-error" role="alert">
              [ERROR] {ERROR_MESSAGES[state.code]}
            </p>
          )}

          <button
            className="btn xl press"
            type="submit"
            disabled={pending}
            style={{ width: "100%" }}
          >
            {pending ? "ENVIANDO…" : "▶ ENVIAR MENSAJE"}
          </button>
        </>
      )}
    </form>
  );
}

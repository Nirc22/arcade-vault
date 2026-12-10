"use client";

import { useRouter } from "next/navigation";
import { useLayoutEffect, useState, type FormEvent } from "react";
import { signIn, signOut } from "@/lib/session";

type Tab = "in" | "up";

const TABS: { id: Tab; label: string }[] = [
  { id: "in", label: "INICIAR SESIÓN" },
  { id: "up", label: "CREAR CUENTA" },
];

const EMPTY = { user: "", email: "", pass: "" };

export default function AuthForm() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("in");
  const [fields, setFields] = useState(EMPTY);

  const set = (field: keyof typeof EMPTY, value: string) =>
    setFields((current) => ({ ...current, [field]: value }));

  // Next.js conserva oculta la página al salir; la contraseña no debe seguir escrita.
  useLayoutEffect(() => {
    return () => {
      setTab("in");
      setFields(EMPTY);
    };
  }, []);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    signIn({ name: (fields.user || "PLAYER1").toUpperCase().slice(0, 10) });
    router.push("/biblioteca");
  };

  const playAsGuest = () => {
    signOut();
    router.push("/biblioteca");
  };

  return (
    <div className="av-auth-wrap fade-in">
      <div className="auth-card">
        <div className="auth-header">
          <div className="mark" aria-hidden="true"></div>
          <h2 className="neon-cyan">ARCADE VAULT</h2>
          <div className="mono" style={{ fontSize: 11, color: "var(--ink-faint)", letterSpacing: "0.16em", marginTop: 6 }}>
            ACCESO AL SISTEMA · v2.6
          </div>
        </div>

        <div className="auth-tabs">
          {TABS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              className={tab === id ? "on" : undefined}
              aria-pressed={tab === id}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </div>

        <form onSubmit={submit}>
          <div className="field">
            <label htmlFor="auth-user">Usuario</label>
            <input
              id="auth-user"
              autoComplete="username"
              value={fields.user}
              onChange={(event) => set("user", event.target.value)}
              placeholder="px_kai"
            />
          </div>
          {tab === "up" && (
            <div className="field slide-in">
              <label htmlFor="auth-email">Correo electrónico</label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                value={fields.email}
                onChange={(event) => set("email", event.target.value)}
                placeholder="jugador@vault.gg"
              />
            </div>
          )}
          <div className="field">
            <label htmlFor="auth-pass">Contraseña</label>
            <input
              id="auth-pass"
              type="password"
              autoComplete={tab === "in" ? "current-password" : "new-password"}
              value={fields.pass}
              onChange={(event) => set("pass", event.target.value)}
              placeholder="••••••••"
            />
          </div>

          <button className="btn lg" type="submit" style={{ width: "100%", marginTop: 8 }}>
            {tab === "in" ? "ENTRAR AL VAULT" : "CREAR Y JUGAR"}
          </button>
        </form>

        <button type="button" className="btn ghost" style={{ width: "100%", marginTop: 10 }} onClick={playAsGuest}>
          JUGAR COMO INVITADO
        </button>

        <div className="auth-divider">O CONTINÚA CON</div>
        <div className="social">
          <button className="btn ghost" type="button">◆ GOOGLE</button>
          <button className="btn ghost" type="button">▣ GITHUB</button>
        </div>

        <div style={{ marginTop: 18, textAlign: "center", fontSize: 11, color: "var(--ink-faint)", letterSpacing: "0.1em" }}>
          AL ENTRAR ACEPTAS LOS TÉRMINOS DEL SALÓN ARCADE
        </div>
      </div>
    </div>
  );
}

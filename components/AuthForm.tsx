"use client";

import { useRouter } from "next/navigation";
import { useLayoutEffect, useRef, useState, type FormEvent } from "react";
import {
  AUTH_ERROR_MESSAGES,
  PASSWORD_MIN,
  USERNAME_PATTERN,
  toAuthErrorCode,
  type AuthErrorCode,
} from "@/lib/auth";
import { signOut } from "@/lib/session";
import { createClient } from "@/lib/supabase/client";

type Tab = "in" | "up";

const TABS: { id: Tab; label: string }[] = [
  { id: "in", label: "INICIAR SESIÓN" },
  { id: "up", label: "CREAR CUENTA" },
];

const EMPTY = { user: "", email: "", pass: "" };

async function logIn(
  email: string,
  password: string,
): Promise<AuthErrorCode | null> {
  if (!email || !password) return "empty";
  const { error } = await createClient().auth.signInWithPassword({
    email,
    password,
  });
  return error ? toAuthErrorCode(error) : null;
}

async function register(
  username: string,
  email: string,
  password: string,
): Promise<AuthErrorCode | null> {
  if (!username || !email || !password) return "empty";
  if (!USERNAME_PATTERN.test(username)) return "invalid_username";
  if (password.length < PASSWORD_MIN) return "weak_password";

  const supabase = createClient();
  const taken = await supabase
    .from("profiles")
    .select("id")
    .eq("username", username)
    .maybeSingle();
  if (taken.error) return "unknown";
  if (taken.data) return "username_taken";

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { username } },
  });
  if (error) return toAuthErrorCode(error);
  // Sin sesión, el proyecto está pidiendo confirmar el correo.
  return data.session ? null : "unknown";
}

export default function AuthForm() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("in");
  const [fields, setFields] = useState(EMPTY);
  const [error, setError] = useState<AuthErrorCode | null>(null);
  const [pending, setPending] = useState(false);
  // Cambia al salir de la página: una respuesta que llegue después ya no actúa.
  const visit = useRef(0);

  const set = (field: keyof typeof EMPTY, value: string) =>
    setFields((current) => ({ ...current, [field]: value }));

  // Next.js conserva oculta la página al salir; la contraseña no debe seguir escrita.
  useLayoutEffect(() => {
    return () => {
      visit.current += 1;
      setTab("in");
      setFields(EMPTY);
      setError(null);
      setPending(false);
    };
  }, []);

  const changeTab = (next: Tab) => {
    setTab(next);
    setError(null);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const current = visit.current;
    setError(null);
    setPending(true);

    const email = fields.email.trim();
    let result: AuthErrorCode | null;
    try {
      result =
        tab === "in"
          ? await logIn(email, fields.pass)
          : await register(
              fields.user.trim().toUpperCase(),
              email,
              fields.pass,
            );
    } catch {
      result = "unknown";
    }

    if (current !== visit.current) return;
    if (result) {
      setError(result);
      setPending(false);
    } else {
      router.push("/biblioteca");
    }
  };

  const playAsGuest = async () => {
    await signOut();
    router.push("/biblioteca");
  };

  return (
    <div className="av-auth-wrap fade-in">
      <div className="auth-card">
        <div className="auth-header">
          <div className="mark" aria-hidden="true"></div>
          <h2 className="neon-cyan">ARCADE VAULT</h2>
          <div
            className="mono"
            style={{
              fontSize: 11,
              color: "var(--ink-faint)",
              letterSpacing: "0.16em",
              marginTop: 6,
            }}
          >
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
              disabled={pending}
              onClick={() => changeTab(id)}
            >
              {label}
            </button>
          ))}
        </div>

        {/* noValidate: los errores los muestra el formulario, no el navegador. */}
        <form onSubmit={submit} noValidate>
          {tab === "up" && (
            <div className="field slide-in">
              <label htmlFor="auth-user">Usuario</label>
              <input
                id="auth-user"
                autoComplete="nickname"
                value={fields.user}
                onChange={(event) => set("user", event.target.value)}
                placeholder="px_kai"
              />
            </div>
          )}
          <div className="field">
            <label htmlFor="auth-email">Correo electrónico</label>
            <input
              id="auth-email"
              type="email"
              autoComplete={tab === "in" ? "username" : "email"}
              value={fields.email}
              onChange={(event) => set("email", event.target.value)}
              placeholder="jugador@vault.gg"
            />
          </div>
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

          {error && (
            <p className="auth-error" role="alert">
              {AUTH_ERROR_MESSAGES[error]}
            </p>
          )}

          <button
            className="btn lg"
            type="submit"
            disabled={pending}
            style={{ width: "100%", marginTop: 8 }}
          >
            {pending
              ? "CONECTANDO…"
              : tab === "in"
                ? "ENTRAR AL VAULT"
                : "CREAR Y JUGAR"}
          </button>
        </form>

        <button
          type="button"
          className="btn ghost"
          style={{ width: "100%", marginTop: 10 }}
          disabled={pending}
          onClick={playAsGuest}
        >
          JUGAR COMO INVITADO
        </button>

        <div className="auth-divider">O CONTINÚA CON</div>
        <div className="social">
          <button className="btn ghost" type="button">
            ◆ GOOGLE
          </button>
          <button className="btn ghost" type="button">
            ▣ GITHUB
          </button>
        </div>

        <div
          style={{
            marginTop: 18,
            textAlign: "center",
            fontSize: 11,
            color: "var(--ink-faint)",
            letterSpacing: "0.1em",
          }}
        >
          AL ENTRAR ACEPTAS LOS TÉRMINOS DEL SALÓN ARCADE
        </div>
      </div>
    </div>
  );
}

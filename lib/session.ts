import { useSyncExternalStore } from "react";
import { createClient } from "@/lib/supabase/client";

export type User = { name: string }; // name = profiles.username

const OLD_USER_KEY = "av_user";
const listeners = new Set<() => void>();

let started = false;
// useSyncExternalStore exige la misma referencia mientras el usuario no cambie.
let currentUser: User | null = null;
// Id de la sesión vigente: descarta las lecturas de perfil que llegan tarde.
let sessionId: string | null = null;

function setUser(user: User | null): void {
  if (user === currentUser) return;
  currentUser = user;
  listeners.forEach((listener) => listener());
}

async function loadProfile(id: string): Promise<void> {
  const { data } = await createClient()
    .from("profiles")
    .select("username")
    .eq("id", id)
    .maybeSingle();
  if (id === sessionId && data) setUser({ name: data.username });
}

// Una sola suscripción para toda la app; emite la sesión inicial y también los cambios de otras pestañas.
function start(): void {
  if (started) return;
  started = true;

  try {
    localStorage.removeItem(OLD_USER_KEY);
  } catch {
    // Sin acceso a localStorage no hay nada que borrar.
  }

  createClient().auth.onAuthStateChange((_event, session) => {
    const id = session?.user.id ?? null;
    if (id !== sessionId) setUser(null);
    sessionId = id;
    // Llamar a Supabase dentro de este callback puede bloquear el cliente: se lee después.
    if (id && !currentUser) setTimeout(() => void loadProfile(id), 0);
  });
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  start();
  return () => {
    listeners.delete(listener);
  };
}

/** Usuario con sesión. Es `null` en el servidor, en la hidratación y mientras carga la sesión. */
export function useUser(): User | null {
  return useSyncExternalStore(
    subscribe,
    () => currentUser,
    () => null,
  );
}

export async function signOut(): Promise<void> {
  // "local": cierra solo este navegador y borra la sesión aunque Supabase no responda.
  await createClient().auth.signOut({ scope: "local" });
}

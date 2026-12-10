import { useSyncExternalStore } from "react";

export type User = { name: string };

const USER_KEY = "av_user";
const listeners = new Set<() => void>();

// Respaldo en memoria: solo se usa si localStorage rechaza la escritura.
let fallback: string | null | undefined;

// useSyncExternalStore exige la misma referencia mientras el valor no cambie.
let cachedRaw: string | null = null;
let cachedUser: User | null = null;

function readRaw(): string | null {
  if (fallback !== undefined) return fallback;
  try {
    return localStorage.getItem(USER_KEY);
  } catch {
    return null;
  }
}

function parseUser(raw: string | null): User | null {
  try {
    const value: unknown = JSON.parse(raw ?? "null");
    if (typeof value === "object" && value !== null && "name" in value && typeof value.name === "string") {
      return { name: value.name };
    }
  } catch {
    // JSON inválido equivale a "sin usuario".
  }
  return null;
}

function getSnapshot(): User | null {
  const raw = readRaw();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedUser = parseUser(raw);
  }
  return cachedUser;
}

function getServerSnapshot(): User | null {
  return null;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function write(raw: string | null): void {
  try {
    if (raw === null) localStorage.removeItem(USER_KEY);
    else localStorage.setItem(USER_KEY, raw);
    fallback = undefined;
  } catch {
    fallback = raw;
  }
  listeners.forEach((listener) => listener());
}

/** Usuario con sesión. Es `null` en el servidor y durante la hidratación. */
export function useUser(): User | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function signIn(user: User): void {
  write(JSON.stringify(user));
}

export function signOut(): void {
  write(null);
}

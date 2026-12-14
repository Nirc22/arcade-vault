// Tipos y validación del formulario de contacto.

export const CONTACT_LIMITS = { name: 60, email: 120, message: 2000 } as const;

export type ContactErrorCode =
  | "empty" // falta algún campo → solo `shake`, como la plantilla
  | "invalid_email" // el correo no tiene formato válido
  | "too_long" // algún campo supera CONTACT_LIMITS
  | "send_failed"; // Resend falló o faltan variables de entorno

export type ContactValues = { name: string; email: string; message: string };

export type ContactState =
  | { status: "idle" }
  | { status: "sent"; name: string }
  | { status: "error"; code: ContactErrorCode; values: ContactValues };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Espera los valores ya recortados (`trim`). `send_failed` lo decide el envío. */
export function validateContact(input: ContactValues): ContactErrorCode | null {
  const { name, email, message } = input;

  if (!name || !email || !message) return "empty";

  if (
    name.length > CONTACT_LIMITS.name ||
    email.length > CONTACT_LIMITS.email ||
    message.length > CONTACT_LIMITS.message
  ) {
    return "too_long";
  }

  if (!EMAIL_PATTERN.test(email)) return "invalid_email";

  return null;
}

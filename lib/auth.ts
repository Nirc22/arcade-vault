export const USERNAME_PATTERN = /^[A-Z0-9_]{3,10}$/; // el mismo check que public.profiles
export const PASSWORD_MIN = 6;

export type AuthErrorCode =
  | "empty" // falta algún campo
  | "invalid_username"
  | "username_taken"
  | "email_taken"
  | "invalid_email"
  | "weak_password"
  | "invalid_credentials"
  | "unknown"; // red caída u otro error

export const AUTH_ERROR_MESSAGES: Record<AuthErrorCode, string> = {
  empty: "Completa todos los campos.",
  invalid_username:
    "El usuario debe tener de 3 a 10 caracteres: letras sin tildes, números o _.",
  username_taken: "Ese usuario ya está en uso. Elige otro.",
  email_taken: "Ese correo ya está registrado. Inicia sesión.",
  invalid_email: "El correo no es válido.",
  weak_password: `La contraseña debe tener al menos ${PASSWORD_MIN} caracteres.`,
  invalid_credentials: "Correo o contraseña incorrectos.",
  unknown: "No se pudo completar la operación. Inténtalo de nuevo.",
};

// Códigos de Supabase Auth que tienen un mensaje propio; el resto es "unknown".
const SUPABASE_ERRORS = new Map<string, AuthErrorCode>([
  ["user_already_exists", "email_taken"],
  ["email_exists", "email_taken"],
  ["email_address_invalid", "invalid_email"],
  ["validation_failed", "invalid_email"],
  ["weak_password", "weak_password"],
  ["invalid_credentials", "invalid_credentials"],
]);

export function toAuthErrorCode(error: { code?: string }): AuthErrorCode {
  return SUPABASE_ERRORS.get(error.code ?? "") ?? "unknown";
}

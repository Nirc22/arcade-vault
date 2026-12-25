function required(name: string, value: string | undefined): string {
  if (!value)
    throw new Error(
      `Falta la variable de entorno ${name}. Añádela a .env.local.`,
    );
  return value;
}

// Cada variable se lee con su nombre literal: Next solo incrusta así las NEXT_PUBLIC_ en el navegador.
export function supabaseEnv(): { url: string; publishableKey: string } {
  return {
    url: required(
      "NEXT_PUBLIC_SUPABASE_URL",
      process.env.NEXT_PUBLIC_SUPABASE_URL,
    ),
    publishableKey: required(
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    ),
  };
}

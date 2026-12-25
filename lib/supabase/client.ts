import { createBrowserClient } from "@supabase/ssr";
import { supabaseEnv } from "./env";

// Cliente para componentes de cliente. En el navegador, @supabase/ssr reutiliza la misma instancia.
export function createClient() {
  const { url, publishableKey } = supabaseEnv();
  return createBrowserClient(url, publishableKey);
}

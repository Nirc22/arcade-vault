import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseEnv } from "@/lib/supabase/env";
import type { Database } from "@/lib/supabase/types";

// Refresca la sesión guardada en cookies antes de servir la página. No protege ninguna ruta.
export async function proxy(request: NextRequest) {
  const { url, publishableKey } = supabaseEnv();
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(url, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        // Las cookies nuevas van a la petición (para el servidor) y a la respuesta (para el navegador).
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value),
        );
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
        // Cabeceras anticaché: evitan que una CDN sirva la sesión de un usuario a otro.
        Object.entries(headers).forEach(([key, value]) =>
          response.headers.set(key, value),
        );
      },
    },
  });

  try {
    // No pongas código entre createServerClient y getClaims: puede cerrar sesiones al azar.
    await supabase.auth.getClaims();
  } catch {
    // Supabase caído o pausado: la petición sigue y la app funciona como invitado.
  }

  return response;
}

export const config = {
  matcher: [
    // Todo menos los archivos estáticos.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};

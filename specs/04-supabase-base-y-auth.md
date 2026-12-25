# SPEC 04 — Supabase: base y autenticación

> **Status:** Implementado
> **Depends on:** SPEC 01, SPEC 02
> **Date:** 2026-12-24
> **Objective:** Conectar la app con Supabase y sustituir la sesión simulada de `localStorage` por registro, inicio y cierre de sesión reales con correo y contraseña.

## Por qué existe esta spec

La SPEC 01 dejó una sesión simulada: cualquier nombre entra, sin contraseña, y solo existe en el navegador (`lib/session.ts`, clave `av_user`).
Sin usuarios reales no se pueden guardar puntuaciones ni construir un ranking.
El proyecto de Supabase ya existe (está configurado en `.mcp.json`), pero no tiene tablas ni migraciones, y la app no tiene instaladas sus librerías.

## Scope

**In:**

- `@supabase/supabase-js` y `@supabase/ssr`, con un cliente de navegador y un cliente de servidor.
- `proxy.ts` que refresca la sesión guardada en cookies.
- Variables de entorno `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, añadidas a `.env.template`.
- Tabla `profiles` con el nombre de usuario, sus políticas RLS y el trigger que la rellena al registrarse.
- Migración SQL versionada en `supabase/migrations/`, aplicada al proyecto remoto con el MCP de Supabase.
- Tipos de la base de datos generados en `lib/supabase/types.ts`.
- En `/auth`: crear cuenta (usuario, correo, contraseña), iniciar sesión (correo, contraseña), errores y estado de envío.
- `useUser` y el cierre de sesión basados en Supabase, sin cambiar lo que ven las pantallas que los usan.
- Confirmación de correo desactivada en el panel de Supabase.

**Out of scope (para futuras specs):**

- Guardar puntuaciones en la base de datos y ranking real (`av_scores` y `seededScores` siguen igual).
- Acceso con Google o GitHub (los botones siguen siendo decorativos) y magic link.
- Recuperación y cambio de contraseña.
- Cambio de nombre de usuario, perfil editable y avatar.
- Borrado de la cuenta.
- Rutas protegidas: ninguna pantalla exige sesión.
- Catálogo de juegos en la base de datos.
- Proveedor SMTP propio.
- Stack local de Supabase con Docker.
- Tests automatizados.

## Data model

```sql
-- supabase/migrations/<timestamp>_create_profiles.sql
create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  username   text not null unique check (username ~ '^[A-Z0-9_]{3,10}$'),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
-- Única política: select para anon y authenticated.
-- Sin políticas de insert, update ni delete.

-- public.handle_new_user(): función security definer con search_path vacío.
-- Trigger after insert en auth.users: inserta (id, username)
-- leyendo raw_user_meta_data ->> 'username'.
```

```ts
// lib/session.ts
export type User = { name: string }; // name = profiles.username
export function useUser(): User | null;
export function signOut(): Promise<void>;

// lib/auth.ts
export const USERNAME_PATTERN: RegExp; // ^[A-Z0-9_]{3,10}$
export const PASSWORD_MIN = 6;

export type AuthErrorCode =
  | "empty"               // falta algún campo
  | "invalid_username"
  | "username_taken"
  | "email_taken"
  | "invalid_email"
  | "weak_password"
  | "invalid_credentials"
  | "unknown";            // red caída u otro error
```

```bash
# .env.template (se añade; los valores reales van en .env.local)
NEXT_PUBLIC_SUPABASE_URL=XXXX
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=XXXX
```

Convenciones:

- Los clientes viven en `lib/supabase/client.ts` (navegador) y `lib/supabase/server.ts` (servidor).
- Solo se usa la publishable key. La app no usa `service_role` ni `SUPABASE_DB_PASSWORD`.
- El nombre de usuario se convierte a mayúsculas antes de validarlo y enviarlo.
- El nombre que se muestra sale de `profiles`, no de `user_metadata`, que el usuario puede modificar.
- `useUser` devuelve `null` en el servidor, en la hidratación y mientras se carga la sesión.
- `signIn` desaparece de `lib/session.ts`: `AuthForm` llama a Supabase con el cliente de navegador.
- La clave `av_user` deja de leerse y se borra si existe.

## Implementation plan

Antes de escribir código se leen las guías de `node_modules/next/dist/docs/` sobre Proxy, cookies, Cache Components y variables de entorno, y la documentación actual de Supabase sobre `@supabase/ssr` con Next.js.
Las interfaces siguen la skill `/frontend-design`, con los estilos de `/auth` ya existentes.

1. Instalar `@supabase/supabase-js` y `@supabase/ssr`, añadir las dos variables a `.env.template` y rellenarlas en `.env.local`.
2. Crear `lib/supabase/client.ts` y `lib/supabase/server.ts`. Si falta una variable, el error la nombra. La app sigue funcionando igual.
3. Crear `proxy.ts` en la raíz, que refresca la sesión con `getClaims()`, con un `matcher` que excluye los archivos estáticos.
4. Escribir la migración de `profiles`, aplicarla con el MCP, igualar el nombre del archivo a la versión registrada y generar `lib/supabase/types.ts`. Revisar los avisos de seguridad del proyecto.
5. Desactivar "Confirm email" en el panel de Supabase (paso manual).
6. Crear `lib/auth.ts` con las constantes, los códigos de error, sus mensajes en español y la traducción de los errores de Supabase.
7. Cambiar `lib/session.ts` y `components/AuthForm.tsx` a la vez:
   - `useUser` lee la sesión y el `username` de `profiles`, y se actualiza con `onAuthStateChange`.
   - "Iniciar sesión" pide correo y contraseña.
   - "Crear cuenta" pide usuario, correo y contraseña, y comprueba antes si el usuario está libre.
   - Se muestran los errores y el botón queda deshabilitado durante el envío.
   - "Jugar como invitado" cierra la sesión y lleva a `/biblioteca`.
8. Ajustar `components/Nav.tsx` al nuevo `signOut` y comprobar que `GamePlayer` y `HallOfFame` siguen funcionando con `useUser`.
9. Probar registro, cierre e inicio de sesión contra el proyecto remoto y revisar `/auth` en escritorio y a 390 px.

## Acceptance criteria

**General**

- [ ] `npm run build` y `npm run lint` terminan sin errores.
- [ ] Ninguna pantalla muestra errores de consola ni avisos de hidratación.
- [ ] Ningún archivo versionado contiene claves reales, y el código del navegador no contiene `service_role` ni la contraseña de la base de datos.

**Base de datos**

- [ ] `public.profiles` existe con RLS activado y la migración aparece en `list_migrations`.
- [ ] Con la publishable key se pueden leer perfiles, pero no insertar, modificar ni borrar.
- [ ] Los avisos de seguridad de Supabase no señalan `profiles` ni `handle_new_user`.

**Crear cuenta**

- [ ] Registrarse con datos válidos crea una fila en `auth.users` y otra en `profiles`, inicia sesión y lleva a `/biblioteca`.
- [ ] La barra muestra el nombre de usuario en mayúsculas.
- [ ] Un usuario ya usado, aunque se escriba en minúsculas, muestra un error y no crea la cuenta.
- [ ] Un correo ya registrado muestra un error.
- [ ] Un usuario de menos de 3 caracteres, de más de 10 o con símbolos distintos de `_` muestra un error.
- [ ] Una contraseña de menos de 6 caracteres muestra un error.
- [ ] Enviar con algún campo vacío muestra un error y no llama a Supabase (ya no existe `PLAYER1` por defecto).

**Sesión**

- [ ] Iniciar sesión con correo y contraseña correctos lleva a `/biblioteca`.
- [ ] Con credenciales incorrectas se muestra un error que no revela si el correo existe.
- [ ] La sesión se mantiene al recargar y al abrir otra pestaña.
- [ ] Pulsar el nombre en la barra cierra la sesión sin recargar la página.
- [ ] "Jugar como invitado" lleva a `/biblioteca` sin sesión.
- [ ] Sin sesión se puede navegar y jugar en todas las pantallas.
- [ ] El reproductor usa el nombre de usuario, o `INVITADO` sin sesión.
- [ ] "TU MEJOR MARCA" del salón aparece solo con sesión.
- [ ] Mientras se envía el formulario, el botón está deshabilitado.

## Decisions

- **Sí:** esta spec cubre la base y Auth. Las puntuaciones necesitan usuarios y van en la siguiente.
- **No:** Auth y puntuaciones juntas. La spec sería demasiado grande.
- **Sí:** `@supabase/ssr` con cookies y `proxy.ts`. El servidor podrá saber quién es el usuario cuando se guarden puntuaciones.
- **No:** solo `@supabase/supabase-js` en el navegador. Habría que migrarlo después.
- **Sí:** registro e inicio de sesión desde el cliente de navegador. `AuthForm` y `useUser` ya son de cliente y las pantallas siguen siendo estáticas con `cacheComponents`.
- **No:** Server Actions para Auth. Obligan a sincronizar la sesión del navegador sin aportar nada en esta spec.
- **Sí:** correo y contraseña. No requiere configurar proveedores externos.
- **No:** OAuth ni magic link por ahora.
- **Sí:** iniciar sesión con correo.
- **No:** iniciar sesión con nombre de usuario. Exige resolver el correo en el servidor.
- **Sí:** nombre de usuario único de 3 a 10 caracteres (`A-Z`, `0-9`, `_`), respetando el máximo de la plantilla.
- **Sí:** crear el perfil con un trigger. No puede haber usuarios sin perfil y el cliente no necesita permiso de inserción.
- **No:** confirmar el correo. El SMTP por defecto de Supabase tiene un límite de envíos muy bajo.
- **No:** rutas protegidas. El invitado sigue pudiendo hacer todo, como antes.
- **Sí:** SQL versionado y aplicado con el MCP.
- **No:** Supabase CLI local. Exige Docker.

## Risks

| Riesgo | Mitigación |
| --- | --- |
| Las migraciones se aplican directamente al proyecto remoto | Revisar el SQL antes de aplicarlo; hoy no hay datos |
| Sin confirmación de correo, cualquiera puede registrarse con un correo ajeno, y el registro revela si un correo ya existe | Aceptado para esta fase; activar la confirmación junto con un SMTP propio |
| Dos registros simultáneos con el mismo usuario pasan la comprobación previa | La restricción `unique` rechaza el segundo, que ve el error `unknown` |
| Llamar a Supabase dentro de `onAuthStateChange` puede bloquear el cliente | Leer el perfil fuera del callback |
| Supabase caído o proyecto pausado | El proxy deja pasar la petición y la app funciona como invitado; `/auth` muestra el error `unknown` |
| `cacheComponents` hace fallar el build si el servidor lee cookies sin `Suspense` | Ninguna pantalla usa el cliente de servidor en esta spec; ejecutar `npm run build` tras los pasos 3 y 7 |
| `/auth` queda oculta en memoria al navegar y conserva la contraseña | Mantener el reinicio de campos de `AuthForm`, incluidos errores y estado de envío |

## What is **not** in this spec

- Puntuaciones y ranking en la base de datos.
- Acceso con Google, GitHub o magic link.
- Recuperación de contraseña.
- Perfil editable y borrado de cuenta.
- Rutas protegidas.
- Tests automatizados.

Cada uno, si llega, irá en su propia spec.

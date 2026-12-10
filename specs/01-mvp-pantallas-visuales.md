# SPEC 01 — MVP visual de Arcade Vault

> **Status:** Implementado
> **Depends on:** Ninguna
> **Date:** 2026-12-09
> **Objective:** Implementar en Next.js todas las pantallas de `references/templates/` como interfaz navegable con datos de ejemplo, sin ningún juego real ni backend.

## Por qué existe esta spec

La app es hoy el scaffold de Create Next App.
Las plantillas de `references/templates/` ya definen el diseño, los textos y el comportamiento simulado.
Los estilos de `references/templates/styles.css` ya están portados a `app/globals.css`, y las fuentes ya se cargan en `app/layout.tsx`.

## Scope

**In:**

- Barra de navegación con panel móvil y pie de página, comunes a todas las pantallas.
- Biblioteca en `/`, con búsqueda por título, filtro por categoría, estado sin resultados y efecto de inclinación en las tarjetas.
- Detalle de juego en `/juegos/[id]`, con ficha y tabla de mejores puntuaciones.
- Reproductor en `/juegos/[id]/jugar`, con la partida simulada, la pausa y el modal de fin de juego.
- Acceso en `/auth`, con las pestañas de iniciar sesión y crear cuenta, y el modo invitado.
- Salón de la Fama en `/salon`, con pestañas por juego, podio y tabla.
- Sesión simulada y guardado de puntuaciones en `localStorage`.
- Datos de ejemplo tipados en `lib/`.

**Out of scope (para futuras specs):**

- Cualquier juego jugable.
- Backend, base de datos y autenticación real.
- Acceso real con Google o GitHub (los botones son decorativos).
- Mostrar las puntuaciones guardadas en el detalle o en el Salón de la Fama.
- Sistema de créditos (el contador `CRÉDITOS · 03` es texto fijo).
- Tests automatizados y elección de framework de tests.
- Rediseño visual respecto a las plantillas.

## Data model

Los datos salen de `references/templates/data.jsx` y se copian sin cambiar sus valores.

```ts
// lib/games.ts
export type Category = "ARCADE" | "PUZZLE" | "SHOOTER" | "VERSUS";

export type Game = {
  id: string;
  title: string;
  short: string;
  long: string;
  cat: Category;
  cover: string; // clase CSS de globals.css, p. ej. "cover-bricks"
  color: "cyan" | "magenta" | "yellow" | "green";
  best: number;
  plays: string;
};

export const GAMES: Game[]; // los 8 juegos de la plantilla
export const CATS: ("TODOS" | Category)[];

// lib/scores.ts
export type ScoreRow = { rank: number; name: string; score: number; date: string };
export function seededScores(seed: number, count?: number): ScoreRow[];
export function saveScore(entry: { game: string; score: number; name: string }): void;

// lib/session.ts
export type User = { name: string };
export function useUser(): User | null;
export function signIn(user: User): void;
export function signOut(): void;
```

Convenciones:

- La sesión vive en la clave `av_user` de `localStorage`, como `{ "name": "PX_KAI" }`.
- Las puntuaciones viven en la clave `av_scores`, como un array de `{ game, score, name, at }`.
- Todo acceso a `localStorage` va dentro de `try/catch`.
- Un valor ausente o con JSON inválido equivale a "sin usuario" o "lista vacía".
- `useUser` devuelve `null` en el servidor y en la hidratación, y lee `localStorage` después.
- `signIn` y `signOut` actualizan la barra de navegación sin recargar la página.
- Los números se formatean con `toLocaleString("es-ES")`.

## Implementation plan

Antes de escribir código se leen las guías de `node_modules/next/dist/docs/` sobre App Router, Cache Components, rutas dinámicas y `usePathname`.
Las interfaces siguen la skill `/frontend-design`, con las plantillas como diseño ya decidido.

1. Añadir `references/**` a `globalIgnores` en `eslint.config.mjs`. Hoy `eslint` falla por las plantillas.
2. Crear `lib/games.ts` y `lib/scores.ts` con los tipos, los juegos, `CATS`, `seededScores` y `saveScore`.
3. Crear `lib/session.ts` con `useUser`, `signIn` y `signOut`.
4. Crear `components/Nav.tsx` y `components/Footer.tsx`, y montarlos en `app/layout.tsx` con `<main className="av-main">`. El estado activo sale de `usePathname`, y `Nav` va dentro de `Suspense`.
5. Crear `components/GameCard.tsx` y `components/Library.tsx`, y sustituir el contenido de `app/page.tsx` por la biblioteca.
6. Crear `components/GameDetail.tsx` y `app/juegos/[id]/page.tsx`, con `generateStaticParams` sobre `GAMES` y `notFound()` para un `id` desconocido.
7. Crear `components/GamePlayer.tsx` y `app/juegos/[id]/jugar/page.tsx` con el HUD, la pantalla CRT, la puntuación simulada y la pausa.
8. Crear `components/GameOverModal.tsx` y conectarlo al botón FIN, con guardar puntuación, jugar de nuevo y volver al Vault.
9. Crear `components/AuthForm.tsx` y `app/auth/page.tsx`.
10. Crear `components/HallOfFame.tsx` y `app/salon/page.tsx`.
11. Revisar `app/globals.css` pantalla por pantalla contra las plantillas: márgenes que el reset de Tailwind elimina, enlaces con clase `btn`, foco visible y `prefers-reduced-motion`.
12. Borrar los SVG de `public/` que ya no se usen.

## Acceptance criteria

**General**

- [ ] `npm run build` y `npm run lint` terminan sin errores.
- [ ] Ninguna pantalla muestra errores de consola ni avisos de hidratación.
- [ ] Las cinco pantallas coinciden en distribución, colores, tipografías y textos con `references/templates/Arcade Vault.html` en escritorio y a 390 px de ancho.
- [ ] Ninguna pantalla tiene scroll horizontal a 390 px.
- [ ] Todos los controles se alcanzan con Tab, muestran foco visible y se activan con el teclado.
- [ ] Con `prefers-reduced-motion: reduce` no hay animaciones continuas ni efecto de inclinación.

**Navegación**

- [ ] El botón atrás del navegador vuelve a la pantalla anterior.
- [ ] El enlace "Biblioteca" aparece activo en `/`, en el detalle y en el reproductor.
- [ ] Por debajo de 840 px el botón `≡` abre el panel, y se cierra al elegir un enlace o pulsar fuera.

**Biblioteca**

- [ ] Se muestran 8 tarjetas.
- [ ] Buscar `ca` muestra solo "CAÍDA" y "ROCAS".
- [ ] El filtro `SHOOTER` muestra solo "INVASORES" y "ROCAS".
- [ ] Una búsqueda sin coincidencias muestra "NO HAY RESULTADOS".
- [ ] Pulsar una tarjeta o su botón JUGAR abre `/juegos/[id]`.

**Detalle**

- [ ] `/juegos/caida` muestra la ficha de CAÍDA y 10 puntuaciones.
- [ ] `/juegos/no-existe` muestra la página 404.
- [ ] "JUGAR AHORA" abre el reproductor y "VOLVER AL VAULT" abre `/`.

**Reproductor**

- [ ] La puntuación sube sola al entrar.
- [ ] PAUSA detiene la puntuación y muestra "EN PAUSA", y REANUDAR la continúa.
- [ ] FIN detiene la puntuación y abre el modal con la puntuación final.
- [ ] "GUARDAR PUNTUACIÓN" añade una entrada a `av_scores` y muestra "PUNTUACIÓN GUARDADA".
- [ ] "JUGAR DE NUEVO" reinicia puntuación, vidas, nivel y estado de guardado.
- [ ] SALIR vuelve al detalle del juego.
- [ ] El nombre del jugador es el del usuario con sesión, o `INVITADO` sin ella.

**Acceso**

- [ ] La pestaña "CREAR CUENTA" añade el campo de correo.
- [ ] Enviar el formulario lleva a `/` y la barra muestra el nombre en mayúsculas, con 10 caracteres como máximo.
- [ ] Enviar con el usuario vacío inicia sesión como `PLAYER1`.
- [ ] "JUGAR COMO INVITADO" lleva a `/` sin sesión.
- [ ] La sesión se mantiene al recargar, y pulsar el nombre en la barra la cierra.

**Salón de la Fama**

- [ ] Hay una pestaña por cada uno de los 8 juegos, y cambiarla actualiza podio y tabla.
- [ ] El podio muestra los 3 primeros y la tabla 12 filas.
- [ ] La fila "TU MEJOR MARCA" aparece solo con sesión iniciada.

## Decisions

- **Sí:** rutas reales de App Router. Dan URLs compartibles y botón atrás, y preparan la llegada de los juegos.
- **No:** la SPA con hash de la plantilla. Habría que rehacerla después.
- **Sí:** replicar la partida simulada. Permite ver todos los estados visuales del reproductor.
- **Sí:** sesión y puntuaciones en `localStorage`, con las mismas claves que la plantilla.
- **No:** mostrar las puntuaciones guardadas. El ranking real irá en una spec con backend.
- **Sí:** fidelidad visual con marcado accesible, usando enlaces y botones reales en lugar de elementos con `onClick`.
- **Sí:** `components/` y `lib/` en la raíz, importados con `@/`.
- **Sí:** una sola spec. El trabajo es solo visual y los estilos ya están portados.
- **No:** reescribir los estilos con utilidades de Tailwind. Se reutilizan las clases de `app/globals.css`.

## Risks

| Riesgo | Mitigación |
| --- | --- |
| `cacheComponents` hace fallar el build con `usePathname` o `params` sin `Suspense` | Envolver en `Suspense` y ejecutar `npm run build` al terminar cada pantalla |
| Leer `localStorage` en el render provoca errores de hidratación | `useUser` devuelve `null` hasta después de hidratar |
| El reset de Tailwind cambia márgenes y tamaños respecto a la plantilla | Revisión visual del paso 11 |
| `localStorage` no disponible | `try/catch`; la app funciona sin recordar la sesión ni las puntuaciones |

## What is **not** in this spec

- Juegos jugables.
- Backend, base de datos y autenticación real.
- Ranking con puntuaciones reales.
- Sistema de créditos.
- Tests automatizados.

Cada uno, si llega, irá en su propia spec.

# SPEC 02 — Home de Arcade Vault

> **Status:** Implementado
> **Depends on:** SPEC 01
> **Date:** 2026-12-10
> **Objective:** Implementar en `/` el home de `references/templates/home-about/` y mover la biblioteca a `/biblioteca`.

## Por qué existe esta spec

Hoy `/` abre directamente la biblioteca y la app no presenta el proyecto a quien entra por primera vez.
La plantilla `references/templates/home-about/home.jsx` ya define el diseño, los textos y los datos de ejemplo del home.
Sus estilos están en `references/templates/home-about/styles.css` y todavía no están en `app/globals.css`.

## Scope

**In:**

- Home en `/` con todas las secciones de `home.jsx`: hero con siluetas flotantes, "¿Por qué Arcade Vault?", juegos disponibles, cifras, actividad en vivo, precios con preguntas frecuentes y llamada final.
- Aparición de las secciones al hacer scroll.
- La biblioteca pasa de `/` a `/biblioteca`, sin cambios en su diseño ni en su comportamiento.
- Navegación actualizada: enlaces "Inicio" y "Biblioteca", y "Acerca de" visible pero inactivo.
- Actualización de los enlaces y redirecciones que hoy llevan a la biblioteca en `/`.
- Datos de ejemplo del home tipados en `lib/`.
- Estilos del home portados a `app/globals.css`.

**Out of scope (para futuras specs):**

- La pantalla "Acerca de" (`about.jsx`) y su ruta.
- Los estilos del about y del gamepad.
- Puntuaciones reales en el ticker y en el top de jugadores, incluidas las de `av_scores`.
- Botones distintos según haya sesión o no.
- Cambios de diseño en las demás pantallas y en el pie de página.
- Redirecciones desde URLs antiguas.

## Data model

Los valores salen de `home.jsx` y se copian sin cambiarlos.

```ts
// lib/home.ts
import type { Game } from "@/lib/games";

export type Feature = {
  icon: "gamepad" | "free" | "trophy" | "rocket";
  title: string;
  description: string;
  color: Game["color"];
};
export type Stat = { value: string; unit: string; caption: string };
export type RecentScore = {
  player: string;
  game: string;
  score: number;
  ago: string; // texto fijo, p. ej. "hace 2 min"
  color: Game["color"];
};
export type TopPlayer = { rank: number; player: string; score: number };
export type Faq = { question: string; answer: string };

export const FEATURES: Feature[]; // 4
export const STATS: Stat[]; // 3
export const RECENT_SCORES: RecentScore[]; // 7
export const TOP_PLAYERS: TopPlayer[]; // 5
export const PLAN_PERKS: string[]; // 6
export const FAQS: Faq[]; // 3
```

Convenciones:

- Los juegos de la sección "Juegos disponibles" son `GAMES.slice(0, 6)` de `lib/games.ts`.
- Los números se formatean con `toLocaleString("es-ES")`.
- El home no lee ni escribe en `localStorage`.

## Implementation plan

Antes de escribir código se leen las guías de `node_modules/next/dist/docs/` sobre App Router y Cache Components.
Las interfaces siguen la skill `/frontend-design`, con la plantilla como diseño ya decidido.

1. Crear `app/biblioteca/page.tsx`, que monta `components/Library.tsx`. De momento `/` y `/biblioteca` muestran lo mismo.
2. Cambiar a `/biblioteca` los destinos de la biblioteca en `components/GameDetail.tsx`, `components/GameOverModal.tsx`, `components/HallOfFame.tsx`, `components/AuthForm.tsx` y `components/Nav.tsx`. En `Nav`, "Biblioteca" queda activo en `/biblioteca` y en `/juegos/*`.
3. Crear `lib/home.ts` con los tipos y los datos.
4. Portar a `app/globals.css` los bloques de `home-about/styles.css` que usa el home (`HOME PAGE`, `ACTIVITY`, `PRICING` y `fade-in` si falta). En el bloque de movimiento reducido, dejar visibles `.reveal` y `.tick-row`.
5. Crear `components/Reveal.tsx`, un componente de cliente que añade la clase `in` con `IntersectionObserver` (umbral 0.12).
6. Crear `components/home/` con un componente por sección (`Hero`, `Features`, `GamesPreview`, `Stats`, `LiveActivity`, `Pricing`, `FinalCta`), más `FloatingSilhouettes` y `FeatureIcon`.
7. Sustituir el contenido de `app/page.tsx` por el home.
8. En `components/Nav.tsx`, añadir "Inicio" (activo solo en `/`) y "Acerca de" inactivo, en la barra y en el panel móvil. El logo sigue llevando a `/`.
9. Revisar el home contra `home-about/arcade-vault-standalone.html` en escritorio y a 390 px.

## Acceptance criteria

**General**

- [ ] `npm run build` y `npm run lint` terminan sin errores.
- [ ] Ninguna pantalla muestra errores de consola ni avisos de hidratación.
- [ ] El home coincide en distribución, colores, tipografías y textos con la plantilla, en escritorio y a 390 px de ancho.
- [ ] El home no tiene scroll horizontal a 390 px.
- [ ] Todos los controles del home se alcanzan con Tab, muestran foco visible y se activan con el teclado.
- [ ] Con `prefers-reduced-motion: reduce` no hay animaciones y todas las secciones y filas del ticker son visibles.

**Home**

- [ ] `/` muestra las 7 secciones en el orden de la plantilla.
- [ ] Cada sección posterior al hero aparece al entrar en pantalla.
- [ ] "Juegos disponibles" muestra los 6 primeros juegos, y cada tarjeta abre `/juegos/[id]`.
- [ ] "EXPLORAR JUEGOS", "VER TODOS LOS JUEGOS" e "INSERTAR MONEDA" abren `/biblioteca`.
- [ ] "CREAR CUENTA" y "EMPEZAR GRATIS" abren `/auth`, con sesión o sin ella.
- [ ] "VER SALÓN" abre `/salon`.
- [ ] El ticker muestra 7 puntuaciones y el top 5 jugadores.

**Biblioteca y navegación**

- [ ] `/biblioteca` muestra las 8 tarjetas, con búsqueda y filtros funcionando como antes.
- [ ] "VOLVER AL VAULT" (detalle y fin de juego) y "VOLVER A LA BIBLIOTECA" (salón) abren `/biblioteca`.
- [ ] Iniciar sesión, crear cuenta y "JUGAR COMO INVITADO" llevan a `/biblioteca`.
- [ ] "Inicio" aparece activo solo en `/`, y "Biblioteca" en `/biblioteca`, el detalle y el reproductor.
- [ ] El logo abre `/`.
- [ ] "Acerca de" se ve en la barra y en el panel móvil, atenuado, y no navega ni recibe foco.

## Decisions

- **Sí:** home en `/` y biblioteca en `/biblioteca`. Es la estructura de la plantilla.
- **No:** home en `/inicio`. Quien entra no lo vería primero.
- **Sí:** "Acerca de" inactivo, marcado como no disponible (`aria-disabled`) y sin `href`. La spec del about lo activará.
- **No:** omitir el enlace o crear una página provisional.
- **Sí:** datos de actividad y cifras fijos en `lib/home.ts`. No hay backend que los genere.
- **No:** mezclar las puntuaciones de `av_scores` en el ticker.
- **Sí:** el home se ve igual con o sin sesión, como en la plantilla.
- **Sí:** tras acceder se va a `/biblioteca`, como hace la plantilla.
- **Sí:** enlaces reales en lugar de elementos con `onClick`, como en la SPEC 01.
- **Sí:** el home se renderiza en el servidor, y solo `Reveal` es de cliente.
- **No:** copiar las barras `.tp-bar` del top ni los estilos `.live-led`. En la plantilla no se ven.

## Risks

| Riesgo | Mitigación |
| --- | --- |
| Las secciones con `.reveal` quedan invisibles si el observador no se ejecuta | Comprobar la carga directa y la vuelta con el botón atrás; sin `IntersectionObserver`, mostrarlas |
| `cacheComponents` conserva la página oculta al navegar y el observador no se reinicia | Crear y desconectar el observador en el efecto de `Reveal` |
| Las clases nuevas chocan con las ya existentes en `app/globals.css` | Revisar duplicados al portar y comparar las demás pantallas |

## What is **not** in this spec

- Pantalla "Acerca de".
- Actividad y ranking con datos reales.
- Backend, base de datos y autenticación real.
- Juegos jugables.

Cada uno, si llega, irá en su propia spec.

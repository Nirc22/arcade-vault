# SPEC 05 — ASTEROIDS: primer juego jugable

> **Status:** Aprobado
> **Depends on:** SPEC 01, SPEC 04
> **Date:** 2026-12-28
> **Objective:** Añadir a la plataforma un juego nuevo, ASTEROIDS (`id: "asteroids"`), portado de `references/started-games/02-asteroids`, cuyo canvas notifica a React los cambios de la partida.

## Por qué existe esta spec

El reproductor de la SPEC 01 solo simula la partida: la puntuación sube sola y las vidas no cambian.
El repositorio ya contiene un Asteroids completo en canvas y JavaScript puro.
Es el primer juego real de Arcade Vault.

## Scope

**In:**

- Juego nuevo en el catálogo: ASTEROIDS, con `id: "asteroids"`, ficha y portada propias.
- Port a TypeScript de `game.js`, sin dependencias nuevas: nave, disparo, asteroides que se parten, partículas, niveles, 3 vidas, invencibilidad al reaparecer y power-up de triple disparo.
- `/juegos/asteroids/jugar` ejecuta el juego real dentro del marco CRT.
- Notificación del canvas a React de cada cambio de puntuación, vidas y nivel, y del fin de partida.
- HUD de React (jugador, puntuación, vidas, nivel) alimentado por esas notificaciones.
- Pantalla de inicio con los controles.
- Pausa con el botón PAUSA, las teclas `P` y `Escape`, y automática al cambiar de pestaña o perder el foco la ventana.
- Fin de partida con el modal existente, al perder la última vida o al pulsar FIN.
- Colores de neón de la plataforma.
- Canvas adaptable al ancho disponible, con proporción 4:3 y nítido en pantallas de alta densidad.
- Botones táctiles en dispositivos con puntero táctil.

**Out of scope (para futuras specs):**

- Puntuaciones y ranking en Supabase. Siguen guardándose en `av_scores`.
- OVNIs, hiperespacio, sonido o cualquier mecánica que no esté en `game.js`.
- Los 8 juegos existentes, ROCAS incluido, que no cambian y siguen con la partida simulada.
- Actualizar `best` y `plays` de la ficha, que son datos fijos.
- Controles configurables, mando (gamepad) y joystick táctil analógico.
- Rediseño del reproductor.
- Tests automatizados.

## Data model

No hay datos persistentes nuevos. La clave `av_scores` se usa como hasta ahora, con `game: "asteroids"`.

Se añade una entrada al final de `GAMES`, con el tipo `Game` actual:

```ts
// lib/games.ts
{
  id: "asteroids",
  title: "ASTEROIDS",
  short: "Parte asteroides y sobrevive al campo.",
  long: "Tu nave flota en un espacio sin bordes: lo que sale por un lado vuelve por el otro. Parte los asteroides grandes en fragmentos cada vez más pequeños y atrapa el núcleo 3x para disparar en abanico.",
  cat: "SHOOTER",
  cover: "cover-asteroids", // clase nueva en app/globals.css
  color: "cyan",
  best: 0,
  plays: "0",
}
```

```ts
// lib/asteroids/engine.ts — sin React; recibe el canvas y avisa por callbacks
export type Action = "left" | "right" | "thrust" | "fire";

export type Stats = { score: number; lives: number; level: number };

export type AsteroidsEngine = {
  start(): void;   // partida nueva: 0 puntos, 3 vidas, nivel 1
  pause(): void;   // congela la partida y suelta todas las teclas
  resume(): void;
  press(action: Action): void;
  release(action: Action): void;
  destroy(): void; // cancela el requestAnimationFrame y los observadores
};

export function createAsteroidsEngine(
  canvas: HTMLCanvasElement,
  callbacks: {
    onStats(stats: Stats): void;     // al empezar y cada vez que cambia un valor
    onGameOver(score: number): void; // una vez, al perder la última vida
  },
): AsteroidsEngine;
```

```ts
// components/GamePlayer.tsx
type Phase = "ready" | "playing" | "paused" | "over";
```

Convenciones:

- El canvas es la única fuente de la puntuación, las vidas y el nivel. React no los calcula: muestra lo que llega por `onStats` y `onGameOver`.
- La lógica del juego trabaja siempre en coordenadas de 800×600. Solo cambia el tamaño con el que se dibuja.
- Las constantes de juego (velocidades, puntos, radios, probabilidades y duraciones) se copian sin cambiar sus valores.
- El motor no registra eventos de teclado. `components/AsteroidsGame.tsx` traduce teclado y botones táctiles a `press` y `release`.
- Teclas: `←` `→` giran, `↑` propulsa, `Espacio` dispara, `P` y `Escape` pausan y reanudan.
- El canvas solo dibuja el mundo y el temporizador del triple disparo. Puntuación, vidas, nivel y "GAME OVER" los muestra React.
- Colores, tomados de los tokens de `app/globals.css`: nave cian, asteroides amarillo, balas blanco, propulsor magenta, power-up verde.
- La carpeta `references/` no se modifica.

## Implementation plan

Antes de escribir código se leen las guías de `node_modules/next/dist/docs/` sobre Server y Client Components y sobre Cache Components (las páginas que quedan ocultas al navegar).
Las interfaces siguen la skill `/frontend-design`, con los estilos del reproductor ya existentes.

1. Crear `lib/asteroids/engine.ts` con las clases, el bucle y la API de arriba, portadas de `game.js`. Nadie lo usa todavía y la app sigue igual.
2. Añadir la entrada `asteroids` a `lib/games.ts` y la clase `.cover-asteroids` a `app/globals.css`. El juego aparece en el catálogo, todavía con la partida simulada.
3. Crear `components/AsteroidsGame.tsx` (canvas, teclado, escalado) y montarlo en `GamePlayer` cuando `game.id === "asteroids"`, en lugar de `.game-arena`. En ASTEROIDS no se ejecuta la partida simulada y el HUD muestra las `Stats` que notifica el canvas.
4. Añadir las fases a `GamePlayer`: pantalla de inicio, pausa (botón, teclas y automática), FIN, fin de partida por vidas y reinicio desde el modal. PAUSA y FIN quedan deshabilitados en la pantalla de inicio.
5. Aplicar los colores de neón y el brillo en el motor.
6. Crear `components/TouchControls.tsx` con girar, propulsar y disparar, visible solo con `@media (pointer: coarse)`, y añadir sus estilos en `app/globals.css`. En táctil, la pantalla de inicio ofrece el botón JUGAR.
7. Probar en escritorio y a 390 px, y comprobar que otro juego (por ejemplo `/juegos/rocas/jugar`) se comporta como antes.

## Acceptance criteria

**General**

- [ ] `npm run build` y `npm run lint` terminan sin errores.
- [ ] No hay errores de consola ni avisos de hidratación.
- [ ] `package.json` no tiene dependencias nuevas.

**Catálogo**

- [ ] La biblioteca muestra 9 tarjetas, y el filtro `SHOOTER` muestra "INVASORES", "ROCAS" y "ASTEROIDS".
- [ ] `/juegos/asteroids` muestra la ficha de ASTEROIDS con su portada.
- [ ] El Salón de la Fama tiene la pestaña ASTEROIDS.

**Inicio y controles**

- [ ] Al entrar en `/juegos/asteroids/jugar` se ven los controles y nada se mueve hasta pulsar `Espacio` o JUGAR.
- [ ] `←` y `→` giran la nave, `↑` la propulsa y `Espacio` dispara.
- [ ] Durante la partida, las flechas y `Espacio` no desplazan la página.
- [ ] Tras pulsar PAUSA y REANUDAR con el ratón, `Espacio` dispara y no vuelve a activar el botón.

**Partida**

- [ ] Puntuación, vidas y nivel del HUD cambian en cuanto ocurren en el canvas.
- [ ] Un asteroide grande da 20 puntos, uno mediano 50 y uno pequeño 100.
- [ ] Los asteroides grandes y medianos se parten en dos.
- [ ] Nave, balas y asteroides reaparecen por el borde contrario.
- [ ] Al chocar se pierde una vida en el HUD y la nave reaparece parpadeando.
- [ ] Al destruir todos los asteroides sube el nivel en el HUD y aparecen `3 + nivel`.
- [ ] El power-up "3x" aparece como muy tarde en la quinta destrucción del nivel; al recogerlo se dispara en abanico durante 5 segundos con el temporizador visible.
- [ ] El canvas no muestra puntuación, vidas, nivel ni "GAME OVER".

**Pausa y fin**

- [ ] PAUSA, `P` y `Escape` congelan la partida, incluidos los temporizadores, y muestran "EN PAUSA".
- [ ] Cambiar de pestaña o de ventana pausa la partida, y no se reanuda sola.
- [ ] Al reanudar no queda ninguna tecla enganchada.
- [ ] Al perder la tercera vida se abre el modal con la puntuación final.
- [ ] FIN abre el modal con la puntuación del momento.
- [ ] Con el modal abierto se pueden escribir las iniciales, espacios incluidos.
- [ ] "GUARDAR PUNTUACIÓN" añade a `av_scores` una entrada con `game: "asteroids"`.
- [ ] "JUGAR DE NUEVO" empieza una partida nueva con 0 puntos, 3 vidas y nivel 01.
- [ ] Al salir del reproductor y volver se muestra la pantalla de inicio, y el juego no sigue ejecutándose en segundo plano.

**Móvil y otros juegos**

- [ ] A 390 px el canvas se ve entero en 4:3 y no hay scroll horizontal.
- [ ] En un dispositivo táctil se puede girar, propulsar y disparar a la vez, sin que la página se desplace ni haga zoom.
- [ ] Con ratón no se muestran los botones táctiles.
- [ ] Los otros 8 juegos, ROCAS incluido, conservan la partida simulada.

## Decisions

- **Sí:** juego nuevo ASTEROIDS, con `id: "asteroids"`.
- **No:** reutilizar la entrada `rocas`. Se mantiene sin cambios, aunque la temática se parezca.
- **Sí:** el canvas notifica a React mediante callbacks, solo cuando algo cambia.
- **No:** que React consulte el estado del juego con un temporizador.
- **Sí:** port a un módulo TypeScript propio, separado de React. El bucle del canvas no provoca renders y se puede limpiar por completo.
- **No:** cargar `game.js` con `<script>` o en un `iframe`. Usa estado global, no se puede desmontar y no comunica la puntuación.
- **Sí:** HUD y fin de juego solo en React. Evita mostrar los datos dos veces y reutiliza el modal.
- **Sí:** colores de neón, sin cambiar formas ni jugabilidad.
- **Sí:** puntuaciones en `localStorage`.
- **No:** Supabase en esta spec. Tabla, RLS y ranking real van en la siguiente.
- **Sí:** botones táctiles.
- **Sí:** pantalla de inicio y pausa automática. Nadie pierde vidas sin estar mirando.
- **Sí:** port fiel, con el triple disparo.
- **No:** añadir OVNIs.
- **Sí:** el juego real se elige por `game.id` dentro de `GamePlayer`. Un registro de motores se valorará cuando exista un segundo juego.

## Risks

| Riesgo | Mitigación |
| --- | --- |
| Next.js conserva oculta la página al salir y el bucle o las teclas siguen activos | Crear y destruir el motor en un efecto con limpieza |
| Las teclas del juego interfieren con botones, enlaces o el campo de iniciales | Escucharlas solo en fase `playing`, ignorar las que vengan de un control y llevar el foco al juego tras usar un botón |
| Una tecla o botón táctil queda pulsado al perder el foco | `pause()` suelta todo; los botones táctiles tratan `pointercancel` |
| A 390 px las líneas finas apenas se ven | Aumentar el grosor mínimo según la escala |
| Notificar en cada fotograma provoca renders continuos | `onStats` solo avisa cuando cambia un valor |

## What is **not** in this spec

- Ranking en Supabase.
- OVNIs, hiperespacio y sonido.
- Otros juegos jugables.
- Gamepad y controles configurables.
- Tests automatizados.

Cada uno, si llega, irá en su propia spec.

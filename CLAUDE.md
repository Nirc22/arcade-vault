# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Proyecto

Arcade Vault: plataforma para jugar online y competir por la mayor cantidad de puntos. Actualmente es un scaffold de Create Next App (solo `app/layout.tsx`, `app/page.tsx`, `app/globals.css`). El README indica que se usa Spec Driven Design (`/spec` y `/spec-impl`, skills de `Klerith/fernando-skills`, instaladas con `npx skills@latest add Klerith/fernando-skills`); aún no existe un directorio `spec/`.

## Comandos

```bash
npm run dev     # servidor de desarrollo (Turbopack)
npm run build   # build de producción
npm run start   # servir el build
npm run lint    # ESLint (flat config, eslint.config.mjs)
```

No hay framework de tests configurado todavía.

## Next.js no es el que conoces

Next 16.5 + React 19 con cambios incompatibles respecto a lo que sabes. Antes de escribir código, lee la guía relevante en `node_modules/next/dist/docs/` (`index.md`, `app/`, `architecture/`, etc.) y atiende los avisos de deprecación. `AGENTS.md` lo exige y `next dev` lo regenera; commitéalo junto con tus cambios.

## Configuración relevante

- `next.config.ts` activa `cacheComponents: true`, `partialPrefetching: true` y `experimental.agentFeedback`. Cache Components cambia el modelo de caché/render (requiere considerar boundaries dinámicos y `Suspense`); consulta los docs antes de usar datos dinámicos o `fetch`.
- Tailwind CSS v4 se procesa vía regla de Turbopack con `@tailwindcss/turbopack` (no PostCSS); los estilos entran por `@import "tailwindcss"` en `app/globals.css`, con tokens de tema en `@theme inline`.
- Alias de imports: `@/*` apunta a la raíz del repo. TypeScript en modo `strict`.
- Fuentes Geist cargadas con `next/font/google` en `app/layout.tsx`.

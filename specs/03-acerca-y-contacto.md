# SPEC 03 — Acerca de y formulario de contacto con Resend

> **Status:** Aprobado
> **Depends on:** SPEC 01, SPEC 02
> **Date:** 2026-12-11
> **Objective:** Implementar en `/acerca` la pantalla "Acerca de" de `references/templates/home-about/about.jsx` y hacer que su formulario de contacto envíe un correo real con Resend.

## Por qué existe esta spec

La SPEC 02 dejó "Acerca de" visible pero inactivo en la navegación y dejó fuera `about.jsx`.
La plantilla `references/templates/home-about/about.jsx` define el diseño y los textos, y sus estilos están en `references/templates/home-about/styles.css` (bloque `ABOUT PAGE`).
En la plantilla el envío es simulado: solo cambia a un estado de éxito. Aquí pasa a ser un envío real, lo que añade servidor, variables de entorno y estados de error que la plantilla no tiene.

## Scope

**In:**

- Pantalla en `/acerca` con las tres partes de `about.jsx`: cabecera "ACERCA DE ARCADE VAULT" con sus tres destacados, banner divisor de píxeles y sección "CONTÁCTANOS".
- Aparición con scroll del divisor y de la sección de contacto, con el `Reveal` de la SPEC 02.
- Formulario con nombre, correo y mensaje, que envía un correo con Resend mediante una Server Action.
- Estados del formulario: normal, campos vacíos (`shake`, alerta y foco en el primer campo vacío), error con mensaje y éxito con la terminal "VAULT-OS // TERMINAL".
- Validación en el servidor: campos obligatorios, formato de correo y longitudes máximas.
- Honeypot contra bots.
- Variables de entorno `RESEND_API_KEY`, `CONTACT_TO_EMAIL` y `CONTACT_FROM_EMAIL`, y un `.env.example` versionado.
- "Acerca de" activo en la barra y en el panel móvil, marcado como activo en `/acerca`.
- Estilos del bloque `ABOUT PAGE` portados a `app/globals.css`.

**Out of scope (para futuras specs):**

- Verificar un dominio propio en Resend (en desarrollo se usa `onboarding@resend.dev`).
- Límite de envíos por IP o por usuario.
- Mostrar `[ERROR]` si se pierde la conexión al enviar (hoy sale la pantalla de error de Next).
- Guardar los mensajes en una base de datos o en `localStorage`.
- Correo de confirmación al remitente.
- Plantilla HTML del correo (se envía en texto plano).
- Los estilos del gamepad (`GAMEPAD`) y cualquier cambio de diseño en las demás pantallas.
- Tests automatizados.

## Data model

```ts
// lib/contact.ts
export const CONTACT_LIMITS = { name: 60, email: 120, message: 2000 } as const;

export type ContactErrorCode =
  | "empty"          // falta algún campo → `shake`, alerta y foco en el primer vacío
  | "invalid_email"  // el correo no tiene formato válido
  | "too_long"       // algún campo supera CONTACT_LIMITS
  | "send_failed";   // Resend falló o faltan variables de entorno

export type ContactValues = { name: string; email: string; message: string };

export type ContactState =
  | { status: "idle" }
  | { status: "sent"; name: string }
  | { status: "error"; code: ContactErrorCode; values: ContactValues };

export function validateContact(input: ContactValues): ContactErrorCode | null;
```

```ts
// app/acerca/actions.ts  ("use server")
export async function sendContactMessage(
  prev: ContactState,
  formData: FormData,
): Promise<ContactState>;
```

Variables de entorno (solo servidor, nunca `NEXT_PUBLIC_`):

```bash
# .env.example
RESEND_API_KEY=
CONTACT_TO_EMAIL=          # correo que recibe los mensajes
CONTACT_FROM_EMAIL=onboarding@resend.dev
```

Convenciones:

- Los campos del formulario se llaman `name`, `email`, `message` y `website` (honeypot).
- Se recortan los espacios (`trim`) de los tres campos antes de validar.
- Si `website` trae algún valor, la acción responde `{ status: "sent" }` sin llamar a Resend.
- El correo se envía en texto plano, con asunto `[Arcade Vault] Mensaje de {name}` y `replyTo` igual al correo del remitente.
- Antes de usar `name` en el asunto se eliminan los saltos de línea.
- Si faltan variables de entorno o Resend devuelve error, se registra en el servidor con `console.error` y el cliente solo recibe `send_failed`. Nunca se expone la clave ni el detalle del error.
- El formulario no lee ni escribe en `localStorage`.

## Implementation plan

Antes de escribir código se leen las guías de `node_modules/next/dist/docs/` sobre Server Actions y formularios, Cache Components y variables de entorno, y la documentación de Resend para Node.
Las interfaces siguen la skill `/frontend-design`, con la plantilla como diseño ya decidido.

1. Instalar `resend`, crear `.env.example` y añadir `!.env.example` a `.gitignore` (hoy `.env*` lo ignora). La app sigue funcionando igual.
2. Crear `lib/contact.ts` con `CONTACT_LIMITS`, los tipos y `validateContact`.
3. Crear `app/acerca/actions.ts` con `sendContactMessage`: honeypot, validación, lectura de variables de entorno y envío con Resend. Sin interfaz todavía.
4. Portar a `app/globals.css` el bloque `ABOUT PAGE` de `home-about/styles.css` (líneas del `about-hero` al `terminal-success`, con `@keyframes shake`), más `.fade-in` si falta. Añadir el estilo de la línea de error de la terminal y la clase oculta del honeypot. En el bloque de movimiento reducido, dejar visibles `.reveal` y desactivar `shake` y los píxeles animados del divisor.
5. Crear `components/about/HighlightIcon.tsx` y `components/about/AboutHero.tsx` (cabecera, misión y los tres destacados), y `components/about/AboutDivider.tsx`.
6. Crear `components/about/ContactForm.tsx`, componente de cliente con `useActionState(sendContactMessage)`. Incluye: `shake` ante `empty`, `invalid_email`, `too_long` y `send_failed`; línea `[ERROR]` en estilo terminal, también en `empty`; foco en el primer campo vacío ante `empty`; conservación de lo escrito tras un error; botón deshabilitado con "ENVIANDO…" mientras se envía; terminal de éxito con `GRACIAS, {NOMBRE}` y botón "ENVIAR OTRO MENSAJE" que reinicia el formulario.
7. Crear `components/about/ContactSection.tsx` (intro con los tres avisos + formulario) y `app/acerca/page.tsx`, que monta todo con `Reveal` en el divisor y en la sección de contacto.
8. En `components/Nav.tsx`, convertir "Acerca de" en un enlace a `/acerca`, activo solo en `/acerca`, en la barra y en el panel móvil. Quitar `aria-disabled` y los estilos de "pantalla inexistente" de `app/globals.css` si ya no se usan.
9. Probar un envío real con una clave de Resend en `.env.local` y revisar `/acerca` contra `home-about/arcade-vault-standalone.html` en escritorio y a 390 px.

## Acceptance criteria

**General**

- [ ] `npm run build` y `npm run lint` terminan sin errores.
- [ ] `/acerca` no muestra errores de consola ni avisos de hidratación.
- [ ] La pantalla coincide en distribución, colores, tipografías y textos con la plantilla, en escritorio y a 390 px de ancho.
- [ ] No hay scroll horizontal a 390 px.
- [ ] Todos los controles se alcanzan con Tab, muestran foco visible y se activan con el teclado.
- [ ] Con `prefers-reduced-motion: reduce` no hay animaciones y todas las secciones son visibles.
- [ ] `RESEND_API_KEY` no aparece en el código enviado al navegador ni en ningún archivo versionado.

**Pantalla**

- [ ] `/acerca` muestra la cabecera, los 3 destacados, el divisor y la sección de contacto, en ese orden.
- [ ] El divisor y la sección de contacto aparecen al entrar en pantalla.
- [ ] "Acerca de" es un enlace que abre `/acerca`, aparece activo solo en esa ruta y funciona en la barra y en el panel móvil.

**Formulario**

- [ ] Enviar con algún campo vacío produce `shake`, muestra una alerta `[ERROR]` que pide completar el formulario, lleva el foco al primer campo vacío y no llama a Resend.
- [ ] Enviar con un correo sin formato válido (p. ej. `abc`) produce `shake` y muestra una línea `[ERROR]`, y conserva lo escrito.
- [ ] Un mensaje de más de 2000 caracteres es rechazado en el servidor con `too_long`.
- [ ] Un envío válido muestra la terminal de éxito con `GRACIAS, {NOMBRE}` en mayúsculas.
- [ ] El correo llega a `CONTACT_TO_EMAIL` con asunto `[Arcade Vault] Mensaje de {name}`, el mensaje en el cuerpo y `Reply-To` igual al correo escrito en el formulario.
- [ ] Con `RESEND_API_KEY` vacía o inválida, el formulario muestra `[ERROR]`, conserva lo escrito, reactiva el botón y la clave no aparece en la respuesta.
- [ ] Mientras se envía, el botón está deshabilitado y muestra "ENVIANDO…", por lo que un doble clic no genera dos correos.
- [ ] Rellenar el campo `website` (honeypot) devuelve el estado de éxito y no genera ningún correo.
- [ ] "ENVIAR OTRO MENSAJE" vuelve al formulario con los tres campos vacíos.
- [ ] El campo honeypot no es visible ni recibe foco con Tab, y los lectores de pantalla lo ignoran.

## Decisions

- **Sí:** Server Action con `useActionState`. La clave de Resend queda en el servidor y no hay endpoint público que mantener.
- **No:** Route Handler en `app/api/`. Más código y más superficie pública para el mismo resultado.
- **Sí:** destinatario y remitente en variables de entorno. Al verificar un dominio solo cambia la configuración, no el código.
- **No:** correos fijos en `lib/`. Obligarían a un commit por cada cambio de remitente.
- **Sí:** ruta `/acerca`, en español como `/biblioteca`, `/salon` y `/juegos`.
- **No:** `/about`. Rompe la convención de rutas del proyecto.
- **Sí:** mostrar un error con texto ante fallos de correo o de envío, en el estilo terminal de la plantilla. El usuario necesita saber que su mensaje no salió.
- **No:** solo `shake` para todos los errores. Un fallo de Resend sin explicación se parece a un formulario roto.
- **Sí:** con campos vacíos, además del `shake`, alerta `[ERROR]` y foco en el primer campo vacío. Con movimiento reducido no hay `shake` y no habría ninguna respuesta.
- **No:** `shake` sin texto, como la plantilla. No explica qué falta.
- **Sí:** validar en el servidor y no depender de la validación del navegador. Un cliente puede saltársela.
- **Sí:** honeypot y límites de longitud como única protección anti-abuso. Sin dependencias ni infraestructura nueva.
- **No:** límite de envíos por IP. En memoria no es fiable en serverless y uno fiable exige Redis o KV; irá en otra spec si hace falta.
- **Sí:** `replyTo` con el correo del remitente. Permite contestar desde el buzón sin copiar la dirección.
- **Sí:** correo en texto plano. Evita inyección de HTML con contenido escrito por el usuario.
- **No:** correo de confirmación al remitente. Duplica el volumen de envíos y puede usarse para enviar correo a terceros.
- **No:** guardar los mensajes. Resend entrega el correo y no hay backend ni base de datos todavía.
- **Sí:** el envío falso de la plantilla ("Conectando con servidor…") se mantiene solo como texto visual de la terminal de éxito, ya que se ve únicamente tras un envío correcto.

## Risks

| Riesgo | Mitigación |
| --- | --- |
| Con `onboarding@resend.dev` Resend solo entrega al correo de la cuenta; un `CONTACT_TO_EMAIL` distinto falla | Documentarlo en `.env.example` y usar el correo de la cuenta en desarrollo |
| Inyección de cabeceras mediante saltos de línea en `name` | Eliminar `\r` y `\n` de `name` antes de usarlo en el asunto |
| Las secciones con `.reveal` quedan invisibles si el observador no se ejecuta | Reutilizar `Reveal` de la SPEC 02, que ya cubre este caso |
| `cacheComponents` hace fallar el build con la acción o con las variables de entorno | Leer las variables solo dentro de la acción y ejecutar `npm run build` al terminar el paso 7 |
| Abuso del formulario para generar correos masivos | Honeypot y límites de longitud; límite por IP queda para otra spec |
| `useActionState` no permite reiniciar el estado al pulsar "ENVIAR OTRO MENSAJE" | Remontar el formulario con una `key` al reiniciar |

## What is **not** in this spec

- Dominio propio verificado en Resend.
- Límite de envíos por IP o por usuario.
- Almacenamiento de los mensajes.
- Correo de confirmación al remitente y plantilla HTML del correo.
- Estilos del gamepad.
- Tests automatizados.

Cada uno, si llega, irá en su propia spec.

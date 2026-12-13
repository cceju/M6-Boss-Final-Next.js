# Declaración de uso de inteligencia artificial

## Modo elegido

**Con agente de código.** El código lo ha escrito **Claude Code** (modelo Claude Opus 5.5, de Anthropic) en diciembre de 2026. Los commits generados por el agente llevan el trailer `Co-Authored-By: Claude`.

Este documento tiene dos partes:

1. **Registro del agente**: qué instrucciones recibió, qué decidió y dónde se equivocó. Lo escribió el propio agente durante el trabajo y es literal: no está maquillado.
2. **Supervisión del alumno**: lo tiene que escribir el alumno con sus palabras. El agente **no** ha rellenado nada en su nombre.

---

## 1. Registro del agente

### Instrucciones recibidas

- **El enunciado de la práctica M6**, pegado tal cual: aplicación Next.js 16 con App Router que combine Server Components, una ruta dinámica y un Route Handler propio, integrando lo de las misiones anteriores. Bonus: desplegar en Vercel. Puntos extra: tests con Vitest y React Testing Library.
- **Indicaciones de contexto**, en la misma conversación:
  - mismo formato que las prácticas M4 y M5 (README, esta declaración, commits granulares, CI y fusión sin squash);
  - verificar la API de Next.js 16 en la documentación en lugar de fiarse de la memoria del modelo;
  - dominio original, que puede enlazar con los anteriores;
  - en «Uso de IA», documentar la supervisión sin inventar lo que el alumno detectó;
  - no dar por hecho el despliegue en Vercel, porque necesita la cuenta del alumno.

Durante la construcción, el alumno no dio más instrucciones. Las decisiones de diseño (dominio, arquitectura, librerías, estructura) las propuso el agente, y el dominio se le comunicó al alumno antes de empezar por si quería cambiarlo.

### Decisiones que tomó el agente (y que el alumno debe poder defender)

- **Dominio**: cartelera de veladas con inscripción y emparejamientos. Reutiliza la tabla de categorías de M4 y la paleta de M5.
- **Mantener Cache Components activado**, porque es lo que trae `create-next-app` en Next 16. Tiene un coste: obliga a usar `connection()` y `<Suspense>` en todo lo que cambia con las inscripciones. Desactivarlo habría sido más sencillo, pero menos actual.
- **Server Components leen los datos directamente, el cliente usa el API.** Se descartó que las páginas hicieran `fetch` a su propio API.
- **TanStack Query (`useMutation` + `useQuery` con `initialData`) contra el Route Handler**, en vez de Server Actions. Así el Route Handler lo usa la propia app y no está de adorno. Con Server Actions habría menos código en el cliente, pero el mini-API quedaría sin uso real.
- **Almacén en memoria**, con la limitación en Vercel documentada en el README.

### Qué consultó en la documentación en vez de fiarse de la memoria

La documentación de Next viene dentro del paquete (`node_modules/next/dist/docs/`), y el `AGENTS.md` que genera `create-next-app` pide leerla. Antes de escribir cada parte el agente leyó: rutas dinámicas, `page`, `route`, caché con Cache Components, `connection`, la guía de actualización a la versión 16, `error.js`, `proxy`, `dynamicParams`, la guía de Vitest, la de TanStack Query y la de cómo evitar el parpadeo del tema.

Cosas que **habría escrito mal de memoria** y que la documentación corrigió **antes** de escribir el código:

- `error.tsx` recibe `retry`, no `reset`.
- `create-next-app` activa Cache Components y Partial Prefetching por defecto. Sin `connection()`, las plazas se habrían quedado congeladas en el HTML del build.
- `dynamicParams` no está disponible con Cache Components.
- `middleware.ts` ahora es `proxy.ts`. `next lint` ya no existe.

### Errores del agente, cómo se detectaron y cómo se corrigieron

Son los errores reales que cometió el agente, en el orden en que aparecieron. Cada corrección tiene su propio commit `fix:` en el historial.

| # | Error | Cómo se detectó | Corrección |
| --- | --- | --- | --- |
| 1 | El `POST` devolvía una cabecera `Location` que apuntaba a una ruta inexistente (`/inscripciones/:id`) | Revisando su propio código antes del commit | Quitada; no se añadió una ruta solo para justificarla |
| 2 | `/veladas/slug-inexistente` mostraba la página 404 pero respondía **200** la primera vez | Probando con `curl` contra el build de producción | `src/proxy.ts` comprueba el slug antes de que empiece el streaming (commit `fix(rutas)`) |
| 3 | Al enviar el formulario vacío, el foco iba al grupo «Nivel» en vez de al primer campo | Prueba en navegador con Playwright | Foco gestionado a mano en orden visual (commit `fix(formulario)`) |
| 4 | Tras inscribirse, `reset()` dejaba el peso y los combates escritos | Prueba en navegador con Playwright | Reset con `NaN` para los números y `""` para el radio (mismo commit) |
| 5 | Las reglas cruzadas (peso ↔ categoría) no saltaban hasta que todo el formulario era válido | Test de Testing Library que esperaba el mensaje al rellenar esos dos campos | `refine` con `when` (commit `fix(dominio)`) |
| 6 | `useQuery` con `initialData` repetía la petición nada más montar | Test de Testing Library: `fetch` se llamaba aunque el formulario no se había enviado | `staleTime` en `useVelada` (commit `fix(cliente)`) |
| 7 | El agente afirmó en un comentario y en un test que `72.3 - 69.3` da `3.0000000000000036` en coma flotante. **Es falso**: da `3` exacto | El propio test falló | Buscó un caso real (`64.4 - 61.4 = 3.000000000000007`) y corrigió el comentario y el test |
| 8 | Configuró Vitest con el plugin `vite-tsconfig-paths`, como dice la guía de Next | Aviso de Vite: ya lo resuelve de forma nativa | Plugin eliminado; se usa `resolve.tsconfigPaths` |

Los errores 5 y 6 **no se habrían visto sin los tests**. El 2, el 3 y el 4 no se habrían visto sin probar la aplicación de verdad: los tests unitarios pasaban.

### Qué se ha verificado

- `npm run lint`, `npm run typecheck`, `npm test` (67 tests) y `npm run build` pasan sin errores.
- Se comprobó que los tests detectan fallos: al quitar la normalización del email fallan 3 tests.
- El API se probó con `curl` contra el build de producción (201, 400, 404, 409 y 422).
- La aplicación se recorrió en Chromium headless con Playwright: errores, foco, inscripción con éxito, email duplicado, tema oscuro persistente tras recargar y vista móvil a 360 px. Las capturas de `docs/capturas/` salen de esa prueba.

### Qué NO ha hecho el agente

- **No ha desplegado en Vercel**, porque necesita la cuenta del alumno. Los pasos están en el README.
- No ha probado con lectores de pantalla reales; solo con roles y atributos ARIA en los tests.

---

## 2. Supervisión del alumno

<!--
OBLIGATORIO antes de entregar. Escríbelo tú, con tus palabras. La defensa va de esto.
Preguntas que te ayudan (borra las que no uses):

- ¿Qué le pediste exactamente al agente y qué cambiarías de cómo se lo pediste?
- ¿Qué partes del código has leído entero? ¿Cuáles has entendido y cuáles no todavía?
- ¿Has encontrado tú algún error o algo que no te convenza? ¿Cómo lo viste? (Si no encontraste ninguno, dilo: es mejor que inventarlo.)
- ¿Has cambiado algo a mano? ¿Qué y por qué?
- De los 8 errores del agente de la tabla de arriba: ¿sabrías explicar por qué el 2 (el 404 con estado 200) y el 5 (las reglas de Zod con `when`) eran errores?
- ¿Estás de acuerdo con las decisiones (Cache Components, TanStack Query en vez de Server Actions, almacén en memoria)? ¿Habrías elegido otra cosa?
- ¿Qué podrías explicar sin mirar? Por ejemplo: por qué hace falta `await params`, qué hace `connection()`, por qué el email no sale en el `GET`, qué es `router.refresh()`.
-->

_Pendiente de completar por el alumno._

## Por qué se declara

La práctica permite usar un agente de código, pero pide documentar la supervisión. Este documento separa lo que hizo el agente (sección 1) de lo que ha revisado y entendido el alumno (sección 2), para que la evaluación pueda distinguir una cosa de la otra.

# M6 · Boss Final — *Full Contact Night*

> «Servidor y cliente, unidos por fin.»

Cartelera de **veladas amateur de full contact / kickboxing** hecha con **Next.js 16 (App Router)**. Ves las veladas, entras en una, miras cuántas plazas quedan en tu categoría, te inscribes y el cartel te propone rival por peso y nivel. Cierra el ciclo de las misiones anteriores: el dominio de M4 (inscripción de púgiles con RHF + Zod), el sistema de diseño de M5 (Tailwind v4 con `@theme` y modo oscuro) y, nuevo en M6, **Server Components, una ruta dinámica y un mini-API propio con Route Handlers**.

**Producción (Vercel):** _pendiente_ <!-- Sustituir por la URL cuando esté desplegado -->

![Página de una velada en modo oscuro](docs/capturas/velada-oscuro.png)

## Qué pide la práctica y dónde está

| Requisito | Dónde |
| --- | --- |
| Next.js 16 con App Router | `src/app/` (Next 16.5.1, Turbopack, Cache Components activado, que es lo que trae `create-next-app` por defecto) |
| Server Components | `src/app/page.tsx`, `src/app/veladas/[slug]/page.tsx`, `src/components/Cartel.tsx`, `TarjetaVelada.tsx`… Todo lo que no lleva `"use client"` |
| Ruta dinámica | `src/app/veladas/[slug]/page.tsx` con `generateStaticParams`, `generateMetadata` y `params` como **Promise** |
| Route Handler propio | `src/app/api/veladas/…/route.ts`: `GET` del listado, `GET` del detalle y `GET`/`POST` de inscripciones |
| Zod | `src/lib/dominio/inscripcion.ts`: un solo esquema que usan el formulario **y** el servidor |
| Formularios con RHF | `src/components/FormularioInscripcion.tsx` (`zodResolver`, `setError` con los errores del servidor, foco accesible) |
| TanStack Query | `useMutation` para inscribirse y `useQuery` con `initialData` del servidor para las plazas en directo |
| Tailwind v4 con `@theme` y dark | `src/app/globals.css` (sin `tailwind.config`), modo oscuro por clase sin parpadeo |
| ★ Bonus Vercel | Ver [Despliegue en Vercel](#-bonus-despliegue-en-vercel) |
| ★ Puntos extra U7 | 67 tests con Vitest + React Testing Library, ver [Tests](#-puntos-extra-tests) |

## Puesta en marcha

Requisitos: **Node 22.22+ o 24.15+** (lo exigen Vitest 5 y jsdom 31; Next solo pide 20.9).

```bash
npm install
npm run dev        # http://localhost:3000
```

| Script | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo (Turbopack) |
| `npm run build` | Build de producción (compila y comprueba tipos) |
| `npm start` | Sirve el build |
| `npm test` | Tests, una pasada |
| `npm run test:watch` | Tests en modo watch |
| `npm run lint` | ESLint (en Next 16 ya no existe `next lint`) |
| `npm run typecheck` | `next typegen` + `tsc --noEmit` |

No hace falta base de datos ni variables de entorno: los datos de ejemplo viven en memoria (ver [Limitaciones](#limitaciones-conocidas)).

## Estructura

```
src/
├── app/
│   ├── page.tsx                      Portada (Server Component + streaming)
│   ├── veladas/[slug]/page.tsx       Ruta dinámica
│   ├── velada-no-encontrada/         Página 404 de veladas (la usa proxy.ts)
│   ├── api/veladas/…/route.ts        Mini-API (Route Handlers)
│   ├── layout.tsx · error.tsx · not-found.tsx · globals.css
├── components/                       UI. Solo llevan "use client" los interactivos
├── lib/
│   ├── dominio/                      Lógica pura y esquemas Zod (sin React ni Next)
│   ├── cliente-api.ts                Cliente del API que valida las respuestas con Zod
│   ├── formato.ts · tema.ts
├── server/                           Solo servidor (`import "server-only"`)
│   ├── almacen.ts                    "BD" en memoria
│   ├── consultas.ts                  Lecturas para páginas y API
│   ├── inscribir.ts                  Caso de uso: reglas de negocio de la inscripción
│   └── semilla.ts                    Datos de ejemplo
└── proxy.ts                          404 real para slugs que no existen
```

La regla es simple: `lib/dominio` no sabe nada de React ni de HTTP, `server/` no sabe nada de HTTP y los `route.ts` solo traducen resultados a códigos de estado. Por eso casi todo se puede probar sin levantar un servidor.

## Decisiones técnicas

### Servidor y cliente: quién hace qué

```
Navegador                                   Servidor (Next.js)
─────────                                   ──────────────────
                     GET /veladas/madrid
                ────────────────────────▶   page.tsx (Server Component)
                                              ├─ cabecera estática  → prerenderizada en el build
   HTML del esqueleto  ◀──────────────────    └─ <Suspense> ZonaViva
   + streaming de plazas, cartel y form ◀─────     await connection() → lee el almacén
                                                    Cartel: emparejamientos calculados aquí
FormularioInscripcion ("use client")
   RHF + zodResolver (mismo esquema)
   useMutation ── POST /api/veladas/madrid/inscripciones ──▶ route.ts → inscribir() → safeParse otra vez
   onSuccess: invalidateQueries + router.refresh() ──────────▶ vuelve a renderizar los Server Components
PlazasEnVivo ("use client")
   useQuery(initialData del servidor) ── GET /api/veladas/madrid cada 20 s
```

- **Los Server Components leen los datos directamente** (`server/consultas.ts`), no con `fetch` a nuestro propio API. Desde el servidor sería un viaje HTTP de la app a sí misma, sin ganar nada.
- **El cliente sí usa el API**, porque es su única forma de hablar con el servidor. Así el mini-API no está de adorno: lo usa la propia app y también lo puede usar cualquiera con `curl`.
- **El cartel con los emparejamientos es un Server Component**: la lógica de emparejamiento no viaja en el JavaScript del navegador, solo el HTML resultante.
- Solo son Client Components los que necesitan interactividad: el formulario, las plazas en directo, el botón de tema y el `error.tsx` (los error boundaries tienen que serlo).

### Next.js 16: lo que cambia respecto a lo que suele aparecer en tutoriales

Lo verifiqué en la documentación que trae el propio paquete (`node_modules/next/dist/docs/`) antes de escribir código, porque varias cosas han cambiado:

- **`params` es una Promise**: `const { slug } = await params`. Se tipa con los helpers globales `PageProps<'/veladas/[slug]'>` y `RouteContext<'/api/veladas/[slug]'>`, que genera `next typegen`.
- **Cache Components** viene activado por defecto en proyectos nuevos. Consecuencia importante: un componente o un `GET` que lee datos **síncronos** (como el almacén en memoria) se **congela en el build** si no se indica lo contrario. Por eso las lecturas que cambian con cada inscripción llaman a `await connection()` dentro de un `<Suspense>`. El build lo muestra: la portada y las veladas salen como `◐ Partial Prerender` (esqueleto estático + contenido en streaming) y el API como `ƒ Dynamic`.
- **`generateStaticParams`** prerenderiza las tres veladas conocidas. `dynamicParams` **no existe** con Cache Components: un slug desconocido se resuelve en tiempo de petición.
- **`middleware` ahora se llama `proxy`** (`src/proxy.ts`).
- **`error.tsx` recibe `retry`**, no `reset`.
- **`next lint` ya no existe**: se usa `eslint` directamente con configuración plana.

### El 404 que devolvía 200 (y por qué hay un `proxy.ts`)

Al probar con `curl` vi que `/veladas/no-existe` mostraba la página de «no encontrada» pero respondía **200** la primera vez. No es un fallo del código sino del modelo: con Cache Components, Next envía primero el esqueleto prerenderizado, y eso fija el código HTTP antes de que `notFound()` llegue a ejecutarse. La documentación lo explica y recomienda comprobar el slug **antes** de empezar a responder. Eso hace `src/proxy.ts`: si el slug no está en el catálogo, reescribe a `/velada-no-encontrada` con estado 404. Es barato porque el catálogo es fijo y está en memoria. El `notFound()` de la página se queda como segunda red.

### Un esquema Zod, dos sitios

`nuevaInscripcionSchema` se usa en el navegador (con `zodResolver`, por comodidad del usuario) y en el servidor (con `safeParse`, por seguridad: cualquiera puede llamar al API sin pasar por el formulario). Los tipos salen de `z.input` / `z.output`.

- Normaliza antes de validar: `trim` en los textos y el email en minúsculas, así `  ANA@Example.com ` y `ana@example.com` son el mismo email al buscar duplicados.
- Los pesos se comparan en **décimas de kilo (enteros)**. `multipleOf(0.1)` y las restas de decimales fallan por la coma flotante (`64.4 - 61.4` da `3.000000000000007`).
- Las **reglas entre campos** (peso ↔ categoría, nivel ↔ combates) usan `refine` con `when`. Sin `when`, Zod no evalúa los refinamientos del objeto hasta que todos los campos son válidos, así que el aviso «con 70 kg no entras en Ligero» solo salía al final. Lo detectó un test del formulario.
- Las reglas que necesitan datos del servidor (plazo, categoría ofertada, plazas libres, email repetido) están en `server/inscribir.ts`, no en el esquema.

### El mini-API

| Método y ruta | Respuestas |
| --- | --- |
| `GET /api/veladas` | `200` con `{ data, total }`: veladas con estado y plazas |
| `GET /api/veladas/:slug` | `200` con el detalle y el cartel · `404` |
| `GET /api/veladas/:slug/inscripciones` | `200` con los púgiles (**sin email**) · `404` |
| `POST /api/veladas/:slug/inscripciones` | `201` creada · `400` JSON roto · `404` velada · `409` plazo cerrado, email repetido o categoría completa · `422` datos no válidos, con `campos` |

Los errores siempre tienen la misma forma, `{ error: { codigo, mensaje, campos? } }`, y el formulario pinta `campos` en su sitio con `setError`.

```bash
curl -X POST http://localhost:3000/api/veladas/noche-de-campana-madrid/inscripciones \
  -H 'Content-Type: application/json' \
  -d '{"nombre":"Ana López Gil","email":"ana@example.com","categoria":"ligero","pesoKg":63.5,"nivel":"debutante","combates":0,"aceptaReglamento":true}'
```

- **El email nunca sale del servidor.** El cartel es público y no tiene por qué exponer datos de contacto. `aPublico()` lo quita y hay un test que comprueba que no aparece ninguna `@` en el `GET`.
- **Orden de las comprobaciones**: 404 → plazo → esquema → categoría ofertada → email repetido → plazas. Una velada cerrada responde 409 sin mirar siquiera los datos.
- Comprobar plazas y guardar ocurre en la misma función síncrona, así que en un único proceso de Node no se pueden colar dos inscripciones en la última plaza. Con una base de datos real haría falta una transacción o una restricción única.

### TanStack Query + router.refresh()

- `useVelada` arranca con `initialData` que le pasa el Server Component, así que no hay petición ni spinner al cargar. Lleva `staleTime` porque, sin él, TanStack considera viejos esos datos al instante y repite la petición nada más montar (lo detectó un test).
- Tras inscribirse se hacen dos cosas: `invalidateQueries` refresca lo que pinta el cliente y `router.refresh()` vuelve a renderizar los Server Components (el cartel) sin perder el estado del cliente.
- Las mutaciones no se reintentan solas, porque una inscripción reintentada podría duplicarse.
- `cliente-api.ts` valida cada respuesta con Zod (como el bonus de M4). Si el servidor responde algo que no encaja, la interfaz no lo da por bueno.

### Formulario accesible

- `aria-invalid`, `aria-describedby` hacia la ayuda y el error, y errores con icono y texto, no solo color.
- Al enviar con errores, el foco va al **primer error en orden visual**. RHF lo mandaba al grupo de «Nivel» (lo vi probando en el navegador), así que el foco se gestiona en `onInvalid`.
- Los errores del servidor (409/422) se colocan en su campo y se lleva el foco allí.
- Tras inscribirse se vacían todos los campos. `reset()` con `undefined` dejaba el peso y los combates escritos en el DOM, así que se resetea con `NaN`, que el input numérico muestra vacío.

### Diseño: Tailwind v4 CSS-first

- Todo el sistema está en `@theme` dentro de `globals.css`: paleta propia (`lona`, `sangre`, `campana`, `hierba`) con los colores por defecto borrados (`--color-*: initial`), tipografías autoalojadas con Fontsource, sombras «de golpe» y animaciones. Hereda la identidad visual de mi landing de M5.
- Utilidades propias con `@utility` (`envoltorio`, `tarjeta`, `etiqueta`, `rayado`), que incluyen su variante oscura.
- **Modo oscuro por clase** (`@custom-variant dark`) con botón y preferencia guardada. Para que no parpadee, un script en `<head>` pone la clase antes del primer pintado, que es el patrón de la guía oficial *Preventing flash before hydration*. El botón no guarda el tema en estado de React: la fuente de verdad es la clase de `<html>`, así no hay errores de hidratación.
- Fechas con zona fija `Europe/Madrid`: la hora que importa es la del recinto, no la del servidor (Vercel va en UTC) ni la del navegador.

## ★ Puntos extra: tests

```bash
npm test
```

**67 tests en 6 ficheros**. La idea es probar **comportamiento**, no implementación:

| Fichero | Qué comprueba |
| --- | --- |
| `lib/dominio/categorias.test.ts` | Límites exactos de cada categoría (60 kg es Pluma, 60,1 ya no), coma flotante, `NaN`/`Infinity`, coherencia nivel ↔ combates |
| `lib/dominio/inscripcion.test.ts` | Mensajes de cada regla, normalización de email y espacios, decimales, `NaN` de un input vacío, tipos incorrectos de un cliente que no es el formulario, reglas cruzadas con el resto vacío |
| `lib/dominio/plazas.test.ts` | El **instante exacto** del cierre aún cuenta como abierto y 1 ms después no; comparación de instantes con zona horaria; plazas nunca negativas; prioridad de estados |
| `lib/dominio/emparejamiento.test.ts` | 3,0 kg exactos se admiten aunque la resta dé `3.000000000000007`; 3,1 no; nadie aparece en dos combates; el impar se queda sin rival; no muta la entrada |
| `app/api/…/inscripciones/route.test.ts` | Los Route Handlers con `Request` reales: 201/400/404/409/422, email duplicado con otras mayúsculas, última plaza, plazo vencido con reloj fijado, y que el `GET` no filtra emails |
| `components/FormularioInscripcion.test.tsx` | Con Testing Library, como lo usaría una persona: errores y foco, sugerencia de categoría, éxito con formulario vacío y `router.refresh()`, 409 en su campo, sin red, respuesta con contrato roto, categorías completas deshabilitadas, velada cerrada |

Decisiones:

- En el test del formulario, **`fetch` se redirige a los Route Handlers reales**, no a respuestas inventadas. Si el formulario y el API dejan de entenderse, el test falla.
- Solo se simulan dos cosas de Next que no existen fuera de una petición: `useRouter` y `connection()`. El almacén y la lógica son los de verdad (se reinician antes de cada test).
- El tiempo se fija con `vi.setSystemTime` para que los tests no caduquen cuando pasen las fechas de las veladas.
- Comprobé que los tests **fallan cuando deben**: al quitar `.toLowerCase()` del esquema fallan 3 (normalización, duplicado y el payload del formulario).
- Los Server Components asíncronos (`page.tsx`) no se prueban con Vitest porque no los soporta, como dice la propia guía de Next. Se verificaron en el navegador con Playwright (las capturas salen de ahí) y con `curl`.

## ★ Bonus: despliegue en Vercel

Pasos (hay que hacerlos con la cuenta del alumno):

1. Entrar en [vercel.com](https://vercel.com) con GitHub.
2. **Add New → Project** e importar este repositorio. Vercel detecta Next.js solo: no hay que tocar nada (ni variables de entorno).
3. **Deploy**. Cada push a `main` vuelve a desplegar y cada PR tiene su URL de vista previa.
4. Copiar la URL de producción en la línea «Producción» del principio de este README.

Ojo con lo que verás en producción: ver la limitación del almacén en memoria aquí abajo.

## Limitaciones conocidas

- **Los datos viven en memoria.** En local funciona como una base de datos. En Vercel, cada instancia serverless tiene su propia memoria y se recicla, así que **una inscripción nueva puede no verse desde otra instancia o desaparecer al rato**. Para producción de verdad habría que cambiar solo `src/server/almacen.ts` por una base de datos (Postgres, Redis…); el resto de la app no sabe dónde se guardan los datos. No lo he hecho porque exige una cuenta externa y la práctica no lo pide.
- **No hay autenticación**: cualquiera puede inscribir a cualquiera, el email no se verifica y no hay límite de peticiones. Para una práctica vale; para algo real, no.
- El emparejamiento es **voraz** (empareja con el siguiente compatible más cercano). No garantiza el máximo de combates posible, pero con 2–8 púgiles por categoría basta y se explica en dos líneas.
- La tabla de categorías y las reglas de nivel son simplificadas y propias de la práctica, no de ninguna federación. Veladas, recintos y púgiles son inventados.

## Declaración de uso de IA

Este proyecto se ha hecho **con un agente de código** (Claude Code). Las instrucciones, los errores del agente y la supervisión están en [DECLARACION_IA.md](DECLARACION_IA.md).

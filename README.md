# Escáner Pymes

Herramienta web para que un negocio local escriba su dominio y reciba, en menos de 20 segundos, un informe claro y sin tecnicismos sobre:

1. **Certificado SSL/TLS**: validez, emisor, días hasta la caducidad, cadena, nombre, versión de TLS, redirección de HTTP a HTTPS y quién puede emitir certificados (CAA).
2. **Cabeceras de seguridad**: HSTS, CSP, `X-Content-Type-Options`, `X-Frame-Options`/`frame-ancestors`, `Referrer-Policy`, `Permissions-Policy`, las cabeceras que revelan demasiado, `security.txt` y los atributos de las cookies.
3. **Correo y suplantación**: emails expuestos en la web, MX, SPF, DMARC, DKIM, MTA-STS, TLS-RPT y BIMI.
4. **Cookies y RGPD (orientativo)**: cookies y scripts de terceros antes del consentimiento, banner/CMP y enlaces a la política de privacidad, la de cookies y el aviso legal (LSSI-CE).

> Los resultados sobre RGPD y cookies son orientativos y no sustituyen el asesoramiento legal.

## Principios

- **Solo análisis pasivo**: lo mismo que vería un navegador. Sin escaneo de puertos, sin fuerza bruta y como mucho 8 páginas por dominio.
- **Protección contra SSRF**: se rechazan IPs privadas, de loopback, link-local y de metadatos, también tras cada redirección.
- **Privacidad**: no se guardan los dominios analizados ni las IPs más allá del rate limit, y no hay cookies que no sean técnicas.

## Stack

| Pieza          | Elección                                                   |
| -------------- | ---------------------------------------------------------- |
| Framework      | Next.js 15 (App Router) + React 19                         |
| Lenguaje       | TypeScript estricto (`noUncheckedIndexedAccess`)           |
| Estilos        | Tailwind CSS 4                                             |
| Comprobaciones | Route Handlers en runtime Node.js (`node:tls`, `node:dns`) |
| Validación     | zod                                                        |
| Tests          | Vitest + cobertura v8 (umbral del 80 % en `src/lib`)       |
| Calidad        | ESLint (`next/core-web-vitals`) + Prettier                 |
| CI             | GitHub Actions: lint, tipos, tests y build en cada PR      |
| Despliegue     | Vercel                                                     |

## Estructura

```
src/
  app/            páginas y rutas de API
  lib/
    types.ts      contrato común Finding
    findings.ts   utilidades: orden por gravedad, agrupado, hallazgo de error
    checks/       ssl, headers, email, privacy        (PR 3-5)
    net/          safeFetch con protección SSRF        (PR 2)
    data/         catálogo de cookies y textos de solución
tests/            tests unitarios con fixtures, sin red real
```

## Desarrollo

Requiere Node.js 20.18 o superior.

```bash
npm install
npm run dev          # http://localhost:3000
npm run lint         # ESLint + Prettier
npm run typecheck
npm test
npm run test:coverage
npx playwright-core install --only-shell chromium  # solo para los tests del navegador (tests/browser)
npm run test:e2e     # interfaz con Chromium real (antes: npm run build y npx playwright install chromium)
npm run test:network # contra webs y DNS reales (badssl.com, google.com, github.com); necesita Internet
npm run build
```

Los tests de la interfaz (`e2e/`, Playwright) arrancan el build de producción y simulan `/api/scan`: análisis, registros DNS, email, historial y evolución, comparación, enlace compartido, glosario (ratón, teclado y toque en móvil), movimiento reducido, ausencia de scroll horizontal y de errores en la consola, y accesibilidad WCAG A/AA con axe en todas las páginas y en un informe. Van en un job propio del CI.

Los tests unitarios no salen a Internet: usan respuestas simuladas y un servidor TLS local con un certificado autofirmado solo para tests (`tests/fixtures/tls`). Los de `tests/network` van en un workflow aparte (`.github/workflows/network.yml`: en cada PR, en cada subida a `main`, cada lunes y a mano), para que el CI principal no dependa de webs ajenas.

## Despliegue en Vercel

1. En [vercel.com/new](https://vercel.com/new), importa el repositorio `dftii/escanner_pymes`.
2. Vercel detecta Next.js automáticamente; no hace falta cambiar nada.
3. Cada PR genera un despliegue de vista previa y cada merge en `main` despliega en producción.

Variables de entorno (se irán añadiendo en cada hito):

| Variable                   | Uso                                                                | Por defecto             |
| -------------------------- | ------------------------------------------------------------------ | ----------------------- |
| `UPSTASH_REDIS_REST_URL`   | Rate limit compartido entre instancias (opcional, plan gratis)     | sin definir → memoria   |
| `UPSTASH_REDIS_REST_TOKEN` | Token de Upstash                                                   | sin definir             |
| `RATE_LIMIT_SALT`          | Sal para el hash de la IP (la IP nunca se guarda en claro)         | derivada / aleatoria    |
| `ENABLE_HEADLESS`          | Activa el análisis de cookies con navegador (fase 2)               | `false`                 |
| `LEGAL_NOMBRE`             | Nombre y apellidos del titular (aviso legal y privacidad)          | pendiente (se resalta)  |
| `LEGAL_NIF`                | NIF del titular                                                    | pendiente (se resalta)  |
| `LEGAL_DOMICILIO`          | Dirección postal del titular                                       | pendiente (se resalta)  |
| `LEGAL_EMAIL`              | Email de contacto y para ejercer los derechos RGPD                 | pendiente (se resalta)  |
| `LEGAL_HOSTING`            | Proveedor de hosting que aparece en la política de privacidad      | `Vercel Inc. (EE. UU.)` |
| `CHROMIUM_PATH`            | Ruta al ejecutable de Chromium para la fase 2                      | el de Playwright        |
| `DNS_SERVERS`              | Servidores DNS para los checks de correo, p. ej. `1.1.1.1,8.8.8.8` | los del sistema         |

**Fase 2 en producción.** Vercel no trae Chromium, así que con `ENABLE_HEADLESS=true` hay que darle uno con `CHROMIUM_PATH` (por ejemplo, el paquete `@sparticuz/chromium` descomprimido en `/tmp`) o, más sencillo, desplegar en un servidor o contenedor con Chromium instalado (`npx playwright-core install --with-deps --only-shell chromium`). Cada navegador usa unos 150 MB de memoria y añade entre 3 y 20 s al análisis; sin la variable, la herramienta funciona igual que antes.

Si conectas Upstash desde el Marketplace de Vercel (Storage → Upstash for Redis), la integración crea `KV_REST_API_URL` y `KV_REST_API_TOKEN`: también sirven, no hace falta renombrarlas.

Sin Upstash el límite (5 análisis cada 10 minutos por IP) se guarda en la memoria de cada instancia de Vercel: funciona, pero no se comparte entre instancias.

## API

`POST /api/scan` con `{ "domain": "minegocio.es", "consent": true }`.

| Respuesta | Cuándo                                                      |
| --------- | ----------------------------------------------------------- |
| `200`     | Flujo NDJSON con el progreso (ver abajo)                    |
| `400`     | Dominio no válido, IP, dominio interno o sin consentimiento |
| `404`     | El dominio no existe                                        |
| `429`     | Límite superado (cabecera `Retry-After`)                    |

Los errores previos al análisis siempre tienen la forma `{ error: { code, message } }`, con `message` en español y listo para mostrar.

Con `200` la respuesta es `application/x-ndjson`, con un evento JSON por línea (`src/lib/scanStream.ts`), para mostrar el progreso real:

```
{"type":"category","category":"ssl","findings":[…]}
{"type":"category","category":"headers","findings":[…]}
…
{"type":"done","result":{"domain","scannedAt","finalUrl","durationMs","findings","notices"}}
```

## Informe

**Plan de acción** (`src/lib/actionPlan.ts`): los fallos y avisos se ordenan por peso, gravedad y esfuerzo (`quick` ≈ 15 min, `medium` ≈ 1 h, `expert`) en tres grupos: **críticos** (fallos de peso ≥ 3), **arreglos rápidos** y **después**. Cada elemento enlaza a su hallazgo.

**Qué dice la ley** (`src/lib/data/legal.ts`): los hallazgos con implicación legal muestran la norma (LSSI-CE arts. 10 y 22.2, RGPD arts. 13, 32, 33-34), la exposición máxima y qué significa para el negocio; los de suplantación o hackeo, el riesgo económico. Son cuantías máximas y orientativas, con aviso de que no es asesoramiento legal. Se calculan a partir del id del hallazgo, así que funcionan también con informes guardados o compartidos.

**Registros recomendados** (`src/lib/dnsRecords.ts`): cuando SPF o DMARC fallan, el hallazgo trae el registro TXT exacto (`records`), con botones para copiar el nombre y el valor:

- SPF: `-all` si el dominio no tiene correo; el `include:` del proveedor detectado por los MX (Google, Microsoft 365, Zoho, OVH, IONOS, Hostinger, GoDaddy, Proton) o `mx` si no se conoce; si ya hay uno o varios, se unen sus mecanismos en uno solo terminado en `~all`. Con demasiadas consultas no se propone nada: hay que decidir qué quitar.
- DMARC: `p=reject` directo si el dominio no envía correo; si no, plan en tres pasos (`none` con informes → `quarantine` → `reject`), empezando por el siguiente al actual. En subdominios que heredan, la propuesta va en el dominio principal.
- El primer registro se añade al resumen copiado y al email, para pasárselo al informático.

- **Descargar PDF**: PDF ejecutivo generado en el servidor (`POST /api/report/pdf`, `@react-pdf/renderer`, sin Chromium). Portada con nota, **resumen ejecutivo** (con reglas fijas, sin IA), plan de acción, tabla de **exposición legal** y detalle. Acepta marca blanca (`branding`: nombre, color y contacto; sin interfaz todavía). No guarda nada: el informe viaja desde el navegador y se valida como el historial; máximo 600 KB y 20 PDF cada 10 min por IP. Si falla, se abre la vista de impresión del navegador.
- **Copiar resumen**.
- **Configuración lista para copiar** en los avisos de cabeceras: el fragmento exacto para Nginx, Apache/LiteSpeed (`.htaccess`), Vercel (`vercel.json`), Netlify (`_headers`) o IIS (`web.config`), según el servidor que se detecta en las cabeceras (si no se reconoce, Nginx y Apache en pestañas). La CSP se propone en modo `Report-Only` para no romper nada.
- **Enviar a mi informático**: las tareas ordenadas por prioridad, con pasos, registros DNS y datos técnicos, por WhatsApp (versión corta), correo o copiadas en Markdown (versión completa, lista para un gestor de incidencias). Se genera en el navegador.
- **Enviar por email**: enlace `mailto:` con el resumen (`mailtoHref`, recortado a ~1900 caracteres). Abre el programa de correo del usuario; no hay envío desde el servidor ni proveedor de correo.
- **Historial** (`src/lib/history.ts`): con "Guardar en este navegador" el informe completo se guarda en `localStorage` (máximo 20; si se llena, se descartan los más antiguos). Se pueden volver a abrir o borrar, y al ver un informe de un dominio con otro anterior guardado aparece la tabla **Evolución**.
- **Copiar enlace** (`src/lib/share.ts`): el informe va comprimido (`deflate-raw`, sin `evidence`) en el fragmento de la URL (`/#r=…`), que el navegador no envía al servidor: no se guarda nada en ningún sitio. Al abrirlo se descomprime con un tope de tamaño (contra bombas de compresión) y se valida con un esquema estricto (`src/lib/reportSchema.ts`, el mismo que usa el historial); si no es válido, se muestra un error. Un aviso indica que es un informe compartido y permite volver a analizar el dominio.
- **Glosario** (`src/lib/glossary.ts`): los términos técnicos de los hallazgos (SSL, HSTS, CSP, SPF, DKIM, DMARC, RGPD, cookies, phishing…) llevan una explicación de una línea al pasar el ratón, enfocar con el teclado o tocar en el móvil; solo la primera vez que aparecen en cada hallazgo. El globo usa la Popover API (capa superior, no lo recortan los desplegables). Página completa en `/glosario`.
- **Compárate con otra web**: analiza un segundo dominio (cuenta para el límite y pide el mismo consentimiento) y muestra las notas lado a lado (`compareReports`).

## Tema claro y oscuro

Por defecto la web sigue al sistema (`prefers-color-scheme`) y cambia sola si el sistema cambia. Un botón redondo arriba a la derecha, junto al idioma, muestra un **sol** (modo claro) o una **luna** (modo oscuro) y alterna entre los dos con una animación: el icono que sale gira y se encoge, el que entra gira y crece, y los colores de la página cambian suavemente. Con movimiento reducido, el cambio es instantáneo.

- La elección se guarda solo en `localStorage` (`escaner-pymes:tema`), sin cookies. Si coincide con el tema del sistema, se borra y se vuelve a seguir al sistema.
- El modo oscuro de Tailwind depende de `data-theme` en `<html>` (`@custom-variant dark` en `globals.css`). Un script mínimo en el `<head>`, con el nonce de la CSP (`src/lib/theme.ts`), lo pone antes de pintar: sin parpadeo. El icono lo decide el CSS, así que es correcto desde el primer pintado.
- Al imprimir o guardar el PDF se usa siempre el tema claro.
- El cambio de tema usa View Transitions: el tema nuevo se revela en círculo desde el botón, encima de una imagen fija del anterior (los textos nunca desaparecen). Con movimiento reducido (p. ej. Windows con «Efectos de animación» desactivados) es un fundido sin desplazamientos, y en navegadores sin View Transitions, un fundido con una capa del color anterior. Al navegar entre páginas (idioma, glosario, legales) hay un fundido corto en lugar de un recargado brusco, y las animaciones de entrada solo se ven al llegar a la web desde fuera (`no-intro`, según `document.referrer`, sin guardar nada).

## Idiomas

La web y el informe están en **español** (`/`), **catalán** (`/ca`) e **inglés** (`/en`), con un selector arriba a la derecha. El idioma va en la dirección: sin cookies ni almacenamiento.

- Rutas: las páginas viven en `src/app/[lang]/`. El middleware sirve el español sin prefijo (por dentro, `/es/...`) y redirige `/es/...` a la versión sin prefijo. Las páginas legales y el glosario usan el mismo nombre en los tres idiomas (`/ca/privacidad`, `/en/glosario`).
- Informe: `POST /api/scan` acepta `locale` y cada check genera sus textos en ese idioma. Los textos están en catálogos tipados (`messages()` en `src/lib/i18n.ts`): catalán e inglés deben tener las mismas claves que el español o no compila.
- Catálogos: checks (`src/lib/checks/*.messages.ts` y en cada check), pasos para arreglar (`src/lib/data/remediation.{ca,en}.ts`), interfaz (`src/lib/ui.ts`), glosario (`src/lib/glossary.i18n.ts`), errores (`src/lib/net/errorMessages.ts`).
- Las páginas legales en catalán e inglés indican que, en caso de discrepancia, prevalece la versión en castellano.
- SEO: canónica y `hreflang` por página, `x-default` al español, y sitemap con las tres versiones.
- Tests: cada mensaje de cada catálogo en los tres idiomas, nada sin traducir (salvo una lista revisada de textos que se escriben igual), un análisis completo en inglés y en catalán sin restos de español, y tests de interfaz en `/ca` y `/en`.

## SEO

- `metadataBase`, título por página, URL canónica, Open Graph y tarjeta grande de X/Twitter (`src/app/layout.tsx`).
- URL pública (`src/lib/site.ts`): `NEXT_PUBLIC_SITE_URL` si se define, si no `VERCEL_PROJECT_PRODUCTION_URL` (la pone Vercel), si no `https://escanner-pymes.vercel.app`.
- `/robots.txt` (bloquea `/api/`) y `/sitemap.xml` con las páginas públicas.
- Imagen para compartir generada (`src/app/opengraph-image.tsx`, 1200×630) e icono (`src/app/icon.svg`).
- Preguntas frecuentes en la portada con datos estructurados `WebApplication` y `FAQPage` (JSON-LD: bloque de datos que el navegador no ejecuta, sin nonce).

## Animaciones

Solo CSS (más un contador con `requestAnimationFrame`), sin librerías: subrayado dibujado a mano en el titular, entrada escalonada del texto, cinta continua con las comprobaciones (con botón de pausa, WCAG 2.2.2), tarjetas con rebote al pasar el ratón, aparición al hacer scroll (`animation-timeline: view()` donde el navegador lo admite), notas que "saltan" al aparecer y nota global que cuenta hasta su valor, con un anillo que se rellena hasta la puntuación. Además: barra de progreso real durante el análisis, despliegue suave de los hallazgos (`interpolate-size`), fondo con dos manchas de color que se mueven muy despacio, sacudida única en los errores y confirmaciones al copiar o guardar. Todo está dentro de `prefers-reduced-motion: no-preference` y solo anima `transform`, `opacity` o trazos SVG: sin saltos de maquetación (CLS 0) y el titular no se anima, para no retrasar el LCP.

## Puntuación

`src/lib/scoring.ts` da una nota de la A a la F por categoría y otra global:

- Cada hallazgo puntúa: `ok` 100, `warning` 50, `fail` 0 e `info` 100 (80 si propone una mejora). Los `error` no cuentan.
- Cada comprobación tiene un peso. Las críticas (peso 3 o más, como certificado caducado, SPF, DMARC o cookies sin consentimiento) limitan la categoría a una **D** si fallan.
- Si no hay datos de al menos la mitad del peso de una categoría, se muestra "sin datos" en lugar de una nota engañosa.
- La nota global pondera: SSL 30 %, correo 25 %, RGPD 25 % y cabeceras 20 %.
- Tramos: A ≥ 90 · B ≥ 75 · C ≥ 60 · D ≥ 45 · E ≥ 30 · F < 30.

## Seguridad de la propia web

- **CSP estricta con nonce** por petición (`src/middleware.ts`, `src/lib/csp.ts`): `script-src 'self' 'nonce-…' 'strict-dynamic'` sin `unsafe-inline`, `frame-ancestors 'none'` y `object-src 'none'`. La API lleva `default-src 'none'`.
- HSTS, `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy` y sin `X-Powered-By`.
- Sin cookies ni scripts de terceros. `localStorage` solo si el usuario pulsa "Guardar en este navegador" (historial local, exento de consentimiento por el art. 22.2 LSSI).
- `tests/csp.test.ts` y `tests/selfscan.test.ts` comprueban que la web aprueba sus propios checks de cabeceras y de RGPD.

> **Antes de publicar:** define `LEGAL_NOMBRE`, `LEGAL_NIF`, `LEGAL_DOMICILIO` y `LEGAL_EMAIL` en Vercel. Los datos del titular no se guardan en el repositorio; mientras falte alguno, `/aviso-legal` y `/privacidad` lo muestran resaltado en amarillo. La mención a Upstash aparece sola si `UPSTASH_REDIS_REST_URL` está definida. Tras cambiar las variables, vuelve a desplegar.

## Comprobaciones

Cada hallazgo tiene `id`, `category`, `status` (`ok`, `warning`, `fail`, `info`, `error`), `title`, `detail`, `risk` y `fix` (pasos concretos para WordPress, cPanel, Plesk, Wix o Shopify, definidos en `src/lib/data/remediation.ts`).

**Certificado SSL** (`src/lib/checks/ssl.ts`)

| id                  | Qué revisa                                                                                                                                                                                                      |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ssl.no_https`      | La web no acepta conexiones seguras                                                                                                                                                                             |
| `ssl.trust`         | Certificado de confianza (o `ssl.untrusted` / `ssl.chain` si no lo es)                                                                                                                                          |
| `ssl.expiry`        | Días hasta la caducidad: fallo si quedan 7 o menos, aviso si quedan 21 o menos                                                                                                                                  |
| `ssl.hostname`      | El certificado incluye el dominio                                                                                                                                                                               |
| `ssl.www`           | La versión con o sin `www` también tiene un certificado válido (solo en el dominio principal, no en subdominios)                                                                                                |
| `ssl.mixed_content` | Recursos por `http://` en las páginas `https` revisadas: scripts, estilos e iframes (fallo, el navegador los bloquea) o imágenes y vídeo (aviso). Se da por bueno si la página pide `upgrade-insecure-requests` |
| `ssl.protocol`      | TLS 1.2 o 1.3 (fallo con TLS 1.0/1.1)                                                                                                                                                                           |
| `ssl.redirect`      | `http://` lleva a `https://`                                                                                                                                                                                    |

**Cabeceras de seguridad** (`src/lib/checks/headers.ts`): HSTS (con un mínimo de 6 meses), CSP (avisa si permite `'unsafe-inline'` sin nonce), `X-Content-Type-Options`, protección frente a incrustación (`X-Frame-Options` o `frame-ancestors`), `Referrer-Policy`, `Permissions-Policy` y cabeceras que revelan versiones (`Server`, `X-Powered-By`…).

**Comprobaciones de refuerzo** (`src/lib/checks/hardening.ts`): cierran puertas, pero no son fallos graves; si faltan son `info` con pasos (restan poco).

| id                     | Peso | Qué revisa                                                                                                                                                    |
| ---------------------- | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ssl.caa`              | 1    | Registros CAA del dominio o de sus padres hasta el principal (RFC 8659); cuenta si limitan `issue`/`issuewild`                                                |
| `headers.security_txt` | 0.5  | `/.well-known/security.txt` en texto plano con `Contact` y `Expires` vigente (RFC 9116). Aviso si ha caducado; se descarta el HTML que devuelven algunas webs |
| `headers.cookie_flags` | 1    | Cookies del servidor: `Secure` en https, `HttpOnly` en las de sesión (no en las anti-CSRF) y `SameSite`. Sin cookies no aparece                               |
| `email.mta_sts`        | 1    | TXT `_mta-sts` y la política en `https://mta-sts.<dominio>/.well-known/mta-sts.txt` (sin redirecciones): modo y que cubra todos los MX. Solo si hay correo    |
| `email.tls_rpt`        | 0.5  | TXT `_smtp._tls` con `v=TLSRPTv1` y `rua`. Solo si hay correo                                                                                                 |
| `email.bimi`           | 0    | TXT `default._bimi`: informativo, no puntúa                                                                                                                   |

La propia web publica su `security.txt` (`src/app/.well-known/security.txt/route.ts`) con el email de `LEGAL_EMAIL` (si está) y los avisos privados de GitHub.

**Gestor de contenidos** (`src/lib/checks/cms.ts`, `headers.cms`, peso 3): WordPress, Joomla o Drupal y su versión, vistos en la home (`meta generator`, `X-Generator`, `?ver=` de `/wp-includes/` sin contar jQuery), sin pedir rutas extra a la web. WordPress se compara con la API oficial (`api.wordpress.org`, caché de 6 h): fallo si va 2 o más ramas por detrás, aviso con una rama o un parche pendiente, informativo si está al día o no se ve la versión. Drupal anterior al 10: fallo (sin soporte). Si la API no responde, se informa sin juzgar la versión.

**Correo y suplantación** (`src/lib/checks/emailDns.ts`, `emailExposure.ts`). Se revisa el dominio sin `www.`:

| id              | Qué revisa                                                                                                                                                                                            |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `email.mx`      | Si el dominio recibe correo y con qué proveedor (Google Workspace, Microsoft 365, OVH, IONOS…)                                                                                                        |
| `email.spf`     | Si existe y es único, el `all` final (`-all`, `~all`, `?all`, `+all`) y las consultas DNS que hace (máximo 10, siguiendo `include` y `redirect`)                                                      |
| `email.dmarc`   | Si existe, su política (`none`, `quarantine`, `reject`), si se aplica al 100 % y si pide informes (`rua`). Un subdominio sin registro propio hereda el del dominio principal (`sp=` o `p=`, RFC 7489) |
| `email.dkim`    | Firma DKIM con los selectores habituales; si no aparece es `info`, porque puede usar otro selector                                                                                                    |
| `email.exposed` | Emails legibles por robots en la home y en las páginas extra revisadas (ver abajo)                                                                                                                    |

En `email.exposed` se tiene en cuenta que la LSSI obliga a publicar un email de contacto: un buzón genérico del dominio (info@, contacto@) es `info`, y las direcciones personales o de Gmail/Hotmail son `warning`. Las direcciones protegidas por Cloudflare cuentan como protegidas.

**Cookies y RGPD, fase 1** (`src/lib/checks/privacy.ts`, catálogos en `src/lib/data/known-cookies.ts`). Sin navegador: se analiza lo que envía el servidor al entrar sin aceptar nada.

| id                       | Qué revisa                                                                                                                                                                                                                            |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `privacy.cookies`        | Cookies del servidor (también en las redirecciones) clasificadas en técnicas, de preferencias, de analítica, de publicidad o desconocidas                                                                                             |
| `privacy.trackers`       | Scripts de seguimiento en el HTML inicial (GA, GTM, Meta Pixel, Hotjar, Clarity, LinkedIn, TikTok, YouTube…), distinguiendo los bloqueados por el CMP (`type="text/plain"`) y Google Consent Mode con `denied`                        |
| `privacy.banner`         | Gestor de consentimiento conocido (Cookiebot, OneTrust, CookieYes, Complianz, iubenda, Usercentrics…) o aviso casero                                                                                                                  |
| `privacy.legal_notice`   | Enlace al aviso legal (LSSI art. 10)                                                                                                                                                                                                  |
| `privacy.privacy_policy` | Enlace a la política de privacidad (RGPD art. 13)                                                                                                                                                                                     |
| `privacy.cookie_policy`  | Enlace a la política de cookies (obligatoria si hay cookies que requieren consentimiento)                                                                                                                                             |
| `privacy.forms`          | Formularios de las páginas revisadas: envío por http, sin información de protección de datos o con casillas de publicidad premarcadas                                                                                                 |
| `privacy.breaches`       | Filtraciones de datos públicas con origen en el dominio, según Have I Been Pwned (`/api/v3/breaches?domain=`, sin clave). Aviso si hay alguna de los últimos 3 años; informativo si son antiguas. Solo se envía el nombre del dominio |

El informe incluye el aviso de que estos resultados son orientativos y no sustituyen el asesoramiento legal (`notices`). La fase 1 no ve las cookies que crean los scripts al ejecutarse: las cubre indirectamente detectando los scripts.

**Cookies y RGPD, fase 2** (`src/lib/checks/browserCookies.ts`, opcional con `ENABLE_HEADLESS=true`). Abre la web en un Chromium real (`playwright-core`), sin aceptar nada, sin hacer clic y sin enviar formularios, espera a que la red se calme y lee las cookies que han creado los scripts.

| id                   | Qué revisa                                                                                                                                                                  |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `privacy.cookies_js` | Cookies creadas al ejecutar la página: falla con las de analítica, publicidad o de terceros sin clasificar. No repite las que ya evaluó `privacy.cookies`. Peso 3 (crítica) |

Si el navegador no puede abrir la web o está ocupado (como mucho 2 a la vez por instancia), el hallazgo sale como `error` y no cuenta para la nota. Cada análisis usa un contexto vacío que se cierra al terminar, sin service workers, descargas ni permisos; las ventanas emergentes se cierran y los diálogos se descartan.

Además de la home se revisan hasta 3 páginas de contacto, aviso legal o privacidad y hasta 4 páginas de contenido enlazadas desde el menú (`findInternalPages`: sin ficheros, zonas privadas, carrito ni URLs con parámetros), 8 como mucho. Se descargan una sola vez y las comparten los checks de correo y de RGPD: los emails visibles, los formularios, los scripts de seguimiento y las cookies del servidor se buscan en todas ellas. El banner y los enlaces legales se miran en la home.

La página de inicio se descarga una sola vez y la comparten todos los checks. Se acepta un certificado inválido solo para leerla, de modo que una web con el SSL roto también recibe el análisis de cabeceras.

## Protección contra SSRF

Todas las peticiones salientes pasan por `src/lib/net/safeFetch.ts`:

- Solo `http`/`https` en los puertos 80 y 443, sin credenciales en la URL.
- Cada salto de redirección (máximo 5) se vuelve a validar.
- La IP se comprueba **en el momento de conectar** (lookup propio en el `Agent` de undici), así que un cambio de DNS entre la validación y la conexión (DNS rebinding) no sirve.
- Si alguna de las IPs del dominio es interna se rechaza entero. Se bloquean rangos privados, loopback, link-local (metadatos cloud), CGNAT, documentación, multicast y las IPv6 que llevan dentro una IPv4 interna.
- 8 s de timeout por petición y como mucho 2 MB de cuerpo.

El navegador headless (fase 2) conecta por su cuenta, así que no basta con revisar las URLs antes de pedirlas. Por eso se lanza con `--proxy-server` apuntando a un proxy local (`src/lib/net/egressProxy.ts`) que abre él mismo cada conexión con el mismo lookup seguro: la IP se valida al conectar también para el navegador, incluidas las peticiones a `localhost` (`<-loopback>` anula la excepción por defecto de Chromium). Solo deja salir a los puertos 80 y 443, como mucho 32 conexiones a la vez y 20 MB en total por análisis.

## Hoja de ruta

- [x] PR 1: scaffolding, CI y README
- [x] PR 2: `safeFetch` con protección SSRF, validación de dominio y rate limiting
- [x] PR 3: checks de SSL y de cabeceras
- [x] PR 4: check de correo (DNS y emails expuestos)
- [x] PR 5: check de cookies y RGPD (fase 1)
- [x] PR 6: puntuación, interfaz completa y vista imprimible
- [x] PR 7: navegador headless para cookies (fase 2), detrás de `ENABLE_HEADLESS`

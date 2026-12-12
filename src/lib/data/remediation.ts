import type { Locale } from '../i18n';
import { REMEDIATION_CA } from './remediation.ca';
import { REMEDIATION_EN } from './remediation.en';

/**
 * Pasos para arreglar cada problema, en lenguaje llano y por plataforma.
 * Se agrupan por id de hallazgo para poder revisarlos todos en un sitio.
 */
export const REMEDIATION = {
  // ─── SSL ────────────────────────────────────────────────────────────────
  'ssl.no_https': [
    'Activa un certificado SSL gratuito: en cPanel ve a "SSL/TLS Status" o "Let\'s Encrypt"; en Plesk, a "Let\'s Encrypt" en tu dominio.',
    'En Wix y Shopify el certificado es automático: comprueba en el panel que el dominio está bien conectado.',
    'Si no encuentras la opción, pide a tu proveedor de hosting que active "HTTPS con Let\'s Encrypt".',
  ],
  'ssl.untrusted': [
    "Sustituye el certificado por uno de una autoridad reconocida. Let's Encrypt es gratuito y lo ofrecen casi todos los hostings.",
    'En cPanel: "SSL/TLS Status" → "Run AutoSSL". En Plesk: "Let\'s Encrypt" → "Instalar".',
    "Si el certificado lo instaló alguien a mano, pídele que lo renueve con Let's Encrypt y active la renovación automática.",
  ],
  'ssl.chain': [
    'Falta el certificado intermedio. Al instalar el certificado, pega también el "CA bundle" o "cadena" que te dio el emisor.',
    'En cPanel: "SSL/TLS" → "Manage SSL sites" → rellena el campo "Certificate Authority Bundle".',
    "Si usas Let's Encrypt con AutoSSL, vuelve a emitirlo: la cadena se instala sola.",
  ],
  'ssl.expiry': [
    'Renueva el certificado cuanto antes desde el panel de tu hosting.',
    'Activa la renovación automática (AutoSSL en cPanel, "Mantener protegido" en Plesk) para que no vuelva a pasar.',
    'Wix y Shopify lo renuevan solos: si caduca, revisa que el dominio siga apuntando a ellos.',
  ],
  'ssl.hostname': [
    'Vuelve a emitir el certificado incluyendo todos los nombres de tu web (con y sin www).',
    'En cPanel/Plesk, al emitir con Let\'s Encrypt marca la opción de incluir "www".',
    'En Wix y Shopify, conecta ambas versiones del dominio desde el panel de dominios.',
  ],
  'ssl.www': [
    'Incluye la versión con y sin www en el certificado, o haz que una redirija a la otra.',
    'En cPanel/Plesk, emite el certificado de Let\'s Encrypt marcando también "www".',
  ],
  'ssl.protocol': [
    'Pide a tu hosting que desactive TLS 1.0 y 1.1 y deje solo TLS 1.2 y 1.3.',
    'En Plesk: "Herramientas y configuración" → "Configuración de SSL/TLS". En servidores propios, ajusta "ssl_protocols" (nginx) o "SSLProtocol" (Apache).',
  ],
  'ssl.mixed_content': [
    'Cambia "http://" por "https://" en esas direcciones (casi todos los servicios ya funcionan con https).',
    'WordPress: el plugin "Better Search Replace" cambia de golpe las URLs antiguas en la base de datos; revisa también el tema y los widgets.',
    'Si un recurso solo existe por http, descárgalo y súbelo a tu propia web, o busca una alternativa.',
    'Como red de seguridad, añade la cabecera "Content-Security-Policy: upgrade-insecure-requests".',
  ],
  'ssl.redirect': [
    'Haz que tu web lleve siempre a la versión segura (https).',
    'WordPress: en "Ajustes" → "Generales" pon las dos direcciones con https:// y activa un plugin como "Really Simple SSL".',
    'cPanel: "Dominios" → activa "Forzar redirección HTTPS". Plesk: "Configuración de hosting" → "Redirección permanente 301 de HTTP a HTTPS".',
    'Wix y Shopify lo hacen solos al tener el SSL activo.',
  ],

  // ─── Cabeceras ──────────────────────────────────────────────────────────
  'headers.hsts': [
    'Añade la cabecera: Strict-Transport-Security: max-age=31536000; includeSubDomains',
    'WordPress: plugins como "Really Simple SSL" o "Headers Security Advanced & HSTS WP" la activan con un clic.',
    'cPanel/Apache: en .htaccess añade: Header always set Strict-Transport-Security "max-age=31536000; includeSubDomains"',
    'Plesk: "Configuración de hosting" → activa "HSTS". Shopify y Wix ya la envían.',
  ],
  'headers.csp': [
    "Empieza con una política básica y ve ajustándola: Content-Security-Policy: frame-ancestors 'self'; object-src 'none'; base-uri 'self'",
    'Pruébala primero con "Content-Security-Policy-Report-Only" para no romper nada.',
    'WordPress: el plugin "Headers Security Advanced & HSTS WP" permite configurarla sin tocar código.',
  ],
  'headers.xcto': [
    'Añade la cabecera: X-Content-Type-Options: nosniff',
    'cPanel/Apache: en .htaccess añade: Header always set X-Content-Type-Options "nosniff"',
    'nginx: add_header X-Content-Type-Options "nosniff" always;',
  ],
  'headers.framing': [
    "Añade la cabecera: X-Frame-Options: SAMEORIGIN (o en la CSP: frame-ancestors 'self').",
    'cPanel/Apache: en .htaccess añade: Header always set X-Frame-Options "SAMEORIGIN"',
    'WordPress: los plugins de seguridad (Wordfence, "Headers Security Advanced") la incluyen.',
  ],
  'headers.referrer': [
    'Añade la cabecera: Referrer-Policy: strict-origin-when-cross-origin',
    'cPanel/Apache: en .htaccess añade: Header always set Referrer-Policy "strict-origin-when-cross-origin"',
  ],
  'headers.permissions': [
    'Añade la cabecera: Permissions-Policy: camera=(), microphone=(), geolocation=()',
    'Ajusta la lista si tu web sí usa alguna de esas funciones (por ejemplo, un mapa con tu ubicación).',
  ],
  'headers.disclosure': [
    'Oculta la versión del servidor y del lenguaje: no hace falta anunciar qué software usas.',
    'Apache: "ServerTokens Prod" y "ServerSignature Off". nginx: "server_tokens off;". PHP: "expose_php = Off" en php.ini.',
    'En hosting compartido, pídeselo al proveedor o usa un plugin de seguridad que quite "X-Powered-By".',
  ],

  // ─── Correo ─────────────────────────────────────────────────────────────
  'email.spf': [
    'Crea un registro TXT en el dominio (no en "www") con los servidores que envían tu correo y que termine en "-all" o "~all".',
    'Google Workspace: v=spf1 include:_spf.google.com ~all · Microsoft 365: v=spf1 include:spf.protection.outlook.com -all',
    'Correo del hosting (cPanel): "Correo electrónico" → "Entregabilidad del correo" → "Reparar" en SPF. Plesk: "Configuración DNS" del dominio.',
    'Si el dominio no envía correo: v=spf1 -all',
  ],
  'email.spf_multiple': [
    'Junta todos los registros que empiezan por "v=spf1" en uno solo, con todos los "include" y un único "-all" o "~all" al final.',
    'Ejemplo: v=spf1 include:_spf.google.com include:servers.mcsv.net ~all',
  ],
  'email.spf_lookups': [
    'Quita los "include" de servicios que ya no uses (antiguos boletines, CRM, hosting anterior).',
    'Sustituye "a" y "mx" por las IP concretas (ip4:…) si son pocas.',
    'Si aun así no llega, un servicio de "SPF flattening" puede resumirlo; pide ayuda a quien gestione tu dominio.',
  ],
  'email.spf_softfail': [
    'Cuando DMARC esté en "quarantine" o "reject", "~all" es suficiente.',
    'Si no tienes DMARC, cambia el final a "-all" una vez comprobado que todos tus envíos legítimos están incluidos.',
  ],
  'email.dmarc': [
    'Crea un registro TXT en "_dmarc.tudominio.es" con: v=DMARC1; p=none; rua=mailto:dmarc@tudominio.es',
    'Revisa los informes 2-4 semanas y, si tu correo legítimo pasa, sube a "p=quarantine" y después a "p=reject".',
    'Google Workspace, Microsoft 365, cPanel ("Entregabilidad del correo") y la mayoría de paneles DNS permiten añadirlo en minutos.',
  ],
  'email.dmarc_none': [
    'Revisa los informes DMARC (servicios gratuitos como dmarcian o Postmark los resumen) para confirmar que tus envíos legítimos pasan.',
    'Cambia la política a "p=quarantine" y, tras unas semanas sin problemas, a "p=reject".',
    'Quita "pct=" o ponlo a 100 para que se aplique a todos los correos.',
  ],
  'email.dkim': [
    'Activa la firma DKIM en tu proveedor de correo y publica el registro que te indique.',
    'Google Workspace: Consola de administración → Gmail → "Autenticar correo electrónico". Microsoft 365: Defender → "DKIM".',
    'cPanel: "Correo electrónico" → "Entregabilidad del correo". Plesk: "Configuración de correo" → "Usar DKIM".',
  ],
  'ssl.caa': [
    'Añade en el DNS de tu dominio un registro CAA con la autoridad que emite tu certificado, por ejemplo: 0 issue "letsencrypt.org".',
    "Si usas varias (p. ej. Let's Encrypt y la de tu CDN), añade un registro CAA por cada una. Mira el emisor de tu certificado en el apartado SSL.",
    'Opcional: añade 0 iodef "mailto:seguridad@tudominio.es" para que te avisen si alguien lo intenta.',
    'Cloudflare, IONOS, OVH y la mayoría de paneles DNS permiten el tipo CAA; si el tuyo no, pídeselo al proveedor.',
  ],
  'email.mta_sts': [
    'Publica la política en https://mta-sts.tudominio.es/.well-known/mta-sts.txt (con certificado válido) con: version: STSv1, mode: testing, una línea "mx:" por servidor de correo y max_age: 604800.',
    'Añade el registro TXT _mta-sts.tudominio.es con "v=STSv1; id=20260101" (cambia el id cada vez que modifiques la política).',
    'Tras unas semanas sin problemas en los informes TLS-RPT, cambia a mode: enforce.',
    'Google Workspace y Microsoft 365 lo admiten; la política la tienes que alojar tú (sirve un hosting estático gratuito).',
  ],
  'email.tls_rpt': [
    'Añade el registro TXT _smtp._tls.tudominio.es con: v=TLSRPTv1; rua=mailto:tls-reports@tudominio.es',
    'Crea ese buzón (o usa un servicio de informes) para recibir los avisos diarios de los grandes proveedores.',
  ],
  'headers.security_txt': [
    'Crea el archivo /.well-known/security.txt (texto plano) con al menos: Contact: mailto:seguridad@tudominio.es y Expires: con una fecha de dentro de menos de un año.',
    'Opcional: Preferred-Languages: es, en y Policy: con un enlace a cómo tratas los avisos.',
    'Pon un recordatorio para renovar la fecha "Expires" antes de que caduque.',
    'WordPress: hay plugins que lo generan; en cualquier hosting basta con subir el archivo a la carpeta .well-known.',
  ],
  'headers.cookie_flags': [
    'Añade "Secure" a todas las cookies (solo viajan por https) y "HttpOnly" a las de sesión (los scripts no pueden leerlas).',
    'Fija "SameSite=Lax" (o "Strict" en las de sesión) para frenar los ataques desde otras webs.',
    'PHP: session.cookie_secure = 1, session.cookie_httponly = 1 y session.cookie_samesite = "Lax" en php.ini.',
    'WordPress y la mayoría de tiendas lo hacen solos con https: si no, revisa los plugins que crean esas cookies.',
  ],
  'email.exposed': [
    'Usa un formulario de contacto en lugar de mostrar la dirección, o muestra solo un buzón genérico (info@, contacto@).',
    'Cloudflare (plan gratis): activa "Email Address Obfuscation" en "Scrape Shield".',
    'WordPress: plugins como "Email Address Encoder" ocultan las direcciones a los robots sin que lo noten tus clientes.',
    'Evita publicar direcciones personales (nombre.apellido@) o de Gmail/Hotmail: usa una de tu dominio.',
  ],

  // ─── Cookies y RGPD ─────────────────────────────────────────────────────
  'headers.cms': [
    'Haz una copia de seguridad completa (archivos y base de datos) y actualiza desde el escritorio de administración: Escritorio > Actualizaciones en WordPress.',
    'Actualiza también los plugins y el tema: suelen ser la puerta de entrada más habitual.',
    'Activa las actualizaciones automáticas de seguridad y borra los plugins que no uses.',
    'Si no te atreves, tu empresa de hosting o tu desarrollador lo hacen en poco tiempo; muchos hostings lo incluyen gratis.',
  ],
  'headers.cms_info': [
    'Mantén el núcleo, los plugins y el tema actualizados, con actualizaciones automáticas si puedes.',
    'Para no mostrar la versión en WordPress, los plugins de seguridad (Wordfence, Solid Security) tienen la opción de ocultarla.',
  ],
  'privacy.cookies': [
    'Instala un gestor de consentimiento (CMP) que bloquee estas cookies hasta que el usuario pulse "Aceptar".',
    'WordPress: Complianz, CookieYes o Cookiebot bloquean los scripts automáticamente. Shopify y Wix tienen banner propio en el panel.',
    'Si la cookie la pone tu propio servidor o un plugin, configúralo para que no la cree hasta tener consentimiento.',
  ],
  'privacy.cookies_unknown': [
    'Identifica para qué sirve cada cookie (tu desarrollador o el plugin que la crea te lo puede decir).',
    'Si es técnica (sesión, carrito, seguridad), no necesitas consentimiento: inclúyela en la política de cookies.',
    'Si es de analítica o publicidad, bloquéala hasta que el usuario acepte.',
  ],
  'privacy.cookies_js': [
    'Configura tu gestor de consentimiento para que bloquee los scripts de analítica y publicidad hasta que el usuario pulse "Aceptar" (no basta con mostrar el banner).',
    'Con Google Tag Manager, activa Consent Mode v2 con todo en "denied" por defecto y haz que las etiquetas esperen al consentimiento.',
    'Revisa los plugins que añaden píxeles (Facebook, TikTok, Hotjar…): muchos se cargan por su cuenta, fuera del gestor de consentimiento.',
    'Comprueba el resultado en una ventana privada: antes de aceptar, en las herramientas del navegador (Aplicación > Cookies) no debería haber cookies de terceros.',
  ],
  'privacy.trackers': [
    'Haz que estos scripts solo se carguen tras aceptar: los gestores de consentimiento (Cookiebot, Complianz, CookieYes…) lo hacen marcando cada script con su categoría.',
    'Con Google Tag Manager, activa Consent Mode v2 y configura los permisos por defecto como "denied".',
    'Si no usas los datos de alguna de estas herramientas, quítala: menos scripts, menos riesgo.',
  ],
  'privacy.banner': [
    'Instala un banner de cookies con botones de "Aceptar", "Rechazar" y "Configurar" en la primera capa, con el mismo peso visual.',
    'WordPress: Complianz o CookieYes (tienen versión gratuita). Shopify: "Privacidad de clientes" en Ajustes. Wix: "Banner de cookies" en Configuración.',
    'No vale un aviso del tipo "si sigues navegando aceptas": la AEPD exige una acción clara del usuario.',
  ],
  'privacy.legal_notice': [
    'Crea una página "Aviso legal" con: nombre o razón social, NIF/CIF, domicilio, email de contacto y datos registrales si los tienes.',
    'Enlázala desde el pie de todas las páginas.',
    'Los generadores de textos legales de los gestores de consentimiento (Complianz, iubenda) o tu gestoría pueden ayudarte.',
  ],
  'privacy.privacy_policy': [
    'Crea una página "Política de privacidad" con: responsable, finalidades, base legal, plazos de conservación, destinatarios y cómo ejercer los derechos.',
    'Enlázala desde el pie y desde cada formulario.',
    'La AEPD tiene una herramienta gratuita, "Facilita RGPD", para pequeños negocios.',
  ],
  'privacy.cookie_policy': [
    'Crea una página "Política de cookies" con la lista de cookies, para qué sirve cada una, quién la instala y cuánto dura.',
    'Enlázala desde el pie y desde el banner de cookies. Muchos gestores (Cookiebot, Complianz) la generan y actualizan solos.',
  ],
  'privacy.breaches': [
    'Si no lo hiciste en su día, avisa a la AEPD y a los afectados: el RGPD obliga a notificar las brechas de datos personales.',
    'Obliga a cambiar las contraseñas de las cuentas de clientes y guárdalas con un algoritmo seguro (bcrypt o Argon2).',
    'Avisa a tus clientes de que nunca les pedirás contraseñas ni pagos por email, para que desconfíen del phishing.',
    'Revisa cómo se produjo y mantén actualizados el gestor de contenidos (WordPress, PrestaShop…) y sus plugins.',
  ],
  'privacy.forms': [
    'Junto al botón de enviar, añade la "información básica" de protección de datos: responsable, finalidad, derechos y un enlace a la política de privacidad.',
    'Las casillas para enviar publicidad o boletines deben estar desmarcadas por defecto.',
    'Asegúrate de que el formulario se envía por https.',
    'WordPress (Contact Form 7, WPForms, Elementor): todos permiten añadir una casilla de aceptación y un texto legal.',
  ],
} as const satisfies Record<string, readonly string[]>;

export type RemediationId = keyof typeof REMEDIATION;

const BY_LOCALE: Record<Locale, Record<RemediationId, readonly string[]>> = {
  es: REMEDIATION,
  ca: REMEDIATION_CA,
  en: REMEDIATION_EN,
};

export const fixFor = (id: RemediationId, locale: Locale = 'es'): string[] => [
  ...BY_LOCALE[locale][id],
];

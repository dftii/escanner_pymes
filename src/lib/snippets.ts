import { messages, type Locale } from './i18n';

/**
 * Fragmentos de configuración listos para copiar, adaptados a la plataforma
 * que sirve la web (se deduce de las cabeceras). Si no se reconoce, se dan
 * los dos servidores más habituales: Nginx y Apache.
 */
export const PLATFORMS = ['nginx', 'apache', 'vercel', 'netlify', 'iis'] as const;
export type Platform = (typeof PLATFORMS)[number];

export type ConfigSnippet = {
  platform: Platform;
  /** Dónde se pega: el archivo o el bloque de configuración. */
  file: string;
  /** Lenguaje, para resaltar o para el bloque de Markdown. */
  language: 'nginx' | 'apache' | 'json' | 'text' | 'xml';
  code: string;
  note?: string;
};

export const PLATFORM_NAMES: Record<Platform, string> = {
  nginx: 'Nginx',
  apache: 'Apache / LiteSpeed',
  vercel: 'Vercel',
  netlify: 'Netlify',
  iis: 'IIS',
};

const MSG = messages({
  es: {
    cspNote:
      'Va en modo prueba (Report-Only): no bloquea nada. Revisa la consola del navegador unos días y, cuando no haya avisos de cosas legítimas, cambia el nombre a Content-Security-Policy.',
    serverConf:
      'ServerTokens y ServerSignature van en la configuración del servidor (httpd.conf), no en .htaccess. Si usas PHP, pon también expose_php = Off en php.ini.',
    nginxPhp: 'Si usas PHP, pon también expose_php = Off en php.ini.',
  },
  ca: {
    cspNote:
      "Va en mode de prova (Report-Only): no bloqueja res. Revisa la consola del navegador uns dies i, quan no hi hagi avisos de coses legítimes, canvia'n el nom a Content-Security-Policy.",
    serverConf:
      'ServerTokens i ServerSignature van a la configuració del servidor (httpd.conf), no a .htaccess. Si fas servir PHP, posa també expose_php = Off a php.ini.',
    nginxPhp: 'Si fas servir PHP, posa també expose_php = Off a php.ini.',
  },
  en: {
    cspNote:
      'It is in test mode (Report-Only): it blocks nothing. Watch the browser console for a few days and, once there are no warnings about legitimate content, rename it to Content-Security-Policy.',
    serverConf:
      'ServerTokens and ServerSignature go in the server configuration (httpd.conf), not in .htaccess. If you use PHP, also set expose_php = Off in php.ini.',
    nginxPhp: 'If you use PHP, also set expose_php = Off in php.ini.',
  },
});

/** Qué plataforma sirve la web, según sus cabeceras. */
export function detectPlatforms(h: Headers): Platform[] {
  const server = h.get('server') ?? '';
  if (h.has('x-vercel-id') || /vercel/i.test(server)) return ['vercel'];
  if (h.has('x-nf-request-id') || /netlify/i.test(server)) return ['netlify'];
  if (/nginx|openresty/i.test(server)) return ['nginx'];
  if (/apache|litespeed/i.test(server)) return ['apache'];
  if (/microsoft-iis/i.test(server) || h.has('x-aspnet-version')) return ['iis'];
  return ['nginx', 'apache'];
}

type Header = [name: string, value: string];

/** CSP de partida: estricta con los scripts y tolerante con estilos e imágenes. */
export const STARTER_CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join('; ');

/** La cabecera recomendada para cada hallazgo. */
const HEADERS: Record<string, Header> = {
  'headers.hsts': ['Strict-Transport-Security', 'max-age=31536000; includeSubDomains'],
  'headers.csp': ['Content-Security-Policy-Report-Only', STARTER_CSP],
  'headers.xcto': ['X-Content-Type-Options', 'nosniff'],
  'headers.framing': ['X-Frame-Options', 'SAMEORIGIN'],
  'headers.referrer': ['Referrer-Policy', 'strict-origin-when-cross-origin'],
  'headers.permissions': ['Permissions-Policy', 'camera=(), microphone=(), geolocation=()'],
};

const xml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function headerSnippet(platform: Platform, [name, value]: Header): Omit<ConfigSnippet, 'note'> {
  switch (platform) {
    case 'nginx':
      return {
        platform,
        file: 'server { … }',
        language: 'nginx',
        code: `add_header ${name} "${value}" always;`,
      };
    case 'apache':
      return {
        platform,
        file: '.htaccess',
        language: 'apache',
        code: `<IfModule mod_headers.c>\n  Header always set ${name} "${value}"\n</IfModule>`,
      };
    case 'vercel':
      return {
        platform,
        file: 'vercel.json',
        language: 'json',
        code: JSON.stringify(
          { headers: [{ source: '/(.*)', headers: [{ key: name, value }] }] },
          null,
          2,
        ),
      };
    case 'netlify':
      return { platform, file: '_headers', language: 'text', code: `/*\n  ${name}: ${value}` };
    case 'iis':
      return {
        platform,
        file: 'web.config',
        language: 'xml',
        code: [
          '<system.webServer>',
          '  <httpProtocol>',
          '    <customHeaders>',
          `      <add name="${name}" value="${xml(value)}" />`,
          '    </customHeaders>',
          '  </httpProtocol>',
          '</system.webServer>',
        ].join('\n'),
      };
  }
}

/** Ocultar la versión del software: solo en servidores propios. */
function disclosureSnippet(platform: Platform, locale: Locale): ConfigSnippet | null {
  const m = MSG[locale];
  switch (platform) {
    case 'nginx':
      return {
        platform,
        file: 'http { … }',
        language: 'nginx',
        code: 'server_tokens off;\nproxy_hide_header X-Powered-By;\nfastcgi_hide_header X-Powered-By;',
        note: m.nginxPhp,
      };
    case 'apache':
      return {
        platform,
        file: 'httpd.conf + .htaccess',
        language: 'apache',
        code: '# httpd.conf\nServerTokens Prod\nServerSignature Off\n\n# .htaccess\n<IfModule mod_headers.c>\n  Header always unset X-Powered-By\n</IfModule>',
        note: m.serverConf,
      };
    case 'iis':
      return {
        platform,
        file: 'web.config',
        language: 'xml',
        code: [
          '<system.webServer>',
          '  <security>',
          '    <requestFiltering removeServerHeader="true" />',
          '  </security>',
          '  <httpProtocol>',
          '    <customHeaders>',
          '      <remove name="X-Powered-By" />',
          '    </customHeaders>',
          '  </httpProtocol>',
          '</system.webServer>',
        ].join('\n'),
      };
    default:
      // Vercel y Netlify no anuncian versiones: lo que se vea lo pone la aplicación.
      return null;
  }
}

/** Fragmentos para un hallazgo de cabeceras; vacío si no aplica. */
export function snippetsFor(
  id: string,
  platforms: Platform[],
  locale: Locale = 'es',
): ConfigSnippet[] {
  if (id === 'headers.disclosure') {
    return platforms.flatMap((p) => disclosureSnippet(p, locale) ?? []);
  }
  const header = HEADERS[id];
  if (!header) return [];
  const note = id === 'headers.csp' ? MSG[locale].cspNote : undefined;
  return platforms.map((p) => ({ ...headerSnippet(p, header), ...(note ? { note } : {}) }));
}

import { describe, expect, it } from 'vitest';
import { checkHeaders } from '@/lib/checks/headers';
import { parseReport } from '@/lib/reportSchema';
import { detectPlatforms, snippetsFor, STARTER_CSP } from '@/lib/snippets';
import { technicalTicket } from '@/lib/ticket';

const h = (init: Record<string, string> = {}) => new Headers(init);

describe('detectPlatforms', () => {
  it.each([
    [{ 'x-vercel-id': 'cdg1::abc' }, ['vercel']],
    [{ server: 'Vercel' }, ['vercel']],
    [{ 'x-nf-request-id': '01H' }, ['netlify']],
    [{ server: 'Netlify' }, ['netlify']],
    [{ server: 'nginx/1.18.0' }, ['nginx']],
    [{ server: 'openresty' }, ['nginx']],
    [{ server: 'Apache/2.4.41 (Ubuntu)' }, ['apache']],
    [{ server: 'LiteSpeed' }, ['apache']],
    [{ server: 'Microsoft-IIS/10.0' }, ['iis']],
    [{ 'x-aspnet-version': '4.0' }, ['iis']],
    [{ server: 'cloudflare' }, ['nginx', 'apache']],
    [{}, ['nginx', 'apache']],
  ])('%o → %o', (headers, expected) => {
    expect(detectPlatforms(h(headers))).toEqual(expected);
  });
});

describe('snippetsFor', () => {
  it('genera la cabecera en el formato de cada plataforma', () => {
    const all = snippetsFor('headers.hsts', ['nginx', 'apache', 'vercel', 'netlify', 'iis']);
    const code = Object.fromEntries(all.map((s) => [s.platform, s.code]));
    expect(code.nginx).toBe(
      'add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;',
    );
    expect(code.apache).toContain(
      'Header always set Strict-Transport-Security "max-age=31536000; includeSubDomains"',
    );
    expect(JSON.parse(code.vercel!)).toEqual({
      headers: [
        {
          source: '/(.*)',
          headers: [
            { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
          ],
        },
      ],
    });
    expect(code.netlify).toBe(
      '/*\n  Strict-Transport-Security: max-age=31536000; includeSubDomains',
    );
    expect(code.iis).toContain('<add name="Strict-Transport-Security"');
  });

  it('la CSP va en modo prueba, con aviso, y se escapa en XML', () => {
    const [nginx, iis] = snippetsFor('headers.csp', ['nginx', 'iis'], 'en');
    expect(nginx!.code).toContain(`Content-Security-Policy-Report-Only "${STARTER_CSP}"`);
    expect(nginx!.note).toMatch(/Report-Only/);
    expect(iis!.code).toContain("default-src 'self'");
    expect(snippetsFor('headers.csp', ['nginx'], 'ca')[0]!.note).toMatch(/mode de prova/);
  });

  it('ocultar versiones solo en servidores propios', () => {
    expect(snippetsFor('headers.disclosure', ['vercel'])).toEqual([]);
    const [nginx, apache, iis] = snippetsFor(
      'headers.disclosure',
      ['nginx', 'apache', 'iis'],
      'es',
    );
    expect(nginx!.code).toContain('server_tokens off;');
    expect(apache!.code).toContain('ServerTokens Prod');
    expect(apache!.note).toMatch(/httpd\.conf/);
    expect(iis!.code).toContain('removeServerHeader="true"');
  });

  it('no hay fragmentos para hallazgos que no son cabeceras', () => {
    expect(snippetsFor('email.dmarc', ['nginx'])).toEqual([]);
  });
});

describe('checkHeaders con fragmentos', () => {
  it('añade la configuración solo a lo que hay que cambiar', () => {
    const findings = checkHeaders({
      url: 'https://minegocio.es/',
      headers: h({
        server: 'nginx/1.18.0',
        'x-content-type-options': 'nosniff',
      }),
    });
    const byId = Object.fromEntries(findings.map((f) => [f.id, f]));
    expect(byId['headers.hsts']!.snippets?.map((s) => s.platform)).toEqual(['nginx']);
    expect(byId['headers.disclosure']!.snippets?.[0]!.code).toContain('server_tokens off;');
    expect(byId['headers.xcto']!.snippets).toBeUndefined();
  });

  it('sin HTTPS, HSTS no lleva configuración', () => {
    const [hsts] = checkHeaders({ url: 'http://minegocio.es/', headers: h() });
    expect(hsts!.snippets).toBeUndefined();
  });

  it('el informe con fragmentos pasa la validación y sale en el ticket', () => {
    const findings = checkHeaders({ url: 'https://minegocio.es/', headers: h() });
    const report = {
      domain: 'minegocio.es',
      scannedAt: '2026-11-24T10:00:00Z',
      findings,
      notices: [],
    };
    const parsed = parseReport(report);
    expect(parsed?.findings.find((f) => f.id === 'headers.hsts')?.snippets).toHaveLength(2);
    expect(
      parseReport({
        ...report,
        findings: [
          {
            ...findings[0],
            snippets: [{ platform: 'php', file: 'x', language: 'text', code: '' }],
          },
        ],
      }),
    ).toBeNull();
    const md = technicalTicket(report, 'es');
    expect(md).toContain(
      '**Nginx · server { … }:**\n```nginx\nadd_header Strict-Transport-Security',
    );
    expect(md).toContain('Report-Only');
  });
});

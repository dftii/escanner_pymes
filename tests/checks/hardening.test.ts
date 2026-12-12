import { describe, expect, it } from 'vitest';
import {
  caaNames,
  checkCaa,
  checkCookieFlags,
  checkMailTransport,
  checkSecurityTxt,
  mxMatches,
  parseMtaStsPolicy,
} from '@/lib/checks/hardening';
import { ScanError } from '@/lib/net/errors';
import type { safeFetch, SafeResponse } from '@/lib/net/safeFetch';
import { securityTxt, SECURITY_ADVISORIES } from '@/lib/securityTxt';
import { fakeDns } from '../helpers/fakeDns';

const res = (
  url: string,
  body = '',
  status = 200,
  headers: Record<string, string> = { 'content-type': 'text/plain' },
  setCookies: string[] = [],
): SafeResponse => ({
  url,
  status,
  headers: new Headers(headers),
  setCookies,
  redirects: [],
  body,
  truncated: false,
});

const fetchFrom = (routes: Record<string, SafeResponse | Error>) =>
  (async (url: string) => {
    const r = routes[url];
    if (!r) throw new ScanError('network', `sin ruta ${url}`);
    if (r instanceof Error) throw r;
    return r;
  }) as unknown as typeof safeFetch;

describe('CAA', () => {
  it('sube del subdominio al dominio principal', () => {
    expect(caaNames('www.tienda.minegocio.es.')).toEqual([
      'www.tienda.minegocio.es',
      'tienda.minegocio.es',
      'minegocio.es',
    ]);
    expect(caaNames('minegocio.com.es')).toEqual(['minegocio.com.es']);
  });

  it('ok con las autoridades del dominio padre', async () => {
    const dns = fakeDns({
      caa: {
        'minegocio.es': [
          { critical: 0, issue: 'letsencrypt.org' },
          { critical: 0, issuewild: 'sectigo.com; foo=bar' },
          { critical: 0, iodef: 'mailto:sec@minegocio.es' },
        ],
      },
    });
    const f = await checkCaa('www.minegocio.es', dns);
    expect(f).toMatchObject({ id: 'ssl.caa', status: 'ok' });
    expect(f.detail).toContain('letsencrypt.org, sectigo.com');
    expect(f.evidence).toMatchObject({
      name: 'minegocio.es',
      records: [
        '0 issue "letsencrypt.org"',
        '0 issuewild "sectigo.com; foo=bar"',
        '0 iodef "mailto:sec@minegocio.es"',
      ],
    });
    expect(dns.queries).toEqual(['CAA www.minegocio.es', 'CAA minegocio.es']);
  });

  it('solo iodef no restringe: cuenta como falta, con pasos, en inglés', async () => {
    const dns = fakeDns({ caa: { 'minegocio.es': [{ critical: 0, iodef: 'mailto:x@y.es' }] } });
    const f = await checkCaa('minegocio.es', dns, 'en');
    expect(f).toMatchObject({ status: 'info' });
    expect(f.title).toContain('CAA is missing');
    expect(f.fix.length).toBeGreaterThan(0);
  });

  it('un fallo de DNS se propaga (el escáner lo convierte en error)', async () => {
    await expect(
      checkCaa('minegocio.es', fakeDns({ fail: { 'minegocio.es': 'ETIMEOUT' } })),
    ).rejects.toThrow();
  });
});

describe('MTA-STS, TLS-RPT y BIMI', () => {
  const MX = {
    'minegocio.es': [
      [10, 'mx1.correo.es'],
      [20, 'mx2.correo.es'],
    ] as Array<[number, string]>,
  };
  const POLICY_URL = 'https://mta-sts.minegocio.es/.well-known/mta-sts.txt';
  const policy = (mode: string, mx = ['*.correo.es']) =>
    `version: STSv1\r\nmode: ${mode}\r\n${mx.map((m) => `mx: ${m}`).join('\r\n')}\r\nmax_age: 604800\r\n`;
  const zone = (txt: Record<string, string> = {}) =>
    fakeDns({ mx: MX, txt: { '_mta-sts.minegocio.es': 'v=STSv1; id=1', ...txt } });
  const byId = (list: Awaited<ReturnType<typeof checkMailTransport>>) =>
    Object.fromEntries(list.map((f) => [f.id, f]));

  it('lee la política y casa los comodines de una etiqueta', () => {
    expect(parseMtaStsPolicy(policy('ENFORCE', ['mx1.a.es', '*.b.es']))).toEqual({
      version: 'STSv1',
      mode: 'enforce',
      mx: ['mx1.a.es', '*.b.es'],
      maxAge: 604800,
    });
    expect(mxMatches('mx1.correo.es.', '*.correo.es')).toBe(true);
    expect(mxMatches('a.mx1.correo.es', '*.correo.es')).toBe(false);
    expect(mxMatches('correo.es', '*.correo.es')).toBe(false);
    expect(mxMatches('MX.correo.es', 'mx.correo.es')).toBe(true);
  });

  it('sin correo no hay nada que revisar', async () => {
    expect(await checkMailTransport('minegocio.es', { dns: fakeDns({}) })).toEqual([]);
    expect(
      await checkMailTransport('minegocio.es', {
        dns: fakeDns({ mx: { 'minegocio.es': [[0, '.']] } }),
      }),
    ).toEqual([]);
  });

  it('todo bien: enforce, informes y logotipo', async () => {
    const f = byId(
      await checkMailTransport('www.minegocio.es', {
        dns: zone({
          '_smtp._tls.minegocio.es': 'v=TLSRPTv1; rua=mailto:tls@minegocio.es',
          'default._bimi.minegocio.es': 'v=BIMI1; l=https://minegocio.es/logo.svg',
        }),
        fetch: fetchFrom({ [POLICY_URL]: res(POLICY_URL, policy('enforce')) }),
      }),
    );
    expect(f['email.mta_sts']).toMatchObject({ status: 'ok', evidence: { mode: 'enforce' } });
    expect(f['email.tls_rpt']).toMatchObject({ status: 'ok' });
    expect(f['email.tls_rpt']!.detail).toContain('mailto:tls@minegocio.es');
    expect(f['email.bimi']).toMatchObject({ status: 'ok' });
  });

  it('nada publicado: avisos con pasos; BIMI sin pasos', async () => {
    const f = byId(
      await checkMailTransport('minegocio.es', { dns: fakeDns({ mx: MX }), fetch: fetchFrom({}) }),
    );
    expect(f['email.mta_sts']).toMatchObject({ status: 'info' });
    expect(f['email.mta_sts']!.fix.length).toBeGreaterThan(0);
    expect(f['email.tls_rpt']).toMatchObject({ status: 'info' });
    expect(f['email.bimi']).toMatchObject({ status: 'info', fix: [] });
  });

  it('TLS-RPT sin destinatario cuenta como falta', async () => {
    const f = byId(
      await checkMailTransport('minegocio.es', {
        dns: fakeDns({ mx: MX, txt: { '_smtp._tls.minegocio.es': 'v=TLSRPTv1;' } }),
        fetch: fetchFrom({}),
      }),
    );
    expect(f['email.tls_rpt']).toMatchObject({
      status: 'info',
      evidence: { record: 'v=TLSRPTv1;' },
    });
  });

  it.each([
    ['no se puede descargar', new ScanError('network', 'x'), 'error'],
    ['responde 404', res(POLICY_URL, '', 404), 'status'],
    ['no es una política', res(POLICY_URL, '<html>'), 'policy'],
  ])('política rota si %s', async (_, response, key) => {
    const f = byId(
      await checkMailTransport('minegocio.es', {
        dns: zone(),
        fetch: fetchFrom({ [POLICY_URL]: response }),
      }),
    );
    expect(f['email.mta_sts']).toMatchObject({ status: 'warning' });
    expect(f['email.mta_sts']!.evidence).toHaveProperty(key);
  });

  it('modo prueba y servidores que faltan en la política', async () => {
    const testing = byId(
      await checkMailTransport(
        'minegocio.es',
        {
          dns: zone(),
          fetch: fetchFrom({ [POLICY_URL]: res(POLICY_URL, policy('testing')) }),
        },
        'ca',
      ),
    );
    expect(testing['email.mta_sts']).toMatchObject({ status: 'info' });
    const none = byId(
      await checkMailTransport('minegocio.es', {
        dns: zone(),
        fetch: fetchFrom({ [POLICY_URL]: res(POLICY_URL, policy('none', [])) }),
      }),
    );
    expect(none['email.mta_sts']).toMatchObject({ status: 'info' });
    const mismatch = byId(
      await checkMailTransport(
        'minegocio.es',
        {
          dns: zone(),
          fetch: fetchFrom({ [POLICY_URL]: res(POLICY_URL, policy('enforce', ['mx1.correo.es'])) }),
        },
        'en',
      ),
    );
    expect(mismatch['email.mta_sts']).toMatchObject({
      status: 'warning',
      evidence: { uncovered: ['mx2.correo.es'] },
    });
  });

  it('un fallo de DNS en una parte no tumba las demás', async () => {
    const f = byId(
      await checkMailTransport('minegocio.es', {
        dns: fakeDns({ mx: MX, fail: { '_smtp._tls.minegocio.es': 'ESERVFAIL' } }),
        fetch: fetchFrom({}),
      }),
    );
    expect(f['email.tls_rpt']).toMatchObject({ status: 'error' });
    expect(f['email.mta_sts']).toMatchObject({ status: 'info' });
  });
});

describe('security.txt', () => {
  const URL_TXT = 'https://minegocio.es/.well-known/security.txt';
  const home = { url: 'https://minegocio.es/inicio' };
  const now = () => new Date('2026-11-24T10:00:00Z');
  const check = (r: SafeResponse | Error, locale: 'es' | 'en' = 'es') =>
    checkSecurityTxt(home, { fetch: fetchFrom({ [URL_TXT]: r }), now }, locale);

  it('ok con contacto y caducidad futura', async () => {
    const f = await check(
      res(
        URL_TXT,
        '# hola\nContact: mailto:sec@minegocio.es\nContact: https://minegocio.es/seg\nExpires: 2027-06-01T00:00:00Z\n',
      ),
    );
    expect(f).toMatchObject({ id: 'headers.security_txt', status: 'ok' });
    expect(f.detail).toContain('mailto:sec@minegocio.es, https://minegocio.es/seg');
  });

  it.each([
    ['no existe', new ScanError('network', 'x')],
    ['404', res(URL_TXT, '', 404)],
    [
      'devuelve la portada en HTML',
      res(URL_TXT, '<!DOCTYPE html><p>Contact: x</p>', 200, { 'content-type': 'text/html' }),
    ],
    ['HTML con tipo texto', res(URL_TXT, '<html>Contact: x')],
    ['sin contacto', res(URL_TXT, 'Expires: 2027-01-01T00:00:00Z')],
  ])('falta si %s', async (_, r) => {
    expect(await check(r)).toMatchObject({
      status: 'info',
      title: expect.stringContaining('security.txt'),
    });
  });

  it('caducado o sin fecha', async () => {
    expect(
      await check(res(URL_TXT, 'Contact: mailto:a@b.es\nExpires: 2025-01-01T00:00:00Z'), 'en'),
    ).toMatchObject({
      status: 'warning',
      title: 'Your security.txt has expired',
    });
    expect(await check(res(URL_TXT, 'Contact: mailto:a@b.es\nExpires: pronto'))).toMatchObject({
      status: 'info',
      evidence: { expires: 'pronto' },
    });
  });

  it('la propia web publica uno válido', async () => {
    const text = securityTxt(new Date('2026-11-24T10:00:00Z'), { LEGAL_EMAIL: 'yo@example.com' });
    expect(text).toContain('Contact: mailto:yo@example.com');
    expect(text).toContain(`Contact: ${SECURITY_ADVISORIES}`);
    expect(text).toContain('Expires: 2027-05-23T00:00:00.000Z');
    expect(securityTxt(new Date(), {})).not.toContain('mailto:');
    const f = await checkSecurityTxt(home, {
      fetch: fetchFrom({ [URL_TXT]: res(URL_TXT, text) }),
      now,
    });
    expect(f.status).toBe('ok');
  });
});

describe('atributos de las cookies', () => {
  const page = (url: string, cookies: string[], redirect: string[] = []) => ({
    url,
    setCookies: cookies,
    redirects: [{ url, status: 301, setCookies: redirect }],
  });

  it('sin cookies no hay hallazgo', () => {
    expect(checkCookieFlags(page('https://a.es/', []))).toBeNull();
    expect(checkCookieFlags(page('https://a.es/', ['=sin-nombre']))).toBeNull();
  });

  it('ok si todas van bien', () => {
    const f = checkCookieFlags(
      page('https://a.es/', [
        'PHPSESSID=1; Path=/; Secure; HttpOnly; SameSite=Lax',
        'XSRF-TOKEN=2; Secure; SameSite=Strict',
      ]),
    );
    expect(f).toMatchObject({ id: 'headers.cookie_flags', status: 'ok' });
    expect(f!.detail).toContain('2');
    expect(f!.evidence).toEqual({
      cookies: ['PHPSESSID: Secure; HttpOnly; SameSite=lax', 'XSRF-TOKEN: Secure; SameSite=strict'],
    });
    expect(
      checkCookieFlags(page('https://a.es/', ['a=1; Secure; SameSite=Lax']), 'en')!.detail,
    ).toMatch(/^The cookie/);
  });

  it('aviso por Secure y HttpOnly, sin contar la anti-CSRF', () => {
    const f = checkCookieFlags(
      page(
        'https://a.es/',
        ['laravel_session=1; SameSite=Lax', 'csrftoken=1; Secure; SameSite=Lax'],
        ['wp_auth=1'],
      ),
    );
    expect(f).toMatchObject({ status: 'warning' });
    expect(f!.detail).toContain(
      'Sin "Secure" (se pueden enviar sin cifrar): wp_auth, laravel_session.',
    );
    expect(f!.detail).toContain(
      'Cookies de sesión sin "HttpOnly" (un script podría robarlas): wp_auth, laravel_session.',
    );
    expect(f!.detail).not.toMatch(/HttpOnly.*csrftoken/);
    expect(f!.evidence).toMatchObject({ cookies: expect.arrayContaining(['wp_auth: —']) });
  });

  it('solo falta SameSite: info; SameSite=None sin Secure también en http', () => {
    const many = Array.from({ length: 7 }, (_, i) => `c${i}=1; Secure`);
    const f = checkCookieFlags(page('https://a.es/', many), 'ca');
    expect(f).toMatchObject({ status: 'info' });
    expect(f!.detail).toContain('c0, c1, c2, c3, c4…');
    expect(checkCookieFlags(page('http://a.es/', ['a=1; SameSite=None']))).toMatchObject({
      status: 'warning',
    });
    expect(checkCookieFlags(page('http://a.es/', ['a=1; SameSite=Lax']))).toMatchObject({
      status: 'ok',
    });
  });
});

import { describe, expect, it } from 'vitest';
import { POST } from '@/app/api/report/pdf/route';
import { executiveSummary, pdfSafe } from '@/lib/pdf/executive';
import { pdfFileName } from '@/lib/pdf/render';
import type { ReportData } from '@/lib/report';
import type { Finding } from '@/lib/types';

const MAX_BODY = 600_000;

const f = (
  id: string,
  status: Finding['status'],
  title = id,
  extra: Partial<Finding> = {},
): Finding => ({
  id,
  category: id.split('.')[0] as Finding['category'],
  status,
  title,
  detail: `Detalle de ${id} → con símbolos ≈ ✓.`,
  risk: 'Riesgo.',
  fix: ['Primer paso', 'Segundo paso'],
  ...extra,
});

export const REPORT: ReportData = {
  domain: 'minegocio.es',
  scannedAt: '2026-12-12T10:00:00.000Z',
  notices: [],
  findings: [
    f('ssl.expiry', 'ok', 'El certificado es válido 80 días más'),
    f('headers.hsts', 'warning', 'Falta HSTS'),
    f('headers.csp', 'warning', 'Falta CSP'),
    f('email.dmarc', 'fail', 'Falta la política DMARC', {
      records: [
        { type: 'TXT', host: '_dmarc', fqdn: '_dmarc.minegocio.es', value: 'v=DMARC1; p=none' },
      ],
    }),
    f('privacy.cookies', 'fail', 'Cookies de seguimiento sin permiso'),
    f('privacy.legal_notice', 'fail', 'No encontramos el aviso legal'),
    f('email.mx', 'info', 'Recibes el correo en Google Workspace'),
  ],
};

const post = (body: unknown, headers: Record<string, string> = {}) =>
  POST(
    new Request('http://localhost/api/report/pdf', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-forwarded-for': '203.0.113.7', ...headers },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
  );

describe('executiveSummary', () => {
  it('resume nota, críticos, implicaciones legales y arreglos rápidos', () => {
    const s = executiveSummary(REPORT);
    expect(s.paragraphs[0]).toMatch(/^La web minegocio\.es obtiene una nota global [A-F] \(/);
    expect(s.criticalCount).toBe(2);
    expect(s.paragraphs[1]).toContain('Hay 2 problemas críticos');
    expect(s.paragraphs[1]).toContain('Falta la política DMARC');
    expect(s.legalCount).toBe(2);
    expect(s.quickCount).toBe(2);
    const en = executiveSummary(REPORT, 'en');
    expect(en.paragraphs[0]).toContain('The website minegocio.es gets an overall grade');
  });

  it('sin problemas ni nota', () => {
    const s = executiveSummary({ ...REPORT, findings: [] }, 'ca');
    expect(s.paragraphs).toEqual([
      'No hem pogut calcular una nota global per a minegocio.es: falten dades de diverses comprovacions.',
      'No hi ha problemes crítics.',
    ]);
  });
});

describe('pdfSafe', () => {
  it('sustituye lo que no cabe en las fuentes estándar y respeta acentos y €', () => {
    expect(pdfSafe('6.8.1 → 6.8.3 ≈ 15 min ✓ ✗ … ñ ç à l·l € “x”')).toBe(
      '6.8.1 -> 6.8.3 ~ 15 min OK x ... ñ ç à l·l € “x”',
    );
    expect(pdfSafe('emoji 🔒 fuera')).toBe('emoji  fuera');
  });

  it('nombre del archivo', () => {
    expect(pdfFileName(REPORT)).toBe('informe-minegocio.es-2026-12-12.pdf');
  });
});

describe('POST /api/report/pdf', () => {
  it('devuelve un PDF descargable', async () => {
    const res = await post({ report: REPORT, locale: 'es' });
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('application/pdf');
    expect(res.headers.get('content-disposition')).toContain('informe-minegocio.es-2026-12-12.pdf');
    const bytes = Buffer.from(await res.arrayBuffer());
    expect(bytes.subarray(0, 5).toString()).toBe('%PDF-');
    expect(bytes.length).toBeGreaterThan(3000);
  });

  it('acepta marca blanca y otros idiomas', async () => {
    const res = await post({
      report: REPORT,
      locale: 'en',
      branding: { name: 'Agencia Ejemplo', color: '#0f766e', contact: 'hola@agencia.es' },
    });
    expect(res.status).toBe(200);
  });

  it('rechaza informes no válidos, JSON roto, marca mal formada y cuerpos enormes', async () => {
    expect((await post({ report: { domain: 1 } })).status).toBe(400);
    expect((await post('{roto')).status).toBe(400);
    expect((await post({ report: REPORT, branding: { name: 'x', color: 'red' } })).status).toBe(
      400,
    );
    expect(
      (await post({ report: REPORT }, { 'content-length': String(MAX_BODY + 1) })).status,
    ).toBe(413);
    expect((await post(`{"report":"${'x'.repeat(MAX_BODY)}"}`)).status).toBe(413);
  });

  it('limita las peticiones por IP', async () => {
    let last = 0;
    for (let i = 0; i < 25; i++) {
      last = (await post('{roto', { 'x-forwarded-for': '198.51.100.9' })).status;
    }
    expect(last).toBe(429);
  });
});

import { describe, expect, it } from 'vitest';
import { buildMailto, MAILTO_MAX, type ReportData } from '@/lib/report';
import { shortTicket, technicalTicket, ticketSubject, whatsappHref } from '@/lib/ticket';
import type { Finding } from '@/lib/types';

const f = (id: string, status: Finding['status'], extra: Partial<Finding> = {}): Finding => ({
  id,
  category: id.split('.')[0] as Finding['category'],
  status,
  title: `Título ${id}`,
  detail: `Detalle ${id}`,
  risk: '',
  fix: [`Paso 1 de ${id}`, `Paso 2 de ${id}`],
  ...extra,
});

const report = (findings: Finding[]): ReportData => ({
  domain: 'minegocio.es',
  scannedAt: '2026-11-24T10:00:00.000Z',
  findings,
  notices: [],
});

const REPORT = report([
  f('email.dmarc', 'fail', {
    records: [
      {
        type: 'TXT',
        host: '_dmarc',
        fqdn: '_dmarc.minegocio.es',
        value: 'v=DMARC1; p=none',
        label: 'Paso 1',
      },
    ],
    evidence: { record: null, policy: 'none', list: ['a', 'b'], code: 'x`y' },
  }),
  f('headers.hsts', 'warning'),
  f('headers.csp', 'warning', { evidence: { csp: 'x'.repeat(500) } }),
  f('ssl.trust', 'ok'),
]);

describe('technicalTicket', () => {
  it('ordena por prioridad e incluye pasos, registros y datos técnicos', () => {
    const md = technicalTicket(REPORT, 'es', 'https://ejemplo.test');
    expect(md).toContain('# Tareas de seguridad para minegocio.es');
    const order = ['email.dmarc', 'headers.hsts', 'headers.csp'].map((id) =>
      md.indexOf(`\`${id}\``),
    );
    expect(order.every((i) => i > 0)).toBe(true);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(md).toContain('## Crítico: arreglar primero');
    expect(md).toContain('1. Paso 1 de email.dmarc');
    expect(md).toContain('Paso 1 · TXT `_dmarc` (_dmarc.minegocio.es)\n```\nv=DMARC1; p=none\n```');
    expect(md).toContain('- policy: `none`');
    expect(md).toContain('- list: `["a","b"]`');
    expect(md).toContain("- code: `x'y`");
    expect(md).not.toContain('- record:');
    expect(md).toContain(`${'x'.repeat(300)}…`);
    expect(md).not.toContain('Título ssl.trust');
    expect(md.endsWith('https://ejemplo.test')).toBe(true);
  });

  it('dice que no hay nada urgente si todo está bien, en cada idioma', () => {
    const ok = report([f('ssl.trust', 'ok')]);
    expect(technicalTicket(ok, 'es')).toContain('No hay nada urgente');
    expect(technicalTicket(ok, 'en')).toContain('Nothing urgent');
    expect(technicalTicket(ok, 'ca')).toContain('No hi ha res urgent');
    expect(shortTicket(ok, 'es')).toContain('No hay nada urgente');
  });
});

describe('shortTicket y enlaces', () => {
  it('la versión corta lleva títulos y el primer paso, y recorta la lista', () => {
    const many = report(
      ['headers.hsts', 'headers.csp', 'email.dmarc', 'email.spf', 'privacy.cookies'].map((id) =>
        f(id, 'fail'),
      ),
    );
    const text = shortTicket(many, 'es', 'https://ejemplo.test', 3);
    expect(text).toContain('*Título email.dmarc*');
    expect(text).toContain('   Paso 1 de email.dmarc');
    expect(text).not.toContain('Paso 2');
    expect(text).toContain('…y 2 más');
  });

  it('el enlace de WhatsApp y el de correo van codificados y caben', () => {
    const text = shortTicket(REPORT, 'en');
    expect(whatsappHref('a b&c')).toBe('https://wa.me/?text=a%20b%26c');
    const mail = buildMailto(ticketSubject(REPORT, 'en'), text + '\nx'.repeat(3000), '', 'en');
    expect(mail.startsWith('mailto:?subject=Security%20tasks%20for%20minegocio.es')).toBe(true);
    expect(mail.length).toBeLessThanOrEqual(MAILTO_MAX);
  });
});

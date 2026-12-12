import { describe, expect, it } from 'vitest';
import { buildActionPlan, effortOf, EFFORT } from '@/lib/actionPlan';
import { FINDING_WEIGHTS } from '@/lib/scoring';
import type { Finding } from '@/lib/types';

const f = (id: string, status: Finding['status']): Finding => ({
  id,
  category: id.split('.')[0] as Finding['category'],
  status,
  title: id,
  detail: '',
  risk: '',
  fix: [],
});

describe('buildActionPlan', () => {
  it('separa críticos, arreglos rápidos y el resto, sin los correctos', () => {
    const plan = buildActionPlan([
      f('ssl.expiry', 'fail'), // crítico (peso 3)
      f('email.dmarc', 'fail'), // crítico
      f('headers.hsts', 'warning'), // rápido
      f('privacy.legal_notice', 'fail'), // rápido (peso 2, no crítico)
      f('headers.csp', 'warning'), // experto → después
      f('email.dkim', 'warning'), // medio → después
      f('ssl.trust', 'ok'),
      f('email.mx', 'info'),
    ]);
    expect(plan.critical.map((i) => i.finding.id).sort()).toEqual(['email.dmarc', 'ssl.expiry']);
    expect(plan.quickWins.map((i) => i.finding.id)).toEqual([
      'privacy.legal_notice',
      'headers.hsts',
    ]);
    expect(plan.later.map((i) => i.finding.id)).toEqual(['email.dkim', 'headers.csp']);
  });

  it('un aviso de peso 3 no es crítico', () => {
    const plan = buildActionPlan([f('privacy.banner', 'warning')]);
    expect(plan.critical).toEqual([]);
    expect(plan.later[0]!.critical).toBe(false);
  });

  it('esfuerzo por defecto y catálogo completo', () => {
    expect(effortOf('desconocido.x')).toBe('medium');
    for (const id of Object.keys(FINDING_WEIGHTS)) {
      if (id !== 'email.mx') expect(EFFORT[id], id).toBeDefined();
    }
  });
});

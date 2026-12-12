import { describe, expect, it } from 'vitest';
import { legalDisclaimer, legalFor } from '@/lib/data/legal';
import { LOCALES } from '@/lib/i18n';

describe('legalFor', () => {
  it('asocia norma y exposición a los hallazgos legales', () => {
    expect(legalFor('privacy.cookies')).toMatchObject({ law: expect.stringContaining('22.2') });
    expect(legalFor('privacy.legal_notice')!.exposure).toContain('30.000');
    expect(legalFor('privacy.privacy_policy')!.law).toContain('RGPD');
    expect(legalFor('privacy.breaches', 'en')!.law).toContain('GDPR');
    expect(legalFor('ssl.no_https', 'ca')!.law).toContain('art. 32');
  });

  it('riesgo económico sin norma para la suplantación y el hackeo', () => {
    expect(legalFor('email.dmarc')).toMatchObject({ law: null });
    expect(legalFor('headers.cms', 'en')!.law).toBeNull();
  });

  it('nada para hallazgos sin implicación legal', () => {
    expect(legalFor('headers.referrer')).toBeNull();
  });

  it('todos los tipos en los tres idiomas', () => {
    const ids = [
      'privacy.cookies',
      'privacy.cookie_policy',
      'privacy.legal_notice',
      'privacy.forms',
      'ssl.redirect',
      'privacy.breaches',
      'email.spf',
      'ssl.mixed_content',
    ];
    for (const locale of LOCALES) {
      expect(legalDisclaimer(locale).length).toBeGreaterThan(40);
      for (const id of ids) {
        const note = legalFor(id, locale)!;
        expect(note.exposure.length, `${id} ${locale}`).toBeGreaterThan(10);
        expect(note.impact.length, `${id} ${locale}`).toBeGreaterThan(30);
      }
    }
  });
});

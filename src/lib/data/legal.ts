import { messages, type Locale } from '../i18n';

/**
 * Qué dice la ley (o qué riesgo económico hay) detrás de cada hallazgo, en
 * lenguaje llano. Las cuantías son los MÁXIMOS legales: la AEPD gradúa la
 * sanción según el tamaño de la empresa, la gravedad y la reincidencia
 * (art. 83.2 RGPD). Es orientativo y no sustituye el asesoramiento legal.
 */
export type LegalNote = {
  /** Norma y artículo, o `null` si es un riesgo económico sin norma directa. */
  law: string | null;
  /** Exposición máxima, en una línea. */
  exposure: string;
  /** Qué significa para el negocio. */
  impact: string;
};

type Kind =
  | 'cookies'
  | 'cookiePolicy'
  | 'legalNotice'
  | 'privacyInfo'
  | 'security'
  | 'breach'
  | 'spoofing'
  | 'hijack';

const MSG = messages({
  es: {
    disclaimer:
      'Cuantías máximas según la ley; la AEPD gradúa la sanción según el tamaño de la empresa, la gravedad y la reincidencia. Orientativo: no es asesoramiento legal.',
    cookiesLaw: 'LSSI-CE, art. 22.2 (sanciones: arts. 38 y 39)',
    cookiesExposure: 'Leve: hasta 30.000 €. Grave si es reiterado: hasta 150.000 €.',
    cookiesImpact:
      'Instalar cookies de analítica o publicidad sin consentimiento previo es de lo que más denuncian los usuarios y más sanciona la AEPD, también a pequeños negocios.',
    cookiePolicyLaw: 'LSSI-CE, art. 22.2',
    cookiePolicyExposure: 'Leve: hasta 30.000 €.',
    cookiePolicyImpact:
      'Hay que informar de forma clara y completa de las cookies que se usan, además de pedir permiso.',
    legalNoticeLaw: 'LSSI-CE, art. 10 (sanciones: arts. 38 y 39)',
    legalNoticeExposure:
      'Leve: hasta 30.000 €. Grave si el incumplimiento es significativo: hasta 150.000 €.',
    legalNoticeImpact:
      'Toda web con actividad económica debe identificar a su titular: nombre, NIF, dirección y contacto.',
    privacyInfoLaw: 'RGPD, art. 13 (sanciones: art. 83.5)',
    privacyInfoExposure: 'Hasta 20 millones de € o el 4 % de la facturación anual.',
    privacyInfoImpact:
      'Si recoges cualquier dato personal (un formulario, un email), debes explicar quién lo trata, para qué y qué derechos tiene la persona.',
    securityLaw: 'RGPD, art. 32 (sanciones: art. 83.4)',
    securityExposure: 'Hasta 10 millones de € o el 2 % de la facturación anual.',
    securityImpact:
      'Los datos que se envían desde tu web (formularios, accesos) deben viajar cifrados: es una medida de seguridad básica que exige el RGPD.',
    breachLaw: 'RGPD, arts. 33 y 34 (sanciones: art. 83.4)',
    breachExposure:
      'Hasta 10 millones de € o el 2 % de la facturación si no se notificó a la AEPD en 72 horas.',
    breachImpact:
      'Una filtración de datos personales obliga a avisar a la AEPD y, si hay riesgo alto, a los afectados.',
    spoofingExposure: 'Riesgo económico directo: fraude por suplantación.',
    spoofingImpact:
      'Sin esta protección, cualquiera puede enviar facturas o cambios de cuenta bancaria "desde" tu dominio. Es el fraude más rentable contra pymes y sus clientes.',
    hijackExposure: 'Riesgo económico directo: pérdida de ventas y de confianza.',
    hijackImpact:
      'Una web desactualizada o mal configurada es la vía más habitual para infectarla con spam o redirigir a tus clientes a webs fraudulentas.',
  },
  ca: {
    disclaimer:
      "Quanties màximes segons la llei; l'AEPD gradua la sanció segons la mida de l'empresa, la gravetat i la reincidència. Orientatiu: no és assessorament legal.",
    cookiesLaw: 'LSSI-CE, art. 22.2 (sancions: arts. 38 i 39)',
    cookiesExposure: 'Lleu: fins a 30.000 €. Greu si és reiterat: fins a 150.000 €.',
    cookiesImpact:
      "Instal·lar galetes d'analítica o publicitat sense consentiment previ és del que més denuncien els usuaris i més sanciona l'AEPD, també a petits negocis.",
    cookiePolicyLaw: 'LSSI-CE, art. 22.2',
    cookiePolicyExposure: 'Lleu: fins a 30.000 €.',
    cookiePolicyImpact:
      'Cal informar de manera clara i completa de les galetes que es fan servir, a més de demanar permís.',
    legalNoticeLaw: 'LSSI-CE, art. 10 (sancions: arts. 38 i 39)',
    legalNoticeExposure:
      "Lleu: fins a 30.000 €. Greu si l'incompliment és significatiu: fins a 150.000 €.",
    legalNoticeImpact:
      "Tot web amb activitat econòmica ha d'identificar-ne el titular: nom, NIF, adreça i contacte.",
    privacyInfoLaw: 'RGPD, art. 13 (sancions: art. 83.5)',
    privacyInfoExposure: 'Fins a 20 milions d’€ o el 4 % de la facturació anual.',
    privacyInfoImpact:
      "Si recculls qualsevol dada personal (un formulari, un correu), has d'explicar qui la tracta, per a què i quins drets té la persona.",
    securityLaw: 'RGPD, art. 32 (sancions: art. 83.4)',
    securityExposure: 'Fins a 10 milions d’€ o el 2 % de la facturació anual.',
    securityImpact:
      "Les dades que s'envien des del teu web (formularis, accessos) han de viatjar xifrades: és una mesura de seguretat bàsica que exigeix el RGPD.",
    breachLaw: 'RGPD, arts. 33 i 34 (sancions: art. 83.4)',
    breachExposure:
      "Fins a 10 milions d’€ o el 2 % de la facturació si no es va notificar a l'AEPD en 72 hores.",
    breachImpact:
      "Una filtració de dades personals obliga a avisar l'AEPD i, si hi ha risc alt, les persones afectades.",
    spoofingExposure: 'Risc econòmic directe: frau per suplantació.',
    spoofingImpact:
      'Sense aquesta protecció, qualsevol pot enviar factures o canvis de compte bancari "des del" teu domini. És el frau més rendible contra pimes i els seus clients.',
    hijackExposure: 'Risc econòmic directe: pèrdua de vendes i de confiança.',
    hijackImpact:
      'Un web desactualitzat o mal configurat és la via més habitual per infectar-lo amb correu brossa o redirigir els teus clients a webs fraudulents.',
  },
  en: {
    disclaimer:
      'Maximum amounts under the law; the Spanish DPA (AEPD) scales fines by company size, severity and repetition. For guidance only: not legal advice.',
    cookiesLaw: 'Spanish LSSI-CE, art. 22.2 (fines: arts. 38 and 39)',
    cookiesExposure: 'Minor: up to €30,000. Serious if repeated: up to €150,000.',
    cookiesImpact:
      'Setting analytics or advertising cookies without prior consent is one of the most reported issues and among the most fined by the AEPD, small businesses included.',
    cookiePolicyLaw: 'Spanish LSSI-CE, art. 22.2',
    cookiePolicyExposure: 'Minor: up to €30,000.',
    cookiePolicyImpact:
      'You must give clear and complete information about the cookies used, as well as ask for permission.',
    legalNoticeLaw: 'Spanish LSSI-CE, art. 10 (fines: arts. 38 and 39)',
    legalNoticeExposure:
      'Minor: up to €30,000. Serious if the breach is significant: up to €150,000.',
    legalNoticeImpact:
      'Any website with economic activity must identify its owner: name, tax ID, address and contact.',
    privacyInfoLaw: 'GDPR, art. 13 (fines: art. 83.5)',
    privacyInfoExposure: 'Up to €20 million or 4% of annual turnover.',
    privacyInfoImpact:
      'If you collect any personal data (a form, an email), you must explain who handles it, why and what rights the person has.',
    securityLaw: 'GDPR, art. 32 (fines: art. 83.4)',
    securityExposure: 'Up to €10 million or 2% of annual turnover.',
    securityImpact:
      'Data sent from your website (forms, logins) must travel encrypted: it is a basic security measure required by the GDPR.',
    breachLaw: 'GDPR, arts. 33 and 34 (fines: art. 83.4)',
    breachExposure:
      'Up to €10 million or 2% of turnover if it was not reported to the authority within 72 hours.',
    breachImpact:
      'A personal data breach must be reported to the data protection authority and, if the risk is high, to the people affected.',
    spoofingExposure: 'Direct financial risk: impersonation fraud.',
    spoofingImpact:
      'Without this protection, anyone can send invoices or bank account changes "from" your domain. It is the most profitable fraud against small businesses and their customers.',
    hijackExposure: 'Direct financial risk: lost sales and trust.',
    hijackImpact:
      'An outdated or misconfigured website is the most common way in to infect it with spam or redirect your customers to fraudulent sites.',
  },
});

/** Qué norma o riesgo corresponde a cada hallazgo. */
const KIND_BY_ID: Record<string, Kind> = {
  'privacy.cookies': 'cookies',
  'privacy.cookies_js': 'cookies',
  'privacy.trackers': 'cookies',
  'privacy.banner': 'cookies',
  'privacy.cookie_policy': 'cookiePolicy',
  'privacy.legal_notice': 'legalNotice',
  'privacy.privacy_policy': 'privacyInfo',
  'privacy.forms': 'privacyInfo',
  'privacy.breaches': 'breach',
  'ssl.no_https': 'security',
  'ssl.redirect': 'security',
  'ssl.expiry': 'security',
  'ssl.untrusted': 'security',
  'headers.cookie_flags': 'security',
  'email.spf': 'spoofing',
  'email.dmarc': 'spoofing',
  'headers.cms': 'hijack',
  'ssl.mixed_content': 'hijack',
};

/** Nota legal o de riesgo de un hallazgo, o `null` si no aplica. */
export function legalFor(id: string, locale: Locale = 'es'): LegalNote | null {
  const kind = KIND_BY_ID[id];
  if (!kind) return null;
  const m = MSG[locale];
  switch (kind) {
    case 'cookies':
      return { law: m.cookiesLaw, exposure: m.cookiesExposure, impact: m.cookiesImpact };
    case 'cookiePolicy':
      return {
        law: m.cookiePolicyLaw,
        exposure: m.cookiePolicyExposure,
        impact: m.cookiePolicyImpact,
      };
    case 'legalNotice':
      return {
        law: m.legalNoticeLaw,
        exposure: m.legalNoticeExposure,
        impact: m.legalNoticeImpact,
      };
    case 'privacyInfo':
      return {
        law: m.privacyInfoLaw,
        exposure: m.privacyInfoExposure,
        impact: m.privacyInfoImpact,
      };
    case 'security':
      return { law: m.securityLaw, exposure: m.securityExposure, impact: m.securityImpact };
    case 'breach':
      return { law: m.breachLaw, exposure: m.breachExposure, impact: m.breachImpact };
    case 'spoofing':
      return { law: null, exposure: m.spoofingExposure, impact: m.spoofingImpact };
    case 'hijack':
      return { law: null, exposure: m.hijackExposure, impact: m.hijackImpact };
  }
}

export const legalDisclaimer = (locale: Locale = 'es') => MSG[locale].disclaimer;

export { MSG as LEGAL_MSG };

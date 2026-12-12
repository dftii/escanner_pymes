import { buildActionPlan } from '../actionPlan';
import { legalFor } from '../data/legal';
import { messages, type Locale } from '../i18n';
import { CATEGORY_NAMES, GRADE_NAMES } from '../labels';
import type { ReportData } from '../report';
import { scoreReport } from '../scoring';

/** Textos del PDF ejecutivo. */
export const PDF_MSG = messages({
  es: {
    docTitle: 'Informe de seguridad web',
    preparedBy: (name: string) => `Preparado por ${name}`,
    scannedOn: (date: string) => `Analizado el ${date}`,
    globalGrade: 'Nota global',
    noGrade: 'Sin datos suficientes',
    byCategory: 'Nota por categoría',
    summary: 'Resumen ejecutivo',
    summaryGrade: (d: string, grade: string, name: string, score: number) =>
      `La web ${d} obtiene una nota global ${grade} (${name}, ${score}/100).`,
    summaryNoGrade: (d: string) =>
      `No hemos podido calcular una nota global para ${d}: faltan datos de varias comprobaciones.`,
    summaryCritical: (n: number, list: string) =>
      n === 1
        ? `Hay 1 problema crítico que conviene resolver cuanto antes: ${list}.`
        : `Hay ${n} problemas críticos que conviene resolver cuanto antes: ${list}.`,
    summaryNoCritical: 'No hay problemas críticos.',
    summaryLegal: (n: number) =>
      n === 1
        ? '1 de los problemas tiene implicaciones legales (LSSI-CE o RGPD): ver "Exposición legal".'
        : `${n} de los problemas tienen implicaciones legales (LSSI-CE o RGPD): ver "Exposición legal".`,
    summaryQuick: (n: number) =>
      n === 1
        ? 'Hay 1 arreglo rápido (unos 15 minutos) que mejora la nota sin coste.'
        : `Hay ${n} arreglos rápidos (unos 15 minutos cada uno) que mejoran la nota sin coste.`,
    actionPlan: 'Plan de acción',
    planCritical: 'Críticos: lo primero',
    planQuick: 'Arreglos rápidos (unos 15 minutos)',
    planLater: 'Después',
    planEmpty: 'No hay nada urgente que arreglar.',
    effortQuick: '~15 min',
    effortMedium: '~1 h',
    effortExpert: 'Técnico',
    legal: 'Exposición legal y riesgos',
    legalFinding: 'Problema',
    legalLaw: 'Norma',
    legalExposure: 'Exposición',
    businessRisk: 'Riesgo económico',
    details: 'Detalle de las comprobaciones',
    why: 'Por qué importa:',
    how: 'Cómo arreglarlo:',
    record: 'Registro recomendado',
    statusFail: 'FALLO',
    statusWarning: 'AVISO',
    statusError: 'SIN DATOS',
    statusInfo: 'INFO',
    statusOk: 'CORRECTO',
    footer:
      'Comprobaciones pasivas. Orientativo: no sustituye una auditoría ni el asesoramiento legal.',
  },
  ca: {
    docTitle: 'Informe de seguretat web',
    preparedBy: (name: string) => `Preparat per ${name}`,
    scannedOn: (date: string) => `Analitzat el ${date}`,
    globalGrade: 'Nota global',
    noGrade: 'No hi ha prou dades',
    byCategory: 'Nota per categoria',
    summary: 'Resum executiu',
    summaryGrade: (d: string, grade: string, name: string, score: number) =>
      `El web ${d} obté una nota global ${grade} (${name}, ${score}/100).`,
    summaryNoGrade: (d: string) =>
      `No hem pogut calcular una nota global per a ${d}: falten dades de diverses comprovacions.`,
    summaryCritical: (n: number, list: string) =>
      n === 1
        ? `Hi ha 1 problema crític que convé resoldre com més aviat millor: ${list}.`
        : `Hi ha ${n} problemes crítics que convé resoldre com més aviat millor: ${list}.`,
    summaryNoCritical: 'No hi ha problemes crítics.',
    summaryLegal: (n: number) =>
      n === 1
        ? '1 dels problemes té implicacions legals (LSSI-CE o RGPD): vegeu "Exposició legal".'
        : `${n} dels problemes tenen implicacions legals (LSSI-CE o RGPD): vegeu "Exposició legal".`,
    summaryQuick: (n: number) =>
      n === 1
        ? 'Hi ha 1 arranjament ràpid (uns 15 minuts) que millora la nota sense cost.'
        : `Hi ha ${n} arranjaments ràpids (uns 15 minuts cadascun) que milloren la nota sense cost.`,
    actionPlan: "Pla d'acció",
    planCritical: 'Crítics: el primer',
    planQuick: 'Arranjaments ràpids (uns 15 minuts)',
    planLater: 'Després',
    planEmpty: 'No hi ha res urgent per arreglar.',
    effortQuick: '~15 min',
    effortMedium: '~1 h',
    effortExpert: 'Tècnic',
    legal: 'Exposició legal i riscos',
    legalFinding: 'Problema',
    legalLaw: 'Norma',
    legalExposure: 'Exposició',
    businessRisk: 'Risc econòmic',
    details: 'Detall de les comprovacions',
    why: 'Per què és important:',
    how: 'Com arreglar-ho:',
    record: 'Registre recomanat',
    statusFail: 'ERROR',
    statusWarning: 'AVÍS',
    statusError: 'SENSE DADES',
    statusInfo: 'INFO',
    statusOk: 'CORRECTE',
    footer:
      "Comprovacions passives. Orientatiu: no substitueix una auditoria ni l'assessorament legal.",
  },
  en: {
    docTitle: 'Website security report',
    preparedBy: (name: string) => `Prepared by ${name}`,
    scannedOn: (date: string) => `Scanned on ${date}`,
    globalGrade: 'Overall grade',
    noGrade: 'Not enough data',
    byCategory: 'Grade by category',
    summary: 'Executive summary',
    summaryGrade: (d: string, grade: string, name: string, score: number) =>
      `The website ${d} gets an overall grade ${grade} (${name}, ${score}/100).`,
    summaryNoGrade: (d: string) =>
      `We could not calculate an overall grade for ${d}: several checks are missing data.`,
    summaryCritical: (n: number, list: string) =>
      n === 1
        ? `There is 1 critical problem that should be fixed as soon as possible: ${list}.`
        : `There are ${n} critical problems that should be fixed as soon as possible: ${list}.`,
    summaryNoCritical: 'There are no critical problems.',
    summaryLegal: (n: number) =>
      n === 1
        ? '1 of the problems has legal implications (Spanish LSSI-CE or GDPR): see "Legal exposure".'
        : `${n} of the problems have legal implications (Spanish LSSI-CE or GDPR): see "Legal exposure".`,
    summaryQuick: (n: number) =>
      n === 1
        ? 'There is 1 quick win (about 15 minutes) that improves the grade at no cost.'
        : `There are ${n} quick wins (about 15 minutes each) that improve the grade at no cost.`,
    actionPlan: 'Action plan',
    planCritical: 'Critical: do these first',
    planQuick: 'Quick wins (about 15 minutes)',
    planLater: 'Next',
    planEmpty: 'Nothing urgent to fix.',
    effortQuick: '~15 min',
    effortMedium: '~1 h',
    effortExpert: 'Technical',
    legal: 'Legal exposure and risks',
    legalFinding: 'Problem',
    legalLaw: 'Law',
    legalExposure: 'Exposure',
    businessRisk: 'Financial risk',
    details: 'Check details',
    why: 'Why it matters:',
    how: 'How to fix it:',
    record: 'Recommended record',
    statusFail: 'FAIL',
    statusWarning: 'WARNING',
    statusError: 'NO DATA',
    statusInfo: 'INFO',
    statusOk: 'PASSED',
    footer: 'Passive checks. For guidance only: not a substitute for an audit or legal advice.',
  },
});

/**
 * Las fuentes estándar de PDF solo tienen los caracteres de Europa
 * occidental: se sustituyen los símbolos que no cabrían (flechas, ≈, ✓…).
 */
const REPLACE: Record<string, string> = {
  '→': '->',
  '←': '<-',
  '≈': '~',
  '≥': '>=',
  '≤': '<=',
  '✓': 'OK',
  '✗': 'x',
  '…': '...',
  '−': '-',
  ' ': ' ',
};
export function pdfSafe(text: string): string {
  return text
    .replace(/[→←≈≥≤✓✗…− ]/g, (c) => REPLACE[c] ?? c)
    .replace(/[^\u0009\u000a\u000d -~¡-ÿ€‘’“”–—•·]/gu, '');
}

export type ExecutiveSummary = {
  paragraphs: string[];
  criticalCount: number;
  legalCount: number;
  quickCount: number;
};

/** Resumen para gerencia, con reglas fijas a partir de la puntuación (sin IA). */
export function executiveSummary(report: ReportData, locale: Locale = 'es'): ExecutiveSummary {
  const m = PDF_MSG[locale];
  const { global } = scoreReport(report.findings);
  const plan = buildActionPlan(report.findings);
  const problems = [...plan.critical, ...plan.quickWins, ...plan.later];
  const legalCount = problems.filter((i) => legalFor(i.finding.id, locale)?.law).length;
  const paragraphs = [
    global.grade
      ? m.summaryGrade(report.domain, global.grade, GRADE_NAMES[locale][global.grade], global.score)
      : m.summaryNoGrade(report.domain),
    plan.critical.length > 0
      ? m.summaryCritical(
          plan.critical.length,
          plan.critical
            .slice(0, 3)
            .map((i) => i.finding.title.replace(/\.$/, ''))
            .join('; '),
        )
      : m.summaryNoCritical,
  ];
  if (legalCount > 0) paragraphs.push(m.summaryLegal(legalCount));
  if (plan.quickWins.length > 0) paragraphs.push(m.summaryQuick(plan.quickWins.length));
  return {
    paragraphs,
    criticalCount: plan.critical.length,
    legalCount,
    quickCount: plan.quickWins.length,
  };
}

export const categoryName = (c: keyof (typeof CATEGORY_NAMES)['es'], locale: Locale) =>
  CATEGORY_NAMES[locale][c];

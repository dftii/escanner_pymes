import { buildActionPlan, type ActionItem, type Effort } from './actionPlan';
import { messages, type Locale } from './i18n';
import { formatDateTime } from './labels';
import type { ReportData } from './report';
import { scoreReport } from './scoring';
import { DEFAULT_SITE_URL } from './site';
import { PLATFORM_NAMES } from './snippets';

/**
 * "Enviar a mi informático": el informe convertido en una lista de tareas
 * técnica, en Markdown, para pegar en un correo, un WhatsApp o un gestor de
 * incidencias. Se genera en el navegador; no sale nada hacia el servidor.
 */
const MSG = messages({
  es: {
    subject: (d: string) => `Tareas de seguridad para ${d}`,
    intro: (d: string, date: string) =>
      `Hola. He analizado ${d} con Escáner Pymes (${date}) y salen estos puntos. ¿Puedes revisarlos? Están ordenados por prioridad.`,
    grade: 'Nota global',
    critical: 'Crítico: arreglar primero',
    quick: 'Arreglos rápidos',
    later: 'Después',
    effortQuick: 'rápido',
    effortMedium: 'medio',
    effortExpert: 'requiere experto',
    statusFail: 'fallo',
    statusWarning: 'aviso',
    what: 'Qué pasa',
    how: 'Cómo arreglarlo',
    records: 'Registros DNS recomendados',
    evidence: 'Datos técnicos',
    none: 'No hay nada urgente que arreglar. ¡Buen trabajo!',
    footer: (url: string) => `Análisis pasivo generado con Escáner Pymes: ${url}`,
    shortMore: (n: number) => `…y ${n} más. El detalle completo va en el correo o en el PDF.`,
  },
  ca: {
    subject: (d: string) => `Tasques de seguretat per a ${d}`,
    intro: (d: string, date: string) =>
      `Hola. He analitzat ${d} amb Escáner Pymes (${date}) i surten aquests punts. Els pots revisar? Estan ordenats per prioritat.`,
    grade: 'Nota global',
    critical: 'Crític: arreglar primer',
    quick: 'Arranjaments ràpids',
    later: 'Després',
    effortQuick: 'ràpid',
    effortMedium: 'mitjà',
    effortExpert: 'cal un expert',
    statusFail: 'error',
    statusWarning: 'avís',
    what: 'Què passa',
    how: 'Com arreglar-ho',
    records: 'Registres DNS recomanats',
    evidence: 'Dades tècniques',
    none: 'No hi ha res urgent per arreglar. Bona feina!',
    footer: (url: string) => `Anàlisi passiva generada amb Escáner Pymes: ${url}`,
    shortMore: (n: number) => `…i ${n} més. El detall complet va al correu o al PDF.`,
  },
  en: {
    subject: (d: string) => `Security tasks for ${d}`,
    intro: (d: string, date: string) =>
      `Hi. I scanned ${d} with Escáner Pymes (${date}) and these issues came up. Could you take a look? They are sorted by priority.`,
    grade: 'Overall grade',
    critical: 'Critical: fix first',
    quick: 'Quick wins',
    later: 'Later',
    effortQuick: 'quick',
    effortMedium: 'medium',
    effortExpert: 'needs an expert',
    statusFail: 'fail',
    statusWarning: 'warning',
    what: 'What is happening',
    how: 'How to fix it',
    records: 'Recommended DNS records',
    evidence: 'Technical data',
    none: 'Nothing urgent to fix. Good job!',
    footer: (url: string) => `Passive scan generated with Escáner Pymes: ${url}`,
    shortMore: (n: number) => `…and ${n} more. The full detail is in the email or the PDF.`,
  },
});

const MAX_VALUE = 300;

const EFFORT_TEXT: Record<Effort, (m: (typeof MSG)['es']) => string> = {
  quick: (m) => m.effortQuick,
  medium: (m) => m.effortMedium,
  expert: (m) => m.effortExpert,
};

/** Un dato técnico en una línea, recortado para que no se coma el mensaje. */
function evidenceValue(value: unknown): string {
  const text = typeof value === 'string' ? value : JSON.stringify(value);
  const flat = (text ?? '').replace(/\s+/g, ' ');
  return flat.length > MAX_VALUE ? `${flat.slice(0, MAX_VALUE)}…` : flat;
}

function itemMarkdown(n: number, { finding: f, effort }: ActionItem, locale: Locale): string[] {
  const m = MSG[locale];
  const lines = [
    `### ${n}. ${f.title}`,
    `\`${f.id}\` · ${f.status === 'fail' ? m.statusFail : m.statusWarning} · ${EFFORT_TEXT[effort](m)}`,
    '',
    `**${m.what}:** ${f.detail}`,
  ];
  if (f.fix.length > 0) {
    lines.push('', `**${m.how}:**`, ...f.fix.map((step, i) => `${i + 1}. ${step}`));
  }
  if (f.records?.length) {
    lines.push('', `**${m.records}:**`);
    for (const r of f.records) {
      lines.push(
        '',
        `${r.label ? `${r.label} · ` : ''}${r.type} \`${r.host}\` (${r.fqdn})`,
        '```',
        r.value,
        '```',
      );
    }
  }
  for (const s of f.snippets ?? []) {
    lines.push(
      '',
      `**${PLATFORM_NAMES[s.platform]} · ${s.file}:**`,
      '```' + s.language,
      s.code,
      '```',
    );
    if (s.note) lines.push(s.note);
  }
  const evidence = Object.entries(f.evidence ?? {}).filter(
    ([, v]) => v !== undefined && v !== null,
  );
  if (evidence.length > 0) {
    lines.push(
      '',
      `<details><summary>${m.evidence}</summary>`,
      '',
      ...evidence.map(([k, v]) => `- ${k}: \`${evidenceValue(v).replace(/`/g, "'")}\``),
      '',
      '</details>',
    );
  }
  return lines;
}

/** Lista de tareas en Markdown con todo lo que el técnico necesita. */
export function technicalTicket(
  report: ReportData,
  locale: Locale = 'es',
  url = DEFAULT_SITE_URL,
): string {
  const m = MSG[locale];
  const plan = buildActionPlan(report.findings);
  const { global } = scoreReport(report.findings);
  const lines = [
    `# ${m.subject(report.domain)}`,
    '',
    m.intro(report.domain, formatDateTime(report.scannedAt, locale)),
  ];
  if (global.grade) lines.push('', `**${m.grade}:** ${global.grade} (${global.score}/100)`);

  let n = 0;
  const groups: [string, ActionItem[]][] = [
    [m.critical, plan.critical],
    [m.quick, plan.quickWins],
    [m.later, plan.later],
  ];
  for (const [title, items] of groups) {
    if (items.length === 0) continue;
    lines.push('', `## ${title}`);
    for (const item of items) lines.push('', ...itemMarkdown(++n, item, locale));
  }
  if (n === 0) lines.push('', m.none);
  lines.push('', '---', m.footer(url));
  return lines.join('\n');
}

/** Versión corta para WhatsApp: los títulos y el primer paso de cada tarea. */
export function shortTicket(
  report: ReportData,
  locale: Locale = 'es',
  url = DEFAULT_SITE_URL,
  limit = 8,
): string {
  const m = MSG[locale];
  const plan = buildActionPlan(report.findings);
  const items = [...plan.critical, ...plan.quickWins, ...plan.later];
  const lines = [
    `*${m.subject(report.domain)}*`,
    m.intro(report.domain, formatDateTime(report.scannedAt, locale)),
    '',
  ];
  if (items.length === 0) lines.push(m.none);
  items.slice(0, limit).forEach(({ finding: f }, i) => {
    lines.push(`${i + 1}. *${f.title}*`);
    if (f.fix[0]) lines.push(`   ${f.fix[0]}`);
  });
  if (items.length > limit) lines.push('', m.shortMore(items.length - limit));
  lines.push('', m.footer(url));
  return lines.join('\n');
}

export const ticketSubject = (report: ReportData, locale: Locale = 'es') =>
  MSG[locale].subject(report.domain);

/** Enlace de WhatsApp sin destinatario: el usuario elige el contacto. */
export const whatsappHref = (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`;

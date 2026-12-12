import { Document, Page, StyleSheet, Text, View } from '@react-pdf/renderer';
import { buildActionPlan, type ActionItem, type Effort } from '../actionPlan';
import { legalDisclaimer, legalFor } from '../data/legal';
import { sortBySeverity } from '../findings';
import type { Locale } from '../i18n';
import { CATEGORY_NAMES, formatDateTime, GRADE_NAMES } from '../labels';
import type { ReportData } from '../report';
import { scoreReport, type Grade } from '../scoring';
import { CATEGORIES, type FindingStatus } from '../types';
import { executiveSummary, PDF_MSG, pdfSafe } from './executive';

/** Marca del documento (marca blanca para agencias). */
export type PdfBranding = {
  name: string;
  /** Color principal en hexadecimal (#rrggbb). */
  color: string;
  contact?: string;
};

export const DEFAULT_BRANDING: PdfBranding = { name: 'Escáner Pymes', color: '#174ca8' };

const GRADE_COLORS: Record<Grade, string> = {
  A: '#047857',
  B: '#4d7c0f',
  C: '#b45309',
  D: '#c2410c',
  E: '#b91c1c',
  F: '#7f1d1d',
};
const STATUS_COLORS: Record<FindingStatus, string> = {
  fail: '#b91c1c',
  warning: '#b45309',
  error: '#475569',
  info: '#0369a1',
  ok: '#047857',
};

const s = StyleSheet.create({
  page: {
    paddingTop: 40,
    paddingBottom: 56,
    paddingHorizontal: 42,
    fontFamily: 'Helvetica',
    fontSize: 9.5,
    color: '#0f172a',
    lineHeight: 1.4,
  },
  brandBar: { height: 6, marginBottom: 18 },
  eyebrow: { fontSize: 9, fontFamily: 'Helvetica-Bold', letterSpacing: 1 },
  title: { fontSize: 22, fontFamily: 'Helvetica-Bold', marginTop: 4, lineHeight: 1.15 },
  domain: { fontSize: 15, marginTop: 6, lineHeight: 1.15 },
  muted: { color: '#475569' },
  row: { flexDirection: 'row' },
  hero: { flexDirection: 'row', alignItems: 'center', marginTop: 18, marginBottom: 6 },
  gradeBox: {
    width: 74,
    height: 74,
    borderRadius: 37,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  gradeText: { color: '#ffffff', fontSize: 38, fontFamily: 'Helvetica-Bold', lineHeight: 1 },
  h2: {
    fontSize: 13,
    fontFamily: 'Helvetica-Bold',
    marginTop: 18,
    marginBottom: 6,
    paddingBottom: 3,
    borderBottomWidth: 1.5,
  },
  h3: { fontSize: 10.5, fontFamily: 'Helvetica-Bold', marginTop: 8, marginBottom: 3 },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 4 },
  catCell: {
    width: '50%',
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  catBadge: {
    width: 22,
    height: 22,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  catBadgeText: { color: '#ffffff', fontFamily: 'Helvetica-Bold', fontSize: 11 },
  para: { marginBottom: 5 },
  planItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 3,
    borderBottomWidth: 0.5,
    borderBottomColor: '#e2e8f0',
  },
  pill: {
    fontSize: 7.5,
    fontFamily: 'Helvetica-Bold',
    color: '#ffffff',
    paddingVertical: 1.5,
    paddingHorizontal: 4,
    borderRadius: 3,
    marginRight: 6,
  },
  effort: { fontSize: 8, color: '#475569', marginLeft: 6 },
  table: { borderWidth: 0.5, borderColor: '#cbd5e1', marginTop: 4 },
  tr: { flexDirection: 'row', borderBottomWidth: 0.5, borderBottomColor: '#cbd5e1' },
  th: { fontFamily: 'Helvetica-Bold', backgroundColor: '#f1f5f9', padding: 4 },
  td: { padding: 4 },
  finding: {
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 0.5,
    borderTopColor: '#e2e8f0',
  },
  record: {
    fontFamily: 'Courier',
    fontSize: 8,
    backgroundColor: '#f1f5f9',
    padding: 4,
    marginTop: 2,
  },
  footerLeft: {
    position: 'absolute',
    bottom: 22,
    left: 42,
    right: 42,
    fontSize: 7.5,
    color: '#64748b',
  },
});

const t = (text: string) => pdfSafe(text);

function StatusPill({ status, locale }: { status: FindingStatus; locale: Locale }) {
  const m = PDF_MSG[locale];
  const label = {
    fail: m.statusFail,
    warning: m.statusWarning,
    error: m.statusError,
    info: m.statusInfo,
    ok: m.statusOk,
  }[status];
  return <Text style={[s.pill, { backgroundColor: STATUS_COLORS[status] }]}>{t(label)}</Text>;
}

function PlanGroup({
  title,
  items,
  locale,
}: {
  title: string;
  items: ActionItem[];
  locale: Locale;
}) {
  const m = PDF_MSG[locale];
  const effortLabel: Record<Effort, string> = {
    quick: m.effortQuick,
    medium: m.effortMedium,
    expert: m.effortExpert,
  };
  if (items.length === 0) return null;
  return (
    <View wrap={false}>
      <Text style={s.h3}>{t(title)}</Text>
      {items.map(({ finding, effort }) => (
        <View key={finding.id} style={s.planItem}>
          <StatusPill status={finding.status} locale={locale} />
          <Text style={{ flex: 1 }}>{t(finding.title)}</Text>
          <Text style={s.effort}>{t(effortLabel[effort])}</Text>
        </View>
      ))}
    </View>
  );
}

/** PDF ejecutivo: portada con nota y resumen, plan de acción, riesgo legal y detalle. */
export function ExecutiveReport({
  report,
  locale,
  branding = DEFAULT_BRANDING,
}: {
  report: ReportData;
  locale: Locale;
  branding?: PdfBranding;
}) {
  const m = PDF_MSG[locale];
  const { global, categories } = scoreReport(report.findings);
  const summary = executiveSummary(report, locale);
  const plan = buildActionPlan(report.findings);
  const problems = [...plan.critical, ...plan.quickWins, ...plan.later];
  const legalRows = problems
    .map((i) => ({ finding: i.finding, note: legalFor(i.finding.id, locale) }))
    .filter((r) => r.note !== null);
  const accent = branding.color;

  return (
    <Document
      title={t(`${m.docTitle} · ${report.domain}`)}
      author={t(branding.name)}
      creator="Escáner Pymes"
      language={locale}
    >
      <Page size="A4" style={s.page}>
        {/* Los elementos fijos (repetidos en cada página) van antes del contenido. */}
        <Text style={s.footerLeft} fixed>
          {t(branding.contact ? `${branding.name} · ${branding.contact}` : m.footer)}
        </Text>
        <View style={[s.brandBar, { backgroundColor: accent }]} fixed />
        <Text style={[s.eyebrow, { color: accent }]}>{t(branding.name.toUpperCase())}</Text>
        <Text style={s.title}>{t(m.docTitle)}</Text>
        <Text style={s.domain}>{t(report.domain)}</Text>
        <Text style={[s.muted, { marginTop: 2 }]}>
          {t(m.scannedOn(formatDateTime(report.scannedAt, locale)))}
          {branding.name !== DEFAULT_BRANDING.name ? ` · ${t(m.preparedBy(branding.name))}` : ''}
        </Text>

        <View style={s.hero}>
          <View
            style={[
              s.gradeBox,
              { backgroundColor: global.grade ? GRADE_COLORS[global.grade] : '#64748b' },
            ]}
          >
            <Text style={s.gradeText}>{global.grade ?? '-'}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 12, fontFamily: 'Helvetica-Bold' }}>
              {t(m.globalGrade)}:{' '}
              {global.grade
                ? t(`${GRADE_NAMES[locale][global.grade]} (${global.score}/100)`)
                : t(m.noGrade)}
            </Text>
            <View style={s.catGrid}>
              {CATEGORIES.map((c) => {
                const cs = categories[c];
                return (
                  <View key={c} style={s.catCell}>
                    <View
                      style={[
                        s.catBadge,
                        { backgroundColor: cs.grade ? GRADE_COLORS[cs.grade] : '#64748b' },
                      ]}
                    >
                      <Text style={s.catBadgeText}>{cs.grade ?? '-'}</Text>
                    </View>
                    <Text>{t(CATEGORY_NAMES[locale][c])}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        </View>

        <Text style={[s.h2, { borderBottomColor: accent, color: accent }]}>{t(m.summary)}</Text>
        {summary.paragraphs.map((p) => (
          <Text key={p} style={s.para}>
            {t(p)}
          </Text>
        ))}

        <Text style={[s.h2, { borderBottomColor: accent, color: accent }]}>{t(m.actionPlan)}</Text>
        {problems.length === 0 ? (
          <Text>{t(m.planEmpty)}</Text>
        ) : (
          <>
            <PlanGroup title={m.planCritical} items={plan.critical} locale={locale} />
            <PlanGroup title={m.planQuick} items={plan.quickWins} locale={locale} />
            <PlanGroup title={m.planLater} items={plan.later} locale={locale} />
          </>
        )}

        {legalRows.length > 0 && (
          <View>
            <Text style={[s.h2, { borderBottomColor: accent, color: accent }]}>{t(m.legal)}</Text>
            <View style={s.table}>
              <View style={s.tr} fixed>
                <Text style={[s.th, { width: '34%' }]}>{t(m.legalFinding)}</Text>
                <Text style={[s.th, { width: '28%' }]}>{t(m.legalLaw)}</Text>
                <Text style={[s.th, { width: '38%' }]}>{t(m.legalExposure)}</Text>
              </View>
              {legalRows.map(({ finding, note }) => (
                <View key={finding.id} style={s.tr} wrap={false}>
                  <Text style={[s.td, { width: '34%' }]}>{t(finding.title)}</Text>
                  <Text style={[s.td, { width: '28%' }]}>{t(note!.law ?? m.businessRisk)}</Text>
                  <Text style={[s.td, { width: '38%' }]}>{t(note!.exposure)}</Text>
                </View>
              ))}
            </View>
            <Text style={[s.muted, { fontSize: 7.5, marginTop: 3 }]}>
              {t(legalDisclaimer(locale))}
            </Text>
          </View>
        )}

        <Text style={[s.h2, { borderBottomColor: accent, color: accent }]} minPresenceAhead={60}>
          {t(m.details)}
        </Text>
        {CATEGORIES.map((c) => {
          const findings = sortBySeverity(report.findings.filter((f) => f.category === c));
          if (findings.length === 0) return null;
          return (
            <View key={c}>
              <Text style={s.h3} minPresenceAhead={60}>
                {t(CATEGORY_NAMES[locale][c])}
              </Text>
              {findings.map((f) => {
                const problem = f.status === 'fail' || f.status === 'warning';
                return (
                  <View key={f.id} style={s.finding} wrap={false}>
                    <View style={[s.row, { alignItems: 'center' }]}>
                      <StatusPill status={f.status} locale={locale} />
                      <Text style={{ flex: 1, fontFamily: 'Helvetica-Bold' }}>{t(f.title)}</Text>
                    </View>
                    <Text style={{ marginTop: 2 }}>{t(f.detail)}</Text>
                    {problem && f.risk && (
                      <Text style={{ marginTop: 2 }}>
                        <Text style={{ fontFamily: 'Helvetica-Bold' }}>{t(m.why)} </Text>
                        {t(f.risk)}
                      </Text>
                    )}
                    {problem && f.fix.length > 0 && (
                      <View style={{ marginTop: 2 }}>
                        <Text style={{ fontFamily: 'Helvetica-Bold' }}>{t(m.how)}</Text>
                        {f.fix.map((step, i) => (
                          <Text key={step}>{t(`${i + 1}. ${step}`)}</Text>
                        ))}
                      </View>
                    )}
                    {problem && f.records?.[0] && (
                      <View style={{ marginTop: 3 }}>
                        <Text style={{ fontFamily: 'Helvetica-Bold' }}>{t(m.record)}</Text>
                        <Text style={s.record}>
                          {t(`${f.records[0].type} ${f.records[0].fqdn}  ${f.records[0].value}`)}
                        </Text>
                      </View>
                    )}
                  </View>
                );
              })}
            </View>
          );
        })}
      </Page>
    </Document>
  );
}

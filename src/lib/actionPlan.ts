import { weightOf } from './scoring';
import type { Finding } from './types';

/**
 * Plan de acción: qué arreglar primero. Prioriza por importancia del
 * hallazgo (peso), gravedad (fallo o aviso) y esfuerzo para arreglarlo.
 */
export type Effort = 'quick' | 'medium' | 'expert';

/** Esfuerzo típico para arreglar cada hallazgo (quick ≈ 15 min). */
export const EFFORT: Record<string, Effort> = {
  'ssl.no_https': 'medium',
  'ssl.trust': 'medium',
  'ssl.untrusted': 'medium',
  'ssl.chain': 'medium',
  'ssl.expiry': 'quick',
  'ssl.hostname': 'medium',
  'ssl.www': 'quick',
  'ssl.protocol': 'medium',
  'ssl.redirect': 'quick',
  'ssl.mixed_content': 'medium',
  'ssl.caa': 'quick',
  'headers.hsts': 'quick',
  'headers.csp': 'expert',
  'headers.xcto': 'quick',
  'headers.framing': 'quick',
  'headers.referrer': 'quick',
  'headers.permissions': 'quick',
  'headers.disclosure': 'medium',
  'headers.cms': 'medium',
  'headers.security_txt': 'quick',
  'headers.cookie_flags': 'medium',
  'email.spf': 'quick',
  'email.dmarc': 'quick',
  'email.dkim': 'medium',
  'email.exposed': 'quick',
  'email.mta_sts': 'medium',
  'email.tls_rpt': 'quick',
  'email.bimi': 'expert',
  'privacy.cookies': 'medium',
  'privacy.cookies_js': 'medium',
  'privacy.trackers': 'medium',
  'privacy.banner': 'medium',
  'privacy.legal_notice': 'quick',
  'privacy.privacy_policy': 'medium',
  'privacy.cookie_policy': 'quick',
  'privacy.forms': 'quick',
  'privacy.breaches': 'expert',
};

const EFFORT_COST: Record<Effort, number> = { quick: 1, medium: 2, expert: 4 };

export const effortOf = (id: string): Effort => EFFORT[id] ?? 'medium';

/** Peso a partir del cual un fallo es crítico (igual que en la puntuación). */
const CRITICAL = 3;

export type ActionItem = {
  finding: Finding;
  effort: Effort;
  critical: boolean;
  /** Mayor = antes. */
  priority: number;
};

export type ActionPlan = {
  /** Fallos graves: lo primero, cueste lo que cueste. */
  critical: ActionItem[];
  /** Arreglos rápidos (≈15 min) que no son críticos. */
  quickWins: ActionItem[];
  /** El resto de fallos y avisos. */
  later: ActionItem[];
};

export function buildActionPlan(findings: readonly Finding[]): ActionPlan {
  const items: ActionItem[] = findings
    .filter((f) => f.status === 'fail' || f.status === 'warning')
    .map((finding) => {
      const effort = effortOf(finding.id);
      const weight = weightOf(finding.id);
      const severity = finding.status === 'fail' ? 2 : 1;
      return {
        finding,
        effort,
        critical: finding.status === 'fail' && weight >= CRITICAL,
        priority: (Math.max(weight, 0.5) * severity) / EFFORT_COST[effort],
      };
    })
    .sort((a, b) => b.priority - a.priority);
  return {
    critical: items.filter((i) => i.critical),
    quickWins: items.filter((i) => !i.critical && i.effort === 'quick'),
    later: items.filter((i) => !i.critical && i.effort !== 'quick'),
  };
}

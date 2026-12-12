'use client';

import type { Finding } from '@/lib/types';
import { StatusBadge } from './Badges';
import { legalDisclaimer, legalFor } from '@/lib/data/legal';
import { findingAnchor } from './ActionPlan';
import { DnsRecords } from './DnsRecords';
import { ConfigSnippets } from './ConfigSnippets';
import { GlossaryText } from './Glossary';
import { useLocale, useUi } from './LocaleProvider';

/** Un hallazgo desplegable: los problemas se muestran abiertos. */
export function FindingItem({ finding }: { finding: Finding }) {
  const t = useUi();
  const locale = useLocale();
  const isProblem = finding.status === 'fail' || finding.status === 'warning';
  const legal = legalFor(finding.id, locale);
  // Cada término se explica una sola vez por hallazgo.
  const seen = new Set<string>();
  return (
    <li id={findingAnchor(finding.id)} className="scroll-mt-4">
      <details
        open={isProblem}
        className="group rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 print:break-inside-avoid"
      >
        <summary className="flex cursor-pointer list-none items-start gap-3 rounded-xl p-4 [&::-webkit-details-marker]:hidden">
          <StatusBadge status={finding.status} />
          <span className="flex-1 font-medium">{finding.title}</span>
          <span
            aria-hidden="true"
            className="text-slate-500 transition-transform group-open:rotate-180 print:hidden"
          >
            ▾
          </span>
        </summary>
        <div className="space-y-3 px-4 pb-4 text-sm text-slate-700 dark:text-slate-300">
          <p>
            <GlossaryText text={finding.detail} seen={seen} />
          </p>
          {finding.risk && finding.status !== 'ok' && (
            <p>
              <strong className="text-slate-900 dark:text-slate-100">{t.whyItMatters}</strong>
              <GlossaryText text={finding.risk} seen={seen} />
            </p>
          )}
          {isProblem && legal && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 dark:border-amber-900 dark:bg-amber-950/40">
              <p className="font-semibold text-slate-900 dark:text-slate-100">
                {legal.law ? t.legalTitle : t.businessRiskTitle}
              </p>
              {legal.law && <p className="mt-1 text-xs font-medium">{legal.law}</p>}
              <p className="mt-1">{legal.impact}</p>
              <p className="mt-1 font-medium">{legal.exposure}</p>
              {legal.law && (
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  {legalDisclaimer(locale)}
                </p>
              )}
            </div>
          )}
          {finding.records && finding.records.length > 0 && (
            <DnsRecords records={finding.records} />
          )}
          {finding.snippets && finding.snippets.length > 0 && (
            <ConfigSnippets snippets={finding.snippets} />
          )}
          {finding.fix.length > 0 && (
            <div>
              <p className="font-semibold text-slate-900 dark:text-slate-100">{t.howToFix}</p>
              <ol className="mt-1 list-decimal space-y-1 pl-5">
                {finding.fix.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </div>
          )}
        </div>
      </details>
    </li>
  );
}

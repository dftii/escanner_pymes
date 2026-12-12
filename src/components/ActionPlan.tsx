'use client';

import { buildActionPlan, type ActionItem, type Effort } from '@/lib/actionPlan';
import type { ReportData } from '@/lib/report';
import type { UiText } from '@/lib/ui';
import { StatusBadge } from './Badges';
import { useUi } from './LocaleProvider';

const EFFORT_LABEL: Record<Effort, keyof UiText> = {
  quick: 'effortQuick',
  medium: 'effortMedium',
  expert: 'effortExpert',
};

/** Identificador del hallazgo en la página, para enlazarlo desde el plan. */
export const findingAnchor = (id: string) => `f-${id.replace(/\./g, '-')}`;

function Group({ title, items }: { title: string; items: ActionItem[] }) {
  const t = useUi();
  if (items.length === 0) return null;
  return (
    <div>
      <h4 className="mb-2 font-semibold">{title}</h4>
      <ol className="flex flex-col gap-1.5">
        {items.map(({ finding, effort }) => (
          <li key={finding.id}>
            <a
              href={`#${findingAnchor(finding.id)}`}
              className="flex items-center gap-2 rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <StatusBadge status={finding.status} />
              <span className="flex-1 text-sm">{finding.title}</span>
              <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-xs whitespace-nowrap text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {t[EFFORT_LABEL[effort]] as string}
              </span>
            </a>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Qué arreglar primero: críticos, arreglos rápidos y el resto. */
export function ActionPlan({ report }: { report: ReportData }) {
  const t = useUi();
  const plan = buildActionPlan(report.findings);
  const empty = plan.critical.length + plan.quickWins.length + plan.later.length === 0;
  return (
    <section
      aria-labelledby="plan-titulo"
      className="rise-in flex flex-col gap-4 rounded-2xl border border-slate-200 p-6 dark:border-slate-800"
    >
      <div>
        <h3 id="plan-titulo" className="text-xl font-semibold">
          {t.actionPlan}
        </h3>
        <p className="text-sm text-slate-600 dark:text-slate-400">{t.actionPlanLead}</p>
      </div>
      {empty ? (
        <p>{t.planEmpty}</p>
      ) : (
        <>
          <Group title={t.planCritical} items={plan.critical} />
          <Group title={t.planQuick} items={plan.quickWins} />
          <Group title={t.planLater} items={plan.later} />
        </>
      )}
    </section>
  );
}

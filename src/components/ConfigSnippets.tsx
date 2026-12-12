'use client';

import { useId, useState } from 'react';
import { PLATFORM_NAMES, type ConfigSnippet } from '@/lib/snippets';
import { CopyButton } from './DnsRecords';
import { useUi } from './LocaleProvider';

/** Configuración del servidor para copiar; con varias plataformas, pestañas. */
export function ConfigSnippets({ snippets }: { snippets: ConfigSnippet[] }) {
  const t = useUi();
  const id = useId();
  const [active, setActive] = useState(0);
  const current = snippets[Math.min(active, snippets.length - 1)]!;
  const many = snippets.length > 1;
  return (
    <div className="rounded-lg border border-sky-200 bg-sky-50 p-3 dark:border-sky-900 dark:bg-sky-950/40">
      <p className="font-semibold text-slate-900 dark:text-slate-100">{t.snippetTitle}</p>
      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
        {many ? t.snippetUnknown : t.snippetDetected(PLATFORM_NAMES[current.platform])}{' '}
        <code className="font-mono">{current.file}</code>
      </p>
      {many && (
        <div role="tablist" className="mt-2 flex flex-wrap gap-1 print:hidden">
          {snippets.map((s, i) => (
            <button
              key={s.platform}
              type="button"
              role="tab"
              id={`${id}-tab-${i}`}
              aria-selected={i === active}
              aria-controls={`${id}-panel`}
              onClick={() => setActive(i)}
              className={`press rounded-md px-2 py-1 text-xs font-semibold ${
                i === active
                  ? 'bg-sky-800 text-white'
                  : 'border border-slate-300 bg-white hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:hover:bg-slate-800'
              }`}
            >
              {PLATFORM_NAMES[s.platform]}
            </button>
          ))}
        </div>
      )}
      <div
        id={`${id}-panel`}
        role={many ? 'tabpanel' : undefined}
        aria-labelledby={many ? `${id}-tab-${active}` : undefined}
        className="mt-2 flex items-start gap-2"
      >
        <pre className="flex-1 overflow-x-auto rounded-md bg-white p-2 font-mono text-xs dark:bg-slate-950">
          <code>{current.code}</code>
        </pre>
        <CopyButton
          text={current.code}
          what={`${PLATFORM_NAMES[current.platform]} ${current.file}`}
        />
      </div>
      {current.note && (
        <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">{current.note}</p>
      )}
    </div>
  );
}

'use client';

import { useEffect, useState } from 'react';
import { buildMailto, type ReportData } from '@/lib/report';
import { shortTicket, technicalTicket, ticketSubject, whatsappHref } from '@/lib/ticket';
import { useLocale, useUi } from './LocaleProvider';

const BUTTON =
  'press rounded-lg border border-slate-300 px-4 py-2 text-center text-sm font-semibold hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800';

/** "Enviar a mi informático": las tareas técnicas por WhatsApp, correo o Markdown. */
export function TechHandoff({ report }: { report: ReportData }) {
  const t = useUi();
  const locale = useLocale();
  const [state, setState] = useState<'idle' | 'copied' | 'error'>('idle');
  const [canShare, setCanShare] = useState(false);
  const [origin, setOrigin] = useState<string | undefined>(undefined);

  // Solo en el navegador: evita diferencias entre el servidor y el cliente.
  useEffect(() => {
    setCanShare(typeof navigator.share === 'function');
    setOrigin(window.location.origin);
  }, []);

  const short = shortTicket(report, locale, origin);
  const subject = ticketSubject(report, locale);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(technicalTicket(report, locale, origin));
      setState('copied');
    } catch {
      setState('error');
    }
  };

  const share = async () => {
    try {
      await navigator.share({ title: subject, text: technicalTicket(report, locale, origin) });
    } catch {
      // El usuario cerró el menú de compartir: no es un error.
    }
  };

  return (
    <section
      aria-labelledby="informatico-titulo"
      className="rise-in flex flex-col gap-3 rounded-2xl border border-slate-200 p-6 dark:border-slate-800 print:hidden"
    >
      <div>
        <h3 id="informatico-titulo" className="text-xl font-semibold">
          {t.techTitle}
        </h3>
        <p className="text-sm text-slate-600 dark:text-slate-400">{t.techLead}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <a href={whatsappHref(short)} target="_blank" rel="noopener noreferrer" className={BUTTON}>
          {t.techWhatsapp}
        </a>
        <a href={buildMailto(subject, short, '', locale)} className={BUTTON}>
          {t.techEmail}
        </a>
        <button type="button" onClick={copy} className={BUTTON}>
          {t.techCopy}
        </button>
        {canShare && (
          <button type="button" onClick={share} className={BUTTON}>
            {t.techShare}
          </button>
        )}
      </div>
      <p role="status" className="min-h-5 text-sm text-slate-600 dark:text-slate-400">
        {state === 'copied' && <span className="fade-in">{t.techCopied}</span>}
        {state === 'error' && t.copyFailed}
      </p>
    </section>
  );
}

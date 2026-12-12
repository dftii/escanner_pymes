import { renderToBuffer } from '@react-pdf/renderer';
import { z } from 'zod';
import { LOCALES, type Locale } from '../i18n';
import type { ReportData } from '../report';
import { DEFAULT_BRANDING, ExecutiveReport, type PdfBranding } from './ExecutiveReport';

/** Marca blanca opcional (sin logo de momento: solo nombre, color y contacto). */
export const brandingSchema = z.object({
  name: z.string().trim().min(1).max(80),
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
  contact: z.string().trim().max(200).optional(),
});

export const pdfRequestSchema = z.object({
  report: z.unknown(),
  locale: z.enum(LOCALES).default('es'),
  branding: brandingSchema.optional(),
});

/** Genera el PDF ejecutivo en memoria. No se guarda nada. */
export async function renderExecutivePdf(
  report: ReportData,
  locale: Locale = 'es',
  branding: PdfBranding = DEFAULT_BRANDING,
): Promise<Buffer> {
  return renderToBuffer(<ExecutiveReport report={report} locale={locale} branding={branding} />);
}

export { pdfFileName } from '../pdfFileName';

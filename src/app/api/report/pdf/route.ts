import { NextResponse } from 'next/server';
import { pdfFileName, pdfRequestSchema, renderExecutivePdf } from '@/lib/pdf/render';
import { clientIp, createMemoryLimiter, getRateLimiter, hashKey } from '@/lib/rateLimit';
import { parseReport } from '@/lib/reportSchema';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Tope del cuerpo: un informe normal ocupa unas decenas de KB. */
const MAX_BODY = 600_000;

/** Generar el PDF no cuesta un análisis, pero también se limita (20 cada 10 min por IP). */
const limiter = createMemoryLimiter({ max: 20, windowMs: 10 * 60 * 1000 });

const error = (status: number, code: string) =>
  NextResponse.json({ error: { code } }, { status, headers: { 'cache-control': 'no-store' } });

/**
 * POST /api/report/pdf  { report, locale?, branding? }
 * Devuelve el PDF ejecutivo del informe que se envía. No se guarda nada: el
 * informe viene del navegador y se valida igual que el historial o un enlace
 * compartido.
 */
export async function POST(request: Request) {
  const { salt } = getRateLimiter();
  const rl = await limiter.hit(`pdf:${hashKey(clientIp(request.headers), salt)}`);
  if (!rl.allowed) return error(429, 'rate_limited');

  const length = Number(request.headers.get('content-length') ?? 0);
  if (length > MAX_BODY) return error(413, 'too_large');
  const text = await request.text();
  if (text.length > MAX_BODY) return error(413, 'too_large');

  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return error(400, 'invalid');
  }
  const parsed = pdfRequestSchema.safeParse(body);
  const report = parsed.success ? parseReport(parsed.data.report) : null;
  if (!parsed.success || !report) return error(400, 'invalid');

  const pdf = await renderExecutivePdf(report, parsed.data.locale, parsed.data.branding);
  return new Response(new Uint8Array(pdf), {
    headers: {
      'content-type': 'application/pdf',
      'content-disposition': `attachment; filename="${pdfFileName(report)}"`,
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    },
  });
}

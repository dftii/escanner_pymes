import type { ReportData } from './report';

/** Nombre del archivo PDF: informe-minegocio.es-2026-12-12.pdf */
export const pdfFileName = (report: ReportData) =>
  `informe-${report.domain.replace(/[^a-z0-9.-]/gi, '')}-${report.scannedAt.slice(0, 10)}.pdf`;

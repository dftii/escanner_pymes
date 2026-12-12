import type { DnsRecordSuggestion } from './dnsRecords';
import type { ConfigSnippet } from './snippets';

/** Categorías del informe. */
export type Category = 'ssl' | 'headers' | 'email' | 'privacy';

/** Resultado de una comprobación concreta. */
export type FindingStatus = 'ok' | 'warning' | 'fail' | 'info' | 'error';

/**
 * Contrato común que devuelven todos los checks.
 * Un check que falla por red o timeout devuelve `status: 'error'`,
 * nunca lanza una excepción que tumbe el informe.
 */
export type Finding = {
  /** Identificador estable, p. ej. `ssl.expiry`. */
  id: string;
  category: Category;
  status: FindingStatus;
  /** Titular corto en lenguaje llano. */
  title: string;
  /** Qué está pasando. */
  detail: string;
  /** Por qué importa, en una frase. */
  risk: string;
  /** Pasos concretos para arreglarlo. */
  fix: string[];
  /** Datos técnicos de respaldo (no se muestran por defecto). */
  evidence?: Record<string, unknown>;
  /** Registros DNS recomendados para copiar y pegar (SPF, DMARC…). */
  records?: DnsRecordSuggestion[];
  /** Configuración del servidor para copiar (cabeceras), según la plataforma. */
  snippets?: ConfigSnippet[];
};

/** Orden de las categorías en el informe. */
export const CATEGORIES: readonly Category[] = ['ssl', 'headers', 'email', 'privacy'];

/** Nombres en español (los de otros idiomas están en `labels.ts`). */
export const CATEGORY_LABELS: Record<Category, string> = {
  ssl: 'Certificado SSL',
  headers: 'Cabeceras de seguridad',
  email: 'Correo y suplantación',
  privacy: 'Cookies y RGPD',
};

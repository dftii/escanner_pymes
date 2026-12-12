import type { CaaRecord, MxRecord } from 'node:dns';
import { fixFor } from '../data/remediation';
import { errorFinding } from '../findings';
import type { Locale } from '../i18n';
import { formatDateTime } from '../labels';
import {
  caaRecords,
  createDnsClient,
  mxRecords,
  txtRecords,
  type DnsClient,
} from '../net/dnsClient';
import { organizationalDomain } from '../net/domain';
import { safeFetch, type SafeResponse } from '../net/safeFetch';
import type { Finding } from '../types';
import { emailDomainOf } from './emailDns';
import { HARDENING_MSG } from './hardening.messages';

/**
 * Comprobaciones de refuerzo: no son fallos graves, pero cierran puertas.
 * CAA (quién puede emitir el certificado), MTA-STS, TLS-RPT y BIMI (correo),
 * security.txt y los atributos de las cookies.
 */

type M = (typeof HARDENING_MSG)['es'];

// ─── CAA ─────────────────────────────────────────────────────────────────────

/** Nombres en los que se busca CAA: del dominio hacia arriba (RFC 8659 §3). */
export function caaNames(domain: string): string[] {
  let name = domain.toLowerCase().replace(/\.$/, '');
  const org = organizationalDomain(name);
  const names = [name];
  while (name !== org && name.includes('.')) {
    name = name.slice(name.indexOf('.') + 1);
    names.push(name);
  }
  return names;
}

const caaLine = (r: CaaRecord): string => {
  const [tag, value] = Object.entries(r).find(([k]) => k !== 'critical') ?? ['?', ''];
  return `${r.critical} ${tag} "${value}"`;
};

export async function checkCaa(
  domain: string,
  dns: DnsClient = createDnsClient(),
  locale: Locale = 'es',
): Promise<Finding> {
  const m = HARDENING_MSG[locale];
  const base = { id: 'ssl.caa', category: 'ssl' } as const;
  for (const name of caaNames(domain)) {
    const records = await caaRecords(dns, name);
    const issuers = records.flatMap((r) => [r.issue, r.issuewild]).filter((v) => v !== undefined);
    if (issuers.length === 0) continue;
    const list = [...new Set(issuers.map((v) => v.split(';')[0]!.trim() || '—'))].join(', ');
    return {
      ...base,
      status: 'ok',
      title: m.caaOkTitle,
      detail: m.caaOkDetail(list),
      risk: m.noProblems,
      fix: [],
      evidence: { name, records: records.map(caaLine) },
    };
  }
  return {
    ...base,
    status: 'info',
    title: m.caaMissingTitle,
    detail: m.caaMissingDetail,
    risk: m.caaMissingRisk,
    fix: fixFor('ssl.caa', locale),
  };
}

// ─── Correo: MTA-STS, TLS-RPT y BIMI ─────────────────────────────────────────

export type MtaStsPolicy = { version?: string; mode?: string; mx: string[]; maxAge?: number };

/** Política MTA-STS (RFC 8461 §3.2): líneas "clave: valor". */
export function parseMtaStsPolicy(text: string): MtaStsPolicy {
  const policy: MtaStsPolicy = { mx: [] };
  for (const line of text.split(/\r?\n/)) {
    const match = /^\s*([a-z_]+)\s*:\s*(.*?)\s*$/i.exec(line);
    if (!match) continue;
    const [, key, value] = match as unknown as [string, string, string];
    switch (key.toLowerCase()) {
      case 'version':
        policy.version = value;
        break;
      case 'mode':
        policy.mode = value.toLowerCase();
        break;
      case 'mx':
        policy.mx.push(value.toLowerCase());
        break;
      case 'max_age':
        policy.maxAge = Number(value);
        break;
    }
  }
  return policy;
}

/** `*.ejemplo.com` cubre exactamente una etiqueta (mx1.ejemplo.com, no a.b.ejemplo.com). */
export function mxMatches(host: string, pattern: string): boolean {
  const h = host.toLowerCase().replace(/\.$/, '');
  const p = pattern.toLowerCase().replace(/\.$/, '');
  if (!p.startsWith('*.')) return h === p;
  const rest = p.slice(2);
  return h.endsWith(`.${rest}`) && !h.slice(0, -rest.length - 1).includes('.');
}

const isNullMx = (records: MxRecord[]) =>
  records.length === 1 && (records[0]!.exchange === '' || records[0]!.exchange === '.');

export type MailTransportDeps = { dns?: DnsClient; fetch?: typeof safeFetch };

/** Solo si el dominio recibe correo: sin MX no hay nada que proteger. */
export async function checkMailTransport(
  domain: string,
  deps: MailTransportDeps = {},
  locale: Locale = 'es',
): Promise<Finding[]> {
  const dns = deps.dns ?? createDnsClient();
  const fetcher = deps.fetch ?? safeFetch;
  const name = emailDomainOf(domain);
  const mx = await mxRecords(dns, name);
  if (mx.length === 0 || isNullMx(mx)) return [];
  const m = HARDENING_MSG[locale];
  const parts: Array<[string, () => Promise<Finding>]> = [
    ['email.mta_sts', () => mtaSts(name, mx, dns, fetcher, m, locale)],
    ['email.tls_rpt', () => tlsRpt(name, dns, m, locale)],
    ['email.bimi', () => bimi(name, dns, m)],
  ];
  return Promise.all(
    parts.map(([id, run]) => run().catch((error) => errorFinding(id, 'email', error, locale))),
  );
}

async function mtaSts(
  domain: string,
  mx: MxRecord[],
  dns: DnsClient,
  fetcher: typeof safeFetch,
  m: M,
  locale: Locale,
): Promise<Finding> {
  const base = { id: 'email.mta_sts', category: 'email' } as const;
  const record = (await txtRecords(dns, `_mta-sts.${domain}`)).find((r) =>
    /^v=STSv1(;|\s|$)/i.test(r.trim()),
  );
  if (!record) {
    return {
      ...base,
      status: 'info',
      title: m.mtaStsMissingTitle,
      detail: m.mtaStsMissingDetail,
      risk: m.mtaStsRisk,
      fix: fixFor('email.mta_sts', locale),
    };
  }
  const url = `https://mta-sts.${domain}/.well-known/mta-sts.txt`;
  const broken = (evidence: Record<string, unknown>): Finding => ({
    ...base,
    status: 'warning',
    title: m.mtaStsBrokenTitle,
    detail: m.mtaStsBrokenDetail(url),
    risk: m.mtaStsRisk,
    fix: fixFor('email.mta_sts', locale),
    evidence: { record, ...evidence },
  });
  let response: SafeResponse;
  try {
    // El estándar no admite redirecciones para la política.
    response = await fetcher(url, { followRedirects: false, maxBytes: 64_000, timeoutMs: 5_000 });
  } catch (error) {
    return broken({ error: (error as Error).message });
  }
  if (response.status !== 200) return broken({ status: response.status });
  const policy = parseMtaStsPolicy(response.body);
  if (policy.version !== 'STSv1' || !['enforce', 'testing', 'none'].includes(policy.mode ?? '')) {
    return broken({ policy: response.body.slice(0, 300) });
  }
  const evidence = { record, mode: policy.mode, mx: policy.mx, maxAge: policy.maxAge };
  const uncovered = mx
    .map((r) => r.exchange.replace(/\.$/, ''))
    .filter((host) => !policy.mx.some((p) => mxMatches(host, p)));
  if (policy.mode !== 'none' && uncovered.length > 0) {
    return {
      ...base,
      status: 'warning',
      title: m.mtaStsMismatchTitle,
      detail: m.mtaStsMismatchDetail(uncovered.join(', ')),
      risk: m.mtaStsMismatchRisk,
      fix: fixFor('email.mta_sts', locale),
      evidence: { ...evidence, uncovered },
    };
  }
  if (policy.mode !== 'enforce') {
    return {
      ...base,
      status: 'info',
      title: m.mtaStsTestingTitle,
      detail: m.mtaStsTestingDetail(policy.mode!),
      risk: m.mtaStsRisk,
      fix: fixFor('email.mta_sts', locale),
      evidence,
    };
  }
  return {
    ...base,
    status: 'ok',
    title: m.mtaStsOkTitle,
    detail: m.mtaStsOkDetail(policy.mx.join(', ')),
    risk: m.noProblems,
    fix: [],
    evidence,
  };
}

async function tlsRpt(domain: string, dns: DnsClient, m: M, locale: Locale): Promise<Finding> {
  const base = { id: 'email.tls_rpt', category: 'email' } as const;
  const record = (await txtRecords(dns, `_smtp._tls.${domain}`)).find((r) =>
    /^v=TLSRPTv1(;|\s|$)/i.test(r.trim()),
  );
  const rua = record && /(?:^|;)\s*rua\s*=\s*([^;]+)/i.exec(record)?.[1]?.trim();
  if (!record || !rua) {
    return {
      ...base,
      status: 'info',
      title: m.tlsRptMissingTitle,
      detail: m.tlsRptMissingDetail,
      risk: m.tlsRptRisk,
      fix: fixFor('email.tls_rpt', locale),
      evidence: record ? { record } : undefined,
    };
  }
  return {
    ...base,
    status: 'ok',
    title: m.tlsRptOkTitle,
    detail: m.tlsRptOkDetail(rua),
    risk: m.noProblems,
    fix: [],
    evidence: { record },
  };
}

async function bimi(domain: string, dns: DnsClient, m: M): Promise<Finding> {
  const base = { id: 'email.bimi', category: 'email' } as const;
  const record = (await txtRecords(dns, `default._bimi.${domain}`)).find((r) =>
    /^v=BIMI1(;|\s|$)/i.test(r.trim()),
  );
  return record
    ? {
        ...base,
        status: 'ok',
        title: m.bimiOkTitle,
        detail: m.bimiOkDetail,
        risk: m.noProblems,
        fix: [],
        evidence: { record },
      }
    : {
        ...base,
        status: 'info',
        title: m.bimiMissingTitle,
        detail: m.bimiMissingDetail,
        risk: m.bimiRisk,
        fix: [],
      };
}

// ─── security.txt ────────────────────────────────────────────────────────────

export type SecurityTxt = { contact: string[]; expires?: string };

export function parseSecurityTxt(text: string): SecurityTxt {
  const result: SecurityTxt = { contact: [] };
  for (const line of text.split(/\r?\n/)) {
    const match = /^\s*(contact|expires)\s*:\s*(.+?)\s*$/i.exec(line);
    if (!match) continue;
    if (match[1]!.toLowerCase() === 'contact') result.contact.push(match[2]!);
    else result.expires ??= match[2]!;
  }
  return result;
}

/** RFC 9116: /.well-known/security.txt con al menos un "Contact" y un "Expires" vigente. */
export async function checkSecurityTxt(
  page: Pick<SafeResponse, 'url'>,
  deps: { fetch?: typeof safeFetch; now?: () => Date } = {},
  locale: Locale = 'es',
): Promise<Finding> {
  const m = HARDENING_MSG[locale];
  const fetcher = deps.fetch ?? safeFetch;
  const now = deps.now?.() ?? new Date();
  const base = { id: 'headers.security_txt', category: 'headers' } as const;
  const url = `${new URL(page.url).origin}/.well-known/security.txt`;
  const missing: Finding = {
    ...base,
    status: 'info',
    title: m.secTxtMissingTitle,
    detail: m.secTxtMissingDetail,
    risk: m.secTxtRisk,
    fix: fixFor('headers.security_txt', locale),
  };

  let response: SafeResponse;
  try {
    response = await fetcher(url, { maxBytes: 32_000, timeoutMs: 5_000, acceptInvalidCert: true });
  } catch {
    return missing;
  }
  const type = response.headers.get('content-type') ?? 'text/plain';
  // Muchas webs devuelven su página de inicio (HTML) para cualquier dirección.
  if (
    response.status !== 200 ||
    !/^text\/plain/i.test(type) ||
    /^\s*<(!doctype|html)/i.test(response.body)
  ) {
    return missing;
  }
  const parsed = parseSecurityTxt(response.body);
  if (parsed.contact.length === 0) return missing;
  const evidence = { url: response.url, contact: parsed.contact, expires: parsed.expires };
  const expires = parsed.expires ? Date.parse(parsed.expires) : NaN;
  if (Number.isNaN(expires)) {
    return {
      ...base,
      status: 'info',
      title: m.secTxtNoExpiryTitle,
      detail: m.secTxtNoExpiryDetail,
      risk: m.secTxtRisk,
      fix: fixFor('headers.security_txt', locale),
      evidence,
    };
  }
  if (expires < now.getTime()) {
    return {
      ...base,
      status: 'warning',
      title: m.secTxtExpiredTitle,
      detail: m.secTxtExpiredDetail(formatDateTime(new Date(expires).toISOString(), locale)),
      risk: m.secTxtRisk,
      fix: fixFor('headers.security_txt', locale),
      evidence,
    };
  }
  return {
    ...base,
    status: 'ok',
    title: m.secTxtOkTitle,
    detail: m.secTxtOkDetail(parsed.contact.join(', ')),
    risk: m.noProblems,
    fix: [],
    evidence,
  };
}

// ─── Atributos de las cookies ────────────────────────────────────────────────

/** Cookies que guardan una sesión o un acceso (sin las anti-CSRF, que se leen desde JS). */
const SESSION_RE = /sess|^sid$|_sid$|auth|logged_in|remember|^jwt|token$/i;
const CSRF_RE = /csrf|xsrf/i;

export type CookieFlags = {
  name: string;
  secure: boolean;
  httpOnly: boolean;
  sameSite: string | null;
};

export function parseCookieFlags(header: string): CookieFlags | null {
  const [pair = '', ...attrs] = header.split(';');
  const name = pair.split('=')[0]?.trim();
  if (!name) return null;
  const flags = attrs.map((a) => a.trim().toLowerCase());
  const sameSite = flags.find((f) => f.startsWith('samesite='))?.slice('samesite='.length) ?? null;
  return {
    name,
    secure: flags.includes('secure'),
    httpOnly: flags.includes('httponly'),
    sameSite: sameSite?.trim() || null,
  };
}

const MAX_NAMES = 5;
const names = (list: CookieFlags[]) =>
  list
    .slice(0, MAX_NAMES)
    .map((c) => c.name)
    .join(', ') + (list.length > MAX_NAMES ? '…' : '');

/** `null` si el servidor no pone cookies: no hay nada que revisar. */
export function checkCookieFlags(
  page: Pick<SafeResponse, 'url' | 'setCookies' | 'redirects'>,
  locale: Locale = 'es',
): Finding | null {
  const m = HARDENING_MSG[locale];
  const byName = new Map<string, CookieFlags>();
  for (const header of [...page.redirects.flatMap((r) => r.setCookies), ...page.setCookies]) {
    const cookie = parseCookieFlags(header);
    if (cookie) byName.set(cookie.name, cookie);
  }
  const cookies = [...byName.values()];
  if (cookies.length === 0) return null;

  const https = page.url.startsWith('https:');
  const insecure = cookies.filter(
    (c) => (https && !c.secure) || (c.sameSite === 'none' && !c.secure),
  );
  const noHttpOnly = cookies.filter(
    (c) => SESSION_RE.test(c.name) && !CSRF_RE.test(c.name) && !c.httpOnly,
  );
  const noSameSite = cookies.filter((c) => !c.sameSite);
  const evidence = {
    cookies: cookies.map(
      (c) =>
        `${c.name}: ${[c.secure && 'Secure', c.httpOnly && 'HttpOnly', c.sameSite && `SameSite=${c.sameSite}`].filter(Boolean).join('; ') || '—'}`,
    ),
  };
  const base = { id: 'headers.cookie_flags', category: 'headers' } as const;
  const serious = insecure.length > 0 || noHttpOnly.length > 0;
  if (!serious && noSameSite.length === 0) {
    return {
      ...base,
      status: 'ok',
      title: m.cookieOkTitle,
      detail: m.cookieOkDetail(cookies.length),
      risk: m.noProblems,
      fix: [],
      evidence,
    };
  }
  const detail = [
    insecure.length > 0 && m.cookieInsecure(names(insecure)),
    noHttpOnly.length > 0 && m.cookieNoHttpOnly(names(noHttpOnly)),
    noSameSite.length > 0 && m.cookieNoSameSite(names(noSameSite)),
  ]
    .filter(Boolean)
    .join(' ');
  return {
    ...base,
    status: serious ? 'warning' : 'info',
    title: serious ? m.cookieBadTitle : m.cookieSameSiteTitle,
    detail,
    risk: m.cookieRisk,
    fix: fixFor('headers.cookie_flags', locale),
    evidence,
  };
}

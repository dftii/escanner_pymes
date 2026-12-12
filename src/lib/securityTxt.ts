import { getLegalInfo } from './legal';
import { siteUrl } from './site';

/** Repositorio público: los avisos de seguridad se pueden abrir en privado ahí. */
export const SECURITY_ADVISORIES =
  'https://github.com/dftii/escanner_pymes/security/advisories/new';

/** Días de validez que se anuncian (el estándar pide menos de un año). */
const VALID_DAYS = 180;

/** security.txt (RFC 9116) de la propia web, para que apruebe su check. */
export function securityTxt(
  now = new Date(),
  env: Record<string, string | undefined> = process.env,
): string {
  const { email } = getLegalInfo(env);
  const expires = new Date(now.getTime() + VALID_DAYS * 86_400_000);
  expires.setUTCHours(0, 0, 0, 0);
  return [
    ...(email ? [`Contact: mailto:${email}`] : []),
    `Contact: ${SECURITY_ADVISORIES}`,
    `Expires: ${expires.toISOString()}`,
    'Preferred-Languages: es, ca, en',
    `Canonical: ${siteUrl(env)}/.well-known/security.txt`,
    '',
  ].join('\n');
}

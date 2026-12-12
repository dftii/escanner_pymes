import { securityTxt } from '@/lib/securityTxt';

// Se calcula en cada petición: la fecha de caducidad no se queda la del build.
export const dynamic = 'force-dynamic';

export function GET() {
  return new Response(securityTxt(), {
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      'cache-control': 'public, max-age=86400',
    },
  });
}

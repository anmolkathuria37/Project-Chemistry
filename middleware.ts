import { NextRequest, NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';

const PRODUCTION_HOST = 'datechemistry.vercel.app';

export async function middleware(request: NextRequest) {
  const host = request.headers.get('host')?.split(':')[0]?.toLowerCase();

  // Keep the OAuth state cookie and callback on one canonical origin.
  // Vercel's generated deployment aliases otherwise create cross-host callback failures.
  if (process.env.VERCEL_ENV === 'production' && host && host !== PRODUCTION_HOST) {
    const canonical = request.nextUrl.clone();
    canonical.protocol = 'https:';
    canonical.host = PRODUCTION_HOST;
    return NextResponse.redirect(canonical, 308);
  }

  const pathname = request.nextUrl.pathname;
  const protectedRoute =
    pathname.startsWith('/app/') ||
    pathname === '/app' ||
    pathname.startsWith('/onboarding') ||
    pathname.startsWith('/admin');

  if (protectedRoute) {
    const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });
    if (!token) {
      const signIn = new URL('/login', request.url);
      signIn.searchParams.set('callbackUrl', request.nextUrl.href);
      return NextResponse.redirect(signIn);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)'],
};

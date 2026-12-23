import { type NextRequest, NextResponse } from 'next/server';

export function proxy(request: NextRequest) {
  const requestHeaders = new Headers(request.headers);
  const lang = request.nextUrl.searchParams.get('lang');

  if (lang) requestHeaders.set('x-glitch-url-lang', lang);

  return NextResponse.next({
    request: { headers: requestHeaders },
  });
}

export const config = {
  matcher: ['/', '/font-preview'],
};

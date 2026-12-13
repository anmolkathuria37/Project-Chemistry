import { NextRequest, NextResponse } from 'next/server';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET(request: NextRequest) {
  const name = request.nextUrl.searchParams.get('name') || '';
  if (!name.startsWith('places/') || !name.includes('/photos/')) return NextResponse.json({ error: 'Invalid photo reference.' }, { status: 400 });
  const key = process.env.GOOGLE_MAPS_API_KEY || process.env.GOOGLE_PLACES_API_KEY;
  if (!key) return NextResponse.json({ error: 'Place photos are not configured.' }, { status: 503 });
  try {
    const url = new URL('https://places.googleapis.com/v1/' + name + '/media');
    url.searchParams.set('maxWidthPx', '1000'); url.searchParams.set('skipHttpRedirect', 'true');
    const response = await fetch(url, { headers: { 'X-Goog-Api-Key': key }, signal: AbortSignal.timeout(8000), cache: 'no-store' });
    if (!response.ok) return NextResponse.json({ error: 'Photo unavailable.' }, { status: 502 });
    const data = await response.json();
    if (typeof data.photoUri !== 'string' || !data.photoUri.startsWith('https://')) return NextResponse.json({ error: 'Photo unavailable.' }, { status: 502 });
    return NextResponse.redirect(data.photoUri, 302);
  } catch { return NextResponse.json({ error: 'Photo unavailable.' }, { status: 502 }); }
}

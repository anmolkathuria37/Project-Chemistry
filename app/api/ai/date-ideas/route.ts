import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;
const CATEGORIES = ['coffee', 'dinner', 'movie', 'live music', 'outdoors', 'surprise'] as const;
type Category = (typeof CATEGORIES)[number];
const safeText = (v: unknown, n = 100) => typeof v === 'string' ? v.trim().slice(0, n) : '';
function ageAt(date: Date) {
  const now = new Date();
  let age = now.getFullYear() - date.getFullYear();
  if (now.getMonth() < date.getMonth() || (now.getMonth() === date.getMonth() && now.getDate() < date.getDate())) age--;
  return age;
}
function distanceKm(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }) {
  const rad = (v: number) => v * Math.PI / 180;
  const x = Math.sin(rad(b.latitude - a.latitude) / 2) ** 2 + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(rad(b.longitude - a.longitude) / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}
async function geocode(address: string, key: string) {
  try {
    const url = new URL('https://maps.googleapis.com/maps/api/geocode/json');
    url.searchParams.set('address', address); url.searchParams.set('key', key);
    const response = await fetch(url, { signal: AbortSignal.timeout(5000), cache: 'no-store' });
    if (!response.ok) return null;
    const data = await response.json(), p = data.results?.[0]?.geometry?.location;
    return p && Number.isFinite(p.lat) && Number.isFinite(p.lng) ? { latitude: p.lat, longitude: p.lng } : null;
  } catch { return null; }
}
function queryFor(category: Category, location: string, budget: number, vibe: string) {
  const b = 'within approximately ₹' + budget + ' per person', v = vibe ? vibe + ' ' : '';
  const queries: Record<Category, string> = {
    coffee: v + 'coffee shops and cafes ' + b + ' in ' + location,
    dinner: v + 'date night restaurants ' + b + ' in ' + location,
    movie: 'cinema theatres in ' + location,
    'live music': v + 'live music venues and performance spaces in ' + location,
    outdoors: 'public parks and gardens suitable for a relaxed date in ' + location,
    surprise: v + 'popular date places cafes restaurants and attractions ' + b + ' in ' + location,
  };
  return queries[category];
}
function priceLabel(level?: string) {
  const labels: Record<string, string> = { PRICE_LEVEL_FREE: 'Free', PRICE_LEVEL_INEXPENSIVE: 'Inexpensive', PRICE_LEVEL_MODERATE: 'Moderate', PRICE_LEVEL_EXPENSIVE: 'Expensive', PRICE_LEVEL_VERY_EXPENSIVE: 'Very expensive' };
  return level ? labels[level] || '' : '';
}
export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions), userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: 'Please sign in to discover real date places.' }, { status: 401 });
  try {
    const body = await request.json(), category = safeText(body.category, 30).toLowerCase() as Category;
    if (!CATEGORIES.includes(category)) return NextResponse.json({ error: 'Choose a valid date type.' }, { status: 400 });
    const area = safeText(body.neighborhood, 80), budget = Number(body.budget);
    const radiusKm = Math.min(30, Math.max(1, Number(body.radiusKm) || 5));
    const minRating = Math.min(5, Math.max(0, Number(body.minRating) || 0));
    const openNow = body.openNow === true, vibe = safeText(body.vibe, 40);
    if (!Number.isFinite(budget) || budget < 100 || budget > 50000) return NextResponse.json({ error: 'Enter a budget between ₹100 and ₹50,000 per person.' }, { status: 400 });
    const user = await prisma.user.findUnique({ where: { id: userId }, include: { interests: { include: { interest: { select: { name: true } } } } } });
    if (!user?.dateOfBirth || ageAt(user.dateOfBirth) < 18) return NextResponse.json({ error: 'The Date Planner is available to adult accounts only.' }, { status: 403 });
    const key = process.env.GOOGLE_MAPS_API_KEY || process.env.GOOGLE_PLACES_API_KEY;
    if (!key) return NextResponse.json({ error: 'Real place discovery needs a Google Maps Platform key. Add GOOGLE_MAPS_API_KEY to Vercel and enable Places API (New) and Geocoding API.', code: 'GOOGLE_PLACES_NOT_CONFIGURED' }, { status: 503 });
    const city = safeText(user.city, 60) || 'Delhi';
    const location = [area || safeText(user.neighborhood, 80) || city, city, 'India'].filter(Boolean).join(', ');
    const center = await geocode(location, key);
    const response = await fetch('https://places.googleapis.com/v1/places:searchText', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': [
        'places.id','places.displayName','places.formattedAddress','places.location','places.rating','places.userRatingCount',
        'places.currentOpeningHours','places.photos','places.googleMapsUri','places.websiteUri','places.nationalPhoneNumber',
        'places.priceLevel','places.primaryTypeDisplayName',
      ].join(',') },
      body: JSON.stringify({ textQuery: queryFor(category, location, budget, vibe), pageSize: 20, languageCode: 'en', regionCode: 'IN',
        ...(center ? { locationBias: { circle: { center, radius: radiusKm * 1000 } } } : {}) }),
      signal: AbortSignal.timeout(10000), cache: 'no-store',
    });
    if (!response.ok) {
      console.error('Google Places search failed:', response.status, (await response.text().catch(() => '')).slice(0, 250));
      return NextResponse.json({ error: response.status === 403 ? 'Google Places access denied. Check API enablement, billing and key restrictions.' : 'Google could not complete this place search. Please try again.' }, { status: 502 });
    }
    const data = await response.json(), raw = Array.isArray(data.places) ? data.places : [];
    const places = raw.map((p: any) => {
      const point = p.location, d = center && point ? distanceKm(center, point) : null, photo = Array.isArray(p.photos) ? p.photos[0] : null;
      return {
        id: safeText(p.id, 160), name: safeText(p.displayName?.text, 120) || 'Local place',
        address: safeText(p.formattedAddress, 240), rating: typeof p.rating === 'number' ? p.rating : null,
        reviewCount: typeof p.userRatingCount === 'number' ? p.userRatingCount : null, priceLevel: priceLabel(p.priceLevel),
        openNow: typeof p.currentOpeningHours?.openNow === 'boolean' ? p.currentOpeningHours.openNow : null,
        openingHours: safeText(p.currentOpeningHours?.weekdayDescriptions?.[0], 160),
        mapsUrl: safeText(p.googleMapsUri, 500), websiteUrl: safeText(p.websiteUri, 500),
        phone: safeText(p.nationalPhoneNumber, 40), primaryType: safeText(p.primaryTypeDisplayName?.text, 60),
        distanceKm: d === null ? null : Math.round(d * 10) / 10, photoName: photo?.name ? safeText(photo.name, 500) : '',
        photoAttributions: Array.isArray(photo?.authorAttributions) ? photo.authorAttributions.slice(0, 3).map((a: any) => ({ displayName: safeText(a.displayName, 100), uri: safeText(a.uri, 500) })) : [],
      };
    }).filter((p: any) => p.id && p.name)
      .filter((p: any) => p.rating === null || p.rating >= minRating)
      .filter((p: any) => !openNow || p.openNow === true)
      .filter((p: any) => p.distanceKm === null || p.distanceKm <= radiusKm)
      .sort((a: any, b: any) => (b.rating ?? 0) - (a.rating ?? 0) || (b.reviewCount ?? 0) - (a.reviewCount ?? 0));
    const showtimeSearch = category === 'movie' ? 'https://www.google.com/search?q=' + encodeURIComponent('movie showtimes near ' + location + ' ' + (safeText(body.preferredDate, 10) || 'today')) : '';
    return NextResponse.json({
      places: places.slice(0, 12), source: 'google_places', category,
      search: { location, radiusKm, budgetPerPerson: budget, minRating, openNow, vibe },
      personalization: user.interests.map((i) => i.interest.name).slice(0, 8), showtimeSearch,
      budgetNotice: 'Your budget is included in the search request. Google listings do not provide reliable per-person menu totals for every venue; confirm current menu prices before booking.',
      emptyMessage: places.length ? '' : 'No places matched every selected filter. Try a wider radius or lower minimum rating.',
    }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    console.error('Date discovery failed:', error instanceof Error ? error.message : 'unknown_error');
    return NextResponse.json({ error: 'We could not complete your place search. Please try again.' }, { status: 500 });
  }
}

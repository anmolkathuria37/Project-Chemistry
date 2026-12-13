'use client';
import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowUpRight, CalendarDays, Clock3, Coffee, Film, Heart, Loader2, MapPin, Music2, Navigation, Search, Sparkles, Star, Trees, Wallet, Globe, Phone, SlidersHorizontal, Copy, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

type Place = {
  id: string; name: string; address: string; rating: number | null; reviewCount: number | null;
  priceLevel: string; openNow: boolean | null; openingHours: string; mapsUrl: string;
  websiteUrl: string; phone: string; primaryType: string; distanceKm: number | null;
  photoName: string; photoAttributions: { displayName: string; uri: string }[];
};
type SearchResult = { places: Place[]; budgetNotice: string; emptyMessage: string; showtimeSearch: string; search: { location: string } };
const CATEGORIES = [
  { value: 'coffee', label: 'Coffee date', sub: 'Cafés & coffee shops', icon: Coffee },
  { value: 'dinner', label: 'Dinner date', sub: 'Restaurants & rooftops', icon: Heart },
  { value: 'movie', label: 'Movie date', sub: 'Cinemas & showtimes', icon: Film },
  { value: 'outdoors', label: 'Park date', sub: 'Parks & green spaces', icon: Trees },
  { value: 'live music', label: 'Live music', sub: 'Gigs & music venues', icon: Music2 },
  { value: 'surprise', label: 'Surprise me', sub: 'Explore date spots', icon: Sparkles },
];
export default function AIPlannerPage() {
  const [category, setCategory] = useState('coffee'), [neighborhood, setNeighborhood] = useState('');
  const [budget, setBudget] = useState('700'), [radiusKm, setRadiusKm] = useState('5');
  const [minRating, setMinRating] = useState('4'), [vibe, setVibe] = useState('cozy');
  const [preferredDate, setPreferredDate] = useState(''), [openNow, setOpenNow] = useState(false);
  const [result, setResult] = useState<SearchResult | null>(null), [loading, setLoading] = useState(false), [error, setError] = useState('');
  const selectedCategory = useMemo(() => CATEGORIES.find((item) => item.value === category), [category]);
  const discover = async () => {
    const amount = Number(budget);
    if (!Number.isFinite(amount) || amount < 100 || amount > 50000) { toast.error('Enter a budget between ₹100 and ₹50,000 per person.'); return; }
    setLoading(true); setError(''); setResult(null);
    try {
      const response = await fetch('/api/ai/date-ideas', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ category, neighborhood, budget: amount, radiusKm: Number(radiusKm), minRating: Number(minRating), vibe, openNow, preferredDate }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not find date places.');
      setResult(data as SearchResult); toast.success((data.places?.length || 0) + ' real places found.');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Something went wrong.';
      setError(message); toast.error(message);
    } finally { setLoading(false); }
  };
  const copyPlace = async (place: Place) => {
    try { await navigator.clipboard.writeText([place.name, place.address, place.mapsUrl].filter(Boolean).join('\n')); toast.success('Place details copied.'); }
    catch { toast.error('Clipboard access is unavailable.'); }
  };
  return (
    <div className="min-h-screen max-w-6xl mx-auto px-4 sm:px-6 pt-7 pb-14">
      <Link href="/app/planner" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6"><ArrowLeft className="w-4 h-4" /> Back to Date Planner</Link>
      <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#29101e] via-[#64243c] to-[#a85e73] text-white p-6 sm:p-10 mb-7 shadow-card">
        <div className="absolute -right-12 -top-20 h-72 w-72 rounded-full border border-white/10" /><div className="absolute right-24 -bottom-36 h-72 w-72 rounded-full border border-white/10" />
        <div className="relative max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold tracking-wide"><Sparkles className="w-3.5 h-3.5" /> REAL PLACES. BETTER DATES.</div>
          <h1 className="font-display text-3xl sm:text-5xl font-bold mt-5 leading-tight tracking-tight">Less scrolling. <span className="text-pink-200">Better dates.</span></h1>
          <p className="text-white/75 mt-3 max-w-2xl text-sm sm:text-base leading-relaxed">Discover real cafés, cinemas, parks and date spots around your chosen neighbourhood. Filter by budget, distance and ratings — then head straight to Maps.</p>
          <div className="flex flex-wrap gap-2 mt-6 text-xs"><span className="rounded-full bg-white/10 px-3 py-2">Google Places data</span><span className="rounded-full bg-white/10 px-3 py-2">Local discovery</span><span className="rounded-full bg-white/10 px-3 py-2">Personalised filters</span></div>
        </div>
      </section>
      <section className="premium-surface rounded-3xl p-5 sm:p-7">
        <div className="flex items-center gap-3 mb-6"><div className="h-11 w-11 rounded-2xl bg-primary/10 flex items-center justify-center"><SlidersHorizontal className="w-5 h-5 text-primary" /></div><div><h2 className="font-semibold text-lg">Build your date</h2><p className="text-xs text-muted-foreground">Choose the experience. We'll find places that match.</p></div></div>
        <Label className="mb-3 block">What kind of date are you planning?</Label>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 mb-6">
          {CATEGORIES.map((item) => { const Icon = item.icon, active = category === item.value; return (
            <button key={item.value} type="button" onClick={() => setCategory(item.value)} aria-pressed={active} className={'premium-interactive rounded-2xl border p-3 text-left ' + (active ? 'border-primary bg-primary/5 ring-1 ring-primary/20' : 'border-border bg-card hover:border-primary/40')}>
              <Icon className={'w-5 h-5 mb-3 ' + (active ? 'text-primary' : 'text-muted-foreground')} /><span className="block text-sm font-semibold">{item.label}</span><span className="block text-[11px] text-muted-foreground mt-1 leading-snug">{item.sub}</span>
            </button>
          ); })}
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-2 sm:col-span-2"><Label htmlFor="area"><MapPin className="w-3.5 h-3.5 inline mr-1" />Neighbourhood or location</Label><Input id="area" value={neighborhood} onChange={(event) => setNeighborhood(event.target.value)} placeholder="e.g. Preet Vihar, Delhi" maxLength={80} /></div>
          <div className="space-y-2"><Label htmlFor="budget"><Wallet className="w-3.5 h-3.5 inline mr-1" />Budget per person (₹)</Label><Input id="budget" inputMode="numeric" type="number" min="100" max="50000" value={budget} onChange={(event) => setBudget(event.target.value)} /></div>
          <div className="space-y-2"><Label htmlFor="radius"><Navigation className="w-3.5 h-3.5 inline mr-1" />Search radius</Label><select id="radius" value={radiusKm} onChange={(event) => setRadiusKm(event.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"><option value="2">Within 2 km</option><option value="5">Within 5 km</option><option value="10">Within 10 km</option><option value="20">Within 20 km</option><option value="30">Within 30 km</option></select></div>
          <div className="space-y-2"><Label htmlFor="rating"><Star className="w-3.5 h-3.5 inline mr-1" />Minimum rating</Label><select id="rating" value={minRating} onChange={(event) => setMinRating(event.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"><option value="0">Any rating</option><option value="3.5">3.5+ stars</option><option value="4">4.0+ stars</option><option value="4.5">4.5+ stars</option></select></div>
          <div className="space-y-2"><Label htmlFor="vibe">Date vibe</Label><select id="vibe" value={vibe} onChange={(event) => setVibe(event.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"><option value="">Any vibe</option><option value="cozy">Cozy & intimate</option><option value="aesthetic">Aesthetic & photogenic</option><option value="quiet">Quiet conversation</option><option value="lively">Lively & energetic</option><option value="romantic">Romantic</option><option value="budget friendly">Budget-friendly</option></select></div>
          <div className="space-y-2"><Label htmlFor="date"><CalendarDays className="w-3.5 h-3.5 inline mr-1" />Date of visit</Label><Input id="date" type="date" min={new Date().toISOString().slice(0, 10)} value={preferredDate} onChange={(event) => setPreferredDate(event.target.value)} /></div>
        </div>
        <label className="mt-5 inline-flex items-center gap-2 text-sm text-muted-foreground cursor-pointer"><input type="checkbox" checked={openNow} onChange={(event) => setOpenNow(event.target.checked)} className="accent-[hsl(var(--primary))] h-4 w-4" />Only show places open right now</label>
        <div className="mt-6 flex flex-col sm:flex-row sm:items-center gap-3"><Button onClick={() => void discover()} disabled={loading} className="rounded-full bg-burgundy-gradient hover:opacity-90 px-7">{loading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Finding real places…</> : <><Search className="w-4 h-4 mr-2" /> Find my date spots</>}</Button><span className="text-[11px] text-muted-foreground">Recommendations use your selected location and Google Places listings.</span></div>
      </section>
      {error && <div role="alert" className="mt-5 rounded-2xl border border-amber-300/60 bg-amber-50 dark:bg-amber-950/20 p-4 text-sm text-amber-900 dark:text-amber-100">{error}</div>}
      {result && <section className="mt-9">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5"><div><p className="text-xs uppercase tracking-[0.18em] text-primary font-semibold">Your date shortlist</p><h2 className="font-display text-2xl sm:text-3xl font-bold mt-1">{result.places.length} places worth exploring.</h2><p className="text-xs text-muted-foreground mt-1">Around {result.search.location}</p></div><span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> Google Places results</span></div>
        {category === 'movie' && result.showtimeSearch && <a href={result.showtimeSearch} target="_blank" rel="noreferrer" className="mb-5 flex items-center justify-between gap-3 rounded-2xl border border-primary/20 bg-primary/5 p-4 text-sm hover:bg-primary/10"><span><strong>Looking for movies playing?</strong><span className="block text-xs text-muted-foreground mt-1">Check current films and showtimes near your selected area.</span></span><ArrowUpRight className="w-5 h-5 shrink-0 text-primary" /></a>}
        {result.places.length === 0 ? <div className="rounded-3xl border border-dashed border-border p-10 text-center"><MapPin className="w-8 h-8 mx-auto text-muted-foreground mb-3" /><h3 className="font-semibold">No exact matches this time</h3><p className="text-sm text-muted-foreground mt-2">{result.emptyMessage || 'Try increasing the radius or lowering the minimum rating.'}</p></div> : <div className="grid md:grid-cols-2 gap-4">
          {result.places.map((place, index) => <article key={place.id} className="premium-surface rounded-3xl overflow-hidden">
            <div className="relative h-48 sm:h-56 bg-gradient-to-br from-[#eadde0] to-[#d5c1c7]">{place.photoName ? <img src={'/api/places/photo?name=' + encodeURIComponent(place.photoName)} alt={place.name} className="h-full w-full object-cover" loading={index < 2 ? 'eager' : 'lazy'} /> : <div className="h-full flex items-center justify-center text-primary/60"><MapPin className="w-10 h-10" /></div>}
              <div className="absolute left-3 top-3 rounded-full bg-black/65 text-white px-3 py-1.5 text-[11px] font-medium backdrop-blur">{place.primaryType || selectedCategory?.label}</div>
              {place.openNow !== null && <div className={'absolute right-3 top-3 rounded-full px-3 py-1.5 text-[11px] font-semibold ' + (place.openNow ? 'bg-emerald-600 text-white' : 'bg-white/90 text-neutral-800')}>{place.openNow ? 'Open now' : 'Currently closed'}</div>}
            </div>
            <div className="p-5"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><h3 className="font-display text-xl font-bold leading-tight">{place.name}</h3><p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">{place.address}</p></div><button onClick={() => void copyPlace(place)} aria-label="Copy place details" className="shrink-0 rounded-full border border-border p-2 hover:bg-secondary"><Copy className="w-4 h-4" /></button></div>
              <div className="flex flex-wrap gap-2 mt-4">{place.rating !== null && <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-300 px-2.5 py-1.5 text-xs font-semibold"><Star className="w-3.5 h-3.5 fill-current" />{place.rating.toFixed(1)} <span className="font-normal">({place.reviewCount ?? 0})</span></span>}{place.distanceKm !== null && <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1.5 text-xs"><Navigation className="w-3.5 h-3.5" />{place.distanceKm} km away</span>}{place.priceLevel && <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1.5 text-xs"><Wallet className="w-3.5 h-3.5" />{place.priceLevel}</span>}</div>
              {place.openingHours && <p className="flex items-center gap-2 text-xs text-muted-foreground mt-3"><Clock3 className="w-3.5 h-3.5" />{place.openingHours}</p>}
              <div className="flex flex-wrap gap-2 mt-5">{place.mapsUrl && <a href={place.mapsUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full bg-burgundy-gradient text-white px-4 py-2 text-xs font-semibold hover:opacity-90"><MapPin className="w-3.5 h-3.5" /> Directions <ArrowUpRight className="w-3 h-3" /></a>}{place.websiteUrl && <a href={place.websiteUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-xs font-semibold hover:bg-secondary"><Globe className="w-3.5 h-3.5" /> Website</a>}{place.phone && <a href={'tel:' + place.phone.replace(/[^\d+]/g, '')} className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-xs font-semibold hover:bg-secondary"><Phone className="w-3.5 h-3.5" /> Call</a>}</div>
              {place.photoAttributions.length > 0 && <p className="text-[10px] text-muted-foreground mt-3">Photo: {place.photoAttributions.map((author, i) => author.uri ? <a key={i} href={author.uri} target="_blank" rel="noreferrer" className="underline">{author.displayName || 'Google Maps contributor'}</a> : <span key={i}>{author.displayName || 'Google Maps contributor'}</span>)}</p>}
            </div>
          </article>)}
        </div>}
        <p className="text-xs text-muted-foreground mt-5 text-center leading-relaxed">{result.budgetNotice} Place information and ratings are supplied by Google Maps. Confirm opening hours and availability before travelling.</p>
      </section>}
    </div>
  );
}

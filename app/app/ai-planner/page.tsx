'use client';

import { useState } from 'react';
import { CalendarDays, Clock3, Lightbulb, Loader2, MapPin, Sparkles, Wallet, Copy, Heart, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

type Idea = {
  title: string;
  description: string;
  area: string;
  estimatedBudget: string;
  duration: string;
  whyItWorks: string;
  tips: string[];
};

const CATEGORIES = [
  { value: 'coffee', label: 'Coffee & conversation' },
  { value: 'dinner', label: 'Dinner date' },
  { value: 'movie', label: 'Movie & something more' },
  { value: 'live music', label: 'Live music' },
  { value: 'outdoors', label: 'Outdoor adventure' },
  { value: 'surprise', label: 'Surprise me' },
];

export default function AIPlannerPage() {
  const [category, setCategory] = useState('surprise');
  const [neighborhood, setNeighborhood] = useState('');
  const [budget, setBudget] = useState('1500');
  const [preferredDate, setPreferredDate] = useState('');
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState('');

  const generate = async () => {
    const amount = Number(budget);
    if (!Number.isFinite(amount) || amount < 100 || amount > 50000) {
      toast.error('Enter a budget between ₹100 and ₹50,000 per person.');
      return;
    }
    setLoading(true);
    setIdeas([]);
    setNotice('');
    try {
      const response = await fetch('/api/ai/date-ideas', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ category, neighborhood, budget: amount, preferredDate }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not generate date ideas.');
      setIdeas(result.ideas as Idea[]);
      setNotice(typeof result.notice === 'string' ? result.notice : '');
      toast.success('Your AI date ideas are ready!');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  const copyIdea = async (idea: Idea) => {
    const content = [
      idea.title,
      idea.description,
      'Area: ' + idea.area,
      'Estimated budget: ' + idea.estimatedBudget,
      'Duration: ' + idea.duration,
      'Why it works: ' + idea.whyItWorks,
      ...idea.tips.map((tip) => '• ' + tip),
      'AI-generated concept — verify venue details, prices and availability before visiting.',
    ].join('\n');
    try {
      await navigator.clipboard.writeText(content);
      toast.success('Date idea copied.');
    } catch {
      toast.error('Clipboard access is unavailable in this browser.');
    }
  };

  return (
    <div className="min-h-screen max-w-5xl mx-auto px-4 sm:px-6 pt-8 pb-12">
      <Link href="/app/planner" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6">
        <ArrowLeft className="w-4 h-4" /> Back to Date Planner
      </Link>

      <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#35101f] via-[#6d2039] to-[#9a5266] text-white p-6 sm:p-10 mb-7">
        <div className="absolute -right-12 -top-16 w-64 h-64 rounded-full border border-white/10" />
        <div className="absolute right-10 -bottom-24 w-56 h-56 rounded-full border border-white/10" />
        <div className="relative max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold tracking-wide">
            <Sparkles className="w-3.5 h-3.5" /> POWERED BY GOOGLE GEMINI
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-bold mt-5 leading-tight">A date that feels like <span className="text-pink-200">you.</span></h1>
          <p className="text-white/75 mt-3 max-w-xl text-sm sm:text-base leading-relaxed">Tell us your vibe, area and budget. Gemini will shape three thoughtful date concepts around your interests.</p>
        </div>
      </section>

      <section className="bg-card rounded-3xl border border-border/60 p-5 sm:p-7 shadow-soft">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-11 h-11 rounded-2xl bg-primary/10 flex items-center justify-center"><Sparkles className="w-5 h-5 text-primary" /></div>
          <div><h2 className="font-semibold text-lg">Build your date brief</h2><p className="text-xs text-muted-foreground">A few details help the AI make better suggestions.</p></div>
        </div>

        <div className="space-y-2 mb-5">
          <Label htmlFor="category">What's the vibe?</Label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {CATEGORIES.map((item) => (
              <button key={item.value} type="button" onClick={() => setCategory(item.value)} aria-pressed={category === item.value}
                className={'rounded-xl border px-3 py-3 text-left text-sm transition-all ' + (category === item.value ? 'border-primary bg-primary/5 text-primary font-semibold' : 'border-border hover:border-primary/40')}>
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label htmlFor="area"><MapPin className="w-3.5 h-3.5 inline mr-1" />Area or neighbourhood</Label>
            <Input id="area" value={neighborhood} onChange={(event) => setNeighborhood(event.target.value)} placeholder="e.g. Hauz Khas, Delhi" maxLength={80} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="budget"><Wallet className="w-3.5 h-3.5 inline mr-1" />Budget per person (₹)</Label>
            <Input id="budget" inputMode="numeric" value={budget} onChange={(event) => setBudget(event.target.value)} placeholder="1500" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="date"><CalendarDays className="w-3.5 h-3.5 inline mr-1" />Preferred date</Label>
            <Input id="date" type="date" min={new Date().toISOString().slice(0, 10)} value={preferredDate} onChange={(event) => setPreferredDate(event.target.value)} />
          </div>
        </div>

        <Button onClick={() => void generate()} disabled={loading} className="mt-6 rounded-full bg-burgundy-gradient hover:opacity-90 px-6">
          {loading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Thinking of ideas…</> : <><Sparkles className="w-4 h-4 mr-2" /> Generate my date ideas</>}
        </Button>
        <p className="text-[11px] text-muted-foreground mt-3">Your interests and broad location preferences may be used to personalize suggestions. Your API key stays on the server.</p>
      </section>

      {notice && <div role='status' className='mt-5 rounded-2xl border border-amber-200 bg-amber-50 text-amber-950 p-4 text-sm'>{notice}</div>}

      {ideas.length > 0 && (
        <section className="mt-9 space-y-4">
          <div className="flex items-end justify-between gap-3">
            <div><p className="text-xs uppercase tracking-[0.18em] text-primary font-semibold">Your Gemini shortlist</p><h2 className="font-display text-2xl sm:text-3xl font-bold mt-1">Three ideas, one great story.</h2></div>
            <span className="text-xs text-muted-foreground hidden sm:block">AI-generated concepts</span>
          </div>
          {ideas.map((idea, index) => (
            <article key={idea.title + index} className="bg-card rounded-3xl border border-border/60 p-5 sm:p-6 shadow-soft">
              <div className="flex items-start gap-4">
                <div className="shrink-0 w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-bold">{index + 1}</div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-xl sm:text-2xl font-bold">{idea.title}</h3>
                    <Button size="sm" variant="outline" className="rounded-full" onClick={() => void copyIdea(idea)}><Copy className="w-3.5 h-3.5 mr-1.5" /> Copy</Button>
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed mt-2">{idea.description}</p>
                  <div className="flex flex-wrap gap-2 mt-4">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5 text-xs"><MapPin className="w-3.5 h-3.5" />{idea.area}</span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5 text-xs"><Wallet className="w-3.5 h-3.5" />{idea.estimatedBudget}</span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5 text-xs"><Clock3 className="w-3.5 h-3.5" />{idea.duration}</span>
                  </div>
                  <div className="mt-4 rounded-2xl bg-primary/5 border border-primary/10 p-4">
                    <p className="text-xs font-semibold text-primary flex items-center gap-2"><Heart className="w-3.5 h-3.5" /> WHY THIS COULD WORK</p>
                    <p className="text-sm mt-1.5">{idea.whyItWorks}</p>
                  </div>
                  {idea.tips.length > 0 && <div className="mt-4"><p className="text-xs font-semibold flex items-center gap-2"><Lightbulb className="w-3.5 h-3.5 text-primary" /> LITTLE DETAILS</p><ul className="mt-2 grid sm:grid-cols-2 gap-2">{idea.tips.map((tip, i) => <li key={i} className="text-xs text-muted-foreground bg-secondary/60 rounded-xl px-3 py-2">{tip}</li>)}</ul></div>}
                </div>
              </div>
            </article>
          ))}
          <p className="text-xs text-muted-foreground text-center px-4">These are creative concepts, not verified venue recommendations or bookings. Confirm venue details, prices, accessibility and opening hours independently.</p>
        </section>
      )}
    </div>
  );
}

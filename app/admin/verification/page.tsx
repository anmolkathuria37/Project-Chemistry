'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, BadgeCheck, RefreshCw, ShieldCheck, UserRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

type Item = {
  id: string; fullName: string | null; email: string | null; city: string | null;
  profileCompletion: number; verificationRequest: { submittedAt?: string } | null;
};

export default function AdminVerificationPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const response = await fetch('/api/admin/verification', { cache: 'no-store' });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'Could not load requests.');
      setItems(body.requests || []);
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not load requests.'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function review(id: string, action: 'approve' | 'reject') {
    setBusy(id);
    try {
      const response = await fetch('/api/admin/verification', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, action }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'Review failed.');
      setItems((current) => current.filter((item) => item.id !== id));
      toast.success(action === 'approve' ? 'Profile marked as reviewed.' : 'Request declined.');
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Review failed.'); }
    finally { setBusy(''); }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-8 pb-16">
      <Link href="/admin/safety" className="inline-flex items-center gap-2 text-sm text-muted-foreground mb-6"><ArrowLeft className="w-4 h-4" /> Safety queue</Link>
      <div className="flex items-center justify-between gap-3 mb-6">
        <div><p className="text-xs uppercase tracking-[.18em] text-primary font-semibold">Trust & safety</p><h1 className="font-display text-3xl font-bold mt-1">Profile review queue</h1><p className="text-sm text-muted-foreground mt-1">Review profile authenticity before granting a reviewed badge.</p></div>
        <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}><RefreshCw className="w-4 h-4 mr-2" />Refresh</Button>
      </div>
      <div className="rounded-2xl border border-amber-200 bg-amber-50 text-amber-950 p-4 text-sm mb-6"><strong>Important:</strong> this is manual profile review, not government-ID, biometric or liveness verification. Do not request identity documents in chat.</div>
      {error && <p className="text-sm text-destructive mb-4">{error}</p>}
      {loading ? <div className="rounded-2xl border p-8 text-center">Loading requests…</div> : items.length === 0 ? (
        <div className="rounded-2xl border p-10 text-center"><ShieldCheck className="w-10 h-10 text-primary mx-auto mb-3" /><h2 className="font-semibold">You&apos;re all caught up</h2><p className="text-sm text-muted-foreground mt-1">No pending profile reviews.</p></div>
      ) : <div className="space-y-3">{items.map((item) => (
        <article key={item.id} className="rounded-2xl border bg-card p-5 flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="w-11 h-11 rounded-full bg-primary/10 flex items-center justify-center"><UserRound className="w-5 h-5 text-primary" /></div>
          <div className="min-w-0 flex-1"><h2 className="font-semibold">{item.fullName || 'Unnamed member'}</h2><p className="text-sm text-muted-foreground">{item.email || 'No email'} · {item.city || 'City not set'}</p><p className="text-xs text-muted-foreground mt-1">Profile completion {item.profileCompletion}% · Requested {item.verificationRequest?.submittedAt ? new Date(item.verificationRequest.submittedAt).toLocaleString() : 'date unavailable'}</p></div>
          <div className="flex gap-2"><Button variant="outline" disabled={busy === item.id} onClick={() => void review(item.id, 'reject')}>Decline</Button><Button disabled={busy === item.id} onClick={() => void review(item.id, 'approve')}><BadgeCheck className="w-4 h-4 mr-2" />Approve</Button></div>
        </article>
      ))}</div>}
    </div>
  );
}

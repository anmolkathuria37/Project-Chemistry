'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Loader2, RefreshCw, Search, ShieldCheck, ShieldX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

type Member = {
  id: string;
  fullName: string | null;
  email: string | null;
  gender: string | null;
  city: string | null;
  profileCompletion: number;
  onboardingCompleted: boolean;
  isVerified: boolean;
  createdAt: string;
};

export default function AdminMembersPage() {
  const [members, setMembers] = useState<Member[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/admin/members', { cache: 'no-store' });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'Could not load members.');
      setMembers(body.users ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load members.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function setVerification(member: Member, isVerified: boolean) {
    if (isVerified && !window.confirm('Confirm that you have completed the required identity/profile review before verifying this member.')) return;
    setBusyId(member.id);
    setError('');
    try {
      const response = await fetch('/api/admin/members', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: member.id, isVerified }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'Could not update verification.');
      setMembers((items) => items.map((item) => item.id === member.id ? { ...item, isVerified } : item));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not update verification.');
    } finally {
      setBusyId('');
    }
  }

  const filtered = members.filter((member) => [member.fullName, member.email, member.city].some((value) => value?.toLowerCase().includes(query.toLowerCase())));

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <header className="flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-end">
          <div>
            <Link href="/admin" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> Control centre</Link>
            <p className="mt-5 text-xs font-semibold uppercase tracking-[0.2em] text-primary">Chemistry · Members</p>
            <h1 className="mt-2 text-3xl font-bold">Member management</h1>
            <p className="mt-2 text-sm text-muted-foreground">Review account status and apply verification only after your manual checks.</p>
          </div>
          <Button variant="outline" onClick={() => void load()} disabled={loading}>
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />} Refresh
          </Button>
        </header>

        <div className="mt-6 max-w-md relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name, email or city" className="pl-9" />
        </div>

        {error && <p role="alert" className="mt-5 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm">{error}</p>}
        <section className="mt-5 space-y-3">
          {loading && members.length === 0 ? (
            <div className="flex min-h-48 items-center justify-center text-muted-foreground"><Loader2 className="mr-2 h-5 w-5 animate-spin" />Loading members…</div>
          ) : filtered.length === 0 ? (
            <div className="rounded-2xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">No matching members found.</div>
          ) : filtered.map((member) => (
            <article key={member.id} className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-5 sm:flex-row sm:items-center">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-semibold">{member.fullName || 'Unnamed member'}</h2>
                  {member.isVerified ? <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-1 text-xs text-primary"><ShieldCheck className="h-3 w-3" /> Verified</span> : <span className="rounded-full bg-muted px-2 py-1 text-xs text-muted-foreground">Not verified</span>}
                </div>
                <p className="mt-1 break-all text-sm text-muted-foreground">{member.email || member.id}</p>
                <p className="mt-1 text-xs text-muted-foreground">{[member.city, member.gender, member.onboardingCompleted ? 'Onboarded' : 'Onboarding incomplete'].filter(Boolean).join(' · ')} · Profile {member.profileCompletion}%</p>
              </div>
              <Button size="sm" variant={member.isVerified ? 'outline' : 'default'} disabled={busyId === member.id} onClick={() => void setVerification(member, !member.isVerified)}>
                {busyId === member.id ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : member.isVerified ? <ShieldX className="mr-2 h-4 w-4" /> : <ShieldCheck className="mr-2 h-4 w-4" />}
                {member.isVerified ? 'Revoke verification' : 'Verify member'}
              </Button>
            </article>
          ))}
        </section>
        <p className="mt-5 text-xs text-muted-foreground">Showing the latest 100 accounts. Verification is a manual trust decision; this control does not perform identity verification.</p>
      </div>
    </main>
  );
}

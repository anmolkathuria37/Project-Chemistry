'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, RefreshCw, ShieldAlert, Loader2, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

type Report = {
  id: string;
  category: string;
  details: string | null;
  status: string;
  createdAt: string;
  reporter: { id: string; fullName: string | null; email: string | null };
  reportedUser: { id: string; fullName: string | null; email: string | null; isVerified: boolean } | null;
};

const statuses = ['pending', 'reviewed', 'resolved', 'dismissed'];

export default function AdminSafetyPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/admin/reports', { cache: 'no-store' });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'Could not load reports.');
      setReports(body.reports ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load reports.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function updateStatus(id: string, status: string) {
    setBusyId(id);
    setError('');
    try {
      const response = await fetch('/api/admin/reports', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'Could not update report.');
      setReports((items) => items.map((item) => item.id === id ? { ...item, status } : item));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not update report.');
    } finally {
      setBusyId('');
    }
  }

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-5"><Link href="/admin/verification" className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-medium hover:border-primary/40">Profile review queue <span aria-hidden="true">→</span></Link></div>
        <header className="flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-end">
          <div>
            <Link href="/admin" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> Control centre</Link>
            <p className="mt-5 text-xs font-semibold uppercase tracking-[0.2em] text-primary">Chemistry · Trust & Safety</p>
            <h1 className="mt-2 text-3xl font-bold">Safety review queue</h1>
            <p className="mt-2 text-sm text-muted-foreground">Review member reports and record the moderation outcome.</p>
          </div>
          <Button variant="outline" onClick={() => void load()} disabled={loading}>
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />} Refresh
          </Button>
        </header>

        {error && <p role="alert" className="mt-5 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm">{error}</p>}
        <section className="mt-6 space-y-3">
          {loading && reports.length === 0 ? (
            <div className="flex min-h-48 items-center justify-center text-muted-foreground"><Loader2 className="mr-2 h-5 w-5 animate-spin" />Loading reports…</div>
          ) : reports.length === 0 ? (
            <div className="rounded-2xl border border-border bg-card p-10 text-center">
              <CheckCircle2 className="mx-auto h-8 w-8 text-primary" />
              <h2 className="mt-3 font-semibold">No reports in the queue</h2>
              <p className="mt-1 text-sm text-muted-foreground">New member reports will appear here.</p>
            </div>
          ) : reports.map((report) => (
            <article key={report.id} className="rounded-2xl border border-border bg-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2"><ShieldAlert className="h-4 w-4 text-destructive" /><h2 className="font-semibold">{report.category}</h2></div>
                  <p className="mt-1 text-xs text-muted-foreground">{new Date(report.createdAt).toLocaleString()}</p>
                </div>
                <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium capitalize">{report.status}</span>
              </div>
              <p className="mt-4 text-sm">{report.details || 'No additional details supplied.'}</p>
              <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                <div className="rounded-xl bg-muted/50 p-3"><p className="text-xs text-muted-foreground">Reported by</p><p className="mt-1 font-medium">{report.reporter.fullName || 'Member'}</p><p className="text-xs text-muted-foreground">{report.reporter.email || report.reporter.id}</p></div>
                <div className="rounded-xl bg-muted/50 p-3"><p className="text-xs text-muted-foreground">Reported member</p><p className="mt-1 font-medium">{report.reportedUser?.fullName || 'Deleted/unavailable account'}</p><p className="text-xs text-muted-foreground">{report.reportedUser?.email || report.reportedUser?.id || '—'}</p></div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {statuses.map((status) => <Button key={status} size="sm" variant={report.status === status ? 'default' : 'outline'} disabled={busyId === report.id || report.status === status} onClick={() => void updateStatus(report.id, status)} className="capitalize">{busyId === report.id && report.status !== status ? <Loader2 className="mr-2 h-3 w-3 animate-spin" /> : null}{status}</Button>)}
              </div>
            </article>
          ))}
        </section>
      </div>
    </main>
  );
}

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
      const resֻǱ˞
'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, BadgeCheck, RefreshCw, ShieldCheck, UserRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
type Item = { id: string; fullName: string | null; email: string | null; city: string | null; profileCompletion: number; verificationRequest: { submittedAt?: string } | null };
export default function AdminVerificationPage() {
 const [items,setItems]=useState<Item[]>([]); const [loading,setLoading]=useState(true); const [busy,setBusy]=useState(''); const [error,setError]=useState('');
 const load=useCallback(async()=>{setLoading(true);setError('');try{const r=await fetch('/api/admin/verification',{cache:'no-store'});const b=await r.json();if(!r.ok)throw new Error(b.error||'Could not load requests.');setItems(b.requests||[]);}catch(e){setError(e instanceof Error?e.message:'Could not load requests.');}finally{setLoading(false);}},[]);
 useEffect(()=>{void load();},[load]);
 async function review(id:string,action:'approve'|'reject'){setBusy(id);try{const r=await fetch('/api/admin/verification',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,action})});const b=await r.json();if(!r.ok)throw new Error(b.error||'Review failed.');setItems(v=>v.filter(x=>x.id!==id));toast.success(action==='approve'?'Profile marked as reviewed.':'Request declined.');}catch(e){toast.error(e instanceofֻǱ˞
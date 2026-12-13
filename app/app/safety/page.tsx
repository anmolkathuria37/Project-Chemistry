'use client';

import Link from 'next/link';
import { Shield, AlertTriangle, Ban, Flag, Phone, MapPin, Heart, Eye, Lock, FileText, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

export default function SafetyPage() {
 const [verification,setVerification]=useState<{isVerified:boolean;request:{status?:string}|null}>({isVerified:false,request:null});
 const [requesting,setRequesting]=useState(false);
 useEffect(()=>{fetch('/api/verification',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(data=>{if(data)setVerification(data);}).catch(()=>undefined);},[]);
 async function requestReview(){setRequesting(true);try{const r=await fetch('/api/verification',{method:'POST'});const b=await r.json();if(!r.ok)throw new Error(b.error||'Could not submit request.');setVerification(v=>({...v,request:{status:'pending'}}));toast.success('Your profile review request has been submitted.');}catch(e){toast.error(e instanceof Error?e.message:'Could not submit request.');}finally{setRequesting(false);}}
 return (
    <div className="max-w-3xl mx-auto px-6 pt-8 pb-8">
      <div className="text-center mb-8">
        <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
          <Shield className="w-8 h-8 text-primary" />
        </div>
        <h1 className="font-display text-3xl font-bold text-foreground">Safety Center</h1>
        <p classNameֻǱ˞
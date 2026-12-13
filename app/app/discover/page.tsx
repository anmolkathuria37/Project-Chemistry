'use client';

import Image from 'next/image';

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/lib/auth-context';
import { supabase } from '@/lib/supabase-client';
import type { Profile } from '@/lib/supabase-client';
import { Button } from '@/components/ui/button';
import { Heart, X, Sparkles, Shield, MapPin, Briefcase, GraduationCap, ChevronLeft, ChevronRight, Undo2, Info } from 'lucide-react';
import { toast } from 'sonner';

type DiscoveryProfile = Profile & {
  shared_interests: string[];
  compatibility: number;
  match_reasons: string[];
  match_breakdown?: { sharedInterests: number; sharedCategories: number; relationshipIntent: number; ageFit: number; locationFit: number; profileQuality: number };
};

export default function DiscoverPage() {
  const { user } = useAuth();
  const [profiles, setProfiles] = useState<DiscoveryProfile[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [showDetails, setShowDetails] = useState(false);
  const [lastAction, setLastAction] = useState<'like' | 'pass' | null>(null);
  const [canUndo, setCanUndo] = useState(false);

  const calculateAge = (dob: string | null) => {
    if (!dob) return null;
    const today = new Date();
    const birth = new Date(dob);
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (ֻǱ˞
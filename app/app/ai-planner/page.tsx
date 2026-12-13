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
      return;ֻǱ˞
import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 40;

const MODELS = ['gemini-3.8-flash', 'gemini-2.5-flash'] as const;
const CATEGORIES = ['coffee', 'dinner', 'movie', 'live music', 'outdoors', 'surprise'] as const;
type Category = (typeof CATEGORIES)[number];

function getAge(dateOfBirth: Date) {
  const now = new Date();
  let age = now.getFullYear() - dateOfBirth.getFullYear();
  if (now.getMonth() < dateOfBirth.getMonth() ||
    (now.getMonth() === dateOfBirth.getMonth() && now.getDate() < dateOfBirth.getDate())) age--;
  return age;
}
function safeText(value: unknown, max: number) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}


function fallbackIdeas(category: Category, city: string, area: string, budget: number, interests: string[]) {
  const cap = Math.max(100, Math.round(budget));
  const range = '₹' + Math.round(cap * 0.55) + '–₹' + cap + ' per person';
  const shared = interests[0] ? ' and a shared interest in ' + interests[0] : '';
  const ideas = [
    { title: 'The slow coffee date', description: 'Pick a relaxed, public café, order something you both enjoy, and leave room for an unhurried conversation.', area: area + ', ' + city, estimatedBudget: range, duration: '60–90 minutes', whyItWorks: 'AֻǱ˞
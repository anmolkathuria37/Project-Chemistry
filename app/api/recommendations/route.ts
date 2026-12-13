import { getServerSession } from 'next-auth';
import { NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function ageOn(date: Date, now = new Date()) {
  let age = now.getFullYear() - date.getFullYear();
  if (now.getMonth() < date.getMonth() || (now.getMonth() === date.getMonth() && now.getDate() < date.getDate())) age--;
  return age;
}
function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
}
function ageOnlyDate(age: number) {
  const date = new Date();
  date.setFullYear(date.getFullYear() - age);
  return date.toISOString();
}

/**
 * Explainable, feedback-aware hybrid ranking.
 * This is a cold-start recommender with online preference adaptation, not a trained ML model.
 * Explicit likes/passes tune interest affinity; hard safety and preference filters run first.
 */
export async function GET() {
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });

  try {
    const me = await prisma.user.findUnique({
      where: { id: userId },
      include: { preferences: true, interests: { include: { interest: { select: { name: true, category: true } } } } },
    });
    if (!me || !me.dateOfBirth) return NextResponse.json({ error: 'Complete your adult profile to discover matches.' }, { status: 400 });

    const [likes, passes, blocks, inboundLikes] = await Promise.all([
      prisma.like.findMany({ where: { likerId: userId }, select: { likedId: true } }),
      prisma.pass.findMany({ where: { passerId: userId }, select: { passedId: true } }),
      prisma.block.findMany({ where: { OR: [{ blockerId: userId }, { blockedId: userId }] }, select: { blockerId: true, blockedId: true } }),
      prisma.like.findMany({ where: { likedId: userId }, select: { likerId: true } }),
    ]);

    const excluded = [userId, ...likes.map((x) => x.likedId), ...passes.map((x) => x.passedId)];
    for (const block of blocks) {
      if (excluded.indexOf(block.blockerId) === -1) excluded.push(block.blockerId);
      if (excluded.indexOf(block.blockedId) === -1) excluded.push(block.blockedId);
    }

    const myAge = ageOn(me.dateOfBirth);
    const myInterests = me.interests.map((item) => item.interest.name);
    const myCategories = new Set(me.interests.map((item) => item.interest.category.toLowerCase()));
    const preference = me.preferences;
    const interestedIn = strings(preference?.interestedIn);
    const positiveIds = likes.map((x) => x.likedId);
    const negativeIds = passes.map((x) => x.passedId);

    const history = await prisma.userInterest.findMany({
      where: { userId: { in: [...positiveIds, ...negativeIds] } },
      include: { interest: { select: { name: true, category: true } } },
    });
    const positive = new Map<string, number>();
    const negative = new Map<string, number>();
    for (const item of history) {
      const target = positiveIds.indexOf(item.userId) !== -1 ? positive : negative;
      target.set(item.interest.name, (target.get(item.interest.name) ?? 0) + 1);
    }
    const affinity = new Map<string, number>();
    const interestNames: string[] = [];
    positive.forEach((_count, name) => interestNames.push(name));
    negative.forEach((_count, name) => {
      if (interestNames.indexOf(name) === -1) interestNames.push(name);
    });
    interestNames.forEach((name) => {
      affinity.set(name, (positive.get(name) ?? 0) - (negative.get(name) ?? 0));
    });

    const candidates = await prisma.user.findMany({
      where: {
        onboardingCompleted: true,
        dateOfBirth: { not: null },
        id: { notIn: excluded },
        ...(interestedIn.length ? { gender: { in: interestedIn } } : {}),
      },
      take: 500,
      orderBy: { updatedAt: 'desc' },
      include: {
        preferences: true,
        interests: { include: { interest: { select: { name: true, category: true } } } },
      },
    });

    const inbound = new Set(inboundLikes.map((x) => x.likerId));
    const ranked = candidates.flatMap((candidate) => {
      if (!candidate.dateOfBirth) return [];
      const candidateAge = ageOn(candidate.dateOfBirth);
      if (preference && (candidateAge < preference.ageMin || candidateAge > preference.ageMax)) return [];
      const candidateInterestedIn = strings(candidate.preferences?.interestedIn);
      if (interestedIn.length && (!candidate.gender || !interestedIn.includes(candidate.gender))) return [];
      if (candidateInterestedIn.length && (!me.gender || !candidateInterestedIn.includes(me.gender))) return [];
      if (candidate.preferences && (myAge < candidate.preferences.ageMin || myAge > candidate.preferences.ageMax)) return [];

      const theirInterests = candidate.interests.map((item) => item.interest.name);
      const shared = myInterests.filter((name) => theirInterests.includes(name));
      const theirCategories = new Set(candidate.interests.map((item) => item.interest.category.toLowerCase()));
      const sharedCategories = Array.from(myCategories).filter((category) => theirCategories.has(category));
      const union = new Set([...myInterests, ...theirInterests]).size;
      const jaccard = union ? shared.length / union : 0;
      const interestAffinity = theirInterests.length
        ? theirInterests.reduce((sum, name) => sum + (affinity.get(name) ?? 0), 0) / theirInterests.length
        : 0;
      const personalized = Math.max(0, Math.min(1, 0.5 + interestAffinity * 0.12));
      const hasIntentData = Boolean(preference?.lookingFor && candidate.preferences?.lookingFor);
      const sameIntent = hasIntentData
        ? (preference!.lookingFor === candidate.preferences!.lookingFor ? 1 : 0.25)
        : 0.5;
      const intentAligned = hasIntentData && preference!.lookingFor === candidate.preferences!.lookingFor;
      const sameNeighborhood = Boolean(me.neighborhood && candidate.neighborhood && me.neighborhood.toLowerCase() === candidate.neighborhood.toLowerCase());
      const sameCity = Boolean(me.city && candidate.city && me.city.toLowerCase() === candidate.city.toLowerCase());
      const completeness = Math.max(0, Math.min(100, candidate.profileCompletion)) / 100;
      const inboundLike = inbound.has(candidate.id);
      const ageCompatibility = Math.max(0, 1 - Math.abs(myAge - candidateAge) / 18);
      const categoryCompatibility = myCategories.size ? sharedCategories.length / myCategories.size : 0.5;
      const locationCompatibility = sameNeighborhood ? 1 : sameCity ? 0.72 : 0.25;
      const score = Math.round(Math.min(99, 100 * (
        0.28 * jaccard + 0.14 * categoryCompatibility + 0.18 * sameIntent +
        0.12 * ageCompatibility + 0.12 * locationCompatibility +
        0.10 * personalized + 0.04 * completeness + 0.02 * Number(inboundLike)
      )));
      const reasons: string[] = [];
      if (shared.length) reasons.push(`You share ${shared.length} interest${shared.length === 1 ? '' : 's'}`);
      if (sameNeighborhood) reasons.push(`You're both in ${candidate.neighborhood}`);
      else if (sameCity) reasons.push(`Both in ${candidate.city}`);
      if (intentAligned) reasons.push('Your relationship intentions align');
      if (inboundLike) reasons.push('They liked your profile');
      if (!reasons.length) reasons.push('A promising profile to explore');
      return [{
        id: candidate.id,
        full_name: candidate.fullName ?? candidate.name ?? '',
        pronouns: candidate.pronouns ?? '',
        gender: candidate.gender ?? '',
        bio: candidate.bio ?? '',
        date_of_birth: ageOnlyDate(candidateAge),
        city: candidate.city ?? '',
        neighborhood: candidate.neighborhood ?? '',
        occupation: candidate.occupation ?? '',
        education: candidate.education ?? '',
        photos: strings(candidate.photos),
        profile_completion: candidate.profileCompletion,
        is_verified: candidate.isVerified,
        verification_badges: strings(candidate.verificationBadges),
        onboarding_completed: candidate.onboardingCompleted,
        created_at: candidate.createdAt.toISOString(),
        updated_at: candidate.updatedAt.toISOString(),
        shared_interests: shared,
        compatibility: score,
        match_breakdown: { sharedInterests: Math.round(jaccard * 100), sharedCategories: Math.round(categoryCompatibility * 100), relationshipIntent: Math.round(sameIntent * 100), ageFit: Math.round(ageCompatibility * 100), locationFit: Math.round(locationCompatibility * 100), profileQuality: Math.round(completeness * 100) },
        match_reasons: reasons,
      }];
    }).sort((a, b) => b.compatibility - a.compatibility);

    return NextResponse.json({ profiles: ranked.slice(0, 40), algorithm: 'chemistry-hybrid-v2' }, {
      headers: { 'Cache-Control': 'no-store, private' },
    });
  } catch (error) {
    console.error('Smart recommendations failed:', error);
    return NextResponse.json({ error: 'Could not build your recommendations right now.' }, { status: 500 });
  }
}

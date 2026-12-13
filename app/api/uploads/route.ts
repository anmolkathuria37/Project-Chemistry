import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { NextResponse } from 'next/server';
import { del, put } from '@vercel/blob';
import { randomUUID } from 'node:crypto';

export const runtime = 'nodejs';
export const maxDuration = 30;
const MAX_BYTES = 5 * 1024 * 1024;

function detectImage(bytes: Uint8Array): { extension: string; contentType: string } | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { extension: 'jpg', contentType: 'image/jpeg' };
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 && bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a) return { extension: 'png', contentType: 'image/png' };
  if (bytes.length >= 12 && String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]) === 'RIFF' && String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]) === 'WEBP') return { extension: 'webp', contentType: 'image/webp' };
  return null;
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 });
  try {
    const form = await request.formData();
    const file = form.get('file');
    if (!(file instanceof File)) return NextResponse.json({ error: 'Choose an image to upload.' }, { status: 400 });
    if (!file.size || file.size > MAX_BYTES) return NextResponse.json({ error: 'Choose an image smaller than 5 MB.' }, { status: 413 });
    const bytes = new Uint8Array(await file.arrayBuffer());
    const image = detectImage(bytes);
    if (!image) return NextResponse.json({ error: 'Only valid JPEG, PNG and WebP images are supported.' }, { status: 415 });
    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      console.error('Profile photo storage is not configured.');
      return NextResponse.json({ error: 'Photo storage is not configured yet. Please contact support.' }, { status: 503 });
    }
    const blob = await put('profiles/' + userId + '/' + randomUUID() + '.' + image.extension, new Blob([bytes], { type: image.contentType }), {
      access: 'public',
      addRandomSuffix: false,
      contentType: image.contentType,
      cacheControlMaxAge: 31536000,
    });
    return NextResponse.json({ url: blob.url }, { status: 201, headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Profile photo upload failed:', error instanceof Error ? error.message : 'unknown_error');
    return NextResponse.json({ error: 'Could not upload this photo. Please try again.' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 });
  try {
    const body = await request.json();
    const url = typeof body?.url === 'string' ? body.url : '';
    const parsed = new URL(url);
    if (parsed.hostname.endsWith('.public.blob.vercel-storage.com') && parsed.pathname.startsWith('/profiles/' + userId + '/')) {
      await del(url);
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Profile photo delete failed:', error instanceof Error ? error.message : 'unknown_error');
    return NextResponse.json({ error: 'Could not remove the stored photo.' }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';

function normalizeEtag(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  return trimmed.startsWith('W/') ? trimmed.slice(2).trim() : trimmed;
}

export function buildEtagFromPayload(payload: unknown): string {
  const digest = crypto
    .createHash('sha1')
    .update(JSON.stringify(payload))
    .digest('hex');

  return `"${digest}"`;
}

export function notModifiedIfMatch(req: NextRequest, etag: string): NextResponse | null {
  const ifNoneMatch = req.headers.get('if-none-match');
  if (!ifNoneMatch) return null;

  const clientEtags = ifNoneMatch
    .split(',')
    .map((item) => normalizeEtag(item))
    .filter(Boolean);

  const normalizedServerEtag = normalizeEtag(etag);
  if (!clientEtags.includes('*') && !clientEtags.includes(normalizedServerEtag)) {
    return null;
  }

  return new NextResponse(null, {
    status: 304,
    headers: {
      ETag: etag,
      'Cache-Control': 'private, max-age=0, must-revalidate',
      'X-Sync-At': new Date().toISOString(),
    },
  });
}

export function jsonWithSyncHeaders(payload: unknown, etag: string): NextResponse {
  const response = NextResponse.json(payload);
  response.headers.set('ETag', etag);
  response.headers.set('Cache-Control', 'private, max-age=0, must-revalidate');
  response.headers.set('X-Sync-At', new Date().toISOString());
  return response;
}
import fs from 'fs';
import path from 'path';
import { NextResponse } from 'next/server';
import { getUploadsDir } from '../../../../lib/storage';

export const dynamic = 'force-dynamic';

const MIME_TYPES = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
};

export async function GET(request, { params }) {
  try {
    const { filename } = await params;
    const safeName = path.basename(String(filename || ''));
    if (!safeName || safeName.includes('..')) {
      return new NextResponse('Not found', { status: 404 });
    }
    const primaryPath = path.join(getUploadsDir(), safeName);
    const fallbackPath = path.join(process.cwd(), 'public', 'uploads', safeName);
    const filePath = fs.existsSync(primaryPath) ? primaryPath : fallbackPath;
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      return new NextResponse('Not found', { status: 404 });
    }
    const ext = path.extname(safeName).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const data = fs.readFileSync(filePath);
    return new NextResponse(data, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Length': String(data.length),
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch {
    return new NextResponse('Not found', { status: 404 });
  }
}

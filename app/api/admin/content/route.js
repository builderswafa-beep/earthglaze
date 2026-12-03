import fs from 'fs';
import path from 'path';
import { NextResponse } from 'next/server';
import { DEFAULT_SITE_CONTENT } from '../../../../lib/siteContent';
import { requireAdminRequest } from '../../../../lib/serverAuth';

const DATA_FILE = path.join(process.cwd(), 'data', 'site-content.json');

// In-memory runtime cache fallback
let serverContentCache = null;

function mergeDefaults(defaults, saved) {
  if (!saved || typeof saved !== 'object') {
    return JSON.parse(JSON.stringify(defaults));
  }
  const merged = JSON.parse(JSON.stringify(defaults));
  for (const pageKey of Object.keys(saved)) {
    if (!merged[pageKey] || typeof merged[pageKey] !== 'object') {
      merged[pageKey] = saved[pageKey];
      continue;
    }
    for (const sectionKey of Object.keys(saved[pageKey] || {})) {
      if (
        merged[pageKey][sectionKey] &&
        typeof merged[pageKey][sectionKey] === 'object' &&
        !Array.isArray(merged[pageKey][sectionKey])
      ) {
        merged[pageKey][sectionKey] = {
          ...merged[pageKey][sectionKey],
          ...saved[pageKey][sectionKey],
        };
      } else {
        merged[pageKey][sectionKey] = saved[pageKey][sectionKey];
      }
    }
  }
  return merged;
}

function loadContent() {
  if (serverContentCache) return serverContentCache;
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf8');
      const parsed = JSON.parse(raw);
      serverContentCache = mergeDefaults(DEFAULT_SITE_CONTENT, parsed);
      return serverContentCache;
    }
  } catch (err) {
    console.warn('[CMS Content] Failed to read persisted content:', err.message);
  }
  serverContentCache = JSON.parse(JSON.stringify(DEFAULT_SITE_CONTENT));
  return serverContentCache;
}

function persistContent(content) {
  serverContentCache = content;
  try {
    const dir = path.dirname(DATA_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(content, null, 2), 'utf8');
  } catch (err) {
    console.warn('[CMS Content] Could not write to disk, kept in memory:', err.message);
  }
}

export async function GET() {
  const content = loadContent();
  return NextResponse.json({
    success: true,
    content,
  });
}

export async function PUT(request) {
  const auth = requireAdminRequest(request);
  if (!auth.authorized) return auth.response;

  try {
    const current = loadContent();
    const body = await request.json().catch(() => ({}));

    if (body.content && typeof body.content === 'object') {
      const next = mergeDefaults(DEFAULT_SITE_CONTENT, body.content);
      persistContent(next);
      return NextResponse.json({
        success: true,
        message: 'Site content updated successfully across all pages and sections!',
        content: next,
      });
    }

    if (body.pageKey && body.sectionKey && body.sectionData) {
      const next = JSON.parse(JSON.stringify(current));
      if (!next[body.pageKey]) {
        next[body.pageKey] = {};
      }
      next[body.pageKey][body.sectionKey] = {
        ...(next[body.pageKey][body.sectionKey] || {}),
        ...body.sectionData,
      };
      persistContent(next);

      return NextResponse.json({
        success: true,
        message: `Section "${body.sectionKey}" on page "${body.pageKey}" updated successfully!`,
        content: next,
      });
    }

    return NextResponse.json(
      { success: false, message: 'Invalid payload: provide content or pageKey, sectionKey, and sectionData.' },
      { status: 400 }
    );
  } catch (error) {
    return NextResponse.json(
      { success: false, message: 'Failed to update site content.' },
      { status: 500 }
    );
  }
}

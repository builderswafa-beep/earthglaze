import { NextResponse } from 'next/server';
import { getCmsContent, saveCmsSection, saveAllCmsContent } from '../../../../lib/db';
import { requireAdminRequest } from '../../../../lib/serverAuth';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const requestedMode = searchParams.get('mode') === 'draft' ? 'draft' : 'published';
    let mode = 'published';
    if (requestedMode === 'draft') {
      const auth = requireAdminRequest(request);
      if (auth.authorized) mode = 'draft';
    }
    const { content, meta } = getCmsContent(mode);
    return NextResponse.json(
      { success: true, content, meta },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    );
  } catch (error) {
    console.error('[CMS GET] Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to load site content.' }, { status: 500 });
  }
}

export async function PUT(request) {
  const auth = requireAdminRequest(request);
  if (!auth.authorized) return auth.response;

  try {
    const body = await request.json().catch(() => ({}));
    const publish = body.publish !== false;
    const updatedBy = auth.admin?.email || 'admin';

    if (body.content && typeof body.content === 'object') {
      const { content, meta } = saveAllCmsContent(body.content, { publish, updatedBy });
      return NextResponse.json({
        success: true,
        message: publish
          ? 'All CMS changes saved and published to live store!'
          : 'Draft saved! Click Publish when ready to go live.',
        content,
        meta,
      });
    }

    if (body.pageKey && body.sectionKey && body.sectionData) {
      const { content, meta } = saveCmsSection(body.pageKey, body.sectionKey, body.sectionData, {
        publish,
        updatedBy,
      });
      return NextResponse.json({
        success: true,
        message: publish
          ? `Section "${body.sectionKey}" on "${body.pageKey}" published!`
          : `Draft for "${body.sectionKey}" saved.`,
        content,
        meta,
      });
    }

    return NextResponse.json(
      { success: false, message: 'Invalid payload: provide content or pageKey, sectionKey, and sectionData.' },
      { status: 400 }
    );
  } catch (error) {
    console.error('[CMS PUT] Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to update site content.' }, { status: 500 });
  }
}

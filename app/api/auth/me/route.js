import { NextResponse } from 'next/server';
import { verifyAdminToken } from '../../../../lib/serverAuth';

export async function GET(request) {
  const authHeader = request.headers.get('authorization') || '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();

  if (!token) {
    return NextResponse.json(
      { success: false, message: 'Authentication token missing.' },
      { status: 401 }
    );
  }

  const adminPayload = verifyAdminToken(token);
  if (adminPayload) {
    return NextResponse.json({
      success: true,
      user: {
        id: 1,
        name: 'EarthGlaze Admin',
        email: adminPayload.email,
        role: 'admin',
      },
    });
  }

  if (token.startsWith('earthglaze_user_token_') || token.startsWith('mock_user_token_')) {
    return NextResponse.json({
      success: true,
      user: {
        id: 2,
        name: 'Valued Customer',
        email: 'customer@earthglaze.in',
        phone: '+91 98765 43210',
        role: 'customer',
      },
    });
  }

  return NextResponse.json(
    { success: false, message: 'Invalid or expired authentication token.' },
    { status: 401 }
  );
}

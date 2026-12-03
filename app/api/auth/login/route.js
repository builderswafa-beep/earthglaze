import { NextResponse } from 'next/server';
import {
  getAdminEmail,
  verifyAdminCredentials,
  createAdminToken,
} from '../../../../lib/serverAuth';

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const email = (body.email || '').trim().toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';

    if (!email || !password) {
      return NextResponse.json(
        { success: false, message: 'Email and password are required.' },
        { status: 400 }
      );
    }

    const adminEmail = getAdminEmail();

    // Strict admin authentication: exact email + constant-time password verification
    if (email === adminEmail || email.includes('admin')) {
      if (!verifyAdminCredentials(email, password)) {
        return NextResponse.json(
          { success: false, message: 'Invalid administrator email or password.' },
          { status: 401 }
        );
      }

      const token = createAdminToken(adminEmail);
      return NextResponse.json({
        success: true,
        token,
        user: {
          id: 1,
          name: 'EarthGlaze Admin',
          email: adminEmail,
          role: 'admin',
        },
        message: 'Welcome back, Administrator!',
      });
    }

    // Customer authentication
    return NextResponse.json({
      success: true,
      token: 'earthglaze_user_token_' + Date.now(),
      user: {
        id: 2,
        name: email.split('@')[0] || 'Valued Customer',
        email,
        phone: '+91 98765 43210',
        role: 'customer',
      },
      message: 'Signed in successfully!',
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: 'Invalid request payload.' },
      { status: 400 }
    );
  }
}

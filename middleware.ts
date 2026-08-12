import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET || process.env.NEXTAUTH_SECRET;
  if (!secret) return null;
  return new TextEncoder().encode(secret);
};

export async function middleware(request: NextRequest) {
  // Only enforce login when NEXT_PUBLIC_REQUIRE_LOGIN is set
  if (process.env.NEXT_PUBLIC_REQUIRE_LOGIN !== 'true') {
    return NextResponse.next();
  }

  const token = request.cookies.get('bobbetjes_token')?.value;

  if (!token) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  const secret = getJwtSecret();
  if (!secret) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  try {
    await jwtVerify(token, secret);
    return NextResponse.next();
  } catch {
    // Invalid/expired token — clear cookie and redirect
    const response = NextResponse.redirect(new URL('/login', request.url));
    response.cookies.delete('bobbetjes_token');
    return response;
  }
}

export const config = {
  matcher: ['/', '/kantoor/:path*'],
};

import { NextRequest, NextResponse } from 'next/server';
import { COOKIE_NAME, isAdminUser, signSession } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get('code');
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

  if (!code) {
    return NextResponse.redirect(`${appUrl}/?error=missing_code`);
  }

  const clientId = process.env.DISCORD_CLIENT_ID;
  const clientSecret = process.env.DISCORD_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return NextResponse.redirect(`${appUrl}/?error=oauth_not_configured`);
  }

  const tokenRes = await fetch('https://discord.com/api/oauth2/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: 'authorization_code',
      code,
      redirect_uri: `${appUrl}/api/auth/callback`
    })
  });

  if (!tokenRes.ok) {
    return NextResponse.redirect(`${appUrl}/?error=token_exchange_failed`);
  }

  const tokenData = (await tokenRes.json()) as { access_token: string };
  const userRes = await fetch('https://discord.com/api/v10/users/@me', {
    headers: { Authorization: `Bearer ${tokenData.access_token}` }
  });

  if (!userRes.ok) {
    return NextResponse.redirect(`${appUrl}/?error=user_fetch_failed`);
  }

  const user = (await userRes.json()) as { id: string; username: string; avatar: string | null };

  if (!isAdminUser(user.id)) {
    return NextResponse.redirect(`${appUrl}/?error=unauthorized`);
  }

  const sessionToken = signSession({
    id: user.id,
    username: user.username,
    avatar: user.avatar
  });

  const res = NextResponse.redirect(appUrl);
  res.cookies.set(COOKIE_NAME, sessionToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 7 * 24 * 60 * 60
  });
  return res;
}

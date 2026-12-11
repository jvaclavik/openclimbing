import { NextRequest, NextResponse } from 'next/server';
import { LANGUAGES } from './src/config.mjs';

// The app is mostly browsed without a lang prefix, with the language picked
// from the `lang` cookie (see intlServer.tsx). Link-preview crawlers (WhatsApp,
// Messenger, Telegram, Slack, X…) send no cookies, so a URL copied from the
// address bar would preview in English. Users with a non-English cookie are
// therefore moved to the prefixed URL, which next/router then keeps on every
// client-side navigation. Requests without the cookie (crawlers, search
// engines, first visits) are left untouched.
export const middleware = (req: NextRequest) => {
  const { nextUrl } = req;
  if (nextUrl.locale !== 'default') {
    return NextResponse.next();
  }

  const lang = req.cookies.get('lang')?.value;
  if (!lang || lang === 'en' || !LANGUAGES[lang]) {
    return NextResponse.next();
  }

  const url = nextUrl.clone();
  url.locale = lang;
  return NextResponse.redirect(url, 307);
};

export const config = {
  // pages only: skip API, Next internals and files with an extension
  matcher: [
    '/',
    '/((?!api/|_next/|sitemaps/|sitemap|robots\\.txt|sw\\.js|workbox-|.*\\.[a-zA-Z0-9]+$).*)',
  ],
};

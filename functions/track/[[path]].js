export async function onRequest(context) {
  const url = new URL(context.request.url);
  if (url.pathname === '/track/track.js') {
    return context.next();
  }
  url.pathname = '/track/index.html';
  const res = await context.env.ASSETS.fetch(new Request(url, context.request));
  const headers = new Headers(res.headers);
  headers.set('X-Robots-Tag', 'noindex, nofollow');
  return new Response(res.body, { status: 200, headers });
}

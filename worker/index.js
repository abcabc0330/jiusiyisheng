// Reverse proxy: custom domain -> Cloudflare Pages deployment.
// Static assets are served by Pages; this Worker only maps the hostname.
const UPSTREAM = 'https://jiusiyisheng.pages.dev';

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    url.hostname = 'jiusiyisheng.pages.dev';
    url.protocol = 'https:';
    const init = {
      method: request.method,
      headers: request.headers,
      redirect: 'manual',
    };
    if (!['GET', 'HEAD'].includes(request.method)) init.body = request.body;
    const res = await fetch(url.toString(), init);
    const out = new Response(res.body, res);
    out.headers.set('host', 'jiusiyisheng.pages.dev');
    return out;
  }
};

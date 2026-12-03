/**
 * Preview-only Worker for the black-and-white redesign.
 * Serves the static export from /out and forces noindex.
 * Do not attach a custom domain. Do not deploy as the production "d2djob" Worker.
 */
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/robots.txt") {
      return new Response("User-agent: *\nDisallow: /\n", {
        headers: {
          "content-type": "text/plain; charset=utf-8",
          "x-robots-tag": "noindex, nofollow",
        },
      });
    }

    const response = await env.ASSETS.fetch(request);
    const headers = new Headers(response.headers);
    headers.set("X-Robots-Tag", "noindex, nofollow");

    const contentType = headers.get("content-type") || "";
    if (!contentType.includes("text/html")) {
      return new Response(response.body, { status: response.status, headers });
    }

    const html = await response.text();
    const tag = '<meta name="robots" content="noindex, nofollow">';
    const next = html.includes('name="robots"')
      ? html.replace(/<meta[^>]*name=["']robots["'][^>]*>/i, tag)
      : html.replace(/<head([^>]*)>/i, `<head$1>${tag}`);
    return new Response(next, { status: response.status, headers });
  },
};

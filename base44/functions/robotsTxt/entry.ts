Deno.serve(() => {
  const content = `User-agent: *
Allow: /

Disallow: /admin
Disallow: /api
Disallow: /dashboard
Disallow: /AdminPanel

Sitemap: https://dzikitarg.pl/sitemap.xml
`;

  return new Response(content, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=86400',
    },
  });
});
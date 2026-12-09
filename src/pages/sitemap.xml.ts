import type { APIRoute } from 'astro';

const routes = [
  { en: '/', es: '/es/', priority: '1.0' },
  { en: '/app', es: '/es/app', priority: '0.9' },
];

export const GET: APIRoute = ({ site }) => {
  const base = (site?.toString() || 'https://kimalux.app').replace(/\/$/, '');
  const lastmod = new Date().toISOString().split('T')[0];

  const urls = routes
    .flatMap(({ en, es, priority }) => {
      const enUrl = `${base}${en}`;
      const esUrl = `${base}${es}`;
      const alternates = `
    <xhtml:link rel="alternate" hreflang="en" href="${enUrl}" />
    <xhtml:link rel="alternate" hreflang="es" href="${esUrl}" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${enUrl}" />`;

      return [
        `  <url>
    <loc>${enUrl}</loc>
    <lastmod>${lastmod}</lastmod>
    <priority>${priority}</priority>${alternates}
  </url>`,
        `  <url>
    <loc>${esUrl}</loc>
    <lastmod>${lastmod}</lastmod>
    <priority>${priority}</priority>${alternates}
  </url>`,
      ];
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls}
</urlset>
`;

  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};

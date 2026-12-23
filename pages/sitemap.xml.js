// Dynamic sitemap.xml — built from Supabase on every request.
// Includes /, /magazine, /news, /air1commandcenter, and every published magazine slug.
// (Note: /blogs is the legacy file-based system — its sitemap entries should come
// from that system separately, not from here.)
// Cache for 6 hours at the edge.

import { createClient } from '@supabase/supabase-js';
import { CAT_CITIES } from '../lib/catCities';
import { MARKS, marksPath } from '../lib/catMarks';

const SITE = 'https://register.ipmcareer.com';

function urlNode({ loc, lastmod, changefreq = 'weekly', priority = '0.7' }) {
  return `<url>
    <loc>${loc}</loc>
    ${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`;
}

export async function getServerSideProps({ res }) {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
  const { data: blogs } = await supabase
    .from('blogs')
    .select('slug, updated_at, published_at')
    .eq('status', 'published')
    .order('published_at', { ascending: false })
    .limit(1000);

  // CAT test centres (service key, server only; table is not public)
  let catCentres = [];
  try {
    if (process.env.SUPABASE_SERVICE_KEY) {
      const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY, { auth: { persistSession: false } });
      const { data } = await admin.from('cat_centres').select('city_slug, slug, updated_at').limit(2000);
      catCentres = data || [];
    }
  } catch {}

  const today = new Date().toISOString();
  const urls = [
    urlNode({ loc: `${SITE}/`,                  lastmod: today, changefreq: 'daily',  priority: '1.0' }),
    urlNode({ loc: `${SITE}/magazine`,          lastmod: today, changefreq: 'daily',  priority: '0.9' }),
    urlNode({ loc: `${SITE}/news`,              lastmod: today, changefreq: 'hourly', priority: '0.9' }),
    urlNode({ loc: `${SITE}/air1commandcenter`, lastmod: today, changefreq: 'weekly', priority: '0.7' }),
    urlNode({ loc: `${SITE}/response`,             lastmod: today, changefreq: 'weekly', priority: '0.8' }),
    urlNode({ loc: `${SITE}/cat-score-calculator`, lastmod: today, changefreq: 'daily', priority: '0.9' }),
    urlNode({ loc: `${SITE}/cat-2026-result`, lastmod: today, changefreq: 'daily', priority: '1.0' }),
    urlNode({ loc: `${SITE}/mba-college-predictor`, lastmod: today, changefreq: 'daily', priority: '0.9' }),
    urlNode({ loc: `${SITE}/cat-2026-analysis`, lastmod: today, changefreq: 'hourly', priority: '0.9' }),
    urlNode({ loc: `${SITE}/xat-score-calculator`, lastmod: today, changefreq: 'daily', priority: '0.9' }),
    urlNode({ loc: `${SITE}/iimb-ug-mock-interview`, lastmod: today, changefreq: 'weekly', priority: '0.9' }),
    urlNode({ loc: `${SITE}/xat-response-sheet-2027`, lastmod: today, changefreq: 'daily', priority: '0.8' }),
    urlNode({ loc: `${SITE}/xat-answer-key-2027`, lastmod: today, changefreq: 'daily', priority: '0.8' }),
    urlNode({ loc: `${SITE}/cat-response-sheet-2026`, lastmod: today, changefreq: 'daily', priority: '0.9' }),
    urlNode({ loc: `${SITE}/cat-answer-key-2026`, lastmod: today, changefreq: 'daily', priority: '0.9' }),
    urlNode({ loc: `${SITE}/mba-application-forms`, lastmod: today, changefreq: 'daily', priority: '0.8' }),
    urlNode({ loc: `${SITE}/mba-colleges-by-cat-percentile`, lastmod: today, changefreq: 'weekly', priority: '0.8' }),
    urlNode({ loc: `${SITE}/mba-colleges-for-50-percentile-in-cat`, lastmod: today, changefreq: 'weekly', priority: '0.8' }),
    urlNode({ loc: `${SITE}/mba-colleges-for-60-percentile-in-cat`, lastmod: today, changefreq: 'weekly', priority: '0.8' }),
    urlNode({ loc: `${SITE}/mba-colleges-for-70-percentile-in-cat`, lastmod: today, changefreq: 'weekly', priority: '0.8' }),
    urlNode({ loc: `${SITE}/cat-exam-day-planner`, lastmod: today, changefreq: 'daily', priority: '0.9' }),
    urlNode({ loc: `${SITE}/cat-percentile-predictor`, lastmod: today, changefreq: 'weekly', priority: '0.9' }),
    urlNode({ loc: `${SITE}/cat-percentile`, lastmod: today, changefreq: 'weekly', priority: '0.8' }),
    ...MARKS.map((m) => urlNode({ loc: `${SITE}${marksPath(m)}`, lastmod: today, changefreq: 'weekly', priority: '0.7' })),
    urlNode({ loc: `${SITE}/iim-call-predictor`, lastmod: today, changefreq: 'weekly', priority: '0.9' }),
    urlNode({ loc: `${SITE}/cat-exam-centres`, lastmod: today, changefreq: 'daily', priority: '0.8' }),
    ...CAT_CITIES.map((c) => urlNode({ loc: `${SITE}/cat-exam-centres/${c.slug}`, lastmod: today, changefreq: 'daily', priority: '0.6' })),
    ...catCentres.map((c) => urlNode({ loc: `${SITE}/cat-exam-centres/${c.city_slug}/${c.slug}`, lastmod: c.updated_at || today, changefreq: 'daily', priority: '0.6' })),
    ...(blogs || []).map(b => urlNode({
      loc: `${SITE}/magazine/${b.slug}`,
      lastmod: (b.updated_at || b.published_at || today),
      changefreq: 'monthly',
      priority: '0.8',
    })),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>`;

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=21600, stale-while-revalidate=86400');
  res.write(xml);
  res.end();
  return { props: {} };
}

export default function Sitemap() { return null; }

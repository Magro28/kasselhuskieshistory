import { readFile, writeFile } from 'node:fs/promises';
import { setTimeout as rateLimit } from 'node:timers/promises';
const credits = JSON.parse(await readFile('public/images/credits.json', 'utf8'));
const files = {
  banner: 'Tarves retired number.jpg', richer: 'Richer and Dahlem.jpg', heinrich: 'Alexander Heinrich 2009.jpg',
  game: 'Bully at Mannheim versus Kassel.jpg', summer: 'Commerzbank-Arena - Ice Hockey Summer Game 2016.jpg',
  park: 'Aschrottpark, 1, Vorderer Westen, Kassel.jpg', shirt: 'Huskies home front.jpg', train: 'Huskies Happy Train.jpg', winter: 'Schlossteich-1901.jpg',
};
const u = new URL('https://commons.wikimedia.org/w/api.php');
u.search = new URLSearchParams({ action: 'query', format: 'json', prop: 'imageinfo', iiprop: 'url|extmetadata|size', titles: Object.values(files).map(f => 'File:' + f).join('|') });
const response = await fetch(u);
if (!response.ok) throw new Error(`Metadata ${response.status}`);
const metadata = await response.json();
const strip = s => (s || '').replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"');
for (const [id, file] of Object.entries(files)) {
  if (credits[id]) continue;
  const info = Object.values(metadata.query.pages).find(p => p.title === 'File:' + file)?.imageinfo?.[0];
  if (!info) { console.log('Missing metadata:', id); continue; }
  try {
    await rateLimit(1800); // Respect Wikimedia's image endpoint request budget.
    let r = await fetch(info.url);
    if (r.status === 429) {
      await rateLimit(Math.min(Number(r.headers.get('retry-after') || 8), 30) * 1000);
      r = await fetch(info.url);
    }
    if (!r.ok) throw new Error(String(r.status));
    await writeFile(`public/images/${id}.jpg`, Buffer.from(await r.arrayBuffer()));
    const m = info.extmetadata;
    credits[id] = { file, src: `/public/images/${id}.jpg`, url: info.descriptionurl, author: strip(m.Artist?.value), license: strip(m.LicenseShortName?.value), licenseUrl: m.LicenseUrl?.value || '', date: strip(m.DateTimeOriginal?.value), description: strip(m.ImageDescription?.value), width: info.width, height: info.height, changes: 'Grafische Inszenierung, Ausschnitt, teilweise monochrome Farbgebung.' };
    console.log(id, credits[id].license, credits[id].date);
  } catch (e) { console.error(id, e.message); }
}
await writeFile('public/images/credits.json', JSON.stringify(credits, null, 2));
const gfdl = await fetch('https://raw.githubusercontent.com/spdx/license-list-data/main/text/GFDL-1.2-only.txt').then(r => { if (!r.ok) throw new Error('License download failed'); return r.text(); });
await writeFile('public/images/GFDL-1.2.txt', gfdl);

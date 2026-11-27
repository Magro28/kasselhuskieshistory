import { mkdir, writeFile } from 'node:fs/promises';

await mkdir('public/images', { recursive: true });
await mkdir('public/fonts', { recursive: true });
const files = {
  city: '18-09-26-Kassel-RalfR-DJI 0369.jpg',
  arena: 'Eissporthalle kassel.jpg',
  aerial: '18-09-25-Kassel-RalfR-DJI 0295.jpg',
  fans: 'Huskies-Fans Demonstration.jpg',
  crowd: 'Kassel Huskies Heuboden.jpg',
  tarves: 'Shane Tarves cropped.jpg',
  banner: 'Tarves retired number.jpg',
  richer: 'Richer and Dahlem.jpg',
  heinrich: 'Alexander Heinrich 2009.jpg',
  game: 'Bully at Mannheim versus Kassel.jpg',
  summer: 'Commerzbank-Arena - Ice Hockey Summer Game 2016.jpg',
  park: 'Aschrottpark, 1, Vorderer Westen, Kassel.jpg',
  shirt: 'Huskies home front.jpg',
  train: 'Huskies Happy Train.jpg',
  winter: 'Schlossteich-1901.jpg',
};
const strip = s => (s || '').replace(/<[^>]*>/g, '').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&amp;/g, '&').replace(/&quot;/g, '"');
const credits = {};
for (const [id, file] of Object.entries(files)) {
  const u = new URL('https://commons.wikimedia.org/w/api.php');
  u.search = new URLSearchParams({ action: 'query', format: 'json', prop: 'imageinfo', iiprop: 'url|extmetadata|size', iiurlwidth: '1600', titles: `File:${file}` });
  try {
    const j = await fetch(u).then(r => r.json());
    const p = Object.values(j.query.pages)[0];
    const info = p.imageinfo?.[0];
    if (!info) throw new Error('Kein Bild');
    const m = info.extmetadata;
    const img = await fetch(info.thumburl || info.url);
    if (!img.ok) throw new Error(`Download: ${img.status}`);
    await writeFile(`public/images/${id}.jpg`, Buffer.from(await img.arrayBuffer()));
    credits[id] = { file, src: `/public/images/${id}.jpg`, url: info.descriptionurl, author: strip(m.Artist?.value), license: strip(m.LicenseShortName?.value), licenseUrl: m.LicenseUrl?.value || '', date: strip(m.DateTimeOriginal?.value), description: strip(m.ImageDescription?.value), width: info.thumbwidth || info.width, height: info.thumbheight || info.height, changes: 'Ausschnitt, teilweise monochrome Farbgebung; grafische Inszenierung.' };
    console.log(id, credits[id].author, credits[id].license);
  } catch (err) { console.error(id, err.message); }
}
await writeFile('public/images/credits.json', JSON.stringify(credits, null, 2));
for (const [id, family] of [['display', 'Barlow+Condensed:wght@600;700;800'], ['body', 'Manrope:wght@400;500;600;700']]) {
  const css = await fetch(`https://fonts.googleapis.com/css2?family=${family}&display=swap`, { headers: { 'User-Agent': 'Mozilla/5.0' } }).then(r => r.text());
  const urls = [...new Set([...css.matchAll(/url\(([^)]+)\)/g)].map(m => m[1]))];
  let local = css;
  for (let i = 0; i < urls.length; i++) {
    const r = await fetch(urls[i]);
    await writeFile(`public/fonts/${id}-${i}.woff2`, Buffer.from(await r.arrayBuffer()));
    local = local.replaceAll(urls[i], `/public/fonts/${id}-${i}.woff2`);
  }
  await writeFile(`public/fonts/${id}.css`, local);
}

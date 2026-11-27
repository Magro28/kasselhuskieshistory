import { scenes, chapters, people, sources, sceneForChapter } from './data.js';
import { Playback } from './playback.js';
import { Atmosphere } from './audio.js';

const $ = id => document.getElementById(id);
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const num = n => String(n).padStart(2, '0');
const siteFile = path => new URL(`../${String(path).replace(/^\/+/, '')}`, import.meta.url).href;
const overlay = $('overlay');
const atmosphere = new Atmosphere();
let credits = {}, logoCredits = {}, world, overlayType = '', toastTimer;
let reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
try { reduced = localStorage.getItem('huskies-reduced') === null ? reduced : localStorage.getItem('huskies-reduced') === 'true'; } catch { /* Private mode: settings still work in memory. */ }
document.body.classList.toggle('reduced', reduced);

const clock = new Playback(scenes.map(s => s.duration), renderScene);
const initial = new URLSearchParams(location.hash.slice(1)).get('szene');
if (initial && Number.isFinite(+initial)) clock.index = Math.max(0, Math.min(+initial - 1, scenes.length - 1));
clock.index = Math.trunc(clock.index);

function toast(message) { clearTimeout(toastTimer); $('toast').textContent = message; $('toast').classList.add('show'); toastTimer = setTimeout(() => $('toast').classList.remove('show'), 3000); }

const identityForScene = index => {
  if (index === 0 || index >= 17) return { file: 'current.png', name: 'EC KASSEL HUSKIES', era: 'SEIT 2010' };
  if (index <= 4) return { file: 'esg.png', name: 'ESG KASSEL', era: '1967 — 1987' };
  if (index <= 6) return { file: 'eck.png', name: 'EC KASSEL', era: '1987 — 1994' };
  if (index <= 11) return { file: 'huskies-classic.jpg', name: 'KASSEL HUSKIES', era: '1994 — 2005' };
  if (index === 12) return { file: 'huskies-2005.gif', name: 'KASSEL HUSKIES', era: '2005 — 2006' };
  return { file: 'huskies-2006.gif', name: 'KASSEL HUSKIES', era: '2006 — 2010' };
};

function renderScene(index) {
  const d = scenes[index], chapter = chapters[d.chapter];
  const identity = identityForScene(index);
  $('brand-logo').src = siteFile(`public/logos/${identity.file}`);
  $('brand-name').textContent = identity.name;
  $('brand-era').textContent = identity.era;
  document.body.dataset.theme = d.theme;
  document.body.dataset.currentScene = index;
  $('chapter-index').textContent = `${num(d.chapter)} / ${chapter.label.toUpperCase()}`;
  $('scene-year').textContent = d.year;
  $('scene-kicker').textContent = d.kicker || chapter.name.toUpperCase();
  $('title-main').textContent = d.title;
  $('title-accent').textContent = d.accent;
  $('scene-description').textContent = d.text;
  $('scene-facts').innerHTML = d.facts.map(([value, label]) => `<div class="fact"><strong>${esc(value)}</strong><span>${esc(label)}</span></div>`).join('');
  $('giant-year').textContent = index === 0 ? 'KASSEL' : /\d{4}/.test(d.year) ? d.year.match(/\d{4}/)[0] : 'ECK';
  $('rail-label').textContent = chapter.label.toUpperCase();
  $('rail-number').textContent = `${num(index + 1)} — ${num(scenes.length)}`;
  $('now-index').innerHTML = `${num(index + 1)}<span>/ ${scenes.length}</span>`;
  $('now-title').textContent = chapter.name;
  $('previous').disabled = index === 0;
  $('next').disabled = index === scenes.length - 1;
  $('start').querySelector('span').textContent = index === 0 ? 'Die Geschichte erleben' : index === scenes.length - 1 ? 'Noch einmal von vorn' : 'Die Reise geht weiter';
  document.querySelector('.click-cue span:last-child').textContent = index === scenes.length - 1 ? 'Klicken für den Anfang' : 'Klicken, um weiterzugehen';
  $('art-label').textContent = `${d.world === 'documents' ? 'ILLUSTRATION' : 'CHRONIK'} / ${num(index + 1)}`;
  $('world').setAttribute('aria-label', `Animierte Eishockeygrafik: ${d.title} ${d.accent} ${d.text}`);
  document.querySelectorAll('.timeline button').forEach((b, i) => {
    b.classList.toggle('active', i === d.chapter); b.classList.toggle('past', i < d.chapter);
    if (i === d.chapter) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
  });
  document.querySelectorAll('#rail-dots button').forEach((b, i) => b.classList.toggle('active', i === d.chapter));
  $('story').classList.remove('entering');
  void $('story').offsetWidth;
  $('story').classList.add('entering');
  $('scene-announcement').textContent = `Szene ${index + 1} von ${scenes.length}: ${d.year}. ${d.title} ${d.accent}`;
  history.replaceState({ index }, '', `#szene=${index + 1}`);
  world?.setScene(d, index);
  atmosphere.setScene(d.theme);
  updatePhotoCaption(); updatePlayback();
}

function updatePhotoCaption() {
  const d = scenes[clock.index], image = credits[d.image];
  $('photo-caption').innerHTML = image ? `<button data-credit="${esc(d.image)}">${esc(d.imageLabel || image.description.slice(0, 100))} <span aria-hidden="true">↗</span></button>` : '';
  const fallback = document.querySelector('.fallback-photo');
  if (fallback && image) { fallback.src = image.src; fallback.alt = d.imageLabel || image.description; }
}

function updatePlayback() {
  const running = clock.active;
  $('play-symbol').textContent = clock.playing ? 'Ⅱ' : '▶';
  $('play-label').textContent = clock.playing ? running ? 'PAUSE' : 'PAUSIERT' : 'AUTO';
  $('play').setAttribute('aria-label', clock.playing ? 'Autoplay pausieren' : 'Autoplay starten');
  $('play').setAttribute('aria-pressed', String(clock.playing));
  $('play-progress').style.width = `${clock.progress * 100}%`;
}

function openOverlay(type, title, eyebrow, content) {
  overlayType = type; $('overlay-eyebrow').textContent = eyebrow;
  $('overlay-content').innerHTML = `<h2 id="overlay-title">${title}</h2>${content}`;
  clock.suspend('dialog'); world?.setPaused(true); updatePlayback();
  if (!overlay.open) overlay.showModal();
  overlay.scrollTop = 0;
}
function closeOverlay() { overlay.close(); }
overlay.addEventListener('close', () => { clock.resume('dialog'); world?.setPaused(document.hidden); overlayType = ''; updatePlayback(); });
overlay.addEventListener('click', e => { if (e.target === overlay) { const r = overlay.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) closeOverlay(); } });
$('close-overlay').addEventListener('click', closeOverlay);

function openChapters() {
  openOverlay('chapters', 'JEDE EPOCHE.<br>EINE EIGENE GESCHICHTE.', 'DIE KAPITEL / 11 STATIONEN', `<p class="intro-text">Vom Natureis zum Profisport. Vom größten Erfolg zum tiefsten Einschnitt. Wähle deinen Einstieg — oder folge der Geschichte von Anfang an.</p><div class="chapter-grid">${chapters.map((c, i) => `<button class="chapter-card ${scenes[clock.index].chapter === i ? 'current' : ''}" data-scene="${sceneForChapter(i)}">${credits[c.image] ? `<img src="${credits[c.image].src}" alt="" loading="lazy">` : ''}<span class="card-index">${num(i)} / ${esc(c.label.toUpperCase())}</span><span><span class="card-title">${esc(c.name)}</span><span class="card-years">${esc(c.years)}</span></span><span class="card-arrow" aria-hidden="true">↗</span></button>`).join('')}</div>`);
}

function peopleCards(list) {
  return list.map(p => `<button class="person" data-person="${p.id}">${p.image && credits[p.image] ? `<img src="${credits[p.image].src}" alt="" loading="lazy">` : ''}<span class="person-number">${esc(p.number)}</span><span class="person-role">${esc(p.role)}</span><h3>${esc(p.name)}</h3><span class="person-years">${esc(p.years)}</span><p>${esc(p.text)}</p><span class="person-link">DIE GESCHICHTE DAHINTER ↗</span></button>`).join('');
}
function openPeople() {
  openOverlay('people', 'GESICHTER.<br>KEINE FUSSNOTEN.', 'DIE MENSCHEN / SPIELER & TRAINER', `<p class="intro-text">Legenden, Rückkehrer und Wegbereiter. Eine Auswahl prägender Persönlichkeiten — mit ihrem Platz in der Kasseler Geschichte.</p><label class="archive-search"><span aria-hidden="true">⌕</span><input id="person-search" type="search" placeholder="Name, Rolle oder Epoche suchen …" aria-label="Persönlichkeiten suchen" autocomplete="off"></label><div class="people-grid" id="people-grid">${peopleCards(people)}</div><p id="search-empty" class="intro-text" hidden>Keine passenden Personen gefunden. Versuche einen anderen Suchbegriff.</p>`);
  $('person-search').addEventListener('input', e => {
    const q = e.target.value.toLocaleLowerCase('de');
    const list = people.filter(p => `${p.name} ${p.role} ${p.text} ${p.years}`.toLocaleLowerCase('de').includes(q));
    $('people-grid').innerHTML = peopleCards(list); $('search-empty').hidden = list.length > 0;
  });
}
function openPerson(id) {
  const p = people.find(p => p.id === id); if (!p) return;
  const source = sources[p.source];
  openOverlay('person', esc(p.name.toUpperCase()), p.role, `<div class="detail-grid"><div class="detail-body"><div class="person-number">${esc(p.number)}</div><p class="section-heading">${esc(p.years)}</p><p>${esc(p.text)}</p><p>${scenes[p.scene].detail.map(esc).join('</p><p>')}</p><button class="primary-button" data-scene="${p.scene}">Zu dieser Epoche <span>↗</span></button><p class="section-heading">QUELLE ZUR PERSON</p><ul class="source-list"><li><a href="${source[1]}" target="_blank" rel="noopener noreferrer">${esc(source[0])}</a></li></ul></div><aside class="detail-aside">${p.image && credits[p.image] ? `<img class="detail-image" src="${credits[p.image].src}" alt="${esc(credits[p.image].description)}"><p class="credit-small">${creditText(p.image)}</p>` : `<div class="person-number" style="font-size:180px;opacity:.2">${esc(p.number)}</div><p class="credit-small">Typografisches Porträt. Es wird kein unbelegtes historisches Bild verwendet.</p>`}<button class="text-button" data-action="people">← Alle Persönlichkeiten</button></aside></div>`);
}

function sourceLinks(ids) { return `<ul class="source-list">${[...new Set(ids)].map(id => sources[id] ? `<li><a href="${sources[id][1]}" target="_blank" rel="noopener noreferrer">${esc(sources[id][0])}</a></li>` : '').join('')}</ul>`; }
function creditText(id) {
  const c = credits[id]; if (!c) return '';
  return `${esc(c.author)} · ${esc(c.license)}<br>${esc(c.date)}<br><a href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">Original und vollständiger Bildnachweis ↗</a>${c.licenseUrl ? ` · <a href="${esc(c.licenseUrl)}" target="_blank" rel="noopener noreferrer">Lizenz</a>` : ''}`;
}
function openDetail() {
  const d = scenes[clock.index];
  openOverlay('detail', `${esc(d.title)}<br>${esc(d.accent)}`, `${d.year} / HINTER DER GESCHICHTE`, `<div class="detail-grid"><div class="detail-body">${d.detail.map(p => `<p>${esc(p)}</p>`).join('')}<p class="section-heading">DIE QUELLEN DIESER SZENE</p>${sourceLinks(d.sources)}${d.people ? `<p class="section-heading">DIE MENSCHEN DIESER EPOCHE</p><div class="tags">${d.people.map(id => { const p = people.find(p => p.id === id); return p ? `<button data-person="${id}">${esc(p.name)} ↗</button>` : ''; }).join('')}</div>` : ''}</div><aside class="detail-aside">${d.image && credits[d.image] ? `<img class="detail-image" src="${credits[d.image].src}" alt="${esc(d.imageLabel)}"><p class="credit-small">${esc(d.imageLabel)}<br>${creditText(d.image)}</p>` : `<div class="person-number" style="font-size:100px">${esc(d.year)}</div><p class="credit-small">Die animierten Grafiken sind eigens gestaltete Erklärbilder. Sie sind keine historischen Originaldarstellungen.</p>`}<p class="section-heading">EINORDNUNG</p><p class="credit-small">Unabhängige Web-Dokumentation. Recherchestand: 26.11.2026. Archivfotos sind datiert; ein späteres Foto wird nicht als Aufnahme des erzählten Ereignisses ausgegeben.</p></aside></div>`);
}

function openSources(tab = 'facts') {
  const tabs = `<div class="tab-row"><button data-sources-tab="facts" class="${tab === 'facts' ? 'active' : ''}">Fakten & Recherche</button><button data-sources-tab="images" class="${tab === 'images' ? 'active' : ''}">Bilder & Lizenzen</button><button data-sources-tab="about" class="${tab === 'about' ? 'active' : ''}">Über die Chronik</button></div>`;
  let content;
  if (tab === 'images') {
    content = `<p class="intro-text">Echte Bilder aus Wikipedia und Wikimedia Commons. Die individuelle Lizenz gilt für das jeweilige Bild. Fotos werden als grafische Ebenen, teilweise beschnitten oder farblich inszeniert; es werden keine historischen Bildinhalte erfunden.</p><div class="credits-grid">${Object.entries(credits).map(([id, c]) => `<article class="credit-card"><img src="${c.src}" alt="${esc(c.description)}" loading="lazy"><div><h3>${esc(c.file)}</h3><p>${creditText(id)}</p><p>${esc(c.changes)}</p><a href="${c.src}" target="_blank" rel="noopener">Lokale Bilddatei ↗</a></div></article>`).join('')}</div><p class="section-heading">HISTORISCHE VEREINSKENNZEICHEN</p><div class="credits-grid">${Object.values(logoCredits).map(c => `<article class="credit-card"><img src="${siteFile(`public/logos/${c.file}`)}" alt="${esc(c.club)}" loading="lazy"><div><h3>${esc(c.club)} · ${esc(c.era)}</h3><p>${esc(c.note)}</p><a href="${esc(c.source)}" target="_blank" rel="noopener noreferrer">Quelle ↗</a></div></article>`).join('')}</div><p class="credits-note">Vereinslogos und Marken werden ausschließlich redaktionell zur zeitlichen Einordnung der Vereinsgeschichte gezeigt. GFDL-Bilder: <a href="${siteFile('public/images/GFDL-1.2.txt')}" target="_blank">Vollständiger Lizenztext der GNU Free Documentation License 1.2</a>.</p>`;
  } else if (tab === 'about') {
    content = `<div class="detail-body"><p>Eine Stadt, viele Brüche, eine außergewöhnliche Kontinuität. „KASSEL — UNKAPUTTBAR.“ ist eine unabhängige, nicht offizielle interaktive Chronik des Kasseler Eishockeys.</p><p>Die Präsentation verbindet recherchierte Geschichte, historische Fotografien und eigens gestaltete animierte Eishockeygrafiken. Eisflächen, Spielzüge, Trikots, Dokumente und Pokal sind erklärende Darstellungen, keine behaupteten originalgetreuen Rekonstruktionen.</p><p>HuskyWiki liefert die historische Spezialperspektive. Vereins- und Ligaveröffentlichungen, HNA, Hessenschau und weitere Berichte dienen zum Abgleich. Direkte Wiki-Abrufe waren während der Recherche teilweise gesperrt; öffentlich indexierte Inhalte wurden gegengeprüft. Unsichere Details werden nicht als präzise Tatsachen inszeniert.</p><p>Recherchestand: <strong>26. November 2026.</strong> Die laufende Saison bleibt ein datierter Zwischenstand. Die optionale Klangatmosphäre wird lokal synthetisiert und enthält keine fremden Tonaufnahmen.</p></div><p class="section-heading">DOKUMENTATION</p><ul class="source-list"><li><a href="${siteFile('recherche/RECHERCHE.md')}" target="_blank">Recherche-Dossier inklusive Widersprüchen und offenen Detailfragen</a></li><li><a href="${siteFile('recherche/INSZENIERUNG.md')}" target="_blank">Dramaturgie und Inszenierungskonzept</a></li></ul>`;
  } else {
    content = `<p class="intro-text">Geschichte braucht Belege. Ergebnisse und Rollen wurden mit historischen Archiven, offiziellen Meldungen und zeitgenössischer Berichterstattung abgeglichen. Jede Szene besitzt zusätzlich ihre eigenen Quellen.</p><p class="section-heading">ZUR AKTUELLEN SZENE</p>${sourceLinks(scenes[clock.index].sources)}<p class="section-heading">DAS RECHERCHEARCHIV</p>${sourceLinks(Object.keys(sources))}`;
  }
  openOverlay('sources', 'DAS FUNDAMENT<br>DER GESCHICHTE.', 'QUELLEN / BILDNACHWEISE / TRANSPARENZ', tabs + content);
}

function openCredit(id) {
  const c = credits[id]; if (!c) return;
  openOverlay('credit', 'EIN BILD.<br>SEINE GESCHICHTE.', 'WIKIMEDIA COMMONS / BILDNACHWEIS', `<img src="${c.src}" alt="${esc(c.description)}" style="width:100%;max-height:430px;object-fit:contain;background:var(--wash)"><p class="intro-text">${esc(c.description)}</p><p class="credit-small">${creditText(id)}</p><p class="intro-text">${esc(c.changes)}</p><button class="text-button" data-sources-tab="images">Alle Bilder & Lizenzen ↗</button>`);
}

function openSettings() {
  openOverlay('settings', 'DEIN TEMPO.<br>DEINE REISE.', 'EINSTELLUNGEN', `<div class="setting-row"><div><h3>Autoplay-Tempo</h3><p>Die Szenen haben eigene Lesezeiten. Der ganze Ablauf dauert bei normalem Tempo etwa ${Math.round(scenes.reduce((a, s) => a + s.duration, 0) / 60)} Minuten.</p></div><select id="speed-select" aria-label="Autoplay-Tempo"><option value="0.75">Ruhig · 0,75×</option><option value="1">Normal · 1×</option><option value="1.5">Zügig · 1,5×</option><option value="2">Schnell · 2×</option></select></div><div class="setting-row"><div><h3>Endlosschleife</h3><p>Am Ende wieder mit dem Auftakt beginnen. Ideal für eine Ausstellung.</p></div><button class="switch" id="loop-switch" role="switch" aria-label="Endlosschleife" aria-checked="${clock.loop}"></button></div><div class="setting-row"><div><h3>Reduzierte Bewegung</h3><p>Ruhige Grafiken, direkte Übergänge und keine animierten Laufwege.</p></div><button class="switch" id="motion-switch" role="switch" aria-label="Reduzierte Bewegung" aria-checked="${reduced}"></button></div><div class="setting-row"><div><h3>Klangatmosphäre</h3><p>Ein leiser, synthetischer Klangraum. Die Geschichte funktioniert vollständig ohne Ton.</p></div><button class="switch" id="audio-switch" role="switch" aria-label="Klangatmosphäre" aria-checked="${atmosphere.enabled}"></button></div><div class="key-guide"><span><kbd>←</kbd><kbd>→</kbd> Szenen</span><span><kbd>Leertaste</kbd> Autoplay</span><span><kbd>K</kbd> Kapitel</span><span><kbd>M</kbd> Klang</span><span><kbd>F</kbd> Vollbild</span><span><kbd>Esc</kbd> Schließen</span></div>`);
  $('speed-select').value = String(clock.speed);
  $('speed-select').addEventListener('change', e => { clock.speed = +e.target.value; });
  $('loop-switch').addEventListener('click', e => { clock.loop = !clock.loop; e.currentTarget.setAttribute('aria-checked', String(clock.loop)); });
  $('motion-switch').addEventListener('click', e => {
    reduced = !reduced; document.body.classList.toggle('reduced', reduced); world?.setReduced(reduced);
    e.currentTarget.setAttribute('aria-checked', String(reduced));
    try { localStorage.setItem('huskies-reduced', String(reduced)); } catch { /* Optional persistence. */ }
  });
  $('audio-switch').addEventListener('click', toggleSound);
}

async function toggleSound() {
  try {
    const enabled = await atmosphere.toggle(); atmosphere.setScene(scenes[clock.index].theme);
    $('sound').classList.toggle('active', enabled); $('sound').setAttribute('aria-pressed', String(enabled));
    $('sound').setAttribute('aria-label', enabled ? 'Atmosphäre ausschalten' : 'Atmosphäre einschalten');
    $('sound').innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9H3Z${enabled ? 'm13-1c3 2 3 6 0 8m3-11c5 4 5 10 0 14' : 'm13 0 5 6m0-6-5 6'}"/></svg>`;
    $('audio-switch')?.setAttribute('aria-checked', String(enabled));
    toast(enabled ? 'Klangatmosphäre eingeschaltet' : 'Klangatmosphäre ausgeschaltet');
  } catch { toast('Klang ist in diesem Browser nicht verfügbar.'); }
}

async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
    else toast('Vollbild wird von diesem Browser nicht unterstützt.');
  } catch { toast('Vollbild ist in dieser Vorschau nicht verfügbar.'); }
}
document.addEventListener('fullscreenchange', () => $('fullscreen').setAttribute('aria-label', document.fullscreenElement ? 'Vollbild verlassen' : 'Vollbild einschalten'));

$('timeline').innerHTML = chapters.map((c, i) => `<button data-chapter="${i}" title="${esc(c.name)}" aria-label="${esc(c.label)}: ${esc(c.years)}">${i === 0 ? 'DIE GESCHICHTE' : esc(c.years)}</button>`).join('');
$('rail-dots').innerHTML = chapters.map((c, i) => `<button data-chapter="${i}" title="${esc(c.name)}" aria-label="Kapitel ${i}: ${esc(c.label)}"></button>`).join('');
document.addEventListener('click', e => {
  const b = e.target.closest('[data-scene],[data-chapter],[data-person],[data-sources-tab],[data-credit],[data-action]');
  if (!b) return;
  if (b.dataset.scene !== undefined || b.dataset.chapter !== undefined) {
    if (overlay.open) closeOverlay();
    clock.go(b.dataset.scene !== undefined ? +b.dataset.scene : sceneForChapter(+b.dataset.chapter));
  } else if (b.dataset.person) openPerson(b.dataset.person);
  else if (b.dataset.sourcesTab) openSources(b.dataset.sourcesTab);
  else if (b.dataset.credit) openCredit(b.dataset.credit);
  else if (b.dataset.action === 'people') openPeople();
});
$('previous').addEventListener('click', () => clock.previous());
$('next').addEventListener('click', () => clock.next());
$('home').addEventListener('click', () => { clock.playing = false; clock.go(0); clock.elapsed = 0; updatePlayback(); });
$('start').addEventListener('click', () => { if (clock.index === scenes.length - 1) clock.go(0); else clock.next(); });
$('play').addEventListener('click', () => { clock.toggle(); updatePlayback(); });
$('open-chapters').addEventListener('click', openChapters);
$('open-people').addEventListener('click', openPeople);
$('detail').addEventListener('click', openDetail);
$('open-sources').addEventListener('click', () => openSources());
$('settings').addEventListener('click', openSettings);
$('sound').addEventListener('click', toggleSound);
$('fullscreen').addEventListener('click', toggleFullscreen);
$('art-interaction').addEventListener('click', () => { world?.resetView(); toast('Grafikbewegung zurückgesetzt'); });

// The presentation itself is the primary control: a short click advances,
// while pointer movement creates only a subtle graphic parallax.
let scenePointer;
$('presentation').addEventListener('pointerdown', e => {
  if (overlay.open || e.button !== 0 || e.target.closest('button,a,input,select,textarea')) return;
  scenePointer = { id: e.pointerId, x: e.clientX, y: e.clientY, time: performance.now() };
});
$('presentation').addEventListener('pointerup', e => {
  if (!scenePointer || scenePointer.id !== e.pointerId || overlay.open) return;
  const distance = Math.hypot(e.clientX - scenePointer.x, e.clientY - scenePointer.y);
  const duration = performance.now() - scenePointer.time;
  scenePointer = null;
  if (distance > 9 || duration > 650 || e.target.closest('button,a,input,select,textarea')) return;
  clock.playing = false;
  if (clock.index === scenes.length - 1) clock.go(0); else clock.next();
  updatePlayback();
});
$('presentation').addEventListener('pointercancel', () => { scenePointer = null; });
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
  if (overlay.open) return;
  if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); clock.next(); }
  else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); clock.previous(); }
  else if (e.code === 'Space' && e.target.tagName !== 'BUTTON') { e.preventDefault(); clock.toggle(); updatePlayback(); }
  else if (e.key.toLowerCase() === 'k') openChapters();
  else if (e.key.toLowerCase() === 'm') toggleSound();
  else if (e.key.toLowerCase() === 'f') toggleFullscreen();
  else if (e.key === 'Home') { e.preventDefault(); clock.go(0); }
  else if (e.key === 'End') { e.preventDefault(); clock.go(scenes.length - 1); }
});
window.addEventListener('hashchange', () => { const n = +new URLSearchParams(location.hash.slice(1)).get('szene'); if (n > 0) clock.go(n - 1); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) clock.suspend('hidden'); else clock.resume('hidden');
  world?.setPaused(document.hidden || overlay.open); atmosphere.muteTemporarily(document.hidden); updatePlayback();
});

let touchStart;
$('presentation').addEventListener('touchstart', e => {
  if (e.target.closest('#world,button')) return;
  touchStart = { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY };
}, { passive: true });
$('presentation').addEventListener('touchend', e => {
  if (!touchStart) return;
  const dx = e.changedTouches[0].clientX - touchStart.x, dy = e.changedTouches[0].clientY - touchStart.y;
  if (Math.abs(dx) > 70 && Math.abs(dy) < 50) dx < 0 ? clock.next() : clock.previous();
  touchStart = null;
}, { passive: true });

renderScene(clock.index);
let last = performance.now();
function animate(t) { const dt = Math.min((t - last) / 1000, .25); last = t; clock.tick(dt); updatePlayback(); requestAnimationFrame(animate); }
requestAnimationFrame(animate);

try {
  const result = await Promise.all([fetch(siteFile('public/images/credits.json')).then(r => r.json()), fetch(siteFile('public/logos/credits.json')).then(r => r.json()), document.fonts.ready, import('./visuals.js')]);
  credits = Object.fromEntries(Object.entries(result[0]).map(([id, credit]) => [id, { ...credit, src: siteFile(credit.src) }]));
  logoCredits = result[1];
  world = new result[3].StoryWorld($('world'), credits, { reduced, onInteract: () => { clock.playing = false; updatePlayback(); } });
  world.setScene(scenes[clock.index], clock.index); world.setPaused(overlay.open || document.hidden);
  updatePhotoCaption();
  document.body.dataset.ready = 'true';
} catch (error) {
  console.warn('Animierte Grafik nicht verfügbar:', error);
  $('world').querySelector('.world-fallback').hidden = false;
  if (credits.city) { const image = document.createElement('img'); image.className = 'fallback-photo'; image.src = credits.city.src; image.alt = 'Kassel'; $('world').prepend(image); }
  updatePhotoCaption(); document.body.dataset.ready = 'fallback';
}

const svg = content => `<svg class="hockey-svg" viewBox="0 0 800 560" aria-hidden="true">${content}</svg>`;

const rinkBase = (content = '', className = '') => svg(`
  <defs>
    <linearGradient id="ice" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff" stop-opacity=".78"/><stop offset="1" stop-color="#b9dce6" stop-opacity=".35"/></linearGradient>
    <filter id="soft"><feGaussianBlur stdDeviation="12"/></filter>
  </defs>
  <g class="rink ${className}">
    <rect class="rink-shadow" x="86" y="104" width="628" height="356" rx="104"/>
    <rect class="ice" x="72" y="88" width="628" height="356" rx="104"/>
    <path class="board" d="M176 88H596a104 104 0 0 1 104 104v148a104 104 0 0 1-104 104H176A104 104 0 0 1 72 340V192A104 104 0 0 1 176 88Z"/>
    <path class="red-line" d="M386 90v352"/><path class="blue-line" d="M246 100v332M526 100v332"/>
    <circle class="faceoff red" cx="386" cy="266" r="53"/>
    <circle class="faceoff" cx="246" cy="188" r="35"/><circle class="faceoff" cx="246" cy="344" r="35"/>
    <circle class="faceoff" cx="526" cy="188" r="35"/><circle class="faceoff" cx="526" cy="344" r="35"/>
    <path class="goal" d="M91 217h36v98H91M681 217h-36v98h36"/>
    ${content}
  </g>`);

const path = (d, className = 'blue', delay = 0) => `<path class="play-path ${className}" style="--delay:${delay}s" d="${d}"/>`;
const arrow = (x, y, rot = 0, className = 'blue') => `<path class="play-arrow ${className}" transform="translate(${x} ${y}) rotate(${rot})" d="M-12-8 10 0-12 8Z"/>`;
const puck = (x, y, className = '', delay = 0) => `<g class="puck-token ${className}" style="--delay:${delay}s" transform="translate(${x} ${y})"><circle r="15"/><ellipse cy="-3" rx="12" ry="5"/></g>`;
const player = (x, y, n, className = '') => `<g class="player-token ${className}" transform="translate(${x} ${y})"><circle r="22"/><text y="6">${n}</text></g>`;
const label = (x, y, text, className = '') => `<text class="diagram-label ${className}" x="${x}" y="${y}">${text}</text>`;

export class StoryWorld {
  constructor(container, credits, options = {}) {
    this.container = container;
    this.credits = credits;
    this.reduced = !!options.reduced;
    this.container.classList.toggle('visual-reduced', this.reduced);
    this.paused = false;
    this.onInteract = options.onInteract || (() => {});
    this.bindPointer();
  }

  bindPointer() {
    this.container.addEventListener('pointermove', e => {
      if (this.reduced) return;
      const r = this.container.getBoundingClientRect();
      this.container.style.setProperty('--mx', `${((e.clientX - r.left) / r.width - .5) * 18}px`);
      this.container.style.setProperty('--my', `${((e.clientY - r.top) / r.height - .5) * 12}px`);
    });
    this.container.addEventListener('pointerdown', this.onInteract);
    this.container.addEventListener('pointerleave', () => this.resetView());
  }

  resetView() { this.container.style.setProperty('--mx', '0px'); this.container.style.setProperty('--my', '0px'); }
  setReduced(value) { this.reduced = value; this.container.classList.toggle('visual-reduced', value); this.resetView(); }
  setPaused(value) { this.paused = value; this.container.classList.toggle('visual-paused', value); }

  image(id, className = '', caption = '') {
    const item = this.credits[id];
    if (!item) return '';
    return `<figure class="memory-card ${className}"><img src="${item.src}" alt=""><figcaption>${caption}</figcaption></figure>`;
  }

  setScene(data, index) {
    const old = this.container.querySelector('.visual-scene.is-current');
    if (old) { old.classList.remove('is-current'); old.classList.add('is-leaving'); old.addEventListener('animationend', () => old.remove(), { once: true }); }
    const scene = document.createElement('div');
    scene.className = `visual-scene visual-${data.world}`;
    scene.innerHTML = `<div class="visual-aura"></div><div class="visual-index">${String(index + 1).padStart(2, '0')}</div>${this.build(data, index)}`;
    this.container.append(scene);
    requestAnimationFrame(() => scene.classList.add('is-current'));
    if (this.reduced) old?.remove();
  }

  build(data, index) {
    const method = this[data.world];
    return method ? method.call(this, data, index) : this.archive(data, index);
  }

  intro() {
    return `<div class="visual-frame rink-collage">${rinkBase(`${path('M126 362C235 278 284 332 367 236S542 176 658 225','blue',.2)}${puck(650,225,'',.65)}`)}</div>
      ${this.image('city','card-a','KASSEL')}${this.image('fans','card-b','DAS RUDEL')}${this.image('tarves','card-c','DIE GESCHICHTE')}
      <div class="graphic-word">UNKAPUTTBAR</div>`;
  }

  city(data, index) {
    const indoor = index === 2;
    const content = indoor
      ? `${path('M125 352C214 298 255 173 376 255S548 316 651 232','blue',.1)}${arrow(650,232,-18)}${puck(636,236,'',.7)}${player(230,204,'77')}${player(386,318,'E')}${label(505,150,'AUS EIS WIRD EIN ZUHAUSE')}`
      : `${path('M118 354C187 287 268 354 326 268S494 197 650 248','blue',.1)}${arrow(650,248,-8)}${puck(638,250,'',.7)}${label(113,410,'FROST')}${label(576,205,'SPIEL')}`;
    return `<div class="visual-frame tactical-main">${rinkBase(content, indoor ? 'indoor-rink' : 'outdoor-rink')}</div>
      ${this.image(data.image,'history-window',indoor ? 'EISSPORTHALLE · 1977' : 'ERINNERUNG AN DAS EIS')}
      <div class="ice-scratches"></div>`;
  }

  pucks() {
    const dots = Array.from({ length: 102 }, (_, i) => {
      const t = i / 101, a = t * Math.PI * 8.5, r = 28 + t * 205;
      const x = 400 + Math.cos(a) * r, y = 280 + Math.sin(a) * r * .64;
      return `<circle class="goal-dot" style="--i:${i}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${i % 10 === 0 ? 7 : 4}"/>`;
    }).join('');
    return `<div class="visual-frame puck-spiral">${svg(`<g class="goal-cloud">${dots}</g><text class="hero-number" x="400" y="315">102</text><text class="diagram-label center" x="400" y="350">TORE · 36 SPIELE</text>`)}</div>${this.image('tarves','history-window portrait','SHANE TARVES · #3')}`;
  }

  league(data, index) {
    if (index === 3) return `<div class="visual-frame tactical-main">${rinkBase(`
      ${path('M120 360C205 310 256 342 328 286S430 255 492 282','blocked',.05)}${puck(490,282,'stopped',.55)}
      <g class="gate closed"><circle cx="533" cy="282" r="42"/><path d="m502 251 62 62"/></g>${label(487,348,'FINANZEN · STOP','danger')}
      ${path('M120 170C212 120 270 212 350 158S510 128 650 228','blue',.28)}${arrow(650,228,18)}${puck(638,226,'success',1)}
      <g class="gate open"><circle cx="340" cy="160" r="34"/><circle cx="441" cy="158" r="34"/></g>
      ${label(288,110,'SPORT')}${label(407,110,'FINANZEN')}${label(535,188,'1983 · 2. LIGA','strong')}
      <g class="stick-symbol" transform="translate(118 177) rotate(-22)"><path d="M0 0v112h48"/></g>`,'key-play')}</div><div class="score-chip chip-a"><b>1982</b><span>Weg blockiert</span></div><div class="score-chip chip-b"><b>1983</b><span>Tor geöffnet</span></div>`;
    if (index === 12) return `<div class="visual-frame tactical-main">${rinkBase(`${path('M126 354C252 276 344 350 492 274','blocked',.1)}${puck(490,274,'stopped',.7)}${path('M492 192C376 116 250 188 126 124','blue',.35)}${puck(132,126,'success',.95)}${label(425,330,'2005 · GERETTET','danger')}${label(126,92,'2006 · ABSTIEG')}`)}</div>`;
    if (index === 24) return `<div class="visual-frame tactical-main">${rinkBase(`${path('M122 354C234 276 315 339 430 257','blue',.1)}${puck(430,257,'stopped',.65)}<g class="gate closed"><circle cx="493" cy="257" r="48"/><path d="m457 221 72 72"/></g>${label(448,332,'BEWERBUNG FEHLT','danger')}`)}</div>`;
    return `<div class="visual-frame tactical-main">${rinkBase(`${path('M116 363C215 268 287 345 371 248S535 184 658 228','blue',.1)}${arrow(658,228,5)}${puck(646,228,'success',.75)}${label(125,410,'ECK')}${label(603,191,'DEL','strong')}`)}</div>`;
  }

  archive(data) {
    const photo = data.image && this.credits[data.image] ? data.image : 'arena';
    return `<div class="archive-stack"><div class="archive-sheet sheet-3"></div><div class="archive-sheet sheet-2"></div>${this.image(photo,'archive-photo',data.year)}<div class="archive-stamp">ARCHIV<br>KASSEL</div></div>
      <div class="visual-frame archive-rink">${rinkBase(`${path('M126 348C238 267 315 336 410 251S559 192 652 226','blue',.3)}${puck(642,228,'',.85)}`)}</div>`;
  }

  fracture(data, index) {
    const shards = Array.from({ length: 14 }, (_, i) => `<path class="shard" style="--i:${i}" d="M400 278  ${330 + Math.cos(i * .9) * (80 + i * 4)} ${230 + Math.sin(i * .7) * (70 + i * 3)} ${360 + Math.cos(i * .45) * 80} ${280 + Math.sin(i) * 95}Z"/>`).join('');
    return `<div class="visual-frame fracture-art">${svg(`<circle class="broken-puck" cx="400" cy="278" r="156"/>${shards}<path class="crack" d="M278 162 352 244 329 284 401 307 379 380 462 431"/><text class="hero-number fracture-year" x="400" y="310">${index === 16 ? 'AUS' : data.year.split('–')[0]}</text>`)}</div>${data.image ? this.image(data.image,'history-window','ARCHIV') : ''}`;
  }

  bracket(data, index) {
    const final97 = index === 8;
    return `<div class="visual-frame bracket-art">${rinkBase(`
      ${path('M130 350C220 350 230 175 335 175S442 278 520 278','blue',.05)}${path('M520 278C582 278 614 237 660 237',final97?'blocked':'blue',.55)}
      ${puck(130,350,'',.1)}${puck(335,175,'',.45)}${puck(520,278,'',.8)}
      ${label(105,401,final97?'ROSENHEIM · 3:0':'DRESDEN · 2:4')}${label(278,139,final97?'BERLIN · 3:1':'KREFELD · 0:4')}${label(565,205,final97?'FINALE':'OFFEN','strong')}`)}</div>`;
  }

  tactics() {
    return `<div class="visual-frame tactical-main">${rinkBase(`
      ${player(152,270,'1')}${player(255,175,'5')}${player(263,347,'6')}${player(383,214,'9')}${player(401,336,'11')}${player(527,265,'19','accent')}
      ${path('M152 270C226 255 285 210 383 214','thin',.05)}${path('M263 347C325 317 361 296 401 336','thin',.18)}${path('M383 214C445 196 484 221 527 265','blue',.35)}${arrow(527,265,32)}${puck(515,257,'success',.85)}
      ${label(118,420,'KOMPAKT')}${label(332,420,'DISZIPLIN')}${label(535,420,'ENTWICKLUNG')}`,'system-play')}</div>`;
  }

  shot() {
    return `<div class="visual-frame shot-art">${rinkBase(`${path('M116 365C231 292 303 328 405 246S550 169 663 245','shot',.05)}${arrow(663,245,18,'shot')}${puck(646,242,'success',.75)}<g class="stick-symbol big" transform="translate(130 320) rotate(-35)"><path d="M0 0v144h62"/></g>${label(511,152,'OVERTIME')}${label(561,193,'3 : 2','strong')}`)}</div>`;
  }

  documents(data, index) {
    const titles = index === 25 ? ['TRAINERTEAM','INTERIM','FINALSERIE'] : ['INSOLVENZ','LIZENZ','GERICHT'];
    return `<div class="document-stage">${titles.map((t,i)=>`<div class="case-file file-${i+1}"><span>AKTE ${String(i+1).padStart(2,'0')}</span><b>${t}</b><i></i><i></i><i></i><em>${index === 25 ? '2024' : '2010'}</em></div>`).join('')}<div class="puck-seal">ECK</div></div>`;
  }

  scarf(data, index) {
    const crowd = Array.from({ length: 90 }, (_, i) => `<i style="--x:${(i * 37) % 100}%;--y:${(i * 61) % 74}%;--d:${(i % 12) * .05}s"></i>`).join('');
    return `<div class="crowd-field">${crowd}</div><div class="fan-scarf"><span>FÜR IMMER</span><b>KASSEL</b><span>${index === 17 ? '≈ 4.400 · LIGA 5' : 'DAS RUDEL BLEIBT'}</span></div>`;
  }

  jersey(data, index) {
    const number = index === 18 ? '9' : '22', name = index === 18 ? 'KLINGE' : 'MÜLLER';
    return `<div class="jersey-graphic"><svg viewBox="0 0 520 520" aria-hidden="true"><path class="jersey-body" d="M165 72 72 125l56 103 44-24-16 248h208l-16-248 44 24 56-103-93-53-45 46H210Z"/><path class="jersey-stripe" d="M162 371h196l3 43H159Z"/><text class="jersey-name" x="260" y="205">${name}</text><text class="jersey-number" x="260" y="350">${number}</text></svg></div><div class="puck-orbit"><i></i><i></i><i></i></div>`;
  }

  bridge() {
    return `<div class="visual-frame bridge-art">${rinkBase(`${path('M118 366C187 347 205 285 272 277S349 201 422 205 516 145 657 171','blue',.05)}${puck(130,361,'',.1)}${puck(276,274,'',.35)}${puck(425,203,'',.6)}${puck(645,172,'success',.85)}${label(104,416,'2010')}${label(245,326,'2011')}${label(397,255,'2013')}${label(601,132,'DEL2','strong')}`)}</div>`;
  }

  trophy() {
    return `<div class="trophy-graphic">${svg(`<path class="cup" d="M274 110h252l-26 132c-13 65-58 111-100 111s-87-46-100-111Z"/><path class="cup" d="M290 138H209c0 93 42 135 115 128M510 138h81c0 93-42 135-115 128M400 351v79M316 454h168"/><text class="hero-number cup-score" x="400" y="250">4:0</text><text class="diagram-label center" x="400" y="496">DEL2-MEISTER · 2016</text>`)}</div><div class="confetti">${Array.from({length:36},(_,i)=>`<i style="--i:${i};--x:${(i*37)%100}%;--y:${(i*61)%90}%"></i>`).join('')}</div>`;
  }

  summer() {
    const crowd = Array.from({ length: 110 }, (_, i) => `<circle class="stadium-dot" style="--i:${i}" cx="${100 + (i * 47) % 600}" cy="${80 + (i * 67) % 390}" r="3"/>`).join('');
    return `<div class="visual-frame stadium-art">${svg(`<ellipse class="stadium-ring" cx="400" cy="280" rx="330" ry="222"/><ellipse class="stadium-ring inner" cx="400" cy="280" rx="285" ry="180"/>${crowd}<g transform="translate(89 105) scale(.78)">${rinkBase(`${path('M126 350C236 265 315 338 423 246S548 187 655 231','blue',.2)}${puck(645,231,'success',.8)}`).replace(/^<svg[^>]*>|<\/svg>$/g,'')}</g><text class="hero-number stadium-number" x="400" y="286">30.000</text><text class="diagram-label center" x="400" y="325">MENSCHEN · 5:4</text>`)}</div>`;
  }

  series() {
    const scores = [['2:1','win'],['4:1','win'],['2:3','loss'],['4:5','loss'],['2:5','loss']];
    return `<div class="visual-frame series-art">${rinkBase(`${scores.map(([s,c],i)=>`<g class="series-puck ${c}" style="--i:${i}" transform="translate(${170+i*108} ${i<2?190:330})"><circle r="39"/><text y="8">${s}</text></g>`).join('')}${path('M170 190H278L386 330H602','series-line',.1)}${label(168,130,'2 : 0 FÜHRUNG','strong')}${label(494,405,'2 : 3 ENDE','danger')}`)}</div>`;
  }
}

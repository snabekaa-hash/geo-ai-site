// GeoAI: games, live demos, leaderboard, settings. Uses window.AI from ai-client.js.
{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shuf = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const rnd = (a, b) => a + Math.random() * (b - a);
const store = {
  get(k, d) { try { const v = localStorage.getItem('geoai-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('geoai-' + k, JSON.stringify(v)); } catch (e) {} }
};
const AI = window.AI || { mode: 'none' };
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- sound ---------- */
let actx = null, muted = store.get('muted', false);
const tone = (f, d = .12, type = 'sine', vol = .15, delay = 0) => {
  if (muted) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const t = actx.currentTime + delay, o = actx.createOscillator(), g = actx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
    o.connect(g).connect(actx.destination); o.start(t); o.stop(t + d + .02);
  } catch (e) {}
};
const sfx = {
  ok() { tone(660, .1, 'triangle'); tone(990, .16, 'triangle', .15, .08); },
  no() { tone(180, .28, 'sawtooth', .07); },
  tick() { tone(1300, .03, 'square', .025); },
  flip() { tone(520, .05, 'triangle', .06); },
  combo() { tone(1046, .08, 'square', .05); tone(1318, .1, 'square', .05, .06); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, .2, 'triangle', .15, i * .12)); },
  lose() { [392, 330, 262].forEach((f, i) => tone(f, .28, 'sine', .12, i * .16)); },
  click() { tone(820, .04, 'sine', .05); }
};
const sndBtn = $('#snd');
const showSnd = () => { sndBtn.textContent = muted ? 'Дыбыс өшік' : 'Дыбыс қосулы'; sndBtn.setAttribute('aria-pressed', String(!muted)); };
sndBtn.onclick = () => { muted = !muted; store.set('muted', muted); showSnd(); sfx.click(); }; showSnd();

/* ---------- XP ---------- */
let xp = +store.get('xp', 0) || 0;
const showXP = () => { $('#xp').textContent = `${xp} XP · ${1 + Math.floor(xp / 100)} деңгей`; };
const addXP = n => { xp += n; store.set('xp', xp); showXP(); }; showXP();

/* ---------- data ---------- */
let D = {
quiz: [
["ГАЖ қысқартуы нені білдіреді?", ["Геоақпараттық жүйе", "Географиялық атлас жинағы", "Ғаламдық ауа жүйесі", "Жер асты жылу жүйесі"]],
["Жерді ғарыштан суретке түсіретін құрылғы қалай аталады?", ["Жасанды серік (спутник)", "Барометр", "Теодолит", "Флюгер"]],
["Машиналық оқыту дегеніміз не?", ["Компьютердің деректерден өздігінен үйренуі", "Компьютерді жөндеу", "Карта сызу құралы", "Ауа райы станциясы"]],
["GPS жүйесі не үшін қажет?", ["Нысанның орнын анықтау үшін", "Жер сілкінісін тоқтату үшін", "Топырақты суару үшін", "Таулардың биіктігін өзгерту үшін"]],
["Қашықтықтан зондтау дегеніміз не?", ["Нысандарды ғарыштан немесе әуеден зерттеу", "Жер астын бұрғылау", "Өзен суын сүзу", "Кітаптан мәлімет іздеу"]],
["ЖИ ауа райын болжағанда нені талдайды?", ["Атмосфера деректерінің үлкен көлемін", "Тек күнтізбені", "Оқулықтағы суреттерді", "Кездейсоқ сандарды"]],
["Арал теңізінің тартылуын қалай бақылауға болады?", ["Әр жылдардағы спутник суреттерін салыстыру арқылы", "Тек ауызша әңгіме арқылы", "Глобусты айналдыру арқылы", "Компас арқылы"]],
["Географияда дрон не үшін қолданылады?", ["Жерді жоғарыдан түсіріп, нақты карта жасау үшін", "Тек ойын үшін", "Хат тасу үшін ғана", "Күн энергиясын жинау үшін"]],
["Big Data (үлкен деректер) дегеніміз не?", ["Өте үлкен көлемдегі ақпарат", "Үлкен өлшемді карта", "Ауыр компьютер", "Үлкен кітапхана"]],
["«Ақылды қала» жобасында ЖИ нені басқарады?", ["Көлік ағыны мен энергия тұтынуды", "Тау жоталарын", "Мұхит ағыстарын", "Жер қыртысын"]]],
clue: [
["Спутник", ["Ол ғарышта ұшады", "Жерді айналып жүреді", "Суреттер мен сигнал жібереді", "GPS пен ауа райы болжамы оған тәуелді"]],
["ГАЖ", ["Бұл компьютерлік жүйе", "Карталармен жұмыс істейді", "Кеңістіктік деректерді қабат-қабат сақтайды", "Қысқартылған атауы үш әріптен тұрады"]],
["Арал теңізі", ["Қазақстан мен Өзбекстан шекарасында орналасқан", "Бұрын әлемдегі ірі көлдердің бірі болған", "Суы күрт азайып, экологиялық апатқа ұшырады", "Солтүстік бөлігін Көкарал бөгеті сақтап қалды"]],
["Нейрожелі", ["Жасанды интеллекттің бір түрі", "Адам миының жұмысына ұқсас құрылған", "Мысалдардан үйренеді", "Суреттегі нысандарды тани алады"]],
["Дрон", ["Ұшқышы жоқ", "Қашықтан басқарылады", "Камерасы бар", "Жерді жоғарыдан түсіріп, карта жасауға көмектеседі"]]],
sort: [["ЖИ технологиялары", ["Нейрожелі", "Чат-бот", "Машиналық оқыту", "Компьютерлік көру"]], ["Қазақстанның табиғи нысандары", ["Каспий теңізі", "Іле Алатауы", "Ертіс өзені", "Балқаш көлі"]], ["Табиғи құбылыстар", ["Жер сілкінісі", "Су тасқыны", "Құрғақшылық", "Дауыл"]]],
mem: [["ГАЖ", "Геоақпараттық жүйе"], ["GPS", "Орынды анықтау жүйесі"], ["Спутник", "Ғарыштан түсірілім"], ["Дрон", "Ұшқышсыз ұшу аппараты"], ["Нейрожелі", "Миға ұқсас ЖИ моделі"], ["Big Data", "Үлкен көлемді деректер"], ["Климат", "Көпжылдық ауа райы режимі"], ["Карта", "Жердің кішірейтілген бейнесі"]]
};
let topicName = 'География және жасанды интеллект';

/* ---------- modal ---------- */
const dlg = $('#dlg'), db = $('#db');
let timers = [], rafId = 0;
const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
const every = (fn, ms) => { const t = setInterval(fn, ms); timers.push(t); return t; };
const stopAll = () => { timers.forEach(t => { clearTimeout(t); clearInterval(t); }); timers = []; cancelAnimationFrame(rafId); rafId = 0; };
const loop = fn => { const step = t => { if (fn(t) !== false) rafId = requestAnimationFrame(step); }; rafId = requestAnimationFrame(step); };
$('#dx').onclick = () => dlg.close();
dlg.addEventListener('close', stopAll);
const open = t => { stopAll(); $('#dt').textContent = t; db.innerHTML = ''; if (!dlg.open) dlg.showModal(); };

/* ---------- effects ---------- */
const popText = (txt, cls = 'good', x, y) => {
  const s = document.createElement('span'); s.className = 'popt ' + cls; s.textContent = txt;
  s.style.left = (x ?? db.clientWidth / 2) + 'px'; s.style.top = (y ?? 90) + 'px';
  db.appendChild(s); later(() => s.remove(), 1000);
};
const bump = el => { if (!el) return; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); };
const shake = el => { if (!el) return; el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); };
function confetti() {
  if (reduced) return;
  const c = document.createElement('canvas'); c.className = 'fx'; db.appendChild(c);
  const W = c.width = db.clientWidth, H = c.height = Math.max(db.clientHeight, 320), g = c.getContext('2d');
  const cols = ['#e8484f', '#f4c56a', '#14a3a8', '#2fa36b', '#ffffff'];
  const P = Array.from({ length: 120 }, () => ({ x: W / 2 + rnd(-40, 40), y: H * .35, vx: rnd(-6, 6), vy: rnd(-11, -3), s: rnd(4, 9), r: rnd(0, 6), c: cols[Math.random() * 5 | 0] }));
  let f = 0;
  const step = () => {
    g.clearRect(0, 0, W, H);
    P.forEach(p => { p.vy += .3; p.x += p.vx; p.y += p.vy; p.r += .2; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); g.restore(); });
    if (++f < 110) requestAnimationFrame(step); else c.remove();
  };
  step();
}
const hearts = n => `<span class="hearts" aria-label="${n} өмір">${[0, 1, 2].map(i => `<i class="${i < n ? '' : 'lost'}"></i>`).join('')}</span>`;

/* ---------- game shell ---------- */
const LV = { 1: 'Жеңіл', 2: 'Орташа', 3: 'Қиын' };
const RULES = {
  quiz: 'Әр сұраққа уақыт шектеулі. 3 өмір бар: қате жауап немесе уақыттың бітуі бір өмірді алады. Қатарынан дұрыс жауап берсең, комбо ұпайы өседі. «50/50» және «+5 секунд» көмекшілерін бір реттен қолдануға болады.',
  clue: 'Белгілер бір-бірден ашылады. Ерте тапсаң, ұпай көп. Қате жауап бір өмірді алады, 3 өмір бар.',
  sort: 'Сөздерді сүйреп, дұрыс топқа таста (немесе алдымен сөзді, сосын топты бас). Уақыт шектеулі, қатарынан дұрыс орналастырсаң, комбо өседі.',
  mem: 'Карталарды аударып, термин мен анықтаманы жұптастыр. Жүріс аз, уақыт қысқа болса, ұпай көп.'
};
const GAMES = { quiz: { t: 'Викторина', run: l => quiz(l) }, clue: { t: 'Белгілер арқылы тап', run: l => clue(l) }, sort: { t: 'Сұрыптау', run: l => sort(l) }, mem: { t: 'Мемори', run: l => mem(l) } };
let player = store.get('name', '');
function intro(g) {
  open(GAMES[g].t + ' · ' + topicName);
  const best = Math.max(0, ...store.get('lb-' + g, []).map(r => r.s));
  const unlocked = store.get('unlock-' + g, 1);
  db.innerHTML = `<div class="intro"><p class="rules">${RULES[g]}</p>
  <label class="fld">Атың<input id="pn" maxlength="24" placeholder="Мысалы: Айгерім" value="${esc(player)}"></label>
  <div class="lvls">${[1, 2, 3].map(l => `<button class="lvl" data-l="${l}" ${l > unlocked ? 'disabled' : ''}><b>${l}-деңгей</b><small>${l > unlocked ? 'Алдыңғы деңгейден 2 жұлдыз ал' : LV[l]}</small></button>`).join('')}</div>
  <p class="muted">Ең жақсы нәтижең: <b>${best}</b> ұпай</p></div>`;
  $$('.lvl').forEach(b => b.onclick = () => { player = ($('#pn').value.trim() || 'Ойыншы').slice(0, 24); store.set('name', player); sfx.click(); GAMES[g].run(+b.dataset.l); });
}
function finish(g, level, score, max, note) {
  stopAll();
  const ratio = max ? score / max : 0;
  const stars = score <= 0 ? 0 : ratio >= .75 ? 3 : ratio >= .45 ? 2 : 1;
  const lb = store.get('lb-' + g, []); lb.push({ n: player, s: score, l: level, d: Date.now() });
  lb.sort((a, b) => b.s - a.s); store.set('lb-' + g, lb.slice(0, 10));
  if (stars >= 2 && level < 3) store.set('unlock-' + g, Math.max(store.get('unlock-' + g, 1), level + 1));
  addXP(Math.round(score / 5));
  if (AI.scores) AI.scores.post({ game: g, name: player, score, level }).then(() => renderBoard()).catch(() => {});
  else renderBoard();
  db.innerHTML = `<div class="end"><div class="stars">${[1, 2, 3].map(i => `<i class="${i <= stars ? 'on' : ''}" style="animation-delay:${i * .18}s"></i>`).join('')}</div>
  <div class="big">${score}</div><p>${esc(note)}</p><p class="muted">${level}-деңгей · ${stars >= 2 ? 'Керемет!' : stars === 1 ? 'Жақсы бастама, тағы көр!' : 'Тағы бір рет байқап көр!'}</p>
  <div class="row">${stars >= 2 && level < 3 ? `<button class="btn b1" id="nx">Келесі деңгей</button>` : ''}<button class="btn b3" id="ag">Қайта ойнау</button><button class="btn b2 bd" id="cl">Жабу</button></div></div>`;
  stars >= 2 ? (sfx.win(), confetti()) : sfx.lose();
  const nx = $('#nx'); if (nx) nx.onclick = () => GAMES[g].run(level + 1);
  $('#ag').onclick = () => GAMES[g].run(level); $('#cl').onclick = () => dlg.close();
}

/* ---------- quiz ---------- */
function quiz(level) {
  const T = [20, 15, 10][level - 1], Q = shuf(D.quiz);
  let i = 0, score = 0, combo = 0, lives = 3, t = T, used = { half: false, time: false };
  const max = Q.length * (10 + T + 8) * level;
  const show = () => {
    stopAll();
    if (i >= Q.length || lives <= 0) return finish('quiz', level, score, max, lives <= 0 ? 'Өмір бітті!' : `${Q.length} сұрақтың бәріне жеттің!`);
    const [q, o] = Q[i], right = o[0], opts = shuf(o); t = T;
    db.innerHTML = `<div class="hud"><span class="stat">${i + 1}/${Q.length}</span>${hearts(lives)}<span class="stat" id="sc">${score}</span><span class="stat combo ${combo > 1 ? 'on' : ''}">×${Math.max(1, combo)}</span></div>
    <div class="timer"><i id="tb" style="width:100%"></i></div><div class="q">${esc(q)}</div>
    <div class="opts">${opts.map((x, k) => `<button class="opt"><span class="k">${'ABCD'[k]}</span>${esc(x)}</button>`).join('')}</div>
    <div class="row pw"><button class="btn b2 bd" id="h50" ${used.half ? 'disabled' : ''}>50/50</button><button class="btn b2 bd" id="h5" ${used.time ? 'disabled' : ''}>+5 секунд</button></div>`;
    const bs = $$('.opt'), val = b => b.textContent.slice(1);
    const pick = b => {
      stopAll(); bs.forEach(x => { x.disabled = true; if (val(x) === right) x.classList.add('ok'); });
      if (b && val(b) === right) {
        combo++; const p = (10 + t + Math.min(combo, 5) * 2) * level; score += p; sfx.ok(); if (combo > 2) sfx.combo();
        popText('+' + p + (combo > 2 ? ' комбо!' : '')); bump($('#sc'));
      } else { combo = 0; lives--; sfx.no(); if (b) b.classList.add('no'); shake($('.q')); popText(b ? 'Қате!' : 'Уақыт бітті!', 'bad'); }
      later(() => { i++; show(); }, 1200);
    };
    bs.forEach(b => b.onclick = () => pick(b));
    $('#h50').onclick = e => { used.half = true; e.target.disabled = true; shuf(bs.filter(b => val(b) !== right)).slice(0, 2).forEach(b => { b.disabled = true; b.classList.add('gone'); }); sfx.click(); };
    $('#h5').onclick = e => { used.time = true; e.target.disabled = true; t += 5; sfx.click(); };
    every(() => { t -= .1; const w = Math.max(0, t / T * 100); const tb = $('#tb'); if (tb) { tb.style.width = Math.min(100, w) + '%'; tb.classList.toggle('low', t < 4); } if (t < 4 && Math.abs(t - Math.round(t)) < .05) sfx.tick(); if (t <= 0) pick(null); }, 100);
  };
  show();
}

/* ---------- clue ---------- */
function clue(level) {
  const C = shuf(D.clue); let i = 0, score = 0, lives = 3;
  const nOpt = level === 1 ? 3 : 4, max = C.length * 4 * 10 * level;
  const show = () => {
    if (i >= C.length || lives <= 0) return finish('clue', level, score, max, lives <= 0 ? 'Өмір бітті!' : 'Барлық жұмбақ шешілді!');
    const [ans, cl] = C[i]; let shown = 1;
    const opts = shuf([ans, ...shuf(D.clue.filter(c => c[0] !== ans).map(c => c[0])).slice(0, nOpt - 1)]);
    const render = () => {
      const worth = (cl.length - shown + 1) * 10 * level;
      db.innerHTML = `<div class="hud"><span class="stat">${i + 1}/${C.length}</span>${hearts(lives)}<span class="stat" id="sc">${score}</span><span class="stat">Қазір: +${worth}</span></div>
      <div class="q">Бұл не? Белгілер бойынша тап</div>${cl.slice(0, shown).map((c, k) => `<div class="clue ${k === shown - 1 ? 'new' : ''}"><b>${k + 1}</b>${esc(c)}</div>`).join('')}
      ${shown < cl.length ? '<button class="btn b2 bd" id="more">Келесі белгі (ұпай азаяды)</button>' : ''}
      <div class="opts" style="margin-top:14px">${opts.map(x => `<button class="opt">${esc(x)}</button>`).join('')}</div>`;
      const m = $('#more'); if (m) m.onclick = () => { shown++; sfx.flip(); render(); };
      $$('.opt').forEach(b => b.onclick = () => {
        if (b.textContent === ans) { $$('.opt').forEach(x => x.disabled = true); b.classList.add('ok'); score += worth; sfx.ok(); popText('+' + worth); later(() => { i++; show(); }, 1100); }
        else { b.classList.add('no'); b.disabled = true; lives--; sfx.no(); shake(b); popText('Қате!', 'bad');
          if (lives <= 0) later(show, 900); else if (shown < cl.length) { shown++; later(render, 700); } }
      });
    };
    render();
  };
  show();
}

/* ---------- sort ---------- */
function sort(level) {
  const groups = D.sort, items = shuf(groups.flatMap((g, gi) => g[1].map(w => ({ w, gi, p: 0 }))));
  const T = [100, 70, 50][level - 1]; let t = T, score = 0, combo = 0, sel = null, errors = 0;
  const max = items.length * 14 * level;
  const end = () => finish('sort', level, Math.max(0, score), max, `Қате саны: ${errors}. Қалған уақыт: ${Math.max(0, Math.round(t))} с`);
  const place = (it, gi, binEl) => {
    if (!it || it.p) return;
    if (it.gi === gi) { it.p = 1; combo++; const p = (10 + Math.min(combo, 4)) * level; score += p; sfx.ok(); if (combo > 2) sfx.combo(); popText('+' + p); }
    else { errors++; combo = 0; score -= 5; sfx.no(); shake(binEl); popText('−5', 'bad'); }
    sel = null; render();
    if (items.every(x => x.p)) { score += Math.round(t) * level; later(end, 500); }
  };
  const render = () => {
    db.innerHTML = `<div class="hud"><span class="stat" id="sc">${score}</span><span class="stat combo ${combo > 1 ? 'on' : ''}">×${Math.max(1, combo)}</span><span class="stat">Қате: ${errors}</span></div>
    <div class="timer"><i id="tb" style="width:${t / T * 100}%"></i></div>
    <div class="pool">${items.map((x, k) => x.p ? '' : `<button class="it ${sel === x ? 'sel' : ''}" draggable="true" data-k="${k}">${esc(x.w)}</button>`).join('')}</div>
    <div class="bins">${groups.map((g, gi) => `<div class="bin" data-g="${gi}" role="button" tabindex="0"><b>${esc(g[0])}</b>${items.filter(x => x.p && x.gi === gi).map(x => `<span>${esc(x.w)}</span>`).join('')}</div>`).join('')}</div>`;
    $$('.it').forEach(b => { b.onclick = () => { sel = items[+b.dataset.k]; sfx.click(); render(); }; b.ondragstart = e => { e.dataTransfer.setData('text/plain', b.dataset.k); }; });
    $$('.bin').forEach(b => {
      const gi = +b.dataset.g;
      b.onclick = () => sel && place(sel, gi, b);
      b.onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && sel) { e.preventDefault(); place(sel, gi, b); } };
      b.ondragover = e => { e.preventDefault(); b.classList.add('over'); };
      b.ondragleave = () => b.classList.remove('over');
      b.ondrop = e => { e.preventDefault(); b.classList.remove('over'); place(items[+e.dataTransfer.getData('text/plain')], gi, b); };
    });
  };
  render();
  every(() => { t -= .1; const tb = $('#tb'); if (tb) { tb.style.width = Math.max(0, t / T * 100) + '%'; tb.classList.toggle('low', t < 10); } if (t <= 0) end(); }, 100);
}

/* ---------- memory ---------- */
function mem(level) {
  const n = Math.min([4, 6, 8][level - 1], D.mem.length), pairs = shuf(D.mem).slice(0, n);
  const cards = shuf(pairs.flatMap((p, i) => [{ t: p[0], i, term: 1 }, { t: p[1], i }]));
  let opened = [], done = 0, moves = 0, sec = 0, lock = false;
  const max = n * 20 * level;
  db.innerHTML = `<div class="hud"><span class="stat" id="mv">Жүріс: 0</span><span class="stat" id="ms">0 с</span><span class="stat" id="mp">Жұп: 0/${n}</span></div>
  <div class="mem c${n}">${cards.map((c, k) => `<button class="card3" data-k="${k}" aria-label="Карта"><span class="in"><span class="f back"></span><span class="f front ${c.term ? 'term' : ''}">${esc(c.t)}</span></span></button>`).join('')}</div>`;
  const els = $$('.card3');
  els.forEach(el => el.onclick = () => {
    const c = cards[+el.dataset.k]; if (lock || c.o || c.d) return;
    c.o = 1; el.classList.add('open'); sfx.flip(); opened.push([c, el]);
    if (opened.length < 2) return;
    moves++; $('#mv').textContent = 'Жүріс: ' + moves;
    const [[a, ea], [b, eb]] = opened; opened = [];
    if (a.i === b.i) {
      a.d = b.d = 1; done++; later(() => { ea.classList.add('done'); eb.classList.add('done'); sfx.ok(); }, 250);
      $('#mp').textContent = `Жұп: ${done}/${n}`;
      if (done === n) later(() => finish('mem', level, Math.max(10, max - moves * 2 * level - sec), max, `${moves} жүріс, ${sec} секунд`), 900);
    } else {
      lock = true; later(() => { a.o = b.o = 0; ea.classList.remove('open'); eb.classList.remove('open'); shake(ea); shake(eb); lock = false; }, 900);
    }
  });
  every(() => { sec++; const e = $('#ms'); if (e) e.textContent = sec + ' с'; }, 1000);
}
$$('[data-g]').forEach(b => b.onclick = () => intro(b.dataset.g));

/* ---------- leaderboard ---------- */
let boardGame = 'quiz';
async function renderBoard() {
  const box = $('#board'); if (!box) return;
  $$('#btabs button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.b === boardGame)));
  let rows = null, scope = 'Осы құрылғыдағы нәтижелер';
  if (AI.scores) { try { rows = await AI.scores.get(boardGame); scope = 'Барлық оқушылардың нәтижелері'; } catch (e) { rows = null; } }
  if (!rows) rows = store.get('lb-' + boardGame, []);
  $('#bscope').textContent = scope;
  box.innerHTML = rows.length ? rows.slice(0, 10).map((r, k) => `<li><span class="pl p${k + 1}">${k + 1}</span><span class="nm">${esc(r.n)}</span><span class="lv">${esc(r.l)}-деңгей</span><b>${esc(r.s)}</b></li>`).join('') : '<li class="empty">Әзірге нәтиже жоқ. Бірінші болып ойна!</li>';
}
$$('#btabs button').forEach(b => b.onclick = () => { boardGame = b.dataset.b; renderBoard(); });
renderBoard();

/* ---------- AI topic generation ---------- */
const errMsg = e => e && e.code === 'rate_limited' ? 'Сұраныс көп болып кетті, біраздан соң қайталап көріңіз.' : 'ЖИ қазір қолжетімсіз. Дайын ойындар жұмыс істей береді.' + (e && e.detail ? ' (' + e.detail + ')' : '');
if (!AI.json) { $('#tf').hidden = true; }
$('#tf').addEventListener('submit', async ev => {
  ev.preventDefault(); const t = $('#ti').value.trim(); if (!t) { $('#tn').textContent = 'Алдымен тақырыпты жазыңыз.'; return; }
  const btn = $('#tb'); btn.disabled = true; $('#tn').textContent = 'ЖИ ойындарды дайындап жатыр… (1 минутқа дейін)';
  try {
    const r = await AI.json(`Сен 7–11 сынып оқушыларына арналған география мұғалімісің. Тақырып: "${t}". Тек қазақ тілінде, фактілері дұрыс, мектеп деңгейіне сай материал жаса. Тек JSON қайтар, мына пішінде:
{"quiz":[["сұрақ",["дұрыс жауап","қате","қате","қате"]]] (дәл 10 сұрақ, бірінші нұсқа әрқашан дұрыс),
"clue":[["жауап (1-3 сөз)",["белгі1","белгі2","белгі3","белгі4"]]] (6 элемент, белгілер қиыннан оңайға),
"sort":[["топ атауы",["сөз","сөз","сөз","сөз"]]] (дәл 3 топ, әрқайсында 4 сөз, сөздер қайталанбасын),
"mem":[["термин","қысқа анықтама (4 сөзге дейін)"]] (дәл 8 жұп)}`);
    if (!r || !Array.isArray(r.quiz) || !Array.isArray(r.clue) || !Array.isArray(r.sort) || !Array.isArray(r.mem)) throw { code: 'bad' };
    const okQ = r.quiz.filter(q => q && typeof q[0] === 'string' && Array.isArray(q[1]) && q[1].length >= 2).map(q => [q[0], q[1].map(String)]);
    const okC = r.clue.filter(c => c && typeof c[0] === 'string' && Array.isArray(c[1]) && c[1].length).map(c => [c[0], c[1].map(String)]);
    const okS = r.sort.filter(g => g && typeof g[0] === 'string' && Array.isArray(g[1]) && g[1].length).slice(0, 4).map(g => [g[0], g[1].map(String)]);
    const okM = r.mem.filter(m => m && m[0] && m[1]).slice(0, 8).map(m => [String(m[0]), String(m[1])]);
    if (okQ.length < 3 || okC.length < 2 || okS.length < 2 || okM.length < 3) throw { code: 'bad' };
    D = { quiz: okQ, clue: okC, sort: okS, mem: okM }; topicName = t; sfx.win();
    $('#tn').textContent = `Дайын! 4 ойын «${t}» тақырыбына бейімделді. Ойынды таңдаңыз.`;
  } catch (e) { $('#tn').textContent = e && e.code === 'bad' ? 'ЖИ жауабы толық болмады, қайталап көріңіз.' : errMsg(e); }
  btn.disabled = false;
});

/* ---------- tutor ---------- */
const hist = [], log = $('#log');
const bubble = (cls, txt) => { const d = document.createElement('div'); d.className = 'msg ' + cls; d.textContent = txt; log.appendChild(d); log.scrollTop = log.scrollHeight; return d; };
const SYS = 'Сен «GeoAI» платформасының ЖИ көмекшісісің. 7–11 сынып оқушыларына география және жасанды интеллект туралы қазақ тілінде, қарапайым, қысқа (5-8 сөйлем), нақты мысалдармен түсіндіресің. Мүмкіндігінше Қазақстан мысалдарын келтір. Білмесең, ойдан шығарма. Markdown белгілерін қолданба.';
async function ask(q) {
  if (!q) return; if (!AI.chat) { bubble('a', 'ЖИ көмекші бұл нұсқада қолжетімсіз.'); return; }
  bubble('u', q); hist.push({ role: 'user', content: q }); const a = bubble('a', 'Ойланып жатырмын… (1 минутқа дейін)'); $('#ab').disabled = true;
  try {
    let msgs = hist.slice(-10); if (msgs[0].role !== 'user') msgs = msgs.slice(1);
    msgs = msgs.map((m, k) => k === 0 ? { role: 'user', content: SYS + '\n\nОқушының сұрағы: ' + m.content } : m);
    const r = await AI.chat(msgs, txt => { a.textContent = txt; log.scrollTop = log.scrollHeight; });
    a.textContent = r.text; hist.push({ role: 'assistant', content: r.text }); addXP(2);
  } catch (e) { a.textContent = errMsg(e); hist.pop(); }
  $('#ab').disabled = false;
}
$('#af').addEventListener('submit', e => { e.preventDefault(); const q = $('#ai').value.trim(); $('#ai').value = ''; ask(q); });
$$('#sg button').forEach(b => b.onclick = () => ask(b.textContent));

/* ---------- demos ---------- */
const APPS = [
["sat", "Спутник суреттерін талдау", "Нейрожелілер ғарыштан түсірілген мыңдаған суретті секундтарда қарап, орман, егістік, су айдындары мен қалаларды автоматты түрде ажыратады.", "Демо: ЖИ спутник суретін 5 түрге бөледі, Арал теңізінің өзгерісін көрсетеді."],
["wx", "Ауа райы мен климат болжамы", "ЖИ атмосфера деректерінің үлкен көлемін өңдеп, температура, жауын-шашын және дауыл қаупін жылдамырақ болжауға көмектеседі.", "Демо: деректер көп болған сайын болжам қалай дәлдене түсетінін көр."],
["sos", "Төтенше жағдай мониторингі", "Су тасқыны, дала өрті сияқты қауіптерді ерте анықтап, зардап шегетін аумақтарды картаға түсіреді.", "Демо: су деңгейін көтер немесе өрт тұтатып, ЖИ қай үйлерге қауіп барын есептейді."],
["city", "Ақылды қала және көлік", "Сенсорлар мен ЖИ көлік ағынын талдап, бағдаршамдарды басқарады, кептелісті азайтады.", "Демо: қарапайым бағдаршам мен ЖИ бағдаршамын салыстыр."],
["agro", "Ауыл шаруашылығы", "Дрондар мен серіктерден келген деректер бойынша ЖИ егіннің жағдайын, топырақ ылғалдылығын бағалайды.", "Демо: дронды ұшырып, егістіктің денсаулық картасын жаса."],
["eco", "Экология және мұздықтар", "ЖИ мұздықтардың еруін, ормандардың азаюын және жануарлардың қоныс аударуын бақылайды.", "Демо: Іле Алатауы мұздығының жылдар бойы қалай кішірейгенін көр."]];
$('#appl').innerHTML = APPS.map((a, i) => `<div class="app"><div class="n">${i + 1}-бағыт</div><h3>${a[1]}</h3><p>${a[2]}</p><div class="ex">${a[3]}</div><button class="btn b3 demo-b" data-d="${a[0]}">Тікелей көру</button></div>`).join('');
$$('.demo-b').forEach(b => b.onclick = () => DEMOS[b.dataset.d]());

const note = '<p class="muted small">Оқу үшін жасалған модель: деректер шартты, бірақ жұмыс принципі нақты жүйелерге ұқсас.</p>';
const canvasIn = (sel, w, h) => { const c = $(sel); const dpr = Math.min(2, devicePixelRatio || 1); const W = c.clientWidth, H = Math.round(W * h / w); c.width = W * dpr; c.height = H * dpr; c.style.height = H + 'px'; const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); return { c, g, W, H }; };
// smooth value noise
function noise(seed) {
  const R = []; let s = seed; for (let i = 0; i < 512; i++) { s = (s * 16807) % 2147483647; R.push(s / 2147483647); }
  const v = (x, y) => R[((x & 15) * 31 + (y & 15) * 17) & 511];
  const sm = t => t * t * (3 - 2 * t);
  const n = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = sm(x - xi), yf = sm(y - yi); const a = v(xi, yi), b = v(xi + 1, yi), c = v(xi, yi + 1), d = v(xi + 1, yi + 1); return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf; };
  return (x, y) => (n(x, y) * .55 + n(x * 2.1, y * 2.1) * .3 + n(x * 4.3, y * 4.3) * .15);
}
const DEMOS = {
  sat() {
    open('Спутник суреттерін талдау');
    db.innerHTML = `<div class="tabs" role="tablist"><button aria-selected="true" data-m="cls">Жерді жіктеу</button><button aria-selected="false" data-m="aral">Арал теңізі</button></div>
    <div id="dm"></div>${note}`;
    const modes = {
      cls() {
        $('#dm').innerHTML = `<canvas id="cv" class="cv"></canvas><div class="row"><button class="btn b1" id="go">ЖИ талдауын бастау</button><button class="btn b2 bd" id="nw">Жаңа аумақ</button></div><div class="legend" id="lg"></div>`;
        let seed = 7 + (Math.random() * 1000 | 0);
        const COL = { w: ['#1d5f8a', '#3b8fd9', 'Су'], f: ['#2d5a2b', '#2fa36b', 'Орман'], a: ['#a9a35a', '#f4c56a', 'Егістік'], c: ['#8e8a86', '#e8484f', 'Қала'], m: ['#7a6a55', '#9b6bd6', 'Тау'] };
        let grid = [], cw, chh, cols = 60, rows = 36, ctx;
        const build = () => {
          ctx = canvasIn('#cv', 600, 360); const N = noise(seed), M = noise(seed + 99);
          cw = ctx.W / cols; chh = ctx.H / rows; grid = [];
          const cx = rnd(.3, .7) * cols, cy = rnd(.3, .7) * rows;
          for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
            const h = N(x / 9, y / 9), m = M(x / 7, y / 7), dc = Math.hypot(x - cx, y - cy);
            let k = h < .36 ? 'w' : h > .66 ? 'm' : dc < 5 + m * 3 ? 'c' : m > .5 ? 'f' : 'a';
            grid.push({ x, y, k, v: rnd(-14, 14) });
          }
          drawRaw(); $('#lg').innerHTML = '<span class="muted">Бұл спутниктен түскен «шикі» сурет. ЖИ оны талдап, әр пикселдің түрін анықтайды.</span>';
        };
        const shade = (hex, v) => { const n = parseInt(hex.slice(1), 16); const f = c => Math.max(0, Math.min(255, c + v)); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; };
        const drawRaw = (upto = -1) => { grid.forEach(p => { const lab = upto >= 0 && p.x <= upto; ctx.g.fillStyle = lab ? COL[p.k][1] : shade(COL[p.k][0], p.v); ctx.g.fillRect(p.x * cw, p.y * chh, cw + .5, chh + .5); }); if (upto >= 0 && upto < cols) { ctx.g.fillStyle = '#ffffffcc'; ctx.g.fillRect((upto + 1) * cw, 0, 2, ctx.H); } };
        build();
        $('#nw').onclick = () => { stopAll(); seed++; build(); };
        $('#go').onclick = () => {
          stopAll(); let col = 0; sfx.click();
          every(() => { drawRaw(col); if (col % 6 === 0) sfx.tick(); col++; if (col > cols) { stopAll(); drawRaw(cols);
            const cnt = {}; grid.forEach(p => cnt[p.k] = (cnt[p.k] || 0) + 1);
            $('#lg').innerHTML = Object.keys(COL).map(k => `<span><i style="background:${COL[k][1]}"></i>${COL[k][2]}: <b>${Math.round((cnt[k] || 0) / grid.length * 100)}%</b></span>`).join('') + '<p class="muted small" style="width:100%">ЖИ әр пикселдің түсі мен құрылымын оқыған мысалдарымен салыстырып жіктеді. Нақты жүйелер миллиондаған шаршы шақырымды осылай талдайды.</p>';
            sfx.ok(); } }, 30);
        };
      },
      aral() {
        const Y = [[1960, 1], [1980, .78], [1990, .55], [2000, .38], [2010, .16], [2025, .12]];
        $('#dm').innerHTML = `<svg id="as" class="cv" viewBox="0 0 600 360" role="img" aria-label="Арал теңізінің схемасы"></svg>
        <label class="fld">Жыл: <b id="ay">1960</b><input type="range" id="ar" min="0" max="${Y.length - 1}" step="1" value="0"></label>
        <p id="at" class="muted"></p>`;
        const svg = $('#as');
        const draw = i => {
          const [yr, k] = Y[i];
          const north = Math.min(1, .35 + k * .65), southW = k > .2 ? k : k * .6;
          svg.innerHTML = `<rect width="600" height="360" fill="#c9b27c"/><path d="M0 300 Q150 270 300 310 T600 290 V360 H0Z" fill="#b89b62"/>
          <ellipse cx="250" cy="110" rx="${110 * north}" ry="${70 * north}" fill="#2f7fb8"/>
          <path d="M${330 - 160 * southW} ${200} q${160 * southW} -${110 * southW} ${320 * southW} 0 q-${60 * southW} ${130 * southW} -${160 * southW} ${120 * southW} q-${110 * southW} -${10 * southW} -${160 * southW} -${120 * southW}Z" fill="#2f7fb8" opacity="${k > .1 ? 1 : .5}"/>
          <path d="M70 330 Q160 280 ${330 - 150 * southW} 230" stroke="#3b8fd9" stroke-width="5" fill="none" opacity="${.3 + k * .7}"/>
          <path d="M560 330 Q470 300 ${330 + 140 * southW} 250" stroke="#3b8fd9" stroke-width="5" fill="none" opacity="${.3 + k * .7}"/>
          <text x="20" y="34" fill="#3b2a00" font-size="22" font-weight="800" font-family="Montserrat">${yr}</text>
          <text x="20" y="60" fill="#3b2a00" font-size="14" font-family="Inter">Су беті: шамамен ${Math.round(k * 100)}% (1960 = 100%)</text>
          <text x="${250 - 40}" y="${110 + 6}" fill="#fff" font-size="13" font-family="Inter">Кіші Арал</text>
          <text x="20" y="345" fill="#3b2a00" font-size="12" font-family="Inter">Сырдария</text><text x="510" y="345" fill="#3b2a00" font-size="12" font-family="Inter">Әмудария</text>`;
          $('#ay').textContent = yr;
          $('#at').textContent = i === 0 ? 'Арал бір кездері әлемдегі ең ірі көлдердің бірі болған.' : yr <= 1990 ? 'Өзен суы егістікке бұрылғандықтан, теңіз тартыла бастады.' : yr <= 2010 ? 'ЖИ әр жылғы спутник суреттеріндегі су шекарасын автоматты түрде сызып, өзгерісті есептейді.' : 'Көкарал бөгеті (2005) Кіші Аралды сақтап қалды, ал оңтүстік бөлігі қатты тартылды.';
        };
        $('#ar').oninput = e => { draw(+e.target.value); sfx.tick(); }; draw(0);
      }
    };
    $$('.tabs button').forEach(b => b.onclick = () => { stopAll(); $$('.tabs button').forEach(x => x.setAttribute('aria-selected', String(x === b))); modes[b.dataset.m](); });
    modes.cls();
  },
  wx() {
    open('Ауа райы болжамы');
    const CITY = { 'Астана': [-12, -15, -9, -6, -11, -17, -14], 'Алматы': [-2, 1, 3, -1, -4, 0, 2], 'Ақтөбе': [-8, -10, -6, -3, -7, -12, -9], 'Ақтау': [4, 6, 5, 2, 3, 6, 7] };
    const days = ['Дс', 'Сс', 'Ср', 'Бс', 'Жм', 'Сн', 'Жс'];
    db.innerHTML = `<div class="row"><label class="fld">Қала <select id="wc">${Object.keys(CITY).map(c => `<option>${c}</option>`).join('')}</select></label></div>
    <div class="fig"><svg id="wsv"></svg></div>
    <label class="fld">ЖИ үйренген деректер: <b id="wyv">1 жыл</b><input type="range" id="wy" min="1" max="40" value="1"></label>
    <div class="meter"><span>Болжам дәлдігі</span><div class="bar"><i id="wacc"></i></div><b id="wap"></b></div>
    <p class="muted">Ашық жолақ — болжамның ықтимал ауытқуы. Деректер көбейген сайын ЖИ заңдылықтарды жақсы табады да, жолақ жіңішкереді.</p>${note}`;
    const draw = () => {
      const s = $('#wsv'), W = s.clientWidth, H = s.clientHeight, yrs = +$('#wy').value, T = CITY[$('#wc').value];
      const err = 9 / Math.sqrt(yrs) + .6, lo = Math.min(...T) - 22, hi = Math.max(...T) + 22;
      const X = i => 40 + i * (W - 60) / 6, Yp = v => H - 30 - (v - lo) / (hi - lo) * (H - 50);
      const line = T.map((v, i) => `${X(i)},${Yp(v)}`).join(' ');
      const band = T.map((v, i) => `${X(i)},${Yp(v + err * (1 + i * .15))}`).join(' ') + ' ' + T.map((v, i) => `${X(i)},${Yp(v - err * (1 + i * .15))}`).reverse().join(' ');
      s.innerHTML = `<polygon points="${band}" fill="#14a3a833"/><line x1="40" x2="${W - 20}" y1="${Yp(0)}" y2="${Yp(0)}" stroke="currentColor" stroke-opacity=".25" stroke-dasharray="4 4"/>
      <polyline points="${line}" fill="none" stroke="#e8484f" stroke-width="3"/>${T.map((v, i) => `<circle cx="${X(i)}" cy="${Yp(v)}" r="5" fill="#e8484f"/><text x="${X(i)}" y="${Yp(v) - 12}" text-anchor="middle" font-size="13" fill="currentColor" font-weight="700">${v > 0 ? '+' : ''}${v}°</text><text x="${X(i)}" y="${H - 8}" text-anchor="middle" font-size="12" fill="currentColor" opacity=".7">${days[i]}</text>`).join('')}
      <text x="40" y="16" font-size="12" fill="currentColor" opacity=".7">0° сызығы</text>`;
      const acc = Math.round(96 - 30 / Math.sqrt(yrs));
      $('#wyv').textContent = yrs + ' жыл'; $('#wacc').style.width = acc + '%'; $('#wap').textContent = '≈' + acc + '%';
    };
    $('#wy').oninput = draw; $('#wc').onchange = draw;
    const ro = new ResizeObserver(draw); ro.observe($('#wsv')); dlg.addEventListener('close', () => ro.disconnect(), { once: true });
  },
  sos() {
    open('Төтенше жағдай мониторингі');
    db.innerHTML = `<div class="tabs"><button aria-selected="true" data-m="fl">Су тасқыны</button><button aria-selected="false" data-m="fi">Дала өрті</button></div>
    <canvas id="cv" class="cv"></canvas><div id="ctl"></div><p id="st" class="alert"></p>${note}`;
    const cols = 40, rows = 24; let ctx, cw, chh, cells, houses;
    const N = noise(321);
    const build = () => {
      ctx = canvasIn('#cv', 600, 360); cw = ctx.W / cols; chh = ctx.H / rows; cells = [];
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const river = Math.abs(y - (rows / 2 + Math.sin(x / 5) * 4));
        const h = Math.min(1, river / 12 * .7 + N(x / 8, y / 8) * .5);
        cells.push({ x, y, h, forest: N(x / 5 + 40, y / 5) > .5 && river > 2, fire: 0 });
      }
      houses = cells.filter(c => !c.forest && c.h > .18 && c.h < .55 && Math.random() < .12);
    };
    const drawBase = (water) => {
      cells.forEach(c => {
        const wet = water != null && c.h < water;
        ctx.g.fillStyle = c.h < .08 ? '#2f7fb8' : wet ? '#5fb3e8' : c.fire === 1 ? '#ff6a2a' : c.fire === 2 ? '#3a2e2a' : c.forest ? `hsl(130,35%,${28 + c.h * 20}%)` : `hsl(${70 - c.h * 30},35%,${55 + c.h * 15}%)`;
        ctx.g.fillRect(c.x * cw, c.y * chh, cw + .5, chh + .5);
      });
      let hit = 0;
      houses.forEach(c => { const bad = (water != null && c.h < water) || c.near; if (bad) hit++; ctx.g.fillStyle = bad ? '#e8484f' : '#fff'; ctx.g.fillRect(c.x * cw + cw * .2, c.y * chh + chh * .2, cw * .6, chh * .6); });
      return hit;
    };
    const modes = {
      fl() {
        stopAll(); build();
        $('#ctl').innerHTML = `<label class="fld">Су деңгейі: <b id="wl">0 м</b><input type="range" id="wr" min="0" max="100" value="0"></label>`;
        const upd = () => { const v = +$('#wr').value; const lvl = .08 + v / 100 * .4; const hit = drawBase(lvl); $('#wl').textContent = (v / 20).toFixed(1) + ' м';
          $('#st').textContent = hit ? `ЖИ ескертуі: ${hit} үй су басу қаупінде (қызылмен белгіленген). Тұрғындарды алдын ала көшіру ұсынылады.` : 'Қауіп жоқ. Ақ шаршылар — үйлер.'; };
        $('#wr').oninput = upd; upd();
      },
      fi() {
        stopAll(); build(); cells.forEach(c => { c.fire = 0; }); houses.forEach(h => h.near = false);
        $('#ctl').innerHTML = `<div class="row"><label class="fld">Жел бағыты <select id="wd"><option value="1,0">Шығысқа →</option><option value="-1,0">Батысқа ←</option><option value="0,-1">Солтүстікке ↑</option><option value="0,1">Оңтүстікке ↓</option></select></label><button class="btn b2 bd" id="rs">Қайта бастау</button></div><p class="muted">Өрт тұтату үшін картадағы орманды (қою жасыл) бас.</p>`;
        drawBase(); $('#st').textContent = 'Спутник бақылауда. Өрт әлі жоқ.';
        $('#rs').onclick = () => modes.fi();
        ctx.c.onclick = e => {
          const r = ctx.c.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / cw), y = Math.floor((e.clientY - r.top) / chh);
          const c = cells[y * cols + x]; if (!c) return; c.fire = 1; sfx.no(); stopAll();
          every(() => {
            const [dx, dy] = $('#wd').value.split(',').map(Number); const burning = cells.filter(c => c.fire === 1); if (!burning.length) { stopAll(); return; }
            burning.forEach(b => { [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([ax, ay]) => { const n = cells[(b.y + ay) * cols + b.x + ax]; if (!n || n.fire || n.h < .08 || b.x + ax < 0 || b.x + ax >= cols) return;
              const p = (n.forest ? .55 : .12) + (ax === dx && ay === dy ? .35 : 0) - (ax === -dx && ay === -dy ? .1 : 0); if (Math.random() < p) n.fire = 1; }); if (Math.random() < .4) b.fire = 2; });
            houses.forEach(h => { h.near = cells.some(c => c.fire === 1 && Math.abs(c.x - h.x) + Math.abs(c.y - h.y) <= 3 + (Math.sign(h.x - c.x) === dx && Math.sign(h.y - c.y) === dy ? 2 : 0)); });
            const hit = drawBase(); const area = cells.filter(c => c.fire).length;
            $('#st').textContent = `ЖИ ескертуі: өрт ${area} шаршыға таралды, жел бағытымен жылжып барады. Қауіп төнген үйлер: ${hit}. Өрт сөндірушілерді сол жаққа жіберу керек.`;
          }, 160);
        };
      }
    };
    $$('.tabs button').forEach(b => b.onclick = () => { $$('.tabs button').forEach(x => x.setAttribute('aria-selected', String(x === b))); ctx && (ctx.c.onclick = null); modes[b.dataset.m](); });
    modes.fl();
  },
  city() {
    open('Ақылды қала: бағдаршам');
    db.innerHTML = `<canvas id="cv" class="cv"></canvas><div class="row"><button class="btn b1" id="mode">ЖИ бағдаршамын қосу</button></div>
    <div class="kpis"><div><small>Орташа күту</small><b id="kw">0 с</b></div><div><small>Кезекте</small><b id="kq">0</b></div><div><small>Өткен көлік</small><b id="kp">0</b></div></div>
    <p id="st" class="muted">Қазір қарапайым бағдаршам: ол көлік санына қарамай, әр 6 секунд сайын ауысады.</p>${note}`;
    const ctx = canvasIn('#cv', 600, 360), { g, W, H } = ctx, cx = W / 2, cy = H / 2, rw = 44;
    let ai = false, green = 'h', tSwitch = 0, cars = [], passed = 0, waitSum = 0, waitN = 0, last = 0, spawnT = 0;
    const lanes = { E: { x: -20, y: cy + 11, dx: 1, dy: 0, ax: 'h' }, W: { x: W + 20, y: cy - 11, dx: -1, dy: 0, ax: 'h' }, S: { x: cx - 11, y: -20, dx: 0, dy: 1, ax: 'v' }, N: { x: cx + 11, y: H + 20, dx: 0, dy: -1, ax: 'v' } };
    $('#mode').onclick = e => { ai = !ai; waitSum = 0; waitN = 0; passed = 0; e.target.textContent = ai ? 'Қарапайым бағдаршамға қайту' : 'ЖИ бағдаршамын қосу'; $('#st').textContent = ai ? 'ЖИ камералар арқылы кезекті санап, көлігі көп жолға жасыл жарық береді.' : 'Қазір қарапайым бағдаршам: ол әр 6 секунд сайын ауысады.'; sfx.click(); };
    loop(t => {
      const dt = Math.min(50, t - (last || t)) / 1000; last = t; tSwitch += dt; spawnT += dt;
      // spawn: horizontal road is busier
      if (spawnT > .35) { spawnT = 0; const r = Math.random(), k = r < .38 ? 'E' : r < .7 ? 'W' : r < .85 ? 'S' : 'N'; const L = lanes[k]; cars.push({ k, x: L.x, y: L.y, v: 0, w: 0, c: ['#e8484f', '#f4c56a', '#14a3a8', '#ffffff', '#2fa36b'][Math.random() * 5 | 0] }); }
      const queue = ax => cars.filter(c => lanes[c.k].ax === ax && c.v < 5).length;
      if (ai) { const qh = queue('h'), qv = queue('v'), cur = green === 'h' ? qh : qv, oth = green === 'h' ? qv : qh; if (tSwitch > 2 && oth > cur + 1 || tSwitch > 9 && oth > 0) { green = green === 'h' ? 'v' : 'h'; tSwitch = 0; } }
      else if (tSwitch > 6) { green = green === 'h' ? 'v' : 'h'; tSwitch = 0; }
      cars.forEach(c => {
        const L = lanes[c.k], pos = L.dx ? c.x * L.dx : c.y * L.dy, stop = L.dx ? (L.dx > 0 ? cx - rw : -(cx + rw)) : (L.dy > 0 ? cy - rw : -(cy + rw));
        const ahead = cars.filter(o => o !== c && o.k === c.k && (L.dx ? o.x * L.dx : o.y * L.dy) > pos).sort((a, b) => (L.dx ? a.x * L.dx : a.y * L.dy) - (L.dx ? b.x * L.dx : b.y * L.dy))[0];
        let go = true;
        if (ahead && (L.dx ? ahead.x * L.dx : ahead.y * L.dy) - pos < 22) go = false;
        if (L.ax !== green && pos < stop && pos > stop - 14) go = false;
        c.v = go ? Math.min(120, c.v + 300 * dt) : 0; if (!go) c.w += dt;
        c.x += L.dx * c.v * dt; c.y += L.dy * c.v * dt;
      });
      cars = cars.filter(c => { const out = c.x < -40 || c.x > W + 40 || c.y < -40 || c.y > H + 40; if (out) { passed++; waitSum += c.w; waitN++; } return !out; });
      // draw
      g.fillStyle = '#7fae6a'; g.fillRect(0, 0, W, H); g.fillStyle = '#3d4a52'; g.fillRect(0, cy - rw / 2 - 4, W, rw + 8); g.fillRect(cx - rw / 2 - 4, 0, rw + 8, H);
      g.strokeStyle = '#ffffff88'; g.setLineDash([10, 10]); g.beginPath(); g.moveTo(0, cy); g.lineTo(W, cy); g.moveTo(cx, 0); g.lineTo(cx, H); g.stroke(); g.setLineDash([]);
      [['h', cx - rw - 8, cy + 30], ['v', cx + 30, cy - rw - 8]].forEach(([ax, x, y]) => { g.fillStyle = '#111'; g.fillRect(x - 7, y - 7, 14, 14); g.fillStyle = green === ax ? '#3ddc84' : '#ff4d4d'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); });
      cars.forEach(c => { const L = lanes[c.k]; g.fillStyle = c.c; L.dx ? g.fillRect(c.x - 9, c.y - 5, 18, 10) : g.fillRect(c.x - 5, c.y - 9, 10, 18); });
      $('#kw').textContent = (waitN ? waitSum / waitN : 0).toFixed(1) + ' с'; $('#kq').textContent = queue('h') + queue('v'); $('#kp').textContent = passed;
    });
  },
  agro() {
    open('Ауыл шаруашылығы: дрон');
    db.innerHTML = `<canvas id="cv" class="cv"></canvas><div class="row"><button class="btn b1" id="fly">Дронды ұшыру</button></div>
    <div class="legend"><span><i style="background:#2fa36b"></i>Сау</span><span><i style="background:#f4c56a"></i>Су жетіспейді</span><span><i style="background:#e8484f"></i>Ауру / зиянкес</span></div><p id="st" class="muted">Егістік жоғарыдан бірдей көрінеді. Дрон камерасы өсімдіктің «денсаулығын» (NDVI) өлшейді.</p>${note}`;
    const cols = 16, rows = 9, ctx = canvasIn('#cv', 600, 340), cw = ctx.W / cols, chh = ctx.H / rows, N = noise(55 + (Math.random() * 99 | 0));
    const F = []; for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const n = N(x / 4, y / 4); F.push({ x, y, s: n < .32 ? 2 : n < .45 ? 1 : 0, seen: false }); }
    const C = ['#2fa36b', '#f4c56a', '#e8484f'];
    const draw = d => { F.forEach(c => { ctx.g.fillStyle = c.seen ? C[c.s] : ((c.x + c.y) % 2 ? '#9aa35a' : '#a3ab62'); ctx.g.fillRect(c.x * cw + 1, c.y * chh + 1, cw - 2, chh - 2); });
      if (d) { ctx.g.fillStyle = '#ffffff22'; ctx.g.beginPath(); ctx.g.arc(d.x, d.y, cw * 1.2, 0, 7); ctx.g.fill(); ctx.g.fillStyle = '#222'; ctx.g.fillRect(d.x - 10, d.y - 3, 20, 6); ctx.g.fillRect(d.x - 3, d.y - 10, 6, 20); ctx.g.fillStyle = '#ddd'; [[-12, -12], [12, -12], [-12, 12], [12, 12]].forEach(([a, b]) => { ctx.g.beginPath(); ctx.g.arc(d.x + a, d.y + b, 6, 0, 7); ctx.g.fill(); }); } };
    draw();
    $('#fly').onclick = () => {
      stopAll(); F.forEach(c => c.seen = false); let k = 0; const path = []; for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) path.push([y % 2 ? cols - 1 - x : x, y]);
      every(() => { if (k >= path.length) { stopAll(); draw(); const cnt = [0, 0, 0]; F.forEach(c => cnt[c.s]++); const p = i => Math.round(cnt[i] / F.length * 100);
        $('#st').textContent = `ЖИ қорытындысы: ${p(0)}% сау, ${p(1)}% аймаққа су жетіспейді, ${p(2)}% аймақта ауру белгілері бар. Ұсыныс: сары аймақтарды суару, қызыл аймақтарды ғана өңдеу. Бұл тыңайтқыш пен суды үнемдейді.`; sfx.win(); return; }
        const [x, y] = path[k++]; F[y * cols + x].seen = true; if (k % 4 === 0) sfx.tick(); draw({ x: x * cw + cw / 2, y: y * chh + chh / 2 }); }, 45);
    };
  },
  eco() {
    open('Экология: мұздықтар');
    const Y = [[1955, 1], [1975, .86], [1990, .75], [2000, .68], [2010, .62], [2025, .58]];
    db.innerHTML = `<svg id="es" class="cv" viewBox="0 0 600 340" role="img" aria-label="Мұздық схемасы"></svg>
    <label class="fld">Жыл: <b id="ey">1955</b><input type="range" id="er" min="0" max="${Y.length - 1}" value="0"></label>
    <div class="meter"><span>Мұздық ауданы</span><div class="bar"><i id="eb"></i></div><b id="ep"></b></div>
    <p class="muted">Зерттеулер бойынша Іле Алатауы мұздықтары 1955 жылдан бері шамамен 40%-ға дейін кішірейген. ЖИ әр жылғы спутник суреттерінде мұздың шекарасын автоматты түрде тауып, өзгерісті өлшейді.</p>${note}`;
    const draw = i => {
      const [yr, k] = Y[i], top = 70, bottom = 70 + 190 * k;
      $('#es').innerHTML = `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd0ea"/><stop offset="1" stop-color="#d9f1f7"/></linearGradient></defs>
      <rect width="600" height="340" fill="url(#sky)"/><path d="M0 340 L120 170 L200 230 L300 50 L410 210 L480 150 L600 300 V340Z" fill="#6b7d8c"/>
      <path d="M300 50 L410 210 L300 300 L200 230Z" fill="#56687a"/>
      <path d="M300 ${top - 20} L${300 + 60 + 40 * k} ${bottom * .7} Q300 ${bottom} ${300 - 60 - 40 * k} ${bottom * .7}Z" fill="#f4fbff" stroke="#bfe3f2" stroke-width="2"/>
      <path d="M${300 - 30} ${bottom * .9} Q300 ${bottom + 50} ${330} ${bottom * .9}" fill="none" stroke="#3b8fd9" stroke-width="${2 + (1 - k) * 8}" opacity=".7"/>
      <path d="M0 340 L0 310 Q150 290 300 315 T600 300 V340Z" fill="#7fae6a"/>
      <text x="20" y="34" fill="#073b4c" font-size="22" font-weight="800" font-family="Montserrat">${yr}</text>`;
      $('#ey').textContent = yr; $('#eb').style.width = k * 100 + '%'; $('#ep').textContent = Math.round(k * 100) + '%';
    };
    $('#er').oninput = e => { draw(+e.target.value); sfx.tick(); }; draw(0);
  }
};

/* ---------- settings (server mode only) ---------- */
if (AI.admin) {
  $$('.srv').forEach(e => e.hidden = false);
  const box = $('#setbox'); let pw = '';
  const msg = (t, bad) => { const m = $('#smsg'); m.textContent = t; m.className = 'alert ' + (bad ? 'bad' : 'good'); };
  const src = { settings: 'Баптаулардан қойылған', env: 'Vercel баптауларынан (әдепкі)', none: 'Кілт әлі қойылмаған' };
  const view = s => {
    if (!s.ready) { box.innerHTML = `<p class="alert bad">Кілтті сақтайтын орын (Vercel Blob) әлі қосылмаған. Қазір кілт Vercel баптауларынан алынады: ${s.keySource === 'env' ? 'кілт бар' : 'кілт жоқ'}.</p>`; return; }
    const st = `<div class="kpis"><div><small>Gemini кілті</small><b>${esc(src[s.keySource])}</b></div><div><small>Кілттің соңы</small><b>${esc(s.keyHint || '—')}</b></div><div><small>Жаңартылған</small><b>${s.updatedAt ? new Date(s.updatedAt).toLocaleDateString('kk-KZ') : '—'}</b></div></div>`;
    if (!s.hasPassword) {
      box.innerHTML = st + `<form id="f1" class="sform"><h3>Мұғалімнің құпия сөзін орнату</h3><p class="muted">Бұл бір рет қана жасалады. Құпия сөзді оқушыларға айтпаңыз.</p>
      <label class="fld">Жаңа құпия сөз<input type="password" id="p1" minlength="6" autocomplete="new-password" required></label><label class="fld">Қайталаңыз<input type="password" id="p2" minlength="6" autocomplete="new-password" required></label><button class="btn b1">Орнату</button></form><p id="smsg"></p>`;
      $('#f1').onsubmit = async e => { e.preventDefault(); if ($('#p1').value !== $('#p2').value) return msg('Құпия сөздер сәйкес емес', 1);
        try { const r = await AI.admin({ action: 'setup', password: $('#p1').value }); pw = $('#p1').value; view({ ...r, unlocked: true }); msg('Құпия сөз орнатылды. Енді кілтті қоя аласыз.'); } catch (er) { msg(er.detail || 'Қате', 1); } };
      return;
    }
    if (!s.unlocked) {
      box.innerHTML = st + `<form id="f2" class="sform"><h3>Кіру</h3><label class="fld">Мұғалімнің құпия сөзі<input type="password" id="pw" autocomplete="current-password" required></label><button class="btn b1">Кіру</button></form><p id="smsg"></p>`;
      $('#f2').onsubmit = async e => { e.preventDefault(); try { const r = await AI.admin({ action: 'login', password: $('#pw').value }); pw = $('#pw').value; view({ ...r, unlocked: true }); } catch (er) { msg(er.detail || 'Қате', 1); } };
      return;
    }
    box.innerHTML = st + `<form id="f3" class="sform"><h3>Gemini кілтін ауыстыру</h3><p class="muted">Жаңа кілтті <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a> бетінен алыңыз. Сақтамас бұрын кілт тексеріледі. Кілт серверде шифрланып сақталады, оқушыларға көрінбейді.</p>
    <label class="fld">Жаңа кілт<input type="password" id="nk" autocomplete="off" required></label><button class="btn b1" id="sk">Тексеріп, сақтау</button></form>
    <form id="f4" class="sform"><h3>Құпия сөзді өзгерту</h3><label class="fld">Жаңа құпия сөз<input type="password" id="np" minlength="6" autocomplete="new-password" required></label><button class="btn b3">Өзгерту</button></form>
    <div class="row"><button class="btn b2 bd" id="rsb">Рейтингті тазалау</button><button class="btn b2 bd" id="lo">Шығу</button>${s.keySource === 'settings' ? '<button class="btn b2 bd" id="ck">Vercel кілтіне қайту</button>' : ''}</div><p id="smsg"></p>`;
    $('#f3').onsubmit = async e => { e.preventDefault(); const b = $('#sk'); b.disabled = true; msg('Кілт тексерілуде…');
      try { const r = await AI.admin({ action: 'saveKey', password: pw, key: $('#nk').value }); view({ ...r, unlocked: true }); msg(r.warning ? 'Кілт сақталды. ' + r.warning : 'Кілт тексерілді және сақталды. ЖИ жаңа кілтпен жұмыс істейді.'); } catch (er) { msg(er.detail || 'Қате', 1); b.disabled = false; } };
    $('#f4').onsubmit = async e => { e.preventDefault(); try { const r = await AI.admin({ action: 'changePassword', password: pw, newPassword: $('#np').value }); pw = $('#np').value; view({ ...r, unlocked: true }); msg('Құпия сөз өзгертілді.'); } catch (er) { msg(er.detail || 'Қате', 1); } };
    $('#lo').onclick = () => { pw = ''; view({ ...s, unlocked: false }); };
    $('#rsb').onclick = async () => { try { await AI.admin({ action: 'resetScores', password: pw }); renderBoard(); msg('Рейтинг тазаланды.'); } catch (er) { msg(er.detail || 'Қате', 1); } };
    const ck = $('#ck'); if (ck) ck.onclick = async () => { try { const r = await AI.admin({ action: 'clearKey', password: pw }); view({ ...r, unlocked: true }); msg('Енді Vercel баптауындағы кілт қолданылады.'); } catch (er) { msg(er.detail || 'Қате', 1); } };
  };
  AI.admin({ action: 'status' }).then(view).catch(e => { box.innerHTML = `<p class="alert bad">Баптауларды жүктеу мүмкін болмады: ${esc(e.detail || 'қате')}</p>`; });
}
}

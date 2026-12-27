/* 數位瓜點手冊｜主程式（不需後端；集章紀錄存在這支手機的瀏覽器） */
(function () {
  const D = window.MN, S = window.MNSound;
  const $ = (q, el = document) => el.querySelector(q);
  const $$ = (q, el = document) => Array.from(el.querySelectorAll(q));
  const view = $('#view');
  const KEY = 'mn-stamps-v1', TKEY = 'mn-tasks-v1', CKEY = 'mn-cuts-v1';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const buzz = ms => { if (navigator.vibrate) navigator.vibrate(ms); };
  // 集章格：依店家分類畫小圖案（未蓋章＝淡色線稿，蓋章後＝紅色印章）
  const ICONS = {
    '冰品': '<path d="M5 11h14l-2.2 9H7.2z"/><path d="M6.5 11a5.5 5.5 0 0 1 11 0"/><path d="M12 5.5V3"/>',
    '甜點': '<path d="M4 9h13v4a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6z"/><path d="M17 10h1.5a2.5 2.5 0 0 1 0 5H16"/><path d="M8 3.5c-1 1.5 1 2 0 3.5M12 3.5c-1 1.5 1 2 0 3.5"/>',
    '餐酒': '<path d="M6 3h12l-1 7a5 5 0 0 1-10 0z"/><path d="M12 15v5M8 21h8M6.5 7h11"/>',
    '小吃': '<path d="M3 11h18a9 8 0 0 1-18 0z"/><path d="M7 7.5l10-5M9 8l10-4"/>',
    '農產': '<path d="M2.5 8h19a9.5 9.5 0 0 1-19 0z"/><path d="M5.5 8a6.5 6.5 0 0 0 13 0"/><path d="M9 11v.5M12 12.5v.5M15 11v.5"/>'
  };
  const recN = () => D.sounds.filter(s => s.src).length;      // 已換成實地錄音的段數
  const recNote = () => recN() === D.sounds.length ? '聲音為後龍實地錄音。'
    : recN() ? `${recN()} 段為後龍實地錄音，其餘 ${D.sounds.length - recN()} 段為示意音效（瀏覽器即時合成）。`
    : '目前為示意音效（瀏覽器即時合成），正式版會換成後龍實地錄音。';
  const stampIcon = cat => `<svg class="stamp-ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[cat] || ICONS['農產']}</svg>`;

  /* ---------- 紀錄 ---------- */
  const get = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } };
  const put = (k, o) => localStorage.setItem(k, JSON.stringify(o));
  const load = () => get(KEY), save = o => put(KEY, o);
  const count = () => Object.keys(load()).length;
  const tcount = () => Object.keys(get(TKEY)).length;
  const byId = id => D.stores.find(s => s.id === id);
  const pickOK = () => count() >= D.rules.coupon;   // 6 個店家章：抵用券或限量隱藏版徽章二選一；任務章只換抵用券
  const couponOK = () => count() >= D.rules.coupon || tcount() >= D.tasks.length;

  function addStamp(id) {
    const st = byId(id);
    if (!st) { toast('找不到這個章碼，請再確認一次'); return false; }
    const o = load();
    if (o[id]) { showStamp(st, true); return false; }
    o[id] = Date.now(); save(o); updateCount(); if (gladFor === id) gladFor = null;
    showStamp(st, false); return true;
  }
  function addTask(id) {
    const o = get(TKEY), t = D.tasks.find(x => x.id === id);
    if (o[id]) return false;
    o[id] = Date.now(); put(TKEY, o);
    S.beep(); buzz(60);
    openModal(`<div class="stamped">
      <img src="assets/xiaogualong.png" alt="" class="jump">
      <div class="seal task hit"><span>${esc(t.glyph)}</span><small>任務章</small></div>
      <h2 id="modalT">拿到任務章！</h2>
      <p><b>${esc(t.name)}</b><br>任務章 ${tcount()} / ${D.tasks.length}
      ${tcount() === D.tasks.length ? '<br><b class="red">三個任務章集滿，可以兌換 30 元抵用券！</b>' : ''}</p>
      <button class="btn full" data-close>繼續玩</button>
      <a class="btn ghost full" href="#/stamps" data-close>${tcount() === D.tasks.length ? '看我的兌換券' : '看我的集章'}</a></div>`, true);
    return true;
  }

  function updateCount() { $('#topCount').textContent = `${count()} / ${D.stores.length}`; }

  /* ---------- 示意地圖（SVG） ---------- */
  function mapSvg(pins, mode) {
    const p = pins.map(pt => mode === 'sound'
      ? `<g class="pin snd" data-id="${pt.id}" transform="translate(${pt.x},${pt.y})" tabindex="0" role="button" aria-label="${esc(pt.name)}">
           <circle r="15" class="pulse"/><circle r="11"/><path d="M-5-3h3l4-3v12l-4-3h-3z M4-3a4 4 0 0 1 0 6" /></g>`
      : `<g class="pin food${pt.done ? ' done' : ''}" data-id="${pt.id}" transform="translate(${pt.x},${pt.y})" tabindex="0" role="button" aria-label="${esc(pt.name)}">
           <path d="M0 0c-6-8-11-12-11-18a11 11 0 0 1 22 0c0 6-5 10-11 18z"/><text y="-14">${esc(pt.glyph)}</text></g>`).join('');
    return `<svg class="map" viewBox="0 0 360 440" role="img" aria-label="後龍示意地圖">
      <defs><pattern id="wv" width="24" height="10" patternUnits="userSpaceOnUse"><path d="M0 5q6-5 12 0t12 0" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1.4"/></pattern></defs>
      <rect width="360" height="440" fill="#F7F0DD"/>
      <path d="M0 0h78q-18 50 0 96t-8 110q-22 60 8 120t-12 114H0z" fill="#457E9A"/><path d="M0 0h78q-18 50 0 96t-8 110q-22 60 8 120t-12 114H0z" fill="url(#wv)" class="m-waves"/>
      <text x="20" y="250" class="m-sea">台灣海峽</text>
      <path d="M220 60q60-20 110 10t10 80q-40 30-100 10t-20-100z" fill="#7BB343" opacity=".55"/>
      <path d="M225 300q50-30 105 0t0 110q-50 25-100 0t-5-110z" fill="#7BB343" opacity=".55"/>
      <path d="M150 260q40-10 60 25t-30 50q-40 5-50-30t20-45z" fill="#EDD096" opacity=".7"/>
      <path d="M360 150q-60-8-110 4t-100-6q-40-4-80 2" fill="none" stroke="#8FB9CC" stroke-width="9" stroke-linecap="round"/>
      <text x="290" y="142" class="m-lbl">後龍溪</text>
      <path d="M150 0q10 110 20 190t-6 250" fill="none" stroke="#1E2A1F" stroke-width="3"/>
      <path d="M150 0q10 110 20 190t-6 250" fill="none" stroke="#fff" stroke-width="1.6" stroke-dasharray="6 6"/>
      <rect x="150" y="150" width="142" height="132" rx="22" fill="#fff" opacity=".85"/>
      <text x="158" y="276" class="m-lbl">後龍街區</text>
      <g transform="translate(170,190)"><rect x="-9" y="-6" width="18" height="12" rx="3" fill="#1E2A1F"/><text x="-13" y="4" class="m-lm" text-anchor="end">後龍車站</text></g>
      <g transform="translate(96,52)" fill="#1E2A1F"><path d="M-1 0h2l1 34h-4z"/><g class="m-mill">${[0, 120, 240].map(a => `<path d="M-1 0C-2.6-5-2-10 0-18 1.4-11 1.6-5 1 0z" transform="rotate(${a})"/>`).join('')}</g><circle r="2.4"/><text x="20" y="17" class="m-lm">好望角</text></g>
      <text x="96" y="404" class="m-lm">外埔漁港</text>
      <text x="300" y="300" class="m-lm" text-anchor="middle">灣寶</text>
      <text x="290" y="56" class="m-lm" text-anchor="middle">水尾</text>
      <g transform="translate(354,259)"><text class="m-lbl" text-anchor="end">往苗栗高鐵站 →</text></g>
      <text x="350" y="432" class="m-note" text-anchor="end">示意地圖・非實際比例</text>
      ${p}
    </svg>`;
  }

  /* ---------- 旗幟方格（零件照 市集旗幟/flags.html） ---------- */
  const C = { g2: '#2E7D46', g: '#6CAD32', r: '#E0636A', cr: '#FFFDF7', y: '#D5CB62', ink: '#1E2A1F' };
  const PART = {
    ball: (b, f) => `<circle cx="50" cy="50" r="36" fill="${f}"/><path d="${[-22.7, 0, 22.7].map(k => `M${50 + k} 10C${37.4 + k} 33.8 ${62.6 + k} 46.4 ${50 + k} 59S${42.8 + k} 78.8 ${50 + k} 90`).join('')}" fill="none" stroke="${b}" stroke-width="7"/>`,
    diag: (b, f) => `<path d="M-10 110L110-10" stroke="${f}" stroke-width="22"/>`,
    diag2: (b, f) => `<path d="M-10-10L110 110" stroke="${f}" stroke-width="22"/><path d="M55-10L110 45" stroke="${f}" stroke-width="10"/>`,
    dot: (b, f) => `<circle cx="50" cy="50" r="30" fill="${f}"/>`,
    ring: (b, f) => `<path d="M17 17h66v66h-66z" fill="${f}"/><circle cx="50" cy="50" r="19" fill="${b}"/>`,
    bars: (b, f) => `<path d="M14 0h16v100h-16zM42 10h16v90h-16zM70 0h16v100h-16z" fill="${f}"/>`,
    quarter: (b, f) => `<path d="M0 100V0A100 100 0 0 1 100 100z" fill="${f}"/>`,
    arcs: (b, f) => `<g fill="none" stroke="${f}" stroke-width="11">${[28, 56, 84].map(r => `<path d="M0 ${100 - r}A${r} ${r} 0 0 1 ${r} 100"/>`).join('')}</g>`,
    turbine: (b, f) => `<g fill="${f}"><path d="M46 40h8v60h-8z"/>${[12, 132, 252].map(a => `<path d="M46.2 4h7.6v36h-7.6z" transform="rotate(${a} 50 40)"/>`).join('')}<circle cx="50" cy="40" r="6.8"/></g>`,
    stamp: (b, f) => `<g fill="none" stroke="${f}"><circle cx="50" cy="50" r="36" stroke-width="7"/><circle cx="50" cy="50" r="25" stroke-width="3" stroke-dasharray=".1 6" stroke-linecap="round"/></g><path d="M34 47A16 16 0 0 0 66 47z" fill="${f}"/>`,
    slice: (b, f) => `<path d="M4 30A46 46 0 0 0 96 30z" fill="${C.g}"/><path d="M10.4 30A39.6 39.6 0 0 0 89.6 30z" fill="${C.cr}"/><path d="M14 30A36 36 0 0 0 86 30z" fill="${C.r}"/><g fill="${C.ink}">${[[38.5, 41, -15], [50, 48, 0], [61.5, 41, 15], [45, 57, -6], [55.5, 57, 7]].map(([x, y, a]) => `<rect x="${x - 2.2}" y="${y - 4}" width="4.4" height="8.5" rx="2.2" transform="rotate(${a} ${x} ${y})"/>`).join('')}</g><path d="M0 82h100v18H0z" fill="${f}"/><path d="M55 100L100 55" stroke="${f}" stroke-width="11"/>`
  };
  // cells：[欄, 列, 大小, 零件, 底色, 圖色]
  const tiles = (w, h, cells) => `<svg class="tile" viewBox="0 0 ${w * 100} ${h * 100}" aria-hidden="true">${cells.map(([x, y, s, p, b, f]) => `<svg x="${x * 100}" y="${y * 100}" width="${s * 100}" height="${s * 100}" viewBox="0 0 100 100"><path d="M0 0h100v100H0z" fill="${C[b]}"/>${PART[p](C[b], C[f])}</svg>`).join('')}</svg>`;

  /* ---------- 西瓜圖（切西瓜、挑瓜共用；瓜紋同 Logo 的西瓜球） ---------- */
  // 小瓜龍同款：深綠瓜身＋手繪波浪紋
  let melonN = 0;
  const melonWhole = () => { const id = 'mw' + melonN++; return `<svg class="melon" viewBox="-76 -88 152 162" aria-hidden="true">
      <path d="M-2-62Q-4-76 8-81" fill="none" stroke="#1E2A1F" stroke-width="8" stroke-linecap="round"/>
      <clipPath id="${id}"><ellipse rx="66" ry="63"/></clipPath><ellipse rx="66" ry="63" fill="#26753A"/>
      <g clip-path="url(#${id})" fill="none" stroke="#145F35" stroke-width="10" stroke-linecap="round"><path d="M-14-62Q-50-44-44-14T-46 26-30 60M0-62Q-16-30-6-8T-12 30-2 64M14-62Q40-40 34-12T38 24 24 60M44-50Q66-20 58 6T54 40"/></g>
      <path d="M-49-19Q-41-39-24-48" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".8"/>
      <ellipse rx="66" ry="63" fill="none" stroke="#1E2A1F" stroke-width="7"/></svg>`; };
  const slice = (flesh = '#E0636A', seeds = true) => `<path d="M-62 0A62 62 0 0 0 62 0Z" fill="#26753A"/><path d="M-54 0A54 54 0 0 0 54 0Z" fill="#F3F7E9"/><path d="M-49 0A49 49 0 0 0 49 0Z" fill="${flesh}"/>
      ${seeds ? `<g fill="#1E2A1F">${[[-26, 13, 20], [0, 13, 0], [26, 13, -20], [-13, 29, 10], [13, 29, -10]].map(([x, y, a]) => `<path d="M0-5Q4.4 3 0 5-4.4 3 0-5z" transform="translate(${x} ${y}) rotate(${a})"/>`).join('')}</g>` : ''}
      <path d="M-62 0A62 62 0 0 0 62 0Z" fill="none" stroke="#1E2A1F" stroke-width="4" stroke-linejoin="round"/>`;

  /* ---------- 每家店的招牌品項插圖（也是集章圖案） ---------- */
  const ink = 'stroke="#1E2A1F" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';
  const wedge = (x, y, k = 1, a = 0) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${k})"><path d="M-20 0A20 20 0 0 0 20 0Z" fill="#6CAD32"/><path d="M-14 0A14 14 0 0 0 14 0Z" fill="#E0636A" stroke="none"/><path d="M-6 5v2M0 7v2M6 5v2" stroke-width="3"/></g>`;
  // 瓜紋：順著瓜形、往上下兩端收攏的深色條紋（rx、ry 是瓜的半徑）
  const rind = (rx, ry, c) => { const cr = (a, b) => [1, -1].map(s => `<path d="M0-${ry}A${rx * a} ${ry} 0 0 ${s > 0 ? 1 : 0} 0 ${ry}A${rx * b} ${ry} 0 0 ${s > 0 ? 0 : 1} 0-${ry}z" fill="${c}"/>`).join(''); return `<path d="M0-${ry}Q${rx * .2} 0 0 ${ry}Q${-rx * .2} 0 0-${ry}z" fill="${c}"/>${cr(.56, .34)}${cr(.96, .78)}`; };
  const FOOD = {
    MN01: `<path d="M58 30L66 6h12" fill="none"/><path d="M28 38h44l-6 50H34z" fill="#E0636A"/><path d="M22 38a28 22 0 0 1 56 0z" fill="#fff"/><path d="M36 24l10-12 6 14z" fill="#D5CB62"/><path d="M38 52l2 22" stroke="#fff" fill="none"/>`,
    MN02: `<path d="M24 20h50c0 26-9 38-25 38S24 46 24 20z" fill="#fff"/><path d="M27 34h44c-3 16-10 24-22 24S30 50 27 34z" fill="#E0636A" stroke="none"/><path d="M24 20h50c0 26-9 38-25 38S24 46 24 20zM49 58v28M33 88h32" fill="none"/>${wedge(74, 20, .8, -30)}<path d="M42 42v1M52 46v1" stroke="#fff"/>`,
    MN03: `<ellipse cx="50" cy="55" rx="42" ry="35" fill="#8CC766"/><g transform="translate(50 55)" stroke="none">${rind(41, 34, '#2E7D46')}</g><ellipse cx="50" cy="55" rx="42" ry="35" fill="none"/><path d="M50 20q-1-10 9-13" fill="none"/>`,
    MN04: `<path d="M16 44h50v22a20 20 0 0 1-20 20H36a20 20 0 0 1-20-20z" fill="#fff"/><path d="M66 50h6a10 10 0 0 1 0 20h-7" fill="none"/><path d="M20 50h42v5H20z" fill="#8A5A3C" stroke="none"/><path d="M30 32q-6-7 0-14M44 32q-6-7 0-14" fill="none"/>${wedge(72, 26, .85, 20)}`,
    MN05: `<path d="M28 30l4-16 10 12M60 26l10-12 4 16" fill="#E0636A"/><path d="M12 68a38 42 0 0 1 76 0q0 12-10 12H22q-10 0-10-12z" fill="#A9C95B"/><path d="M26 42l44 36M46 28l38 32M74 42L30 78M54 28L16 60" fill="none" stroke="#2E7D46" stroke-width="3"/><path d="M40 60v3M60 60v3" stroke-width="6"/>`,
    MN06: `<path d="M16 40h68v44H16z" fill="#D5CB62"/><path d="M10 28h80v14H10z" fill="#E0636A"/><path d="M44 28h12v56H44z" fill="#fff"/><path d="M50 28C30 26 26 8 38 10s12 18 12 18 0-16 12-18 8 16-12 18z" fill="#6CAD32"/>`,
    MN07: `<path d="M20 52C18 30 34 12 50 12s32 18 30 40z" fill="#fff"/><path d="M27 34c6-14 14-22 23-22s18 8 23 22c-6 8-10-2-16 4s-10-4-16 2-10 0-14-6z" fill="#E0636A"/><path d="M12 52h76c0 20-14 30-28 30H40C26 82 12 72 12 52z" fill="#7FAFC6"/><path d="M36 90h28" fill="none"/>`,
    MN08: `<path d="M10 46h80c0 24-16 38-30 38H40C26 84 10 70 10 46z" fill="#2E7D46"/><ellipse cx="50" cy="46" rx="40" ry="14" fill="#F3E3B4"/><path d="M30 44q8-10 18-4t16 4" fill="#fff"/><circle cx="62" cy="46" r="5" fill="#E0636A"/><circle cx="42" cy="51" r="5" fill="#E0636A"/><path d="M70 36L86 12" fill="none"/>`,
    MN09: `<path d="M34 24q-6-6 0-13M50 22q-6-6 0-13" fill="none"/><path d="M58 46l14-26 6 10 12-2-12 20z" fill="#7FAFC6"/><path d="M10 46h80c0 24-16 38-30 38H40C26 84 10 70 10 46z" fill="#457E9A"/><path d="M14 46h72" stroke="#fff"/><path d="M10 46h80" fill="none"/><path d="M28 62q6-6 12 0t12 0 12 0 8-2" fill="none" stroke="#fff" stroke-width="3"/>`,
    MN10: `<path d="M40 10h20v14H40z" fill="#fff"/><path d="M40 24h20q12 8 12 22v36a6 6 0 0 1-6 6H34a6 6 0 0 1-6-6V46q0-14 12-22z" fill="#E0636A"/><path d="M28 50h44v22H28z" fill="#fff"/><path d="M50 68q-12-4-8-14 12 0 8 14zM52 68q12-2 9-11-9 0-9 11z" fill="#6CAD32" stroke-width="3"/>`,
    MN11: `<path d="M22 50a28 34 0 0 1 56 0" fill="none"/>${wedge(38, 34, 1, 12)}${wedge(62, 36, 1, -14)}<path d="M12 50h76l-8 34H20z" fill="#D9A55B"/><path d="M16 66h68M36 50l4 34M64 50l-4 34" fill="none" stroke-width="3"/>`,
    MN12: `<path d="M30 30h40l-4 58H34z" fill="#fff"/><path d="M31 42h38l-3 46H34z" fill="#D5CB62" stroke="none"/><path d="M32 60h36l-2 28H34z" fill="#E0636A" stroke="none"/><path d="M30 30h40l-4 58H34z" fill="none"/><path d="M50 56L66 14" fill="none"/><path d="M44 16q22-18 42 10z" fill="#6CAD32"/>`
  };
  const food = id => `<svg class="food" viewBox="0 0 100 100" aria-hidden="true"><g ${ink}>${FOOD[id]}</g></svg>`;

  /* ---------- 首頁：從海邊走到瓜田的集章地圖 ---------- */
  const WALK = ['MN04', 'MN09', 'MN02', 'MN05', 'MN08', 'MN01', 'MN07', 'MN10', 'MN12', 'MN06', 'MN11', 'MN03'];
  const WKEY = 'mn-want-v1';
  const walkXY = i => { const r = Math.floor(i / 3), c = r % 2 ? 2 - i % 3 : i % 3; return [[64, 180, 296][c], [96, 276, 446, 614][r] + (c === 1 ? 12 : 0)]; };
  const nextStop = () => { const o = load(), w = get(WKEY); return WALK.find(id => w[id] && !o[id]) || WALK.find(id => !o[id]); };
  /* 地圖景物：連排街屋、田裡的西瓜（同色系、無黑框） */
  const shop = (x, w, h, top, wall, awn) => {
    const b = 401, y = b - h, m = x + w / 2, n = 4, a = w / n;
    const roof = { arch: `<path d="M${x} ${y + 1}v-4h${w * .22}q${w * .06}-9 ${w * .28}-9t${w * .28} 9h${w * .22}v4z" fill="${wall}"/><circle cx="${m}" cy="${y - 4}" r="2.2" fill="#F8F1DC"/>`,
      flat: `<path d="M${x} ${y + 1}v-5h5v2h${w - 10}v-2h5v5z" fill="${wall}"/>`,
      tile: `<path d="M${x - 1} ${y + 2}l5-9h${w - 8}l5 9z" fill="#C98F7C"/>` }[top];
    return `<g>${roof}<path d="M${x} ${y}h${w}v${h}h-${w}z" fill="${wall}"/><path d="M${x} ${y + 1}h${w}v2.500h-${w}z" fill="#BFA874" opacity=".6"/>
      ${[x + w * .28, x + w * .72].map(c => `<path d="M${c - 3.5} ${y + 15}v-5a3.5 3.5 0 0 1 7 0v5z" fill="#F8F1DC"/><path d="M${c} ${y + 7}v8" stroke="${wall}"/>`).join('')}
      <path d="M${x + 4} ${b - 10}h${w - 8}v10h-${w - 8}z" fill="#A98F5E"/><path d="M${m - 3} ${b - 10}h6v10h-6z" fill="#F8F1DC"/>
      ${Array.from({ length: n }, (_, i) => `<path d="M${x + i * a} ${b - 17}h${a}v5a${a / 2} ${a / 2} 0 0 1-${a} 0z" fill="${i % 2 ? '#F8F1DC' : awn}"/>`).join('')}</g>`;
  };
  const street = () => [[30, 34, 36, 'tile', '#DCC892', '#D98F86'], [64, 32, 38, 'arch', '#E4D3A2', '#8FAF7A'], [96, 34, 34, 'flat', '#D5BF87', '#D98F86'], [130, 32, 29, 'flat', '#E4D3A2', '#7FA3B0'], [162, 36, 29, 'tile', '#D9C48D', '#D98F86'], [198, 32, 29, 'flat', '#E4D3A2', '#8FAF7A'], [230, 34, 36, 'tile', '#D5BF87', '#7FA3B0'], [264, 32, 38, 'arch', '#E4D3A2', '#D98F86'], [296, 34, 34, 'flat', '#DCC892', '#8FAF7A']].map(a => shop(...a)).join('');
  const leaf = (x, y, a, k) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${k})"><path d="M0 0C-5-3-9-3-10-8-6-9-5-10-7-15-2-15-1-17 0-21 1-17 2-15 7-15 5-10 6-9 10-8 9-3 5-3 0 0z" fill="#5E9A48"/><path d="M0 0v-15M0-6l-5-3M0-6l5-3" fill="none" stroke="#9CC46C" stroke-width="1.2" stroke-linecap="round"/></g>`;
  const fieldMelon = (x, y, k, f = 1) => `<g transform="translate(${x} ${y}) scale(${k * f} ${k})"><path d="M-34 14h66" stroke="#7DA94F" stroke-width="4" stroke-linecap="round"/>
      <path d="M0-14q-1-7-8-7t-13 6-12 3" fill="none" stroke="#4F8F45" stroke-width="2.4" stroke-linecap="round"/>${leaf(-17, -13, -20, .62)}
      <ellipse rx="19" ry="15" fill="#8CC766"/>${rind(19, 15, '#3F7F45')}
      <g transform="translate(30 6) rotate(-8)"><path d="M-11-4A11 11 0 0 0 11-4z" fill="#4F8F45"/><path d="M-9-4A9 9 0 0 0 9-4z" fill="#F3F7E9"/><path d="M-7.5-4A7.5 7.5 0 0 0 7.5-4z" fill="#DE7B7F"/></g></g>`;
  const mill = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})" fill="#fff"><path d="M-2.5 0h5v44h-5z"/><g class="spin">${[0, 120, 240].map(a => `<path d="M-2.5 0L0-26 2.5 0z" transform="rotate(${a})"/>`).join('')}</g><circle r="3.5"/></g>`;
  const trail = 'M-36 98C10 86 34 96 64 96S140 108 180 108 260 96 296 96C398 96 398 276 296 276S220 288 180 288 100 276 64 276C-38 276-38 446 64 446S140 458 180 458 260 446 296 446C398 446 398 614 296 614S220 626 180 626 100 614 64 614';
  /* ---------- 兌換券：三張後龍郵票，風景取自首頁集章地圖的三區 ---------- */
  let gift = 'cash';          // 二選一目前看的是哪一張
  const PRIZE = { cash: ['市集抵用券', '海邊'], badge: ['隱藏版徽章', '車站街區'], gacha: ['巨型扭蛋', '瓜田'] };
  // 郵票齒孔外框：340 × 280，每 20 一個齒，四個角留 14 的直邊
  const PERF = (() => { const e = (n, d, s, a) => d + s * 14 + Array(n).fill(a).join(d + s * 8) + d + s * 14; return 'M0 0' + e(16, 'h', 1, 'a6 6 0 0 0 12 0') + e(13, 'v', 1, 'a6 6 0 0 0 0 12') + e(16, 'h', -1, 'a6 6 0 0 0-12 0') + e(13, 'v', -1, 'a6 6 0 0 0 0-12') + 'z'; })();
  const dragonPic = (cx, cy, w, dark) => `<svg x="${cx - w / 2}" y="${cy - w / 2}" width="${w}" height="${w}" viewBox="180 215 680 690"><image href="assets/xiaogualong.png" width="1035" height="1121"${dark ? ' style="filter:brightness(0)"' : ''}/></svg>`;
  // 扭蛋：透明上蓋裡裝一顆西瓜
  const capsule = (cx, cy, r) => `<g stroke="#1E2A1F" stroke-width="3"><circle cx="${cx}" cy="${cy}" r="${r}" fill="#E4F1F4"/><svg x="${cx - r * .66}" y="${cy - r * .86}" width="${r * 1.32}" height="${r * 1.4}" stroke="none">${melonWhole().replace('<svg class="melon"', '<svg width="100%" height="100%"')}</svg>
      <path d="M${cx - r} ${cy}A${r} ${r} 0 0 0 ${cx + r} ${cy}z" fill="#D9646B"/><path d="M${cx - r} ${cy}h${2 * r}l${-r * .02} ${r * .17}h${-r * 1.96}z" fill="#FFFDF7"/></g><path d="M${cx - r * .76} ${cy - r * .28}A${r * .81} ${r * .81} 0 0 1 ${cx - r * .34} ${cy - r * .73}" fill="none" stroke="#fff" stroke-width="${r * .1}" stroke-linecap="round"/>`;
  const stampScene = kind => {
    const way = 'M-10 146C50 126 100 158 154 146S258 128 318 146', T = (x, y, s, w, f, a = 'start') => `<text x="${x}" y="${y}" font-size="${s}" fill="${f}" text-anchor="${a}">${w}</text>`;
    const road = `<path d="${way}" fill="none" stroke="#fff" stroke-width="14"/><path d="${way}" fill="none" stroke="#D9B98A" stroke-width="3" stroke-dasharray="1 10" stroke-linecap="round"/>`;
    if (kind === 'cash') return `<path d="M0 0h308v170H0z" fill="#F1E6C8"/><path d="M0 0h308v122q-77 9-154 0T0 122z" fill="#E3CE98"/><path d="M0 0h308v115q-77 9-154 0T0 115z" fill="#3F7690"/>
      <g fill="none" stroke="#6496AD" stroke-width="2.5" stroke-linecap="round">${[[150, 20], [262, 26], [18, 98], [128, 96], [250, 52]].map(([x, y]) => `<path d="M${x} ${y}q6-6 12 0t12 0 12 0"/>`).join('')}</g>
      ${mill(176, 44, 1)}${mill(204, 34, 1.25)}<path d="M112 86h34l-7 11h-20z" fill="#fff"/><path d="M128 84V64l14 20z" fill="#E98A8F"/>${road}${dragonPic(256, 108, 82)}
      ${T(14, 58, 58, '30', '#fff')}${T(85, 58, 22, '元', '#fff')}${T(16, 84, 17, '市集抵用券', '#fff')}`;
    if (kind === 'badge') return `<path d="M0 0h308v170H0z" fill="#F1E6C8"/><g transform="translate(-26 -276)">${street()}</g><path d="M0 125h308" stroke="#CDBA88" stroke-width="3"/><path d="M0 0h308v170H0z" fill="#1D3446" opacity=".74"/>
      ${[[150, 24], [182, 60], [24, 84], [126, 74], [292, 22]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.2" fill="#F4DF7A"/>`).join('')}<circle cx="238" cy="76" r="52" fill="#F4DF7A"/><g opacity=".5">${road}</g>
      ${dragonPic(238, 90, 104, 1)}${T(238, 121, 35, '?', '#F4DF7A', 'middle')}${T(14, 40, 25, '隱藏版徽章', '#F4DF7A')}${T(15, 62, 14.5, '限量，送完為止', '#fff')}`;
    return `<path d="M0 0h308v170H0z" fill="#F1E6C8"/><path d="M0 24q77-11 154 0t154 0v150H0z" fill="#9CC46C"/><g fill="none" stroke="#86B255" stroke-width="5">${[48, 74, 100, 126, 170].map(y => `<path d="M0 ${y}q77-11 154 0t154 0"/>`).join('')}</g>
      ${road}${fieldMelon(52, 116, .95)}${fieldMelon(132, 116, .7)}${capsule(238, 86, 60)}${T(14, 52, 31, '巨型扭蛋', '#1E2A1F')}${T(15, 77, 14.5, '抽一次，頭獎大西瓜', '#1E2A1F')}`;
  };
  const ticket = kind => {
    const st = Object.values(load()).sort((a, b) => a - b), tk = Object.values(get(TKEY)).sort((a, b) => a - b), at = (l, n) => l.length >= n ? l[n - 1] : Infinity;
    const code = String(Math.floor(Math.min(...st, ...tk) / 1000) % 10000).padStart(4, '0');
    const d = new Date(kind === 'gacha' ? at(st, D.rules.gacha) : Math.min(at(st, D.rules.coupon), kind === 'cash' ? at(tk, D.tasks.length) : Infinity)), day = `${d.getMonth() + 1}.${d.getDate()}`;
    return `<svg class="tk" viewBox="-2 -2 344 289" role="img" aria-label="${PRIZE[kind][0]}兌換券，兌換碼 MN-${code}，${day} 集滿，限當日到市集服務台兌換">
      <path d="${PERF}" transform="translate(0 3.5)" fill="#1E2A1F"/><path d="${PERF}" fill="#FFFDF7" stroke="#1E2A1F" stroke-width="1.8" stroke-linejoin="round"/>
      <svg x="16" y="16" width="308" height="170" viewBox="0 0 308 170">${stampScene(kind)}</svg><path d="M16 16h308v170H16z" fill="none" stroke="#1E2A1F" stroke-width="2.5"/>
      <text x="18" y="221" font-size="29">MN-${code}</text><text x="19" y="243" font-size="14">到市集服務台出示這張郵票</text><text x="19" y="263" font-size="13" fill="#5D6658">後龍夏日西瓜市集・限當日</text>
      <g class="tk-mark" fill="none" stroke="#C8434A"><circle cx="281" cy="221" r="36" fill="#FFFDF7" stroke-width="3.5"/><circle cx="281" cy="221" r="29.5" stroke-width="1.6"/><g fill="#C8434A" stroke="none" text-anchor="middle"><text x="281" y="211" font-size="11.5">${PRIZE[kind][1]}</text><text x="281" y="229" font-size="18">${day}</text><text x="281" y="242" font-size="10.5">集滿</text></g></g></svg>`;
  };
  // 獎勵攤位：棚下 12 片西瓜旗＝12 個店家章；獎品還沒拿到是空白輪廓，達成才上色
  function rewardStall(n, tn) {
    const R = D.rules, left = [R.coupon - n, D.tasks.length - tn, R.gacha - n], ok = left.map(l => l <= 0);
    const L = on => on ? 'stroke="#1E2A1F" stroke-width="2.2"' : 'stroke="#A8946B" stroke-width="2" stroke-dasharray="4 3"', pale = '#F6F0DF', dim = '#A8946B';
    const awning = Array.from({ length: 10 }, (_, i) => `<path d="M${i * 34} -2h34v31a17 14 0 0 1-34 0z" fill="${i % 2 ? '#FFFDF7' : '#D9646B'}" stroke="#1E2A1F" stroke-width="2"/>`).join('');
    const fy = x => 53 + Math.sin(Math.PI * x / 340) * 7;
    const flags = D.stores.map((_, i) => { const x = 30 + i * 25.45, on = i < n, k = i + 1 === R.coupon || i + 1 === R.gacha ? 1.25 : 1;
      return `<g transform="translate(${x.toFixed(1)} ${fy(x).toFixed(1)}) scale(${k})"><g${on && i >= stallSeen ? ' class="lit"' : ''}>${on ? `<path d="M-10 0A10 10 0 0 0 10 0z" fill="#2E7D46"/><path d="M-7.6 0A7.6 7.6 0 0 0 7.6 0z" fill="#E0636A"/><path d="M-3 2.4v1.8M0 3.6v1.8M3 2.4v1.8" stroke="#1E2A1F" stroke-width="1.3" stroke-linecap="round"/>` : ''}<path d="M-10 0A10 10 0 0 0 10 0z" fill="${on ? 'none' : pale}" stroke="${on ? '#1E2A1F' : dim}" stroke-width="1.6" stroke-linejoin="round"/></g></g>`; }).join('');
    const stamp = `<g transform="translate(20 103) scale(.2)"><path d="${PERF}" fill="${ok[0] ? '#FFFDF7' : pale}" stroke="${ok[0] ? '#1E2A1F' : dim}" stroke-width="10"/>${ok[0] ? '<path d="M28 28h284v224H28z" fill="#3F7690"/><path d="M28 172q71-22 142 0t142 0v80H28z" fill="#E3CE98"/>' : ''}<text x="170" y="${ok[0] ? 150 : 184}" font-size="124" fill="${ok[0] ? '#fff' : dim}" text-anchor="middle">30</text></g>`;
    const badge = `<circle cx="96" cy="139" r="20" fill="${ok[0] ? '#F4DF7A' : pale}" ${L(ok[0])}/>${ok[0] ? dragonPic(96, 138, 34, 1) : ''}<text x="96" y="${ok[0] ? 149 : 146}" font-size="${ok[0] ? 13 : 20}" fill="${ok[0] ? '#F4DF7A' : dim}" text-anchor="middle">?</text>`;
    const coupon = `<path d="M137 129h66v9a7 7 0 0 0 0 14v9h-66v-9a7 7 0 0 0 0-14z" fill="${ok[1] ? '#D5CB62' : pale}" ${L(ok[1])}/><text x="170" y="153" font-size="22" fill="${ok[1] ? '#1E2A1F' : dim}" text-anchor="middle">30</text>`;
    const ball = ok[2] ? capsule(280, 123, 36) : `<circle cx="280" cy="123" r="36" fill="${pale}" ${L(0)}/><path d="M244 123h72" ${L(0)}/><text x="280" y="114" font-size="25" fill="${dim}" text-anchor="middle">?</text>`;
    const col = (i, name, need, go) => `<li><${ok[i] ? `button class="tag on" data-go="${go}" aria-label="${name.replace('<br>', '')}可以領，看兌換券"` : 'span class="tag"'}>${ok[i] ? '可以領' : `還差 ${left[i]} 個`}</${ok[i] ? 'button' : 'span'}><strong>${name}</strong><small>${need}</small></li>`;
    return `<div class="booth"><svg class="stall" viewBox="0 0 340 172" role="img" aria-label="獎勵攤位：店家章 ${n} / ${D.stores.length}，任務章 ${tn} / ${D.tasks.length}">
      <path d="M0 0h340v172H0z" fill="#D3E3E5"/><path d="M0 122q85-16 170 0t170 0v60H0z" fill="#9CC46C"/><g fill="none" stroke="#86B255" stroke-width="4"><path d="M0 140q85-16 170 0t170 0"/></g>
      <g fill="#A57F56" stroke="#1E2A1F" stroke-width="2"><path d="M4 20h9v150H4zM327 20h9v150h-9z"/></g>
      <path d="M8 ${fy(8)}${Array.from({ length: 28 }, (_, i) => `L${20 + i * 11.4} ${fy(20 + i * 11.4).toFixed(1)}`).join('')}" fill="none" stroke="#1E2A1F" stroke-width="1.6"/>${flags}${awning}
      <g class="keeper up">${bossPic()}</g><g class="good" data-g="0">${stamp}${badge}</g><g class="good" data-g="1">${coupon}</g><g class="good" data-g="2">${ball}</g>
      <path d="M0 160h340v14H0z" fill="#C99F6C"/><path d="M0 160h340" stroke="#1E2A1F" stroke-width="2.2"/></svg>
      <button class="hit" data-good="0" style="left:5%;width:30%" aria-label="看抵用券和徽章"></button><button class="hit" id="bossHit" style="left:37%;width:26%" aria-label="戳一下小瓜龍老闆"></button><button class="hit" data-good="1" style="left:39%;width:22%;top:74%" aria-label="看任務章的 30 元抵用券"></button><button class="hit" data-good="2" style="left:69%;width:26%" aria-label="看巨型扭蛋"></button>
      <button class="drg-say" id="bossSay" aria-live="polite" hidden></button></div>
      <ul class="counter">${col(0, '抵用券<br>或徽章', `店家章 ${R.coupon} 個<br>徽章限量`, "tk")}${col(1, '30 元<br>抵用券', `任務章 ${D.tasks.length} 個<br>玩遊戲拿`, "cash")}${col(2, '巨型<br>扭蛋', `店家章 ${R.gacha} 個<br>頭獎大西瓜`, "gacha")}</ul>`;
  }
  /* ---------- 隱藏小遊戲：戳老闆滿 10 下打開；30 秒內抓到 10 次放彩蛋，老闆從此戴瓜皮帽（過關後不再出現） ---------- */
  const EKEY = 'mn-egg-v1', HUNT = 10, HUNT_S = 30; let hatNew = false;
  // 帽子存兩份（localStorage＋cookie），少了一份就用另一份補回；「清除紀錄」不會清掉帽子
  const saveHat = () => {
    try { put(EKEY, { hat: 1 }); } catch (e) { /* 存不進去時靠 cookie */ }
    document.cookie = `${EKEY}=1; max-age=31536000; path=${location.pathname.replace(/[^/]*$/, '')}; samesite=lax`;
  };
  const hasHat = () => !!get(EKEY).hat || document.cookie.split('; ').includes(EKEY + '=1');
  if (hasHat()) saveHat();
  const hat = () => `<g transform="translate(171 92) rotate(-7)" stroke="#1E2A1F" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="M0-16q0-5 4-6" fill="none"/><path d="M-16 0A16 16 0 0 1 16 0z" fill="#6CAD32"/><path d="M-6-14.500Q-10-7-9 0M6-14.500Q10-7 9 0M0-16V0" fill="none" stroke="#26753A" stroke-width="2.6"/><path d="M-16 0A16 16 0 0 1 16 0z" fill="none"/><path d="M-20 0H20" stroke-width="5.5"/><path d="M-19 0H19" stroke="#E0636A" stroke-width="2.6"/></g>`;
  const bossPic = on => dragonPic(170, 106, 76) + (on || hasHat() ? hat() : '');
  function openHunt() {
    if (hasHat()) return;
    openModal(`<div class="hunt hunting"><h2 id="modalT">來抓我啊！</h2><p class="hunt-m" aria-live="polite">${HUNT_S} 秒抓到 ${HUNT} 次，有驚喜</p>
      <div class="hunt-s"><span class="hunt-n">${'<i></i>'.repeat(HUNT)}</span><b>${HUNT_S}</b></div>
      <div class="hunt-f">${Array.from({ length: 9 }, (_, i) => `<button class="hole" data-h="${i}" aria-label="第 ${i + 1} 個洞"><svg viewBox="0 0 100 92">${i ? '' : '<clipPath id="holeClip"><path d="M-10-30H110V70H89A39 14 0 0 1 11 70H-10z"/></clipPath>'}
        <ellipse cx="50" cy="70" rx="39" ry="14" fill="#5B4630" stroke="#1E2A1F" stroke-width="2.5"/><g clip-path="url(#holeClip)"><g class="crit"></g></g><path d="M11 70A39 14 0 0 0 89 70" fill="none" stroke="#1E2A1F" stroke-width="2.5"/></svg></button>`).join('')}</div></div>`);
    const el = $('.hunt', mbody), holes = $$('.hole', el), msg = $('.hunt-m', el), sec = $('.hunt-s b', el), on = () => el.isConnected && !modal.hidden && el.classList.contains("hunting");
    let got = 0, cur = null, kind = '', prev = -1, timer = 0, end = 0;
    const later = (f, ms) => { clearTimeout(timer); timer = setTimeout(() => { if (on()) f(); }, ms); };
    const hide = () => { if (cur) cur.classList.remove('up', 'bonk'); cur = null; later(show, 240); };
    const show = () => {
      let i; do { i = Math.floor(Math.random() * 9); } while (i === prev); prev = i;
      kind = kind !== 'melon' && got && Math.random() < .22 ? 'melon' : 'dragon'; cur = holes[i]; cur.classList.remove('bonk');
      $('.crit', cur).innerHTML = kind === 'melon' ? `<svg x="22" y="22" width="56" height="60">${melonWhole()}</svg>` : dragonPic(50, 46, 66);
      void cur.offsetWidth; cur.classList.add('up'); later(hide, Math.max(680, 1200 - got * 45));
    };
    const tap = h => {
      if (!on()) return;
      if (h !== cur || h.classList.contains('bonk')) { S.knock(150, 0.06, 0.15); return; }
      h.classList.add('bonk');
      if (kind === 'melon') { S.knock(200, 0.22, 0.5); msg.textContent = '那是真的西瓜啦！'; return later(hide, 380); }
      got++; $$('.hunt-n i', el)[got - 1].classList.add('on'); S.knock(420 + got * 45, 0.1, 0.4); buzz(25);
      msg.textContent = got === HUNT ? '抓到了！' : ['抓到了！', '唉唷！', '好快！', '再來啊～'][got % 4] + `（${got} / ${HUNT}）`;
      if (got < HUNT) return later(hide, 300);
      saveHat(); hatNew = true;                               // 抓到的瞬間就存，馬上關掉也不會不見
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
      el.classList.remove("hunting"); clearInterval(tick); setTimeout(() => { if (el.isConnected && !modal.hidden) egg(); }, 650);
    };
    holes.forEach(h => { h.onpointerdown = e => { e.preventDefault(); tap(h); }; h.onclick = e => { if (!e.detail) tap(h); }; });
    const tick = setInterval(() => {
      if (!on()) return clearInterval(tick);
      if (!end) return;
      const s = Math.max(0, Math.ceil((end - Date.now()) / 1000)); sec.textContent = s; sec.classList.toggle('low', s <= 5);
      if (s) return;
      clearInterval(tick); clearTimeout(timer); el.classList.remove("hunting"); S.ding(false);
      $('#modalT').textContent = '小瓜龍溜走了！'; msg.textContent = `抓到 ${got} 次，再快一點就有驚喜`;
      $('.hunt-f', el).outerHTML = `<div class="hunt-e"><svg viewBox="128 62 84 84">${bossPic()}</svg><button class="btn full" id="again">再抓一次</button><button class="btn ghost full" data-close>回攤位</button></div>`; $('#again').onclick = openHunt;
    }, 200);
    setTimeout(() => { if (on()) { end = Date.now() + HUNT_S * 1000; show(); } }, 900);
  }
  function egg() {
    openModal(`<div class="egg"><div class="egg-r" aria-hidden="true">${Array.from({ length: 26 }, (_, i) => `<svg viewBox="-66 -6 132 74" style="left:${(i * 37) % 100}%;width:${24 + i % 4 * 7}px;animation-delay:${(i % 9) * .17}s;animation-duration:${1.7 + i % 5 * .28}s;--r:${i % 2 ? 300 : -260}deg">${slice()}</svg>`).join('')}</div>
      <div class="egg-p"><i></i><svg viewBox="122 56 96 92">${bossPic(1)}</svg></div>
      <h2 id="modalT">抓到 ${HUNT} 次，服了你！</h2><p>你是<b>抓瓜龍高手</b>。<br>以後老闆會戴瓜皮帽迎接你。</p>
      <button class="btn full" data-close>回攤位看看</button></div>`);
    S.ding(true); setTimeout(() => S.crack(), 380); buzz([40, 40, 40, 40, 120]);
  }
  /* ---------- 攤位老闆小瓜龍：開店招呼、戳牠會聊天、點獎品會介紹 ---------- */
  let stallSeen = count(), bossN = 0, bossGrab = 0, bossPoke = 0, bossTimer = 0;
  function boss() {
    const box = $('.booth'); if (!box) return;
    const k = $('.keeper', box), b = $('#bossSay'), n = count(), tn = tcount(), R = D.rules, T = D.tasks.length, fresh = n - stallSeen; stallSeen = n;
    const act = c => { k.classList.remove('up', 'poke', 'left', 'right', 'joy'); void k.getBoundingClientRect(); k.classList.add(c); };
    // go：對話框可以按，帶去店家或玩瓜
    const say = (text, go) => {
      b.textContent = text + (go ? ' →' : ''); b.disabled = !go; b.hidden = false; delete b.dataset.store; b.onclick = null;
      if (go && go[0] === '#') b.onclick = () => { location.hash = go; }; else if (go) b.dataset.store = go;
      clearTimeout(bossTimer); bossTimer = setTimeout(() => { b.hidden = true; }, go ? 6000 : 3600);
    };
    const progress = () => n >= R.gacha ? '12 家都逛完了，你是大老饕！' : n >= R.coupon ? `再 ${R.gacha - n} 個章，就能抽大扭蛋` : `再 ${R.coupon - n} 個章，就能選獎品`;
    const chat = ['今天的瓜都很甜喔！', '別一直戳，我在看店啦～', '不可以把我抓起來喔！', '聽說拍起來低低的瓜最好吃'];
    setTimeout(() => {
      if (!box.isConnected || !modal.hidden || !b.hidden || box.classList.contains('away')) return;
      if (hatNew) { hatNew = false; act('joy'); return say('我的瓜皮帽好看嗎？'); }
      if (fresh > 0) { act('joy'); return say(`又亮 ${fresh} 片瓜！${n >= R.gacha ? '全部集滿了！' : ''}`); }
      say(n >= R.gacha ? '全部集滿，恭喜你！' : couponOK() ? '獎品留好了，按「可以領」！' : n || tn ? '歡迎光臨！' + progress() : '歡迎光臨！先去蓋第一個章吧');
    }, 750);
    // 抓老闆：按住拖就拎起來，放手跳回櫃台；只是點一下還是「戳」
    const hit = $('#bossHit'); let p0 = null, held = null, px = 0, dropped = false, calm = 0;
    const lift = e => {
      const w = box.clientWidth * .27; dropped = true; b.hidden = true; k.style.visibility = 'hidden'; box.classList.add('away');
      held = document.createElement('div'); held.className = 'held'; held.style.width = w + 'px'; held.setAttribute('aria-hidden', 'true');
      held.innerHTML = `<b>${['哇！放我下來～', '又抓我！', '我要顧店啦～', '好高、好高！'][bossGrab++ % 4]}</b><i><svg viewBox="132 68 76 76">${bossPic()}</svg></i>`;
      document.body.append(held); S.knock(620, 0.12, 0.05); buzz([15, 30, 15]); px = e.clientX;
    };
    const place = e => {
      const w = held.offsetWidth, x = Math.max(w / 2, Math.min(innerWidth - w / 2, e.clientX)), y = Math.max(46, Math.min(innerHeight - w, e.clientY));
      held.style.left = x + 'px'; held.style.top = y + 'px';
      held.style.setProperty('--tilt', Math.max(-38, Math.min(38, (e.clientX - px) * 3)) + 'deg'); px = e.clientX;
      const s = held.firstChild, half = s.offsetWidth / 2; s.style.left = Math.max(half + 6, Math.min(innerWidth - half - 6, x)) - x + w / 2 + 'px';
      clearTimeout(calm); calm = setTimeout(() => { if (held) held.style.setProperty('--tilt', '0deg'); }, 90);
    };
    const letGo = () => {
      const h = held; p0 = null; held = null; if (!h) return;
      const r = $('.stall', box).getBoundingClientRect(), x0 = parseFloat(h.style.left), y0 = parseFloat(h.style.top), x1 = r.left + r.width / 2, y1 = r.top + r.height * .41, far = Math.hypot(x1 - x0, y1 - y0);
      const back = () => {
        h.remove(); if (!box.isConnected) return;
        k.style.visibility = ''; box.classList.remove('away'); act('poke'); S.knock(210, 0.12, 0.4); buzz(25);
        say(far > 260 ? '呼…跑好遠，累死我了' : ['嚇我一跳！', '老闆不能帶走啦～', '輕一點嘛～'][bossGrab % 3]);
      };
      if (!box.isConnected || matchMedia('(prefers-reduced-motion: reduce)').matches || !h.animate) return back();
      h.firstChild.hidden = true; const ms = Math.min(750, 380 + far * .8), top = Math.min(y0, y1) - 50, turn = x1 < x0 ? -360 : 360;
      h.animate([{ left: x0 + 'px', top: y0 + 'px', easing: 'ease-out' }, { left: (x0 + x1) / 2 + 'px', top: top + 'px', easing: 'ease-in' }, { left: x1 + 'px', top: y1 + 'px' }], { duration: ms, fill: 'forwards' });
      h.lastChild.animate([{ transform: 'rotate(0)' }, { transform: `rotate(${turn}deg)` }], { duration: ms }); setTimeout(back, ms);
    };
    hit.onpointerdown = e => { if (p0 || box.classList.contains('away') || e.button) return; dropped = false; p0 = e; hit.setPointerCapture(e.pointerId); };
    hit.onpointermove = e => { if (!p0 || e.pointerId !== p0.pointerId) return; if (!held && Math.hypot(e.clientX - p0.clientX, e.clientY - p0.clientY) > 8) lift(e); if (held) place(e); };
    hit.onpointerup = hit.onpointercancel = hit.onlostpointercapture = letGo;
    addEventListener('hashchange', () => { if (held) { held.remove(); held = p0 = null; } }, { once: true });
    hit.onclick = () => {
      if (dropped) { dropped = false; return; }
      const s = byId(nextStop()), i = bossN++; S.knock(330 + Math.random() * 120, 0.09, 0.2); buzz(20); act(i % 6 === 5 ? 'joy' : 'poke');
      const c = hasHat() ? 0 : ++bossPoke;                    // 過關後戳牠只聊天
      if (c >= HUNT) { bossPoke = 0; act('joy'); say('不玩了，來抓我啊！'); setTimeout(() => { if (box.isConnected && modal.hidden) openHunt(); }, 1000); return; }
      if (c === 5 || c >= 8) return say(c === 5 ? '再戳，我就躲進瓜田喔！' : `還戳？再 ${HUNT - c} 下我就跑！`);
      if (i % 3 === 0 && s) return say(`下一站：${s.name}`, s.id);
      say(i % 3 === 1 ? progress() : chat[Math.floor(i / 3) % chat.length]);
    };
    $$('.booth [data-good]').forEach(g => g.onclick = () => {
      if (box.classList.contains('away')) return;
      const i = +g.dataset.good, left = [R.coupon - n, T - tn, R.gacha - n][i], ok = left <= 0, el = $(`.good[data-g="${i}"]`, box);
      el.classList.remove('shake'); void el.getBoundingClientRect(); el.classList.add('shake'); act(['left', 'poke', 'right'][i]); buzz(15);
      ok ? S.ding(true) : S.knock(i === 2 ? 190 : 420, 0.1, 0.3);
      if (i === 0) return say(ok ? '抵用券、徽章，你要哪一個？' : `抵用券、徽章選一個，再 ${left} 個章`);
      if (i === 1) return ok ? say('這張 30 元可以領囉！') : say(`玩遊戲就有，再 ${left} 個任務章`, '#/play');
      say(ok ? '準備好了嗎？頭獎是大西瓜！' : `頭獎是大西瓜！再 ${left} 個章就能抽`);
    });
  }
  // 郵票捲到看得見才蓋郵戳，落下的瞬間出聲（手機要先點過畫面才准出聲，沒點過就只有動畫）
  function postmarks() {
    const hit = el => {
      el.classList.add('hit');
      setTimeout(() => { const ua = navigator.userActivation; if (!el.isConnected || !modal.hidden || (ua && !ua.hasBeenActive)) return; S.postmark(); buzz(35); }, 450);
    };
    const list = $$('.tk:not(.hit)'); if (!('IntersectionObserver' in window)) return list.forEach(hit);
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); hit(e.target); } }), { rootMargin: '-60px 0px -66px 0px', threshold: innerHeight > 480 ? .8 : .3 });
    list.forEach(e => io.observe(e));
  }
  function walkMap() {
    const o = load(), w = get(WKEY), nx = nextStop(), cur = S.playing();
    const pos = (x, y) => `left:${(x / 3.6).toFixed(2)}%;top:${(y / 7.06).toFixed(2)}%`;
    return `<div class="walk">
      <svg viewBox="0 0 360 706" aria-hidden="true">
        <path d="M0 0h360v706H0z" fill="#F1E6C8"/>
        <path d="M0 0h360v196q-90 10-180 0T0 196z" fill="#E3CE98"/>
        <path d="M0 0h360v189q-90 9-180 0T0 189z" fill="#3F7690"/>
        <g fill="none" stroke="#6496AD" stroke-width="2.5" stroke-linecap="round">${[[92, 24], [222, 22], [262, 50], [20, 52], [96, 66], [282, 20]].map(([x, y]) => `<path d="M${x} ${y}q6-6 12 0t12 0 12 0"/>`).join('')}</g>
        ${mill(150, 34, .85)}${mill(176, 26, 1.05)}
        <path d="M224 70h34l-7 11h-20z" fill="#fff"/><path d="M240 68V48l14 20z" fill="#E98A8F"/>
        <g transform="translate(0 30)"><path d="M0 201h360" stroke="#BFAE80" stroke-width="3"/><path d="M0 201h360" stroke="#BFAE80" stroke-width="9" stroke-dasharray="3 9"/>
        <path d="M104 177h96q15 4 15 21H104z" fill="#fff"/><path d="M104 191h110" stroke="#3F7690" stroke-width="4"/><path d="M110 183h10M125 183h10M147 183h10M162 183h10M184 183h14" stroke="#3F7690" stroke-width="5"/><path d="M141 177v21" stroke="#BFAE80" stroke-width="2"/><path d="M178 177v21" stroke="#BFAE80" stroke-width="2"/></g>
        ${street()}
        <path d="M0 401h360" stroke="#CDBA88" stroke-width="3"/>
        <g transform="translate(0 62)"><path d="M0 480q90-12 180 0t180 0v220H0z" fill="#9CC46C"/>
        <g fill="none" stroke="#86B255" stroke-width="5" stroke-linecap="round"><path d="M0 506q90-12 180 0t180 0M0 534q90-12 180 0t180 0M0 562q90-12 180 0t180 0M0 590q90-12 180 0t180 0M0 618q90-12 180 0t180 0M0 646q90-12 180 0t180 0"/></g></g>
        ${fieldMelon(116, 555, .9)}${fieldMelon(252, 555, .9, -1)}
        <path id="road" d="${trail}" fill="none" stroke="#fff" stroke-width="15"/><path d="${trail}" fill="none" stroke="#D9B98A" stroke-width="3" stroke-dasharray="1 10" stroke-linecap="round"/>
      </svg>


      <b class="zone" style="${pos(14, 14)}">海邊</b><b class="zone" style="${pos(14, 200)}">車站街區</b><b class="zone" style="${pos(14, 545)}">瓜田</b>
      ${[['s2', 334, 26], ['s5', 240, 217], ['s4', 184, 556]].map(([id, x, y]) => { const s = D.sounds.find(k => k.id === id); return `<button class="hear${cur === id ? ' on' : ''}" data-play="${id}" style="${pos(x, y)}" aria-label="${cur === id ? '停止' : '聽'}${esc(s.name)}"><svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" fill="none" stroke-width="2"/></svg></button>`; }).join('')}
      ${WALK.map((id, i) => { const s = byId(id), [x, y] = walkXY(i); return `<button class="spot${i < 3 ? ' sea' : ''}${o[id] ? ' on' : ''}${id === nx ? ' next' : ''}" data-spot="${id}" style="${pos(x, y)}" aria-label="${esc(s.name)}${o[id] ? '，已蓋章' : ''}${w[id] ? '，想吃' : ''}"><i>${food(id)}</i><span>${w[id] ? '<em>♥</em>' : ''}${esc(s.name)}</span>${o[id] ? '<u>✓</u>' : ''}</button>`; }).join('')}
      <button class="drg" id="drg" aria-label="戳一下小瓜龍"><span class="drg-b"><img src="assets/xiaogualong.png" alt=""><svg viewBox="0 0 1035 1121" aria-hidden="true"><g fill="#26753A"><ellipse cx="388" cy="563" rx="66" ry="45"/><ellipse cx="572" cy="593" rx="66" ry="45"/></g><path d="M334 562q54 40 110 6M518 592q54 40 110 6" fill="none" stroke="#000" stroke-width="24" stroke-linecap="round"/></svg></span><span class="zzz" aria-hidden="true"><i>z</i><i>z</i><i>Z</i></span></button><p class="drg-say" id="drgSay" role="status" hidden></p>
    </div>`;
  }
  /* ---------- 地圖上的小瓜龍：戳牠會說話；蓋章後沿小路走到下一站 ---------- */
  let dragonAt = null, dragonRaf = 0, sayTimer = 0, sayN = 0;
  const restXY = id => { const [x, y] = walkXY(WALK.indexOf(id)); return [x + 34, y - 36]; };
  const putDragon = (x, y) => { const d = $('#drg'); if (d) { d.style.left = (x / 3.6) + '%'; d.style.top = (y / 7.06) + '%'; } };
  function dragonTalk(text) {
    const d = $('#drg'), b = $('#drgSay'), w = $('.walk'); if (!d || !b) return;
    b.textContent = text; b.hidden = false;
    const top = d.offsetTop, cx = d.offsetLeft + d.offsetWidth / 2, half = b.offsetWidth / 2, x = Math.max(half + 8, Math.min(w.clientWidth - half - 8, cx));
    const up = Math.max(4, top - 10 - b.offsetHeight), above = top - b.offsetHeight > -4;
    b.style.left = x + 'px'; b.style.top = (above ? up : top + d.offsetHeight + 8) + 'px';
    b.classList.toggle('below', !above); b.style.setProperty('--tip', (cx - x + half) + 'px');
    clearTimeout(sayTimer); sayTimer = setTimeout(() => { b.hidden = true; }, 3200);
  }
  // 標了「想吃」：關掉小卡後開心轉圈
  let gladFor = null;
  function cheerDragon() {
    const d = $('#drg'), s = byId(gladFor); gladFor = null; if (!d || !s) return;
    d.classList.remove('spin2'); void d.offsetWidth; d.classList.add('spin2'); setTimeout(() => d.classList.remove('spin2'), 1000);
    dragonTalk('耶！記下來了，好想吃～');
  }
  // 20 秒沒人碰就打瞌睡；戳牠、牠要走路或打開小卡才會醒
  const DOZE = 20000; let dozeTimer = 0;
  const isDozing = () => !!$('#drg.doze');
  function wakeDragon() { const d = $('#drg'); if (d) { d.classList.remove('doze'); d.setAttribute('aria-label', '戳一下小瓜龍'); } stayAwake(); }
  function stayAwake() {
    clearTimeout(dozeTimer); if (!$('#drg') || isDozing()) return;
    dozeTimer = setTimeout(() => {
      const d = $('#drg'); if (!d) return;
      if (!modal.hidden || d.classList.contains('walking')) return stayAwake();
      $('#drgSay').hidden = true; d.classList.remove('poke', 'spin2'); d.classList.add('doze'); d.classList.toggle('edge', parseFloat(d.style.left) > 80); d.setAttribute('aria-label', '小瓜龍睡著了，戳一下叫醒牠');
    }, DOZE);
  }
  ['pointerdown', 'keydown', 'scroll'].forEach(e => addEventListener(e, stayAwake, { passive: true }));
  function pokeDragon() {
    const d = $('#drg'), s = byId(nextStop()), slept = isDozing(); wakeDragon();
    d.classList.remove('poke'); void d.offsetWidth; d.classList.add('poke');
    S.knock(330 + Math.random() * 120, 0.09, 0.2); buzz(20);
    if (slept) return dragonTalk('呼…啊！我沒有睡著喔！');
    dragonTalk(!s ? '12 家都吃完了，好飽～' : sayN % 2 ? dragonLines[(sayN >> 1) % dragonLines.length] : "下一站來吃這家！");
    sayN++;
  }
  // 輪盤：亮點一個一個跳，越跳越慢，最後停在選中的那個
  function roulette(btn, items, done, end, frame) {
    if (btn.disabled || !items.length) return;
    btn.disabled = true;
    const STEPS = 20, last = end || items[Math.floor(Math.random() * items.length)], y = e => e.getBoundingClientRect().top;
    // 只在終點附近（手機螢幕看得到的範圍）跳，順序打散但不連跳同一個
    const near = shuffle(items.filter(e => e !== last && Math.abs(y(e) - y(last)) < innerHeight * .33)), ring = [last].concat(near);
    (frame || last).scrollIntoView({ behavior: 'smooth', block: 'center' });
    let k = 0;
    const hop = () => {
      if (!btn.isConnected) return;                            // 中途換頁就停
      items.forEach(e => e.classList.remove('hot', 'win'));
      const el = ring[(STEPS - k) % ring.length]; el.classList.add('hot');
      if (k === STEPS) { S.ding(true); buzz([30, 40, 60]); el.classList.add('win'); btn.disabled = false; return done(el); }
      S.knock(500 + (k % 4) * 60, 0.05, 0.1); buzz(8);
      k++; setTimeout(hop, 70 + 330 * Math.pow(k / STEPS, 3));
    };
    setTimeout(hop, 600);                                     // 先讓地圖捲到眼前
  }
  function walkDragon() {
    const d = $('#drg'); if (!d) return;
    cancelAnimationFrame(dragonRaf); d.classList.remove('walking', 'flip'); wakeDragon();
    const to = nextStop() || dragonAt || WALK[WALK.length - 1], from = dragonAt;
    if (!from || from === to) { dragonAt = to; putDragon(...restXY(to)); if (modal.hidden && gladFor) { d.scrollIntoView({ block: 'nearest' }); cheerDragon(); } return; }
    putDragon(...restXY(from));
    if (!modal.hidden) return;                                  // 視窗關掉後才出發
    const arrive = () => { dragonAt = to; d.classList.remove('walking', 'flip'); putDragon(...restXY(to)); const s = byId(nextStop()); if (gladFor) return cheerDragon(); dragonTalk(s ? "到了，來吃這家！" : '12 家都吃完了，好飽～'); };
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    $(`[data-spot="${to}"]`).scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' });
    if (still) return arrive();
    // 在小路上找出兩家店的位置
    const road = $('#road'), len = road.getTotalLength(), near = id => { const [x, y] = walkXY(WALK.indexOf(id)); let best = 0, m = 1e9; for (let i = 0; i <= len; i += 4) { const p = road.getPointAtLength(i), k = (p.x - x) ** 2 + (p.y - y) ** 2; if (k < m) { m = k; best = i; } } return best; };
    const a = near(from), b = near(to), ms = Math.min(3200, 900 + Math.abs(b - a) * 3), off = 34, t0 = performance.now(); let px = null;
    d.classList.add('walking');
    const step = now => {
      const t = Math.min(1, Math.max(0, (now - t0) / ms)), e = t < .5 ? 2 * t * t : 1 - (1 - t) * (1 - t) * 2, p = road.getPointAtLength(a + (b - a) * e), side = Math.max(0, 1 - Math.min(t, 1 - t) * 6);
      const x = Math.max(20, Math.min(340, p.x + off * side)); if (px !== null && Math.abs(x - px) > .2) d.classList.toggle('flip', x < px); px = x;
      putDragon(x, p.y - 14 - 22 * side);
      if (t < 1) dragonRaf = requestAnimationFrame(step); else arrive();
    };
    dragonRaf = requestAnimationFrame(step);
  }

  const items = s => s.item.split(/(?<=・)/).map(x => `<span class="nw">${esc(x)}</span>`).join('');   // 品項名稱不拆成兩行
  const alc = s => s.alc ? `<p class="alc"><b>禁止酒駕</b> <b>飲酒過量，有害健康</b> <span>未滿 18 歲請選無酒精版</span></p>` : "";   // 有賣酒的店一定要放警語
  function spotSheet(id) {
    const s = byId(id), on = !!load()[id], w = !!get(WKEY)[id];
    openModal(`<div class="sheet-in"><div class="sheet-pic">${food(id)}</div>
      <div><h2 id="modalT">${esc(s.name)}</h2><p class="item">${items(s)}</p>${alc(s)}<p class="meta">${esc(s.cat)}・${esc(s.hours)}</p></div></div>
      <div class="sheet-btn"><button class="btn ghost" id="want" aria-pressed="${w}">${w ? '♥ 已加入想吃' : '♡ 想吃'}</button>
      ${on ? '<span class="got">✔ 已蓋章</span>' : '<button class="btn" id="sheetStamp">模擬到店蓋章</button>'}</div>
      <p class="sheet-n">店家與品項皆為示意</p>`, true);
    modal.classList.add('sheet');
    $('#want').onclick = () => { const o = get(WKEY); if (o[id]) { delete o[id]; gladFor = null; } else { o[id] = 1; gladFor = id; } put(WKEY, o); buzz(20); render(); spotSheet(id); };
    const b = $('#sheetStamp'); if (b) b.onclick = () => addStamp(id);
  }

  const dragonLines = ['我頭上的紅色小角，代表「後龍」！', '拍拍西瓜，「咚～」低沉的比較熟喔', '旁邊的黃色閃電，是我的「聲」音！', '要慢，也要漫。', '集滿 6 章，30 元抵用券和隱藏版徽章選一個！', '今天的海風有點鹹鹹的～', '去「玩瓜」挑一顆好瓜給我吃！', '我是西瓜，不是恐龍啦。'];

  /* ---------- 滑著切西瓜（手感同市集官網：沿著劃的線切開，可以一直切） ---------- */
  const CUT = { rx: 67, ry: 64, cy: 9, max: 32 };
  const cutArt = () => {
    const e = (k, c) => `<ellipse cy="${CUT.cy}" rx="${CUT.rx * k}" ry="${CUT.ry * k}" fill="${c}"/>`;
    const seeds = [[7, .56, 0], [4, .27, 40]].map(([n, r, o]) => Array.from({ length: n }, (_, i) => { const a = (360 / n * i + o) * Math.PI / 180; return `<path d="M0-5Q4.4 3 0 5-4.4 3 0-5z" transform="translate(${(Math.cos(a) * CUT.rx * r).toFixed(1)} ${(CUT.cy + Math.sin(a) * CUT.ry * r).toFixed(1)}) rotate(${(a * 180 / Math.PI - 90).toFixed(0)})"/>`; }).join('')).join('');
    return `<svg class="cut-svg" id="cutSvg" viewBox="-130 -86 260 172" aria-hidden="true">
      <defs><g id="flesh">${e(1.02, '#26753A')}${e(.9, '#F3F7E9')}${e(.84, '#E0636A')}<g fill="#1E2A1F">${seeds}</g></g></defs>
      <g id="cutWhole" transform="translate(0 9)"><g class="pc">${melonWhole().replace('class="melon" viewBox', 'x="-76" y="-88" width="152" height="162" viewBox')}</g></g>
      <path class="cut-tip" id="cutTip" d="M-52 26L52-10"/><g id="cutPieces"></g><path id="cutTrail" fill="#1E2A1F"/></svg>`;
  };
  function cutGame() {
    const z = $('#cutzone'), svg = $('#cutSvg'), box = $('#cutPieces'), whole = $('#cutWhole'), trailEl = $('#cutTrail');
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, NS = 'http://www.w3.org/2000/svg';
    let ps = [], cuts = 0, uid = 0, trail = [], from = null, raf = 0;
    const toSvg = e => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); return [p.x, p.y]; };
    const area = p => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
    const mid = p => { let x = 0, y = 0; const A = area(p); p.forEach((a, i) => { const b = p[(i + 1) % p.length], c = a[0] * b[1] - b[0] * a[1]; x += (a[0] + b[0]) * c; y += (a[1] + b[1]) * c; }); return [x / 6 / A, y / 6 / A]; };
    function piece(poly, at) {
      const c = mid(poly), id = 'cp' + uid++, d = 'M' + poly.map(p => p[0].toFixed(2) + ' ' + p[1].toFixed(2)).join('L') + 'z', g = document.createElementNS(NS, 'g');
      g.setAttribute('class', 'pc');
      g.innerHTML = `<clipPath id="${id}"><path d="${d}"/></clipPath><use href="#flesh" clip-path="url(#${id})"/><path d="${d}" fill="none" stroke="#1E2A1F" stroke-width="4.4" stroke-linejoin="round"/>`;
      box.appendChild(g);
      // x、y、r：現在的位移和角度；tx、ty、tr：要去的位置；h：跳起來的高度
      const s = at ? at(c) : { x: 0, y: 0, r: 0 };
      const q = { poly, c, g, x: s.x, y: s.y, r: s.r, tx: s.x, ty: s.y, tr: s.r, h: 0, vh: 0 }; draw(q); return q;
    }
    const draw = q => q.g.setAttribute('transform', `translate(${(q.x + q.c[0]).toFixed(2)} ${(q.y + q.c[1] - q.h).toFixed(2)}) rotate(${q.r.toFixed(2)}) translate(${-q.c[0]} ${-q.c[1]})`);
    const world = (q, p) => { const a = q.r * Math.PI / 180, x = p[0] - q.c[0], y = p[1] - q.c[1]; return [x * Math.cos(a) - y * Math.sin(a) + q.c[0] + q.x, x * Math.sin(a) + y * Math.cos(a) + q.c[1] + q.y]; };
    // 用直線 a→b 把一塊切成兩塊；沒切到就回傳 null
    function split(q, a, b, L) {
      const n = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L], w = q.poly.map(p => world(q, p)), side = w.map(p => (p[0] - a[0]) * n[0] + (p[1] - a[1]) * n[1]), out = [[], []], hit = [];
      q.poly.forEach((p, i) => {
        const j = (i + 1) % q.poly.length, s = side[i], t = side[j]; out[s >= 0 ? 0 : 1].push(p);
        if ((s >= 0) !== (t >= 0)) { const k = s / (s - t), m = [p[0] + (q.poly[j][0] - p[0]) * k, p[1] + (q.poly[j][1] - p[1]) * k]; out[0].push(m); out[1].push(m); hit.push(world(q, m)); }
      });
      if (hit.length !== 2 || out.some(o => o.length < 3 || Math.abs(area(o)) < 40)) return null;
      const m = [(hit[0][0] + hit[1][0]) / 2, (hit[0][1] + hit[1][1]) / 2], along = ((m[0] - a[0]) * (b[0] - a[0]) + (m[1] - a[1]) * (b[1] - a[1])) / L;
      return along < -14 || along > L + 14 ? null : { out, m };            // 劃短一點也算，但不會切到遠處的瓜
    }
    function slash(a, b) {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 12) return false;
      const fresh = !ps.length;
      if (fresh) ps = [piece(Array.from({ length: 72 }, (_, i) => { const t = i / 36 * Math.PI; return [Math.cos(t) * CUT.rx, CUT.cy + Math.sin(t) * CUT.ry]; }))];
      const next = [], marks = [];
      ps.forEach(q => {
        const s = ps.length + marks.length < CUT.max ? split(q, a, b, L) : null; if (!s) return next.push(q);
        marks.push(s.m); q.g.remove();
        s.out.forEach(o => next.push(piece(o, c => { const w = world(q, c); return { x: w[0] - c[0], y: w[1] - c[1], r: q.r }; })));
      });
      if (!marks.length) { if (fresh) { ps[0].g.remove(); ps = []; } return false; }
      ps = next; cuts++; whole.style.display = $('#cutTip').style.display = 'none';
      // 刀痕兩邊的瓜各自往外推開
      const n = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L], push = Math.max(2.5, 9 - cuts * 1.3);
      ps.forEach(q => {
        const x = q.c[0] + q.tx, y = q.c[1] + q.ty, s = (x - a[0]) * n[0] + (y - a[1]) * n[1] >= 0 ? 1 : -1;
        q.tx = Math.max(-112, Math.min(112, x + n[0] * s * push)) - q.c[0]; q.ty = Math.max(-68, Math.min(68, y + n[1] * s * push)) - q.c[1]; q.tr += s * (1 + Math.random() * 2);
      });
      S.crack(); buzz([30, 30, 60]); if (!calm) marks.slice(0, 4).forEach(burst);
      if (cuts === 1) {
        const c = get(CKEY); c.n = (c.n || 0) + 1; put(CKEY, c);
        $('#cutFact').textContent = D.cutFacts[(c.n - 1) % D.cutFacts.length]; $('#cutAgain').hidden = false;
      }
      const full = ps.length >= CUT.max; $('#cutCount').textContent = full ? '切成西瓜丁啦！' : `喀嚓！${ps.length} 塊了`; $('#cutBtn').disabled = full;
      kick(); return true;
    }
    function burst(m) {
      const r = z.getBoundingClientRect(), p = new DOMPoint(m[0], m[1]).matrixTransform(svg.getScreenCTM());
      for (let i = 0; i < 8; i++) {
        const s = document.createElement('i'); s.className = 'seed' + (i % 2 ? ' juice' : ''); s.style.left = p.x - r.left + 'px'; s.style.top = p.y - r.top + 'px';
        s.style.setProperty('--dx', (Math.random() * 180 - 90) + 'px'); s.style.setProperty('--dy', (-30 - Math.random() * 80) + 'px'); s.style.setProperty('--r', (Math.random() * 720 - 360) + 'deg');
        z.appendChild(s); setTimeout(() => s.remove(), 1100);
      }
    }
    // 一刀劃過最大那塊的中心（按鈕、鍵盤用）
    function autoCut() {
      const big = ps.slice().sort((p, q) => Math.abs(area(q.poly)) - Math.abs(area(p.poly)))[0], c = big ? world(big, big.c) : [0, CUT.cy];
      for (let i = 0; i < 8; i++) { const t = Math.random() * Math.PI, d = [Math.cos(t) * 40, Math.sin(t) * 40]; if (slash([c[0] - d[0], c[1] - d[1]], [c[0] + d[0], c[1] + d[1]])) return; }
    }
    function reset() {
      ps.forEach(q => q.g.remove()); ps = []; cuts = 0; whole.style.display = $('#cutTip').style.display = '';
      whole.classList.remove('in'); void whole.getBoundingClientRect(); whole.classList.add('in');
      $('#cutBtn').disabled = false; $('#cutAgain').hidden = true; $('#cutFact').textContent = '換一顆新的，再劃一刀！'; $('#cutCount').textContent = `你已經切了 ${get(CKEY).n || 0} 顆瓜`;
    }
    // 畫面只在有東西在動時才更新
    const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
    function tick() {
      raf = 0; if (!svg.isConnected) return;
      let busy = false; const now = performance.now(), k = calm ? 1 : .2;
      ps.forEach(q => {
        q.x += (q.tx - q.x) * k; q.y += (q.ty - q.y) * k; q.r += (q.tr - q.r) * k;
        if (q.h > 0 || q.vh > 0) { q.h += q.vh; q.vh -= .5; if (q.h <= 0) q.h = q.vh = 0; }
        if (q.h > 0 || Math.abs(q.tx - q.x) + Math.abs(q.ty - q.y) + Math.abs(q.tr - q.r) > .05) busy = true; draw(q);
      });
      trail = trail.filter(p => now - p.t < 160); trailEl.setAttribute('d', blade(trail)); if (trail.length) busy = true;
      if (busy) kick();
    }
    // 刀痕：頭粗尾細，跟著手指
    function blade(t) {
      if (t.length < 2) return ''; const l = [], r = [];
      t.forEach((p, i) => { const a = t[Math.max(0, i - 1)], b = t[Math.min(t.length - 1, i + 1)], d = Math.hypot(b.x - a.x, b.y - a.y) || 1, w = 2.6 * i / (t.length - 1), nx = -(b.y - a.y) / d * w, ny = (b.x - a.x) / d * w; l.push(`${(p.x + nx).toFixed(1)} ${(p.y + ny).toFixed(1)}`); r.unshift(`${(p.x - nx).toFixed(1)} ${(p.y - ny).toFixed(1)}`); });
      return 'M' + l.concat(r).join('L') + 'z';
    }
    z.addEventListener('pointerdown', e => { if (!e.isPrimary || e.button) return; from = toSvg(e); trail = [{ x: from[0], y: from[1], t: performance.now() }]; from.el = e.target.closest('.pc'); try { z.setPointerCapture(e.pointerId); } catch (x) {} });
    z.addEventListener('pointermove', e => { if (!from || !e.isPrimary) return; const p = toSvg(e); trail.push({ x: p[0], y: p[1], t: performance.now() }); kick(); });
    z.addEventListener('pointerup', e => {
      if (!from || !e.isPrimary) return; const a = from, b = toSvg(e); from = null;
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) >= 12) { slash(a, b); return; }
      const q = ps.find(p => p.g === a.el); if (q) { q.vh = calm ? 0 : 4; S.knock(330, .09, .2); kick(); }       // 點一下瓜塊會跳
      else if (a.el) { $('#cutFact').textContent = '在我身上劃一刀！'; S.knock(200, .2, .5); }
    });
    z.addEventListener('pointercancel', () => { from = null; });
    // 手指按在瓜上＝切；按在旁邊空白處＝照常捲動頁面
    z.addEventListener('touchstart', e => { if (e.target.closest('.pc')) e.preventDefault(); }, { passive: false });
    $('#cutBtn').onclick = autoCut; $('#cutAgain').onclick = reset;
  }

  /* ---------- 首頁歡迎區：海線火車進站（瓜＝吃、點＝集、聲＝聽、活＝玩） ---------- */
  let trainCame = false;      // 只有第一次打開才開進站
  const CARS = [['瓜', '吃西瓜', '#/map', '#3F7F45'], ['點', '集瓜章', '#/stamps', '#B94A53'], ['聲', '聽後龍', '#/sound', '#4B7391'], ['活', '玩遊戲', '#/play', '#D5CB62']];
  const train = () => {
    const I = '#1E2A1F', t = (x, y, s, w, f) => `<text x="${x}" y="${y}" font-size="${s}" fill="${f}" text-anchor="middle">${w}</text>`;
    const wheel = x => `<g transform="translate(${x} 142)"><g class="wh"><circle r="8" fill="#6B746C" stroke="${I}" stroke-width="3"/><path d="M-5 0H5M0-5V5" stroke="${I}" stroke-width="2"/></g></g>`;
    const mill = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})" fill="#fff"><path d="M-2 0h4v60h-4z"/><g class="spin">${[0, 120, 240].map(a => `<path d="M-2.5 0L0-24 2.5 0z" transform="rotate(${a})"/>`).join('')}</g><circle r="3.4"/></g>`;
    const cars = CARS.map(([c, w, h, f], i) => {
      const x = 4 + i * 73, last = i === 3, on = last ? I : '#fff';
      return `<a href="${h}" class="car" aria-label="${w}">${i ? `<path d="M${x - 6} 129h7" stroke="${I}" stroke-width="6"/>` : ''}
        <path d="${last ? `M${x} 58h78q36 2 50 48v30q0 4-4 4H${x}z` : `M${x + 5} 58h58q5 0 5 5v77h-68V63q0-5 5-5z`}" fill="${f}" stroke="${I}" stroke-width="3.5" stroke-linejoin="round"/>
        <rect x="${x + 7}" y="65" width="54" height="49" rx="8" fill="#FFFDF7" stroke="${I}" stroke-width="2.5"/>${t(x + 34, 104, 41, c, last ? I : f)}${t(x + (last ? 40 : 34), 132, 14.5, w, on)}
        ${last ? `<clipPath id="cab"><path d="M${x + 70} 66h8q26 3 38 38h-46z"/></clipPath><g clip-path="url(#cab)"><path d="M${x + 68} 60h52v50h-52z" fill="#D9ECF2"/><svg x="${x + 67}" y="66" width="46" height="42" viewBox="270 285 500 450"><image href="assets/xiaogualong.png" width="1035" height="1121"/></svg></g><path d="M${x + 70} 66h8q26 3 38 38h-46z" fill="none" stroke="${I}" stroke-width="2.5" stroke-linejoin="round"/><circle cx="${x + 117}" cy="123" r="5.5" fill="#FFF6B8" stroke="${I}" stroke-width="2.5"/>` : ''}
        ${wheel(x + 17)}${wheel(x + (last ? 98 : 51))}</a>`;
    }).join('');
    return `<svg class="train" id="train" viewBox="0 0 358 166" role="group" aria-label="手冊可以做什麼">
      <path d="M0 0h358v166H0z" fill="#CFE3EA"/>${mill(318, 27, .85)}${mill(284, 34, .6)}
      <path d="M0 62q30-8 60 0t60 0 60 0 60 0 60 0 60 0V166H0z" fill="#547592"/><path d="M0 112Q170 98 358 110V166H0z" fill="#EDE5CB"/>
      <g stroke="${I}" stroke-width="2.5"><path d="M30 38v24M110 38v24" stroke-width="4"/><rect x="14" y="8" width="112" height="33" rx="6" fill="#FFFDF7"/><path d="M15.5 34h109" stroke="#3F7F45" stroke-width="5"/></g>${t(50, 27, 17, '後龍站', I)}${t(100, 26, 10, 'Houlong', '#5b655c')}
      <path d="M0 159H358" stroke="#A88F5E" stroke-width="7" stroke-dasharray="6 12"/><path d="M0 151.5H358" stroke="${I}" stroke-width="3.5"/>
      <g class="cars${trainCame ? '' : ' come'}">${cars}</g></svg>`;
  };
  function trainGo() {
    trainCame = true;
    $('#train').onclick = e => {
      const a = e.target.closest('.car'); if (!a || e.ctrlKey || e.metaKey || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      e.preventDefault(); const h = a.getAttribute('href'), c = $('#train .cars'); if (c.classList.contains('leave')) return;
      c.classList.remove('come'); c.classList.add('leave'); S.knock(520, .08, .15); setTimeout(() => S.knock(520, .08, .15), 170); buzz(20);
      setTimeout(() => { if (!c.isConnected) return; c.style.transform = 'translateX(380px)'; byTrain = true; location.hash = h; }, 430);      // 火車快離開時，順勢把新頁拉進來
    };
  }

  /* ---------- 頁面 ---------- */
  const pages = {
    home() {
      const n = count(), need = Math.max(0, D.rules.coupon - n), cuts = get(CKEY).n || 0;
      return `
      <section class="welcome">
        <h1 class="wel-t"><span>歡迎來到後龍！</span><b><i class="vh">瓜點聲活｜</i>後龍夏日西瓜市集</b></h1>
        ${train()}
        <p class="wel-when">2027 年 6 月開幕・後龍鎮公所前廣場（規劃）</p>
      </section>

      <section class="top-card">
        <div><h2>從海邊，一路吃到瓜田</h2>
          <p>${n >= D.rules.gacha ? '全部集滿！可以抽巨型扭蛋' : need && !couponOK() ? `吃過 ${n} 家，再 ${need} 家換抵用券或隱藏版徽章` : pickOK() ? '抵用券或隱藏版徽章，選一個！' : '可以換 30 元抵用券了！'}</p></div>
        <button class="btn" id="scan">掃碼蓋章</button>
      </section>

      ${walkMap()}

      <a class="btn ghost full" href="https://heyzhuizhuiai-cpu.github.io/melon-expo/" target="_blank" rel="noopener">逛 3D 虛擬展場（示意圖）↗</a>

      <section class="talk">
        <button class="talk-img" id="dragon" aria-label="戳一下小瓜龍"><img src="assets/xiaogualong.png" alt="小瓜龍"></button>
        <div class="bubble"><b id="dragonSay" aria-live="polite">不知道逛哪裡？</b>
          <div class="quick"><button id="roam">帶我隨便逛</button><a href="#/map?cat=冰品">想吃冰</a></div>
        </div>
      </section>

      <section class="card cutcard">
        <div class="cut-h"><b>切一刀！</b><span id="cutCount">${cuts ? `你已經切了 ${cuts} 顆瓜` : ''}</span></div>
        <div class="cutzone" id="cutzone" role="img" aria-label="西瓜：在瓜上劃一刀會沿著線切開，可以一直切；也可以按下面的按鈕">
          ${cutArt()}
        </div>
        <p class="cut-fact" id="cutFact" aria-live="polite">在西瓜上劃一刀，可以一直切！</p>
        <div class="cut-btns"><button class="btn sm ghost" id="cutBtn">幫我切一刀</button><button class="btn sm" id="cutAgain" hidden>再來一顆</button></div>
      </section>

      <details class="how"><summary>後龍西瓜小知識</summary><div class="facts">${D.facts.map(f => `<div class="fact"><b>${esc(f.t)}</b><p>${esc(f.d)}</p><small>資料：${esc(f.s)}</small></div>`).join('')}</div></details>

      <p class="foot"><a href="https://heyzhuizhuiai-cpu.github.io/melon-market/">市集官網</a><br>${esc(D.event.open)}<br>${esc(D.event.place)}<br>設計課期末提案原型：店家、品項${recN() === D.sounds.length ? '' : recN() ? '與部分聲音' : '與聲音'}皆為示意。</p>`;
    },

    map(q) {
      const cat = q.get('cat') || '全部', done = load();
      const list = D.stores.filter(s => cat === '全部' || s.cat === cat);
      return `
      <h1 class="h1">吃貨地圖 <small>西瓜限定品項</small></h1>
      <div class="chips" role="tablist">${D.cats.map(c => `<a href="#/map?cat=${encodeURIComponent(c)}" class="chip${c === cat ? ' on' : ''}" role="tab" aria-selected="${c === cat}">${c}</a>`).join('')}</div>
      <div class="mapwrap">${mapSvg(list.map(s => Object.assign({ done: !!done[s.id] }, s)), 'food')}</div>
      <p class="hint">點地圖上的圖釘看店家，蓋過章的會變紅</p>
      <button class="btn ghost full lucky" id="lucky">不知道吃什麼？讓小瓜龍幫你選</button>
      <div class="list">${list.map(s => storeCard(s, !!done[s.id])).join('')}</div>`;
    },

    stamps() {
      const o = load(), n = count(), total = D.stores.length, to = get(TKEY), tn = tcount();
      const coupon = couponOK(), gacha = n >= D.rules.gacha;
      return `
      <h1 class="h1">我的集章 <small>${n} / ${total}</small></h1>
      <div class="card status">
        <b>${gacha ? '全部集滿！' : pickOK() ? '可以選一份獎勵了！' : coupon ? '可以兌換抵用券了！' : `再 ${D.rules.coupon - n} 章，選一份獎勵`}</b>
        ${rewardStall(n, tn)}
      </div>
      ${coupon ? `<h2 class="h2 sm2">我的兌換券${pickOK() ? ' <small>二選一，兌換前都能換</small>' : ''}</h2>
      ${pickOK() ? `<div class="tk-pick" role="group" aria-label="選一份獎勵"><button data-gift="cash">30 元抵用券</button><button data-gift="badge">隱藏版徽章</button></div>` : ''}
      <div id="tk">${ticket(pickOK() ? gift : 'cash')}</div>${gacha ? ticket('gacha') : ''}` : ''}
      <h2 class="h2 sm2">店家章</h2>
      <div class="stamps">${D.stores.map(s => o[s.id]
        ? `<button class="stamp on" data-store="${s.id}" aria-label="${esc(s.name)}（已蓋章）">${food(s.id)}<small>${esc(s.name)}</small></button>`
        : `<button class="stamp" data-store="${s.id}" aria-label="${esc(s.name)}（未蓋章）">${food(s.id)}<small>${esc(s.name)}</small></button>`).join('')}</div>
      <button class="btn big full" id="scan">掃店家 QR Code 蓋章</button>
      <h2 class="h2 sm2">任務章 <small>${tn} / ${D.tasks.length}・玩小遊戲拿</small></h2>
      <div class="stamps tasks">${D.tasks.map(t => `<a class="stamp task${to[t.id] ? ' on' : ''}" href="#/play/${t.id}" aria-label="${esc(t.name)}（${to[t.id] ? '已拿到' : '還沒拿到'}）"><span>${esc(t.glyph)}</span><small>${esc(t.name)}</small></a>`).join('')}</div>
      <details class="how"><summary>怎麼集章？</summary>
        <ol><li>到吃貨地圖上的合作店家消費西瓜限定品項。</li><li>掃店家櫃台的 QR Code（用手機相機或上方按鈕）。</li><li>小瓜龍會幫你蓋章，紀錄存在這支手機，不用註冊。</li><li>到「玩瓜」玩小遊戲，可以拿任務章。</li></ol>
        <p class="sm">換手機或清除瀏覽器資料，紀錄會不見。</p>
        <button class="btn ghost sm" id="reset">清除所有紀錄（展示用）</button>
      </details>`;
    },

    sound() {
      const cur = S.playing();
      return `
      <h1 class="h1">聲音地圖 <small>聽見後龍</small></h1>
      <div class="mapwrap snd">${mapSvg(D.sounds, 'sound')}</div>
      <p class="hint">點地圖上的喇叭，或從下面選一段聲音</p>
      <div class="list">${D.sounds.map(s => `
        <div class="snd-card${cur === s.id ? ' on' : ''}" data-sound="${s.id}">
          <button class="play" data-play="${s.id}" aria-label="${cur === s.id ? '暫停' : '播放'} ${esc(s.name)}">${cur === s.id ? '❚❚' : '▶'}</button>
          <div><b>${esc(s.name)}</b><span class="where">${esc(s.place)}</span> <span class="tag${s.src ? ' rec' : ''}">${s.src ? '實地錄音' : '示意音效'}</span><p>${esc(s.desc)}</p></div>
        </div>`).join('')}</div>
      <a class="card boxlink mixlink" href="#/play/mix"><b>自己混一段後龍聲景</b><span>把海風、蟬鳴、切瓜聲疊在一起，做成聲音明信片</span></a>
      <a class="card boxlink" href="#/box"><b>有瓜盒嗎？切換「瓜盒模式」</b><span>把手機插進瓜盒，小瓜龍的嘴巴就是喇叭</span></a>
      <p class="foot">${recNote()}錄居民或農民的聲音前會先取得同意。</p>`;
    },

    play() {
      const to = get(TKEY);
      return `
      <h1 class="h1">玩瓜 <small>完成任務拿任務章</small></h1>
      <div class="list">${D.tasks.map(t => `
        <a class="game card" href="#/play/${t.id}">
          <div class="game-ic ${t.id}">${esc(t.glyph)}</div>
          <div><b>${esc(t.name)}</b><p>${esc(t.desc)}</p><span class="${to[t.id] ? 'got' : 'todo'}">${to[t.id] ? '✔ 已拿到任務章' : esc(t.goal)}</span></div>
        </a>`).join('')}</div>
      <p class="foot">三個任務章集滿，就能到市集服務台換 30 元抵用券。</p>`;
    },

    knock() {
      return `
      <a href="#/play" class="back">‹ 玩瓜</a>
      <h1 class="h1">挑瓜大師 <small>用耳朵挑瓜</small></h1>
      <div class="card tip"><b>農民挑瓜的祕訣</b>
        <ul><li>熟瓜：<b>「咚～」</b>低沉、有回音</li><li>還沒熟：<b>「叩叩」</b>聲音高、很短</li><li>太熟：<b>「噗」</b>悶悶的、沒回音</li></ul></div>
      <div class="kn" id="kn"></div>`;
    },

    quiz() {
      return `
      <a href="#/play" class="back">‹ 玩瓜</a>
      <h1 class="h1">聲音猜猜看 <small>這是後龍哪裡？</small></h1>
      <div class="qz" id="qz"></div>`;
    },

    mix(q) {
      const pre = {}; (q.get('m') || '').split(',').forEach(p => { const [k, v] = p.split(':'); if (k && v) pre[k] = Math.min(100, +v || 0); });
      const shared = Object.keys(pre).length > 0;
      return `
      <a href="#/play" class="back">‹ 玩瓜</a>
      <h1 class="h1">我的後龍聲景 <small>聲音明信片</small></h1>
      ${shared ? '<div class="card tip"><b>朋友分享給你一段後龍聲景！</b><span class="sm">按「全部播放」聽聽看，也可以自己調。</span></div>' : '<p class="hint left">拉動滑桿，把後龍的聲音疊在一起，再寫一句話做成明信片。混不同的聲音，明信片上的風景也會不一樣。</p>'}
      <canvas class="mixviz" id="mixviz" width="800" height="160" aria-hidden="true"></canvas>
      <div class="mixer">${D.sounds.map(s => `
        <label class="fader"><span><b>${esc(s.name)}</b><small>${esc(s.place)}</small></span>
          <input type="range" min="0" max="100" step="1" value="${pre[s.id] || 0}" data-mix="${s.id}" aria-label="${esc(s.name)} 音量"><output>${pre[s.id] || 0}</output></label>`).join('')}</div>
      <div class="row center"><button class="btn" id="mixAll">▶ 全部播放</button><button class="btn ghost" id="mixStop">■ 停止</button><button class="btn ghost" id="mixRand">隨機</button></div>
      <div class="card pc-form">
        <label for="pcMsg"><b>寫一句話給後龍</b></label>
        <textarea id="pcMsg" maxlength="40" rows="2" placeholder="例：海風鹹鹹的，西瓜甜甜的。"></textarea>
        <label for="pcName" class="sm">署名（可不填）</label>
        <input id="pcName" maxlength="12" placeholder="例：小瓜">
        <button class="btn full" id="pcMake">做成聲音明信片</button>
      </div>
      <div id="pcOut"></div>`;
    }
  };

  const CATC = { '冰品': 'ice', '甜點': 'sweet', '餐酒': 'wine', '小吃': 'eat', '農產': 'farm' };   // 分類配色
  function storeCard(s, done) {
    return `<article class="store${done ? ' done' : ''}" id="st-${s.id}">
      <div class="store-g">${food(s.id)}</div>
      <div class="store-b">
        <h3>${esc(s.name)} <span class="tag">示意店家</span></h3>
        <p class="item">${items(s)}</p>${alc(s)}
        <p class="meta">${esc(s.cat)}・${esc(s.hours)}・大賞題目「${esc(s.theme)}」</p>
        <div class="row">
          ${done ? '<span class="got">✔ 已蓋章</span>' : `<button class="btn sm" data-demo="${s.id}">模擬到店蓋章</button>`}
        </div>
      </div></article>`;
  }

  /* ---------- 頁面渲染後的互動 ---------- */
  const after = {
    home() {
      trainGo(); walkDragon(); $('#drg').onclick = pokeDragon;
      // 隨便走走：在集章地圖上跳輪盤，停在哪裡就帶去哪裡（店家或喇叭；吃過的店不再選，全吃完才重來）
      $('#roam').onclick = () => {
        const done = load(), all = $$('.spot, .hear'), left = all.filter(e => !done[e.dataset.spot]);
        roulette($('#roam'), left.some(e => e.dataset.spot) ? left : all, el => {
          const st = el.dataset.spot && byId(el.dataset.spot), sd = !st && D.sounds.find(x => x.id === el.dataset.play);
          toast(st ? `去 ${st.name} 看看吧` : `聽聽看「${sd.name}」`);
          setTimeout(() => {
            if (!el.isConnected) return;                       // 等待時已經自己換頁
            location.hash = st ? '#/map' : '#/sound';
            setTimeout(() => { const c = $(st ? '#st-' + st.id : `[data-sound="${sd.id}"]`); if (c) { c.scrollIntoView({ behavior: 'smooth', block: 'center' }); c.classList.add('flash'); } }, 420);
          }, 900);
        });
      };
      let li = 0;
      $('#dragon').onclick = () => {
        const b = $('#dragon'); b.classList.remove('poke'); void b.offsetWidth; b.classList.add('poke');
        $('#dragonSay').textContent = dragonLines[li++ % dragonLines.length];
        S.knock(330 + Math.random() * 120, 0.09, 0.2); buzz(20);
      };
      cutGame();
    },

    map() {
      $('#lucky').onclick = () => {
        const done = load(), pool = D.stores.filter(s => !done[s.id]), list = pool.length ? pool : D.stores;
        const pick = list[Math.floor(Math.random() * list.length)];
        const go = () => {
          const pins = $$('.pin.food'), end = pins.find(p => p.dataset.id === pick.id);
          roulette($('#lucky'), pins, () => { toast(`小瓜龍推薦：${pick.name}・${pick.item}`); setTimeout(() => focusStore(pick.id), 900); }, end, $('.mapwrap'));
        };
        if (!$('#st-' + pick.id)) { location.hash = '#/map'; setTimeout(go, 80); } else go();
      };
    },

    stamps() {
      const bs = $$('.tk-pick button'), mark = () => bs.forEach(b => b.setAttribute('aria-pressed', b.dataset.gift === gift));
      mark(); bs.forEach(b => b.onclick = () => { if (gift === b.dataset.gift) return; gift = b.dataset.gift; mark(); $('#tk').innerHTML = ticket(gift); postmarks(); buzz(15); });
      $$('.counter [data-go]').forEach(b => b.onclick = () => {
        if (b.dataset.go === 'cash' && gift !== 'cash' && bs[0]) bs[0].click();
        $(b.dataset.go === 'gacha' ? '#tk + .tk' : '#tk').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' }); buzz(15);
      });
      postmarks(); boss();
    },
    knock() { knockGame(); },
    quiz() { quizGame(); },
    mix() { mixer(); }
  };

  /* ---------- 挑瓜大師 ---------- */
  const KINDS = {
    ripe: { f: 140, d: 0.5, thud: 0.25, flesh: '#E0636A', say: '熟透了！又紅又甜', lab: '熟' },
    raw:  { f: 330, d: 0.1, thud: 0.6,  flesh: '#F6D4D6', say: '還沒熟，瓜肉粉粉白白的', lab: '生' },
    over: { f: 115, d: 0.07, thud: 1,   flesh: '#9E3A42', say: '太熟了，瓜肉有點糊', lab: '過熟' }
  };
  function knockGame() {
    const box = $('#kn'), ROUNDS = 3; let round = 0, score = 0, cur = [], sel = -1;
    function deal() {
      sel = -1;
      cur = shuffle(['ripe'].concat(shuffle(['raw', 'over', 'raw', 'over']).slice(0, 2)));
      box.innerHTML = `<p class="kn-r">第 ${round + 1} / ${ROUNDS} 回・得分 ${score}</p>
        <div class="kn-row">${cur.map((k, i) => `<button class="kn-m" data-i="${i}" aria-label="拍第 ${i + 1} 顆瓜">${melonWhole()}<span>拍拍看</span></button>`).join('')}</div>
        <button class="btn big full" id="knPick" disabled>就是這顆！</button>
        <p class="hint" id="knMsg">每顆都拍拍看，再選你覺得最熟的那顆</p>`;
      $$('.kn-m', box).forEach(b => b.onclick = () => {
        const i = +b.dataset.i, k = KINDS[cur[i]]; sel = i;
        S.knock(k.f, k.d, k.thud); buzz(15);
        b.classList.remove('wob'); void b.offsetWidth; b.classList.add('wob');
        $$('.kn-m', box).forEach(x => x.classList.toggle('sel', x === b));
        const p = $('#knPick'); p.disabled = false; p.textContent = `就是第 ${i + 1} 顆！`;
      });
      $('#knPick').onclick = reveal;
    }
    function reveal() {
      const ok = cur[sel] === 'ripe'; if (ok) score++;
      $('.kn-r', box).textContent = `第 ${round + 1} / ${ROUNDS} 回・得分 ${score}`;
      S.crack(); setTimeout(() => S.ding(ok), 350); buzz(ok ? [40, 40, 80] : 120);
      $$('.kn-m', box).forEach((b, i) => {
        const k = KINDS[cur[i]];
        b.disabled = true; b.classList.add('open'); if (i === sel) b.classList.add(ok ? 'win' : 'lose');
        b.innerHTML = `<svg class="melon" viewBox="-70 -10 140 80">${slice(k.flesh, cur[i] !== 'raw')}</svg><span>${k.lab}</span>`;
      });
      $('#knMsg').innerHTML = ok ? `<b class="ok">答對！</b>${KINDS.ripe.say}` : `<b class="red">差一點！</b>你選的瓜${KINDS[cur[sel]].say}`;
      const last = ++round >= ROUNDS, btn = $('#knPick');
      btn.textContent = last ? '看結果' : '下一回 ›'; btn.onclick = last ? end : deal;
    }
    function end() {
      const pass = score >= 2;
      box.innerHTML = `<div class="result"><img src="assets/xiaogualong.png" alt="" class="${pass ? 'jump' : ''}">
        <h2>${score} / ${ROUNDS}</h2><p>${score === 3 ? '你就是後龍挑瓜大師！' : pass ? '耳朵很靈喔！' : '再多聽幾次就會了！（答對 2 回就能拿任務章）'}</p>
        <button class="btn full" id="knAgain">再玩一次</button></div>`;
      $('#knAgain').onclick = () => { round = 0; score = 0; deal(); };
      if (pass) setTimeout(() => addTask('knock'), 500);
    }
    deal();
  }

  /* ---------- 聲音猜猜看 ---------- */
  let qzTimer = 0;
  function quizGame() {
    const box = $('#qz'), N = 4; let qs = shuffle(D.sounds).slice(0, N), i = 0, score = 0;
    function ask() {
      const s = qs[i], opts = shuffle([s].concat(shuffle(D.sounds.filter(x => x.id !== s.id)).slice(0, 2)));
      box.innerHTML = `<p class="kn-r">第 ${i + 1} / ${N} 題・答對 ${score}</p>
        <button class="qz-play" id="qzPlay" aria-label="再聽一次題目聲音"><span class="eq"><i></i><i></i><i></i><i></i><i></i></span><b>▶ 再聽一次</b></button>
        <p class="hint">這是後龍哪裡的聲音？</p>
        <div class="qz-opts">${opts.map(o => `<button class="btn ghost full" data-a="${o.id}">${esc(o.place)}</button>`).join('')}</div>
        <div class="hint" id="qzMsg" aria-live="polite"></div>`;
      const playIt = () => { S.play(s); $('#qzPlay').classList.add('on'); clearTimeout(qzTimer); qzTimer = setTimeout(() => { S.stop(); const b = $('#qzPlay'); if (b) b.classList.remove('on'); }, 5000); };
      $('#qzPlay').onclick = playIt; playIt();
      $$('[data-a]', box).forEach(b => b.onclick = () => {
        const ok = b.dataset.a === s.id; if (ok) score++;
        $('.kn-r', box).textContent = `第 ${i + 1} / ${N} 題・答對 ${score}`;
        S.stop(); clearTimeout(qzTimer); $('#qzPlay').classList.remove('on'); S.ding(ok); buzz(ok ? 40 : 120);
        $$('[data-a]', box).forEach(x => { x.disabled = true; if (x.dataset.a === s.id) x.classList.add('right'); else if (x === b) x.classList.add('wrong'); });
        $('#qzMsg').innerHTML = `<p>${ok ? '<b class="ok">答對！</b>' : '<b class="red">不對喔，</b>'}這是「${esc(s.name)}」。${esc(s.desc)}</p><button class="btn sm" id="qzNext">${i + 1 >= N ? '看結果' : '下一題 ›'}</button>`;
        $('#qzNext').onclick = () => { i++; i >= N ? end() : ask(); };
      });
    }
    function end() {
      const pass = score >= 3;
      box.innerHTML = `<div class="result"><img src="assets/xiaogualong.png" alt="" class="${pass ? 'jump' : ''}">
        <h2>${score} / ${N}</h2><p>${pass ? '你的耳朵已經去過後龍了！' : '去聲音地圖多聽幾次再來挑戰！（答對 3 題就能拿任務章）'}</p>
        <button class="btn full" id="qzAgain">再玩一次</button><a class="btn ghost full" href="#/sound">去聲音地圖</a></div>`;
      $('#qzAgain').onclick = () => { qs = shuffle(D.sounds).slice(0, N); i = 0; score = 0; ask(); };
      if (pass) setTimeout(() => addTask('quiz'), 500);
    }
    ask();
  }

  /* ---------- 聲景混音＋聲音明信片 ---------- */
  let vizRaf = 0;
  function mixer() {
    const faders = $$('[data-mix]');
    const setOne = (inp, play) => { inp.nextElementSibling.value = inp.value; inp.style.setProperty('--v', inp.value + '%'); if (play) S.mix(D.sounds.find(s => s.id === inp.dataset.mix), inp.value / 100); };
    faders.forEach(inp => { setOne(inp, false); inp.addEventListener('input', () => setOne(inp, true)); });
    $('#mixAll').onclick = () => { if (!faders.some(f => +f.value > 0)) faders.slice(0, 3).forEach(f => f.value = 50); faders.forEach(f => setOne(f, true)); };
    $('#mixStop').onclick = () => S.stop();
    $('#mixRand').onclick = () => { faders.forEach(f => { f.value = Math.random() < 0.55 ? Math.round(20 + Math.random() * 80) : 0; }); if (!faders.some(f => +f.value)) faders[0].value = 60; faders.forEach(f => setOne(f, true)); };
    const cv = $('#mixviz'), cx = cv.getContext('2d');
    const draw = () => {
      if (!document.body.contains(cv)) return;
      const f = S.freq(), w = cv.width, h = cv.height, N = 40; cx.clearRect(0, 0, w, h);
      for (let i = 0; i < N; i++) {
        const v = f && S.mixing().length ? f[Math.floor(i * f.length / N / 1.3)] / 255 : 0.05 + 0.03 * Math.sin(performance.now() / 500 + i / 2);
        const bh = Math.max(6, v * (h - 10)), x = i * (w / N) + 4;
        cx.fillStyle = ['#6CAD32', '#FFFDF7', '#E0636A', '#D5CB62'][i % 4]; rrect(cx, x, (h - bh) / 2, w / N - 8, bh, 0); cx.fill();
      }
      vizRaf = requestAnimationFrame(draw);
    };
    cancelAnimationFrame(vizRaf); draw();
    $('#pcMake').onclick = () => makePostcard(faders);
  }
  function rrect(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

  // 聲音風景：六段聲音的音量（0–100，依 data.js 順序：海風、海浪、切瓜、蟬鳴、火車、拍瓜）決定畫面長什麼樣子
  function soundScene(vol) {
    const [wind, wave, cut, cicada, train, knock] = vol.map(v => v / 100);
    const G = '#2E7D46', L = '#6CAD32', R = '#E0636A', Y = '#D5CB62', C = '#FFFDF7', K = '#1E2A1F', B = '#457E9A';
    const W = 1144, HZ = 356, cx = 430, r = cut ? 130 + 60 * cut : 112;
    let s = `<rect width="${W}" height="560" fill="#F4EDDB"/>`;
    // 太陽的光芒＝聲波，長短跟著混音
    for (let i = 0, N = 33; i < N; i++) {
      let h = 0; vol.forEach((v, k) => { h += v / 100 * (0.3 + 0.7 * Math.abs(Math.sin(i * (0.45 + k * 0.23) + k * 1.3))); });
      h = 20 + Math.min(1, h / 2.4) * 110;
      s += `<rect x="-7" y="${-r - 24 - h}" width="14" height="${h}" fill="${[L, R, Y, B][i % 4]}" transform="translate(${cx} ${HZ}) rotate(${-90 + 180 * (i + 0.5) / N})"/>`;
    }
    // 切瓜：太陽變成一顆切開的西瓜，越大聲越大顆
    const half = (q, c) => `<path d="M${cx - q} ${HZ}A${q} ${q} 0 0 1 ${cx + q} ${HZ}Z" fill="${c}"/>`;
    if (cut) {
      s += half(r, G) + half(r - 13, C) + half(r - 25, R);
      [[-0.5, 0.3], [-0.28, 0.55], [0, 0.32], [0, 0.68], [0.28, 0.55], [0.5, 0.3]].forEach(([x, y]) => { const a = cx + x * r, b = HZ - y * r; s += `<ellipse cx="${a}" cy="${b}" rx="6" ry="11" fill="${K}" transform="rotate(${x * 50} ${a} ${b})"/>`; });
    } else s += half(r, Y);
    // 海風：風車和風
    if (wind) {
      [[950, 150, 1], [1076, 222, 0.66]].forEach(([x, y, k]) => { s += `<g transform="translate(${x} ${y}) scale(${k})" stroke="${K}" stroke-width="4" fill="${C}" stroke-linejoin="round"><path d="M-5 0L-9 ${(HZ - y) / k + 6}H9L5 0Z"/>${[12, 132, 252].map(a => `<path d="M0 0Q20 -30 6 -104Q-10 -60 0 0Z" transform="rotate(${a})"/>`).join('')}<circle r="10" fill="${R}"/></g>`; });
      for (let i = 0; i < 1 + Math.round(wind * 2); i++) s += `<path d="M${664 + i * 24} ${70 + i * 36}h${56 + wind * 40}q26 0 26 -20t-22 -18" fill="none" stroke="${B}" stroke-width="8" stroke-linecap="round"/>`;
    }
    // 海浪：越大聲浪越高
    s += `<rect y="${HZ}" width="${W}" height="110" fill="${B}"/>`;
    if (wave) {
      for (let i = 0; i < 3; i++) { let d = `M-40 ${HZ + 22 + i * 27}`; for (let x = -40; x < W + 40; x += 44) d += `q11 ${-3 - wave * 10} 22 0t22 0`; s += `<path d="${d}" fill="none" stroke="${i % 2 ? '#A9CBD8' : C}" stroke-width="7"/>`; }
      s += `<g transform="translate(76 ${HZ - 6})" stroke="${K}" stroke-width="4" stroke-linejoin="round"><path d="M-46 0H46L30 24H-30Z" fill="${C}"/><path d="M0 -4V-62L36 -12H0" fill="${R}"/></g>`;
    }
    s += `<path d="M0 456Q260 416 540 444Q700 452 860 428T${W} 414V560H0Z" fill="${L}"/><path d="M0 520Q320 470 640 500T${W} 486V560H0Z" fill="${G}"/>`;
    // 火車：越大聲車廂越多
    if (train) {
      const n = 1 + Math.ceil(train * 3), cars = [Y, B, R, L], y = 430; s += `<path d="M590 ${y + 48}H${W}" stroke="${K}" stroke-width="5"/>`;
      for (let i = 0; i < n; i++) s += `<g transform="translate(${976 - i * 112} ${y})"><path d="${i ? 'M0 -26H100V34H0Z' : 'M0 -26H66Q100 -22 100 34H0Z'}" fill="${cars[i]}" stroke="${K}" stroke-width="4"/><path d="M14 -12H${i ? 86 : 70}V10H14Z" fill="${C}"/><circle cx="24" cy="38" r="9" fill="${K}"/><circle cx="76" cy="38" r="9" fill="${K}"/></g>`;
    }
    const melon = (x, y, q) => `<circle cx="${x}" cy="${y}" r="${q}" fill="${G}" stroke="${K}" stroke-width="4"/>` + [-0.5, 0, 0.5].map(k => `<path d="M${x + k * q} ${y - q * 0.8}q${q * 0.18} ${q * 0.4} 0 ${q * 0.8}t0 ${q * 0.8}" fill="none" stroke="${L}" stroke-width="${q * 0.16}"/>`).join('');
    s += melon(90, 504, 30) + melon(150, 520, 22);
    // 拍瓜：田裡多一顆大西瓜，旁邊是「咚」的震動
    if (knock) s += melon(330, 490, 34 + knock * 16) + [0, 1].map(i => `<path d="M${396 + i * 18} ${470 - i * 9}q${14 + i * 5} ${20 + i * 9} 0 ${40 + i * 18}" fill="none" stroke="${C}" stroke-width="7" stroke-linecap="round"/>`).join('');
    // 蟬鳴：越大聲蟬越多
    if (cicada) for (let i = 0; i < 1 + Math.round(cicada * 4); i++) s += `<g transform="translate(${510 + i * 104} ${526 - (i % 2) * 12}) rotate(${i % 2 ? 14 : -14})" stroke="${K}" stroke-width="3"><path d="M-11 -10Q-24 14 -15 32Q-3 26 0 0Q3 26 15 32Q24 14 11 -10Z" fill="#A9CBD8"/><path d="M-13 -12Q-13 -23 0 -23T13 -12Q12 0 0 18Q-12 0 -13 -12Z" fill="${L}"/><circle cx="-13" cy="-18" r="4" fill="${R}"/><circle cx="13" cy="-18" r="4" fill="${R}"/></g>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W * 1.5}" height="840" viewBox="0 0 ${W} 560">${s}</svg>`;
  }

  function makePostcard(faders) {
    const mix = faders.map(f => ({ s: D.sounds.find(x => x.id === f.dataset.mix), v: +f.value })).filter(m => m.v > 0);
    if (!mix.length) { toast('先拉一下滑桿，混一段聲音吧'); return; }
    const msg = ($('#pcMsg').value.trim().replace(/\s*\n\s*/g, ' ') || '海風鹹鹹的，西瓜甜甜的。'), name = $('#pcName').value.trim();
    const W = 1200, H = 800, c = document.createElement('canvas'); c.width = W * 1.5; c.height = H * 1.5; const g = c.getContext('2d'); g.scale(1.5, 1.5);
    const F = '"Noto Sans TC","Microsoft JhengHei","PingFang TC",sans-serif';
    const img = new Image(), logo = new Image(), scene = new Image(); img.src = 'assets/xiaogualong.png'; logo.src = 'assets/logo_green.png';
    scene.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(soundScene(faders.map(f => +f.value)));
    const go = () => {
      g.fillStyle = '#FFFDF7'; g.fillRect(0, 0, W, H);
      if (scene.naturalWidth) g.drawImage(scene, 28, 28, 1144, 560);
      // 留言：一行放不下就縮小分兩行，標點不放行首
      g.fillStyle = '#135E32'; g.font = `900 52px ${F}`;
      let lines = [msg]; const max = 830;
      if (g.measureText(msg).width > max) {
        g.font = `900 38px ${F}`; lines = ['']; const chars = [...msg];
        chars.forEach(ch => { const i = lines.length - 1; if (i < 1 && g.measureText(lines[i] + ch).width > max - 38 && !'，。、！？；：」）'.includes(ch)) lines.push(ch); else lines[i] += ch; });
      }
      const two = lines.length > 1; lines.forEach((l, i) => g.fillText(l, 44, (two ? 636 : 664) + i * 48, max + 20));
      g.fillStyle = '#4A5546'; g.font = `500 20px ${F}`;
      g.fillText(`${name || '一位路過的旅人'}，${new Date().toLocaleDateString('zh-TW')}`, 46, two ? 720 : 710);
      g.fillText(mix.map(m => m.s.name).join('、'), 46, two ? 748 : 740);
      g.font = `500 16px ${F}`; g.fillText(mix.every(m => m.s.src) ? '後龍實地錄音・設計課期末提案原型' : '含示意音效・設計課期末提案原型', 46, 775);
      if (logo.naturalWidth) g.drawImage(logo, 902, 648, 82, 100);
      // 郵票
      g.save(); g.translate(1004, 552); g.fillStyle = '#fff'; g.fillRect(0, 0, 154, 202); g.strokeStyle = '#9AA394'; g.lineWidth = 3; g.setLineDash([3, 5]); g.strokeRect(0, 0, 154, 202); g.setLineDash([]);
      g.fillStyle = '#E6F1D9'; g.fillRect(12, 12, 130, 178); if (img.naturalWidth) g.drawImage(img, 212, 286, 536, 614, 23, 20, 108, 124);
      g.fillStyle = '#135E32'; g.font = `900 19px ${F}`; g.textAlign = 'center'; g.fillText('後龍 2027', 77, 176); g.restore();
      let url; try { url = c.toDataURL('image/png'); } catch (e) { toast('這個瀏覽器無法產生圖片'); return; }
      const link = location.href.split('#')[0] + '#/play/mix?m=' + mix.map(m => `${m.s.id}:${m.v}`).join(',');
      $('#pcOut').innerHTML = `<div class="pc"><img src="${url}" alt="聲音明信片：${esc(msg)}">
        <div class="row center"><a class="btn" href="${url}" download="後龍聲音明信片.png">下載明信片</a><button class="btn ghost" id="pcShare">分享這段聲景</button></div></div>`;
      $('#pcShare').onclick = async () => {
        if (navigator.share) { try { await navigator.share({ title: '我的後龍聲景', text: msg, url: link }); } catch (e) {} return; }
        try { await navigator.clipboard.writeText(link); toast('已複製連結，貼給朋友就能聽'); } catch (e) { prompt('複製這個連結：', link); }
      };
      $('#pcOut').scrollIntoView({ behavior: 'smooth', block: 'start' });
      setTimeout(() => addTask('mix'), 900);
    };
    let n = 0; const ready = () => { if (++n === 3) go(); };
    [img, logo, scene].forEach(im => { if (im.complete) ready(); else { im.onload = ready; im.onerror = ready; } });
  }

  /* ---------- 彈窗 ---------- */
  const modal = $('#modal'), mbody = $('#modalBody');
  let camStream = null, keepPage = false;
  // 視窗開著＝瀏覽紀錄多一格，手機按返回只會關視窗；後面的頁面鎖住，關掉後回到原本的按鈕
  const inModal = () => !!(history.state && history.state.mnModal);
  let opener = '', backing = false;
  function lockPage(on) { $$('#app, .side').forEach(e => { e.inert = on; }); }
  function openModal(html, keep) {
    if (modal.hidden) { opener = focusKey(document.activeElement); if (!inModal() && !backing) history.pushState({ mnModal: 1 }, ''); }
    modal.classList.remove('sheet'); keepPage = !!keep; mbody.innerHTML = html; modal.hidden = false; lockPage(true); const f = $('button, input', mbody); if (f) f.focus();
  }
  // how：'pop'＝按返回關的；'#/…'＝關掉後去那一頁；不填＝按 × 或空白處
  function closeModal(how) {
    if (modal.hidden) return;
    const keep = keepPage, go = typeof how === 'string' && how[0] === '#' && how !== location.hash;
    modal.hidden = true; keepPage = false; stopCam(); lockPage(false);
    if (go) { location.replace(how); return; }
    if (how !== 'pop' && inModal()) { backing = true; history.back(); }
    if (!keep) route(); else walkDragon();
    refocus(opener);
  }
  addEventListener('popstate', () => {
    if (backing) { backing = false; if (!modal.hidden && !inModal()) history.pushState({ mnModal: 1 }, ''); return; }
    if (!modal.hidden && !inModal()) closeModal('pop');
  });
  function stopCam() { if (camStream) { camStream.getTracks().forEach(t => t.stop()); camStream = null; } }
  modal.addEventListener('click', e => { if ((e.target === modal && !$('.hunt.hunting', modal)) || e.target.closest('[data-close]')) { const a = e.target.closest('a[data-close]'); if (a) e.preventDefault(); closeModal(a ? a.getAttribute('href') : ''); } });
  document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (!modal.hidden) closeModal(); else if (!box.hidden) closeBox(); });

  function showStamp(st, again) {
    const n = count();
    if (!again) { S.beep(); buzz([40, 30, 80]); }
    openModal(`
      <div class="stamped">
        <img src="assets/xiaogualong.png" alt="" class="jump">
        <div class="seal${again ? '' : ' hit'}">${food(st.id)}<small>${esc(st.id)}</small></div>
        <h2 id="modalT">${again ? '這家已經蓋過囉' : '蓋章成功！'}</h2>
        <p><b>${esc(st.name)}</b><br>目前 ${n} / ${D.stores.length} 章
        ${!again && n === D.rules.coupon ? '<br><b class="red">恭喜！抵用券或隱藏版徽章，選一個</b>' : ''}
        ${!again && n === D.rules.gacha ? '<br><b class="red">全部集滿！到服務台抽巨型扭蛋</b>' : ''}</p>
        <a class="btn full" href="#/stamps" data-close>${!again && (n === D.rules.coupon || n === D.rules.gacha) ? '看我的兌換券' : '看我的集章'}</a>
      </div>`);
  }

  function openScan() {
    const hasCam = 'BarcodeDetector' in window && navigator.mediaDevices && navigator.mediaDevices.getUserMedia;
    openModal(`
      <h2 id="modalT">掃店家 QR Code</h2>
      ${hasCam ? '<div class="cam"><video id="cam" playsinline muted></video><i></i></div><p class="sm">把店家櫃台的 QR Code 放進框框裡</p>'
               : '<p class="sm">這個瀏覽器不支援直接掃碼，請用手機內建相機掃 QR Code，或輸入櫃台上的章碼。</p>'}
      <form id="codeForm" class="code"><label for="code">或輸入章碼</label><div><input id="code" placeholder="例：MN01" autocomplete="off" autocapitalize="characters"><button class="btn">蓋章</button></div></form>`);
    $('#codeForm').addEventListener('submit', e => { e.preventDefault(); const v = $('#code').value.trim().toUpperCase(); if (v) { stopCam(); addStamp(v); } });
    if (hasCam) startCam();
  }

  async function startCam() {
    try {
      camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      const v = $('#cam'); if (!v) return stopCam(); v.srcObject = camStream; await v.play();
      const det = new BarcodeDetector({ formats: ['qr_code'] });
      const tick = async () => {
        if (!camStream) return;
        try {
          const r = await det.detect(v);
          if (r.length) { const m = r[0].rawValue.match(/(MN\d{2})/i); if (m) { stopCam(); addStamp(m[1].toUpperCase()); return; } }
        } catch (e) {}
        requestAnimationFrame(tick);
      };
      tick();
    } catch (e) { const c = $('.cam'); if (c) c.outerHTML = '<p class="sm">無法開啟相機，請改輸入章碼。</p>'; }
  }

  /* ---------- 瓜盒模式 ---------- */
  const box = $('#box'), viz = $('#boxViz'), vctx = viz.getContext('2d');
  let boxIdx = 0, raf = 0;
  function openBox() {
    box.hidden = false; document.body.classList.add('noscroll'); lockPage(true); $('#boxPlay').focus();
    setBox(Math.max(0, D.sounds.findIndex(s => s.id === S.playing())));
    cancelAnimationFrame(raf); drawViz();
  }
  function hideBox() { box.hidden = true; document.body.classList.remove('noscroll'); cancelAnimationFrame(raf); lockPage(false); }
  // 從手冊裡點進來的就回上一頁；掃瓜盒 QR 直接進來的就去聲音地圖
  function closeBox() { hideBox(); if (location.hash.startsWith('#/box')) { if (moved) history.back(); else location.replace('#/sound'); } }
  function setBox(i) {
    boxIdx = (i + D.sounds.length) % D.sounds.length; const s = D.sounds[boxIdx];
    $('#boxTitle').textContent = s.name;
    $('#boxPlay').textContent = S.playing() === s.id ? '❚❚ 暫停' : '▶ 播放';
    $('#boxNote').textContent = s.src ? `${s.place}・後龍實地錄音` : '示意音效（瀏覽器即時合成），正式版會換成後龍實地錄音。';
  }
  function toggleBox() { const s = D.sounds[boxIdx]; if (S.playing() === s.id) S.stop(); else S.play(s); setBox(boxIdx); }
  function drawViz() {
    const w = viz.width, h = viz.height, cx = w / 2, cy = h / 2, f = S.freq();
    vctx.clearRect(0, 0, w, h);
    const N = 48; let sum = 0;
    for (let i = 0; i < N; i++) {
      const v = f && S.playing() ? f[Math.floor(i * f.length / N / 1.4)] / 255 : 0.04 + 0.02 * Math.sin(performance.now() / 400 + i);
      sum += v;
      const a = i / N * Math.PI * 2 - Math.PI / 2, r0 = 170, r1 = r0 + 20 + v * 110;
      vctx.strokeStyle = i % 3 === 0 ? '#D5CB62' : '#E0636A'; vctx.lineWidth = 10; vctx.lineCap = 'round';
      vctx.beginPath(); vctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); vctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); vctx.stroke();
    }
    $('#boxDragon').style.transform = `scale(${1 + Math.min(0.12, sum / N * 0.35)})`;
    raf = requestAnimationFrame(drawViz);
  }
  $('#boxClose').onclick = closeBox;
  $('#boxPlay').onclick = toggleBox;
  $('#boxPrev').onclick = () => { const was = S.playing(); setBox(boxIdx - 1); if (was) toggleBox(); };
  $('#boxNext').onclick = () => { const was = S.playing(); setBox(boxIdx + 1); if (was) toggleBox(); };
  $('#boxDragon').onclick = () => { S.knock(300, 0.1, 0.2); buzz(20); };

  /* ---------- 事件 ---------- */
  view.addEventListener('click', e => {
    const t = e.target;
    const demo = t.closest('[data-demo]'); if (demo) return addStamp(demo.dataset.demo);
    const pl = t.closest('[data-play]'); if (pl) { const s = D.sounds.find(x => x.id === pl.dataset.play); S.playing() === s.id ? S.stop() : S.play(s); return render(); }
    const sp = t.closest('[data-spot]'); if (sp) return spotSheet(sp.dataset.spot);
    const pin = t.closest('.pin'); if (pin) return pinTap(pin);
    const stp = t.closest('[data-store]'); if (stp) { location.hash = '#/map'; setTimeout(() => focusStore(stp.dataset.store), 50); return; }
    if (t.closest('#scan')) return openScan();
    if (t.closest('#reset')) { if (confirm('確定清除這支手機上的集章、任務章紀錄？')) { [KEY, TKEY, CKEY, WKEY].forEach(k => localStorage.removeItem(k)); updateCount(); render(); toast('已清除'); } }
  });
  view.addEventListener('keydown', e => { const pin = e.target.closest && e.target.closest('.pin'); if (pin && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pinTap(pin); } });

  function pinTap(pin) {
    const id = pin.dataset.id;
    if (pin.classList.contains('snd')) { const s = D.sounds.find(x => x.id === id); S.playing() === id ? S.stop() : S.play(s); render(); const c = $(`[data-sound="${id}"]`); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    else focusStore(id);
  }
  function focusStore(id) {
    const el = $('#st-' + id); if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
  }

  let tt; function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2600); }

  /* ---------- 路由 ---------- */
  const ROUTES = { '/': 'home', '/map': 'map', '/stamps': 'stamps', '/sound': 'sound', '/play': 'play', '/play/knock': 'knock', '/play/quiz': 'quiz', '/play/mix': 'mix' };
  const TAB = { knock: 'play', quiz: 'play', mix: 'play' };
  const GAMES = ['knock', 'quiz', 'mix'];
  let last = '', byTrain = false;
  // 換頁過場：舊頁淡出、新頁滑入。往右邊的分頁從右邊進來，往左邊的從左邊；點火車則由火車從左邊拉進來
  const ORDER = ['home', 'map', 'stamps', 'sound', 'play', 'knock', 'quiz', 'mix'];
  function leaveGhost() {
    const r = view.getBoundingClientRect(), g = view.cloneNode(true);
    g.removeAttribute('id'); g.className = 'page-ghost'; g.inert = true; g.setAttribute('aria-hidden', 'true');
    g.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px`; return g;
  }
  function slidePages(ghost, dir) {
    $$('.page-ghost').forEach(g => g.remove());
    view.after(ghost); setTimeout(() => ghost.remove(), 180);
    ghost.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${-24 * dir}px)` }], { duration: 170, easing: 'ease-in', fill: 'forwards' });
    view.getAnimations().forEach(a => a.cancel());
    view.animate([{ opacity: 0, transform: `translateX(${44 * dir}px)` }, { opacity: 1, transform: 'none' }], { duration: 360, delay: 90, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' });
  }
  function route() {
    if (!box.hidden && !location.hash.startsWith('#/box')) hideBox();
    const h = location.hash.replace(/^#/, '') || '/';
    const [path, qs] = h.split('?');
    const stamp = path.match(/^\/stamp\/(MN\d{2})$/i);
    if (stamp) { history.replaceState(null, '', '#/stamps'); render('stamps', new URLSearchParams()); addStamp(stamp[1].toUpperCase()); return; }
    if (path === '/box') { render('sound', new URLSearchParams()); openBox(); return; }
    render(ROUTES[path] || 'home', new URLSearchParams(qs || ''));
  }
  // 頁面重畫後，讓鍵盤和報讀軟體留在原本那顆按鈕
  function focusKey(el) {
    if (!el || el === document.body) return '';
    if (el.id) return '#' + el.id;
    const k = ['data-spot', 'data-play', 'data-demo', 'data-store', 'data-good', 'data-go', 'data-id'].find(a => el.hasAttribute(a));
    return k ? `[${k}="${el.getAttribute(k)}"]` : '';
  }
  function refocus(key) { const el = key && $(key, view); (el || view).focus({ preventScroll: true }); }
  // 播放列：聲音開著、又離開聲音地圖時，在分頁列上方留一顆停止鈕
  const now = document.createElement('div'); now.className = 'now'; now.id = 'now'; now.hidden = true; $('.tabs').before(now);
  function nowBar(name) {
    const s = D.sounds.find(x => x.id === S.playing()), on = !!s && name !== 'sound' && !GAMES.includes(name);
    now.hidden = !on; document.body.classList.toggle('has-now', on);
    if (on) { now.innerHTML = `<span class="eq on" aria-hidden="true"><i></i><i></i><i></i></span><a href="#/sound">正在播放：${esc(s.name)}</a><button aria-label="停止播放${esc(s.name)}">停止</button>`; $('button', now).onclick = () => { S.stop(); render(); }; }
  }
  function render(name, q) {
    name = name || last.split('|')[0] || 'home'; q = q || new URLSearchParams(last.split('|')[1] || '');
    const prev = last.split('|')[0], changed = prev !== name;
    if (changed && (GAMES.includes(prev) || GAMES.includes(name))) { S.stop(); clearTimeout(qzTimer); cancelAnimationFrame(vizRaf); }
    const ghost = changed && prev && !matchMedia('(prefers-reduced-motion: reduce)').matches ? leaveGhost() : null;
    last = name + '|' + q.toString();
    const had = !changed && view.contains(document.activeElement) ? focusKey(document.activeElement) : '';
    view.innerHTML = pages[name](q);
    if (after[name]) after[name](q);
    const tab = TAB[name] || name;
    $$('.tabs a').forEach(a => { a.classList.toggle('on', a.dataset.tab === tab); a.setAttribute('aria-current', a.dataset.tab === tab ? 'page' : 'false'); });
    if (changed) window.scrollTo(0, 0);
    if (ghost) slidePages(ghost, byTrain ? -1 : ORDER.indexOf(name) >= ORDER.indexOf(prev) ? 1 : -1);
    byTrain = false;
    updateCount(); nowBar(name); if (had) refocus(had);
  }
  const qp = new URLSearchParams(location.search).get('stamp');
  if (qp) history.replaceState(null, '', location.pathname + '#/stamp/' + qp);
  let moved = false;
  window.addEventListener('hashchange', () => { moved = true; if (!modal.hidden) { modal.hidden = true; keepPage = false; stopCam(); lockPage(false); } route(); });
  route();
})();

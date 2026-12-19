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
  const stampIcon = cat => `<svg class="stamp-ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[cat] || ICONS['農產']}</svg>`;

  /* ---------- 紀錄 ---------- */
  const get = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } };
  const put = (k, o) => localStorage.setItem(k, JSON.stringify(o));
  const load = () => get(KEY), save = o => put(KEY, o);
  const count = () => Object.keys(load()).length;
  const tcount = () => Object.keys(get(TKEY)).length;
  const byId = id => D.stores.find(s => s.id === id);
  const couponOK = () => count() >= D.rules.coupon || tcount() >= D.tasks.length;

  function addStamp(id) {
    const st = byId(id);
    if (!st) { toast('找不到這個章碼，請再確認一次'); return false; }
    const o = load();
    if (o[id]) { showStamp(st, true); return false; }
    o[id] = Date.now(); save(o); updateCount();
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
      <a class="btn ghost full" href="#/stamps" data-close>看我的集章</a></div>`, true);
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
      <g transform="translate(108,60)"><path d="M0 0v26" stroke="#1E2A1F" stroke-width="2"/><g class="m-mill"><path d="M0 0l-12-6M0 0l12-6M0 0v-13" stroke="#1E2A1F" stroke-width="2.4" stroke-linecap="round"/></g><text x="14" y="18" class="m-lm">好望角</text></g>
      <text x="96" y="404" class="m-lm">外埔漁港</text>
      <text x="300" y="300" class="m-lm" text-anchor="middle">灣寶</text>
      <text x="290" y="56" class="m-lm" text-anchor="middle">水尾</text>
      <g transform="translate(354,218)"><text class="m-lbl" text-anchor="end">往苗栗高鐵站 →</text></g>
      <text x="350" y="432" class="m-note" text-anchor="end">示意地圖・非實際比例</text>
      ${p}
    </svg>`;
  }

  /* ---------- 西瓜圖（切西瓜、挑瓜共用） ---------- */
  const melonWhole = () => `<svg class="melon" viewBox="-70 -55 140 110" aria-hidden="true">
      <ellipse rx="62" ry="48" fill="#2E7D46" stroke="#1E2A1F" stroke-width="4"/>
      <path d="M-40-34q-14 34 0 68M-14-46q-14 46 0 92M14-46q14 46 0 92M40-34q14 34 0 68" fill="none" stroke="#135E32" stroke-width="7" stroke-linecap="round"/>
      <path d="M-2-46q4-10 12-8" fill="none" stroke="#1E2A1F" stroke-width="3" stroke-linecap="round"/></svg>`;
  const slice = (flesh = '#E0636A', seeds = true) => `<path d="M-60 0A60 60 0 0 0 60 0Z" fill="${flesh}"/>
      <path d="M-60 0A60 60 0 0 0 60 0" fill="none" stroke="#2E7D46" stroke-width="10"/><path d="M-53 2A53 53 0 0 0 53 2" fill="none" stroke="#F3F7E9" stroke-width="3"/>
      ${seeds ? '<g fill="#1E2A1F"><ellipse cx="-24" cy="14" rx="2.6" ry="4.2"/><ellipse cx="0" cy="24" rx="2.6" ry="4.2"/><ellipse cx="24" cy="14" rx="2.6" ry="4.2"/><ellipse cx="-10" cy="36" rx="2.6" ry="4.2"/><ellipse cx="12" cy="36" rx="2.6" ry="4.2"/></g>' : ''}
      <path d="M-60 0H60" stroke="#1E2A1F" stroke-width="3"/>`;

  const dragonLines = ['我頭上的紅色小角，代表「後龍」！', '拍拍西瓜，「咚～」低沉的比較熟喔', '旁邊的黃色閃電，是我的「聲」音！', '要慢，也要漫。', '集滿 6 章可以換 30 元抵用券！', '今天的海風有點鹹鹹的～', '去「玩瓜」挑一顆好瓜給我吃！', '我是西瓜，不是恐龍啦。'];

  /* ---------- 頁面 ---------- */
  const pages = {
    home() {
      const n = count(), need = Math.max(0, D.rules.coupon - n), cuts = get(CKEY).n || 0;
      return `
      <section class="hero">
        <div class="hero-in">
          <p class="kicker">2027 夏天・後龍</p>
          <h1>瓜點聲活<br><small>後龍夏日西瓜文創市集</small></h1>
          <p class="hero-d">${esc(D.event.open)}<br>${esc(D.event.place)}</p>
        </div>
        <img src="assets/pattern_trail.svg" alt="" class="hero-bg">
      </section>

      <section class="talk">
        <button class="talk-img" id="dragon" aria-label="戳一下小瓜龍"><img src="assets/xiaogualong.png" alt="小瓜龍"></button>
        <div class="bubble"><b id="dragonSay" aria-live="polite">今天想去哪？</b><span>我是小瓜龍，帶你吃瓜、聽瓜、集瓜章。（戳我看看）</span>
          <div class="quick"><a href="#/map?cat=冰品">想吃冰</a><a href="#/sound">想聽海</a><a href="#/play">想玩</a></div>
        </div>
      </section>

      <a class="card prog" href="#/stamps">
        <div><b>我的集章 ${n} / ${D.stores.length}</b>
          <span>${n >= D.rules.gacha ? '全部集滿！可以抽巨型扭蛋' : need ? `再 ${need} 章換 30 元市集抵用券` : '已可兌換 30 元抵用券，集滿 12 章抽扭蛋'}・任務章 ${tcount()} / ${D.tasks.length}</span></div>
        <div class="bar"><i style="width:${n / D.stores.length * 100}%"></i></div>
      </a>

      <section class="card cutcard">
        <div class="cut-h"><b>切一刀！</b><span id="cutCount">${cuts ? `你已經切了 ${cuts} 顆瓜` : '用手指在西瓜上橫著劃過去'}</span></div>
        <div class="cutzone" id="cutzone" aria-label="在西瓜上滑過去切開">
          <div class="cut-whole">${melonWhole()}</div>
          <svg class="cut-halves" viewBox="-130 -60 260 120" aria-hidden="true"><g class="hl"><g transform="translate(-58,-10) rotate(-14)">${slice()}</g></g><g class="hr"><g transform="translate(58,-10) rotate(14)">${slice()}</g></g></svg>
          <i class="blade" id="blade"></i>
        </div>
        <p class="cut-fact" id="cutFact" aria-live="polite"></p>
        <button class="btn sm ghost" id="cutBtn">用按的切</button>
      </section>

      <div class="grid4">
        <a class="card go g1" href="#/map"><svg viewBox="0 0 24 24"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7z"/></svg><b>吃貨地圖</b><span>${D.stores.length} 家西瓜限定</span></a>
        <a class="card go g2" href="#/sound"><svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/></svg><b>聽見後龍</b><span>${D.sounds.length} 段後龍聲景</span></a>
        <a class="card go g4" href="#/play"><svg viewBox="0 0 24 24"><path d="M6 8h12a4 4 0 0 1 4 4v1a4 4 0 0 1-7 2.6L14 15h-4l-1 .6A4 4 0 0 1 2 13v-1a4 4 0 0 1 4-4z"/></svg><b>玩瓜</b><span>3 個小遊戲拿任務章</span></a>
        <a class="card go g3" href="#/box"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/></svg><b>瓜盒模式</b><span>插進瓜盒放大</span></a>
      </div>

      <h2 class="h2">後龍西瓜小知識</h2>
      <div class="facts">${D.facts.map(f => `<div class="fact"><b>${esc(f.t)}</b><p>${esc(f.d)}</p><small>資料：${esc(f.s)}</small></div>`).join('')}</div>

      <p class="foot">${esc(D.event.season)}<br>本頁為設計課期末提案原型：店家、品項與聲音皆為示意。</p>`;
    },

    map(q) {
      const cat = q.get('cat') || '全部', done = load();
      const list = D.stores.filter(s => cat === '全部' || s.cat === cat);
      return `
      <h1 class="h1">吃貨地圖 <small>西瓜限定品項</small></h1>
      <div class="chips" role="tablist">${D.cats.map(c => `<a href="#/map?cat=${encodeURIComponent(c)}" class="chip${c === cat ? ' on' : ''}" role="tab" aria-selected="${c === cat}">${c}</a>`).join('')}</div>
      <div class="mapwrap">${mapSvg(list.map(s => Object.assign({ done: !!done[s.id] }, s)), 'food')}</div>
      <p class="hint">點地圖上的瓜看店家・已蓋章的會變紅</p>
      <button class="btn ghost full lucky" id="lucky">🎲 不知道吃什麼？讓小瓜龍幫你選</button>
      <div class="list">${list.map(s => storeCard(s, !!done[s.id])).join('')}</div>`;
    },

    stamps() {
      const o = load(), n = count(), total = D.stores.length, to = get(TKEY), tn = tcount();
      const coupon = couponOK(), gacha = n >= D.rules.gacha;
      const first = Math.min(...Object.values(o).concat(Object.values(to)));
      return `
      <h1 class="h1">我的集章 <small>${n} / ${total}</small></h1>
      <div class="card status${coupon ? ' ok' : ''}">
        <b>${gacha ? '🎉 全部集滿！' : coupon ? '可以兌換抵用券了！' : `已集 ${n} 章，再 ${D.rules.coupon - n} 章換 30 元抵用券`}</b>
        <span>店家章 ${D.rules.coupon} 個「或」任務章 ${D.tasks.length} 個 → 30 元市集抵用券・店家章集滿 ${D.rules.gacha} 個 → 抽巨型扭蛋（頭獎：產地直送大西瓜一整顆）</span>
      </div>
      <h2 class="h2 sm2">店家章</h2>
      <div class="stamps">${D.stores.map(s => o[s.id]
        ? `<button class="stamp on" data-store="${s.id}" aria-label="${esc(s.name)}（已蓋章）">${stampIcon(s.cat)}<span>${esc(s.glyph)}</span><small>${esc(s.name)}</small></button>`
        : `<button class="stamp" data-store="${s.id}" aria-label="${esc(s.name)}（未蓋章）">${stampIcon(s.cat)}<span>${esc(s.glyph)}</span><small>${esc(s.name)}</small></button>`).join('')}</div>
      <button class="btn big full" id="scan">📷 掃店家 QR Code 蓋章</button>
      <h2 class="h2 sm2">任務章 <small>${tn} / ${D.tasks.length}・玩小遊戲拿</small></h2>
      <div class="stamps tasks">${D.tasks.map(t => `<a class="stamp task${to[t.id] ? ' on' : ''}" href="#/play/${t.id}" aria-label="${esc(t.name)}（${to[t.id] ? '已拿到' : '還沒拿到'}）"><span>${esc(t.glyph)}</span><small>${esc(t.name)}</small></a>`).join('')}</div>
      ${coupon ? `<div class="coupon"><div><b>30 元市集抵用券</b><span>到市集服務台出示此畫面兌換（限當日）</span></div><code>MN-${String(Math.floor(first / 1000) % 10000).padStart(4, '0')}</code></div>` : ''}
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
          <div><b>${esc(s.name)}</b><span class="where">${esc(s.place)}</span><p>${esc(s.desc)}</p></div>
        </div>`).join('')}</div>
      <a class="card boxlink mixlink" href="#/play/mix"><b>🎚 自己混一段後龍聲景</b><span>把海風、蟬鳴、切瓜聲疊在一起，做成聲音明信片</span></a>
      <a class="card boxlink" href="#/box"><b>有瓜盒嗎？切換「瓜盒模式」</b><span>把手機插進瓜盒，小瓜龍的嘴巴就是喇叭</span></a>
      <p class="foot">目前為示意音效（瀏覽器即時合成）。正式版會換成後龍實地錄音，錄居民或農民的聲音前會先取得同意。</p>`;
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
      <p class="foot">三個任務章集滿，也可以到服務台換 30 元市集抵用券（對應企劃書的「五感任務集章」）。</p>`;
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
      ${shared ? '<div class="card tip"><b>朋友分享給你一段後龍聲景！</b><span class="sm">按「全部播放」聽聽看，也可以自己調。</span></div>' : '<p class="hint left">拉動滑桿，把後龍的聲音疊在一起，再寫一句話做成明信片。</p>'}
      <canvas class="mixviz" id="mixviz" width="800" height="160" aria-hidden="true"></canvas>
      <div class="mixer">${D.sounds.map(s => `
        <label class="fader"><span><b>${esc(s.name)}</b><small>${esc(s.place)}</small></span>
          <input type="range" min="0" max="100" step="1" value="${pre[s.id] || 0}" data-mix="${s.id}" aria-label="${esc(s.name)} 音量"><output>${pre[s.id] || 0}</output></label>`).join('')}</div>
      <div class="row center"><button class="btn" id="mixAll">▶ 全部播放</button><button class="btn ghost" id="mixStop">■ 停止</button><button class="btn ghost" id="mixRand">🎲 隨機</button></div>
      <div class="card pc-form">
        <label for="pcMsg"><b>寫一句話給後龍</b></label>
        <textarea id="pcMsg" maxlength="40" rows="2" placeholder="例：海風鹹鹹的，西瓜甜甜的。"></textarea>
        <label for="pcName" class="sm">署名（可不填）</label>
        <input id="pcName" maxlength="12" placeholder="例：小瓜">
        <button class="btn full" id="pcMake">💌 做成聲音明信片</button>
      </div>
      <div id="pcOut"></div>`;
    }
  };

  function storeCard(s, done) {
    return `<article class="store${done ? ' done' : ''}" id="st-${s.id}">
      <div class="store-g">${esc(s.glyph)}</div>
      <div class="store-b">
        <h3>${esc(s.name)} <span class="tag">示意店家</span></h3>
        <p class="item">🍉 ${esc(s.item)}</p>
        <p class="meta">${esc(s.cat)}・${esc(s.hours)}・大賞題目「${esc(s.theme)}」</p>
        <div class="row">
          ${done ? '<span class="got">✔ 已蓋章</span>' : `<button class="btn sm" data-demo="${s.id}">模擬到店蓋章</button>`}
          <button class="btn ghost sm" disabled title="正式版接上店家地址後開放">導航（正式版開放）</button>
        </div>
      </div></article>`;
  }

  /* ---------- 頁面渲染後的互動 ---------- */
  const after = {
    home() {
      let li = 0;
      $('#dragon').onclick = () => {
        const b = $('#dragon'); b.classList.remove('poke'); void b.offsetWidth; b.classList.add('poke');
        $('#dragonSay').textContent = dragonLines[li++ % dragonLines.length];
        S.knock(330 + Math.random() * 120, 0.09, 0.2); buzz(20);
      };
      const z = $('#cutzone'); let sx = null, sy = null, done = false;
      const cut = (y) => {
        if (done) return; done = true;
        $('#blade').style.top = Math.min(80, Math.max(20, y || 50)) + '%';
        z.classList.add('cut'); S.crack(); buzz([30, 30, 60]);
        for (let i = 0; i < 9; i++) {
          const s = document.createElement('i'); s.className = 'seed';
          s.style.setProperty('--dx', (Math.random() * 220 - 110) + 'px'); s.style.setProperty('--dy', (-60 - Math.random() * 90) + 'px'); s.style.setProperty('--r', (Math.random() * 720 - 360) + 'deg');
          z.appendChild(s); setTimeout(() => s.remove(), 1100);
        }
        const c = get(CKEY); c.n = (c.n || 0) + 1; put(CKEY, c);
        $('#cutCount').textContent = `你已經切了 ${c.n} 顆瓜`;
        $('#cutFact').textContent = D.cutFacts[(c.n - 1) % D.cutFacts.length];
        $('#cutBtn').textContent = '再來一顆';
      };
      const reset = () => { done = false; z.classList.remove('cut'); $('#cutBtn').textContent = '用按的切'; };
      z.addEventListener('pointerdown', e => { if (done) { reset(); return; } sx = e.clientX; sy = e.clientY; try { z.setPointerCapture(e.pointerId); } catch (x) {} });
      z.addEventListener('pointermove', e => {
        if (sx === null || done) return;
        const r = z.getBoundingClientRect();
        if (Math.abs(e.clientX - sx) > r.width * 0.3) { cut((sy - r.top) / r.height * 100); sx = null; }
      });
      z.addEventListener('pointerup', () => { sx = null; });
      $('#cutBtn').onclick = () => done ? reset() : cut(50);
    },

    map() {
      $('#lucky').onclick = () => {
        const done = load(), pool = D.stores.filter(s => !done[s.id]), list = pool.length ? pool : D.stores;
        const pick = list[Math.floor(Math.random() * list.length)];
        const go = () => {
          let k = 0; const pins = $$('.pin.food');
          $('.mapwrap').scrollIntoView({ behavior: 'smooth', block: 'center' });
          const spin = setInterval(() => { pins.forEach(p => p.classList.remove('hot')); const p = pins[k++ % pins.length]; if (p) p.classList.add('hot'); S.knock(500 + (k % 4) * 60, 0.05, 0.1); }, 90);
          setTimeout(() => {
            clearInterval(spin); pins.forEach(p => p.classList.toggle('hot', p.dataset.id === pick.id));
            S.ding(true); toast(`小瓜龍推薦：${pick.name}・${pick.item}`);
            setTimeout(() => focusStore(pick.id), 700);
          }, 1400);
        };
        if (!$('#st-' + pick.id)) { location.hash = '#/map'; setTimeout(go, 80); } else go();
      };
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
        <p class="hint">這是在後龍哪裡錄到的聲音？</p>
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
        cx.fillStyle = ['#6CAD32', '#457E9A', '#E0636A', '#D5CB62'][i % 4]; rrect(cx, x, (h - bh) / 2, w / N - 8, bh, 6); cx.fill();
      }
      vizRaf = requestAnimationFrame(draw);
    };
    cancelAnimationFrame(vizRaf); draw();
    $('#pcMake').onclick = () => makePostcard(faders);
  }
  function rrect(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

  function makePostcard(faders) {
    const mix = faders.map(f => ({ s: D.sounds.find(x => x.id === f.dataset.mix), v: +f.value })).filter(m => m.v > 0);
    if (!mix.length) { toast('先拉一下滑桿，混一段聲音吧'); return; }
    const msg = ($('#pcMsg').value.trim() || '海風鹹鹹的，西瓜甜甜的。'), name = $('#pcName').value.trim();
    const W = 1200, H = 800, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    const F = '"Noto Sans TC","Microsoft JhengHei","PingFang TC",sans-serif';
    const img = new Image(), logo = new Image(); img.src = 'assets/xiaogualong.png'; logo.src = 'assets/logo_green.png';
    const go = () => {
      g.fillStyle = '#F8F3E6'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#2E7D46'; g.fillRect(0, 0, W, 120);
      g.fillStyle = '#fff'; g.font = `900 46px ${F}`; g.fillText('來自後龍的聲音明信片', 48, 78);
      g.font = `700 22px ${F}`; g.textAlign = 'right'; g.fillText('MELON NOTES', W - 48, 74); g.textAlign = 'left';
      // 郵票
      g.save(); g.translate(W - 230, 160); g.fillStyle = '#fff'; g.fillRect(0, 0, 180, 210); g.strokeStyle = '#1E2A1F'; g.lineWidth = 4; g.setLineDash([10, 6]); g.strokeRect(0, 0, 180, 210); g.setLineDash([]);
      g.fillStyle = '#E6F1D9'; g.fillRect(12, 12, 156, 186); if (img.naturalWidth) g.drawImage(img, 22, 14, 136, 147);
      g.fillStyle = '#135E32'; g.font = `900 20px ${F}`; g.textAlign = 'center'; g.fillText('後龍 2027', 90, 188); g.restore(); g.textAlign = 'left';
      // 聲波
      const bars = 56, bx = 48, by = 160, bw = 860, bh = 230;
      for (let i = 0; i < bars; i++) {
        let v = 0; mix.forEach((m, k) => { v += m.v / 100 * (0.35 + 0.65 * Math.abs(Math.sin(i * (0.25 + k * 0.17) + k))); });
        v = Math.min(1, v / Math.max(1, mix.length * 0.7)); const hh = 14 + v * bh;
        g.fillStyle = ['#6CAD32', '#457E9A', '#E0636A', '#D5CB62'][i % 4]; rrect(g, bx + i * (bw / bars), by + (bh - hh) / 2, bw / bars - 5, hh, 6); g.fill();
      }
      // 配方
      g.fillStyle = '#1E2A1F'; g.font = `900 26px ${F}`; g.fillText('我的後龍聲景', 48, 452);
      g.font = `500 22px ${F}`;
      mix.forEach((m, i) => { const y = 494 + i * 34; g.fillStyle = '#5D6658'; g.fillText(`${m.s.name}・${m.s.place}`, 48, y); g.fillStyle = '#E0636A'; rrect(g, 340, y - 15, Math.max(8, m.v * 2.4), 14, 7); g.fill(); });
      // 留言
      g.fillStyle = '#fff'; g.strokeStyle = '#1E2A1F'; g.lineWidth = 3; rrect(g, 640, 430, 512, 240, 24); g.fill(); g.stroke();
      g.fillStyle = '#135E32'; g.font = `900 34px ${F}`;
      const lines = []; let line = ''; for (const ch of msg) { if (g.measureText(line + ch).width > 456) { lines.push(line); line = ch; } else line += ch; } lines.push(line);
      lines.slice(0, 3).forEach((l, i) => g.fillText(l, 668, 490 + i * 48));
      g.fillStyle = '#5D6658'; g.font = `500 22px ${F}`; g.textAlign = 'right'; g.fillText(`— ${name || '一位路過的旅人'}・${new Date().toLocaleDateString('zh-TW')}`, 1128, 646); g.textAlign = 'left';
      if (logo.naturalWidth) g.drawImage(logo, 48, 692, 72, 88);
      g.fillStyle = '#5D6658'; g.font = `500 18px ${F}`; g.fillText('瓜點聲活｜後龍夏日西瓜文創市集・數位瓜點手冊', 136, 738); g.fillText('示意音效・設計課期末提案原型', 136, 766);
      let url; try { url = c.toDataURL('image/png'); } catch (e) { toast('這個瀏覽器無法產生圖片'); return; }
      const link = location.href.split('#')[0] + '#/play/mix?m=' + mix.map(m => `${m.s.id}:${m.v}`).join(',');
      $('#pcOut').innerHTML = `<div class="pc"><img src="${url}" alt="聲音明信片：${esc(msg)}">
        <div class="row center"><a class="btn" href="${url}" download="後龍聲音明信片.png">⬇ 下載明信片</a><button class="btn ghost" id="pcShare">🔗 分享這段聲景</button></div></div>`;
      $('#pcShare').onclick = async () => {
        if (navigator.share) { try { await navigator.share({ title: '我的後龍聲景', text: msg, url: link }); } catch (e) {} return; }
        try { await navigator.clipboard.writeText(link); toast('已複製連結，貼給朋友就能聽'); } catch (e) { prompt('複製這個連結：', link); }
      };
      $('#pcOut').scrollIntoView({ behavior: 'smooth', block: 'start' });
      setTimeout(() => addTask('mix'), 900);
    };
    let n = 0; const ready = () => { if (++n === 2) go(); };
    [img, logo].forEach(im => { if (im.complete) ready(); else { im.onload = ready; im.onerror = ready; } });
  }

  /* ---------- 彈窗 ---------- */
  const modal = $('#modal'), mbody = $('#modalBody');
  let camStream = null, keepPage = false;
  function openModal(html, keep) { keepPage = !!keep; mbody.innerHTML = html; modal.hidden = false; const f = $('button, input', mbody); if (f) f.focus(); }
  function closeModal() { modal.hidden = true; stopCam(); if (!keepPage) route(); keepPage = false; }
  function stopCam() { if (camStream) { camStream.getTracks().forEach(t => t.stop()); camStream = null; } }
  modal.addEventListener('click', e => { if (e.target === modal || e.target.closest('[data-close]')) closeModal(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !modal.hidden) closeModal(); });

  function showStamp(st, again) {
    const n = count();
    if (!again) { S.beep(); buzz([40, 30, 80]); }
    openModal(`
      <div class="stamped">
        <img src="assets/xiaogualong.png" alt="" class="jump">
        <div class="seal${again ? '' : ' hit'}"><span>${esc(st.glyph)}</span><small>${esc(st.id)}</small></div>
        <h2 id="modalT">${again ? '這家已經蓋過囉' : '蓋章成功！'}</h2>
        <p><b>${esc(st.name)}</b><br>目前 ${n} / ${D.stores.length} 章
        ${!again && n === D.rules.coupon ? '<br><b class="red">恭喜！可以兌換 30 元抵用券了</b>' : ''}
        ${!again && n === D.rules.gacha ? '<br><b class="red">全部集滿！到服務台抽巨型扭蛋</b>' : ''}</p>
        <a class="btn full" href="#/stamps" data-close>看我的集章</a>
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
    box.hidden = false; document.body.classList.add('noscroll');
    setBox(Math.max(0, D.sounds.findIndex(s => s.id === S.playing())));
    cancelAnimationFrame(raf); drawViz();
  }
  function closeBox() { box.hidden = true; document.body.classList.remove('noscroll'); cancelAnimationFrame(raf); if (location.hash.startsWith('#/box')) location.hash = '#/sound'; }
  function setBox(i) {
    boxIdx = (i + D.sounds.length) % D.sounds.length; const s = D.sounds[boxIdx];
    $('#boxTitle').textContent = s.name;
    $('#boxPlay').textContent = S.playing() === s.id ? '❚❚ 暫停' : '▶ 播放';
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
      vctx.strokeStyle = i % 3 === 0 ? '#D5CB62' : '#E0636A'; vctx.lineWidth = 9; vctx.lineCap = 'round';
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
    const pin = t.closest('.pin'); if (pin) return pinTap(pin);
    const stp = t.closest('[data-store]'); if (stp) { location.hash = '#/map'; setTimeout(() => focusStore(stp.dataset.store), 50); return; }
    if (t.closest('#scan')) return openScan();
    if (t.closest('#reset')) { if (confirm('確定清除這支手機上的集章、任務章紀錄？')) { [KEY, TKEY, CKEY].forEach(k => localStorage.removeItem(k)); updateCount(); render(); toast('已清除'); } }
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
  let last = '';
  function route() {
    const h = location.hash.replace(/^#/, '') || '/';
    const [path, qs] = h.split('?');
    const stamp = path.match(/^\/stamp\/(MN\d{2})$/i);
    if (stamp) { history.replaceState(null, '', '#/stamps'); render('stamps', new URLSearchParams()); addStamp(stamp[1].toUpperCase()); return; }
    if (path === '/box') { render('sound', new URLSearchParams()); openBox(); return; }
    if (!box.hidden) { box.hidden = true; document.body.classList.remove('noscroll'); cancelAnimationFrame(raf); }
    render(ROUTES[path] || 'home', new URLSearchParams(qs || ''));
  }
  function render(name, q) {
    name = name || last.split('|')[0] || 'home'; q = q || new URLSearchParams(last.split('|')[1] || '');
    const prev = last.split('|')[0], changed = prev !== name;
    if (changed && GAMES.includes(prev)) { S.stop(); clearTimeout(qzTimer); cancelAnimationFrame(vizRaf); }
    last = name + '|' + q.toString();
    view.innerHTML = pages[name](q);
    if (after[name]) after[name](q);
    const tab = TAB[name] || name;
    $$('.tabs a').forEach(a => { a.classList.toggle('on', a.dataset.tab === tab); a.setAttribute('aria-current', a.dataset.tab === tab ? 'page' : 'false'); });
    if (changed) window.scrollTo(0, 0);
    updateCount();
  }
  const qp = new URLSearchParams(location.search).get('stamp');
  if (qp) history.replaceState(null, '', location.pathname + '#/stamp/' + qp);
  window.addEventListener('hashchange', route);
  route();
})();

/* ============================================================
   随海 / THE SHEPHERD AND THE SEA
   Interactive archive engine. No dependencies.
   ============================================================ */

(function () {
  'use strict';

  const C = window.SUIHAI;
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const stage = $('#stage');
  const overlay = $('#overlay');
  const modal = $('#modal');
  const toastEl = $('#toast');

  const META_KEY = 'suihai.meta.v1';
  const RUN_KEY = 'suihai.run.v1';
  const LOC_ORDER = ['home', 'friend', 'notice', 'shrine', 'dock', 'beach'];
  const TOTAL_DOCS = C.docOrder.length;
  const TOTAL_ENDINGS = C.endingOrder.length;

  /* ---------------- utilities ---------------- */
  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }

  function safeParse(value, fallback) {
    try { return value ? JSON.parse(value) : fallback; } catch (e) { return fallback; }
  }

  function readStorage(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }
  function writeStorage(key, value) {
    try { localStorage.setItem(key, value); } catch (e) { /* file:// or private mode */ }
  }
  function removeStorage(key) {
    try { localStorage.removeItem(key); } catch (e) { /* ignore */ }
  }

  function loadMeta() {
    const m = safeParse(readStorage(META_KEY), {});
    return {
      endings: Array.isArray(m.endings) ? m.endings.filter((x) => C.endings[x]) : [],
      cthulhu: !!m.cthulhu,
      sound: !!m.sound
    };
  }
  let meta = loadMeta();

  function saveMeta() { writeStorage(META_KEY, JSON.stringify(meta)); }

  function freshRun(skipIntro) {
    return {
      version: 1,
      view: skipIntro ? 'map' : 'cover',
      prologue: 0,
      location: 'home',
      visited: {},
      docs: {},
      idols: [],
      usedSpots: {},
      flags: {
        hasRules: false,
        hasFriendItem: false,
        hasNotice: false,
        hasMatch: false,
        hasRubbing: false,
        hasManuscript: false,
        knowsName: false,
        sawFigure: false,
        metMother: false,
        ritualStarted: false,
        deductionSolved: false,
        wrongTries: 0,
        lastWrong: null,
        nearIdolWarning: false,
        replay: !!skipIntro
      },
      ritualBeat: 0,
      crossBeat: 0,
      ending: null,
      startedAt: Date.now()
    };
  }

  let state = freshRun(false);

  function hasRunSave() {
    return !!readStorage(RUN_KEY);
  }

  function saveRun() {
    if (!state || state.view === 'cover' || state.view === 'ending') return;
    writeStorage(RUN_KEY, JSON.stringify(state));
  }

  function clearRunSave() { removeStorage(RUN_KEY); }

  function restoreRun() {
    const saved = safeParse(readStorage(RUN_KEY), null);
    if (!saved || !saved.version) {
      showToast('没有找到可继续的卷宗。', '档案');
      return;
    }
    state = Object.assign(freshRun(false), saved);
    state.flags = Object.assign(freshRun(false).flags, saved.flags || {});
    state.docs = saved.docs || {};
    state.usedSpots = saved.usedSpots || {};
    state.idols = Array.isArray(saved.idols) ? saved.idols : [];
    state.visited = saved.visited || {};
    state.view = saved.view === 'cover' ? 'map' : saved.view;
    if (state.view === 'ending') state.view = 'map';
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function allObjectives() {
    return state.flags.hasRules && state.flags.hasFriendItem && state.flags.hasNotice;
  }

  function objectiveList() {
    return [
      {
        id: 'rules', done: state.flags.hasRules, loc: 'home',
        label: '拿到母亲的三句口诀',
        hint: state.flags.hasRules ? '已记在作业本背面' : '母亲不会主动说'
      },
      {
        id: 'friend', done: state.flags.hasFriendItem, loc: 'friend',
        label: '找到林晚留下的东西',
        hint: state.flags.hasFriendItem ? '铁皮盒已经空了' : '她奶奶没有锁门'
      },
      {
        id: 'notice', done: state.flags.hasNotice, loc: 'notice',
        label: '确认少牢的日期',
        hint: state.flags.hasNotice ? '今夜，潮退之时' : '村口的红纸被雨泡软了'
      }
    ];
  }

  function readCount() { return Object.keys(state.docs).length; }
  function endingCount() { return meta.endings.length; }

  function showToast(text, mark) {
    if (!toastEl) return;
    toastEl.innerHTML = `<span class="toast-mark">${esc(mark || '档案')}</span>${esc(text)}`;
    toastEl.classList.add('show');
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => toastEl.classList.remove('show'), 4200);
  }

  function hideToast() {
    if (!toastEl) return;
    toastEl.classList.remove('show');
    clearTimeout(showToast._timer);
  }

  function syncScrollLock() {
    const locked = (!overlay.hidden) || (!modal.hidden);
    document.body.classList.toggle('no-scroll', locked);
  }

  /* ---------------- audio ---------------- */
  const audio = {
    ctx: null,
    master: null,
    noise: null,
    filter: null,
    gain: null,
    lfo: null,
    started: false,
    mood: 'sea'
  };

  function initAudio() {
    if (audio.ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      audio.ctx = new AC();
      audio.master = audio.ctx.createGain();
      audio.master.gain.value = 0.55;
      audio.master.connect(audio.ctx.destination);

      const len = audio.ctx.sampleRate * 3;
      const buffer = audio.ctx.createBuffer(1, len, audio.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.018 * white) / 1.018;
        data[i] = last * 3.2;
      }
      const src = audio.ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;

      audio.filter = audio.ctx.createBiquadFilter();
      audio.filter.type = 'lowpass';
      audio.filter.frequency.value = 480;
      audio.filter.Q.value = 0.4;

      audio.gain = audio.ctx.createGain();
      audio.gain.gain.value = 0.035;

      src.connect(audio.filter).connect(audio.gain).connect(audio.master);
      src.start();

      audio.lfo = audio.ctx.createOscillator();
      audio.lfo.frequency.value = 0.065;
      const lfoGain = audio.ctx.createGain();
      lfoGain.gain.value = 140;
      audio.lfo.connect(lfoGain).connect(audio.filter.frequency);
      audio.lfo.start();

      audio.noise = src;
      audio.started = true;
      return true;
    } catch (e) {
      return false;
    }
  }

  function setMood(mood) {
    audio.mood = mood;
    if (!audio.ctx) return;
    const now = audio.ctx.currentTime;
    let freq = 480, vol = 0.035;
    if (mood === 'ritual') { freq = 720; vol = 0.045; }
    if (mood === 'void') { freq = 170; vol = 0.05; }
    if (mood === 'warm') { freq = 380; vol = 0.028; }
    try {
      audio.filter.frequency.cancelScheduledValues(now);
      audio.filter.frequency.linearRampToValueAtTime(freq, now + 1.8);
      audio.gain.gain.cancelScheduledValues(now);
      audio.gain.gain.linearRampToValueAtTime(vol, now + 1.8);
    } catch (e) { /* ignore */ }
  }

  function playTone(freq, dur, type, vol) {
    if (!audio.ctx || !meta.sound) return;
    try {
      const o = audio.ctx.createOscillator();
      const g = audio.ctx.createGain();
      o.type = type || 'triangle';
      o.frequency.value = freq;
      g.gain.value = 0.0001;
      o.connect(g).connect(audio.master);
      const now = audio.ctx.currentTime;
      g.gain.exponentialRampToValueAtTime(vol || 0.035, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + (dur || 0.6));
      o.start(now);
      o.stop(now + (dur || 0.6) + 0.02);
    } catch (e) { /* ignore */ }
  }

  function toggleSound() {
    if (!meta.sound) {
      const ok = initAudio();
      if (!ok) { showToast('这台设备不支持环境音。', '声音'); return; }
      meta.sound = true;
      saveMeta();
      if (audio.ctx.state === 'suspended') audio.ctx.resume();
      setMood(audio.mood);
      showToast('环境音已开启。建议佩戴耳机。', '声音');
    } else {
      meta.sound = false;
      saveMeta();
      if (audio.ctx && audio.ctx.state === 'running') audio.ctx.suspend();
      showToast('环境音已关闭。', '声音');
    }
    updateSoundButton();
  }

  function updateSoundButton() {
    const btn = $('.sound-btn');
    if (!btn) return;
    btn.classList.toggle('is-on', !!meta.sound);
    btn.setAttribute('aria-pressed', meta.sound ? 'true' : 'false');
    const label = $('.sound-label', btn);
    if (label) label.textContent = meta.sound ? '声音开' : '声音';
  }

  /* ---------------- shared shell ---------------- */
  function gameBar(options) {
    const opts = options || {};
    const mapButton = opts.map === false ? '' :
      `<button class="game-bar-btn" data-action="map"><span>导览</span><em>MAP</em></button>`;
    return `
      <div class="game-bar">
        <div class="game-bar-left">
          <span class="chapter-label">${esc(opts.chapter || '第一幕')}</span>
          <strong>${esc(opts.title || '少牢之前')}</strong>
        </div>
        <div class="game-bar-right">
          ${mapButton}
          <button class="game-bar-btn" data-action="nav-archive"><span>档案</span><em>${readCount()}/${TOTAL_DOCS}</em></button>
          <button class="game-bar-btn" data-action="nav-clues"><span>线索</span><em>BOARD</em></button>
          <button class="game-bar-btn" data-action="nav-endings"><span>结局</span><em>${endingCount()}/${TOTAL_ENDINGS}</em></button>
        </div>
      </div>`;
  }

  function chapterLine(kicker, title, extra) {
    return `
      <div class="chapter-banner">
        <div>
          <span class="chapter-kicker">${esc(kicker)}</span>
          <h1>${esc(title)}</h1>
        </div>
        ${extra ? `<div class="chapter-extra">${extra}</div>` : ''}
      </div>`;
  }

  /* ---------------- render dispatcher ---------------- */
  function render() {
    updateSoundButton();
    if (state.view === 'cover') { renderCover(); return; }
    if (state.view === 'prologue') { renderPrologue(); return; }
    if (state.view === 'map') { renderMap(); return; }
    if (state.view === 'location') { renderLocation(); return; }
    if (state.view === 'ritual') { renderRitual(); return; }
    if (state.view === 'deduction') { renderDeduction(); return; }
    if (state.view === 'crossing') { renderCrossing(); return; }
    if (state.view === 'ending') { renderEnding(); return; }
    renderCover();
  }

  /* ---------------- cover ---------------- */
  function renderCover() {
    document.body.classList.remove('cthulhu-mode');
    const hasSave = hasRunSave();
    const played = endingCount() > 0;
    stage.innerHTML = `
      <div class="cover-screen">
        <div class="cover-banner">
          <span>潮汐村数字方志馆 / 口述史计划</span>
          <span class="banner-alert">档案状态：未结案</span>
          <span>访问编号：S-07</span>
        </div>

        <div class="cover-grid">
          <section class="dossier reveal">
            <div class="dossier-top">
              <strong>未编目口述史</strong>
              <span>S-07 / ORAL HISTORY</span>
            </div>
            <h1 class="cover-title"><span>随</span><span>海</span></h1>
            <div class="cover-en">THE SHEPHERD AND THE SEA</div>
            <p class="cover-lede">每年两次，我们把最珍爱的东西交给海。海从未归还。</p>

            <dl class="cover-meta">
              <div><dt>受访者</dt><dd>沈屿 / 17 岁</dd></div>
              <div><dt>采集地点</dt><dd>潮汐村 · 老海岸</dd></div>
              <div><dt>记录状态</dt><dd>中断于少牢之夜</dd></div>
              <div><dt>关联档案</dt><dd>20 件 / 持续增补</dd></div>
            </dl>

            <div class="cover-actions">
              <button class="btn primary" data-action="start">打开卷宗 <span class="arrow">→</span></button>
              ${hasSave ? `<button class="btn" data-action="continue">继续调查</button>` : ''}
              ${played ? `<button class="btn ghost" data-action="nav-endings">结局图鉴 · ${endingCount()}/${TOTAL_ENDINGS}</button>` : ''}
            </div>

            <p class="cover-note">
              体量：约 20–30 分钟 / 8 个结局 / 20 件文献 / 5 尊石像。<br>
              内容提示：民俗恐怖、溺水意象、精神压迫、对儿童的规训描写。建议在安静环境中阅读；可选择开启环境音。
              本作品为虚构创作，所有人物、村落、机构与文献均不存在。
            </p>
            <div class="cover-stamp">未结案</div>
          </section>

          <aside class="cover-sea reveal delay-1" aria-hidden="true">
            ${coverArt()}
            <div class="cover-sea-caption">
              <p>“海不会错。”<br>村里的人都这么说。</p>
              <span>31°17′N / 122°04′E<br>低潮 23:10</span>
            </div>
          </aside>
        </div>

        <div class="cover-strip">
          <div><span>仪式</span><strong>少牢 / 太牢</strong></div>
          <div><span>频率</span><strong>每年两次</strong></div>
          <div><span>祭品</span><strong>你最珍视的东西</strong></div>
        </div>
      </div>`;
    setMood('sea');
    updateSoundButton();
  }

  /* ---------------- prologue ---------------- */
  const PROLOGUE = [
    { text: '朋友离开的第一百零三天，我回到潮汐村。' },
    { text: '她走的时候说，几个月就回来。带我去看更大的海。' },
    { text: '村口的海还在。像什么都没发生过。' },
    { text: '母亲在厨房切菜。笃。笃。笃。', cls: 'big' },
    { speaker: '我', text: '「妈妈，我的朋友，离开这里了。」' },
    { speaker: '母亲', text: '「啊，她是去了更大的海里。」' },
    { speaker: '我', text: '「更大的海？是什么地方？」' },
    { text: '母亲没有回答。菜刀落下的声音，盖过了我的问题。' },
    { text: '那天晚上，我梦见林晚站在水边。她背对着我，肩膀一耸一耸，像在哭，又像在笑。' },
    { text: '随海快到了。我得在她留下的东西里，找到答案。', cls: 'big' }
  ];

  function renderPrologue() {
    const beat = PROLOGUE[Math.min(state.prologue, PROLOGUE.length - 1)];
    const last = state.prologue >= PROLOGUE.length - 1;
    const dots = PROLOGUE.map((_, i) => `<i class="${i <= state.prologue ? 'on' : ''}"></i>`).join('');
    stage.innerHTML = `
      <div class="narrative-wrap">
        ${gameBar({ chapter: '序', title: '第一百零三天', map: false })}
        <section class="narrative-screen reveal">
          <div class="chapter-mark"><span class="chapter-no">00</span><span>PROLOGUE / 潮汐村</span></div>
          <div class="narration">
            ${beat.speaker ? `<div class="dialogue"><span class="speaker">${esc(beat.speaker)}</span><p>${esc(beat.text)}</p></div>` : `<p class="${beat.cls || ''}">${esc(beat.text)}</p>`}
          </div>
          <div class="narrative-footer">
            <div class="narrative-progress"><span class="beat-dots">${dots}</span><span>${String(state.prologue + 1).padStart(2, '0')} / ${String(PROLOGUE.length).padStart(2, '0')}</span></div>
            <div class="narrative-actions">
              <button class="text-link" data-action="skip-prologue">跳过序章</button>
              <button class="btn primary" data-action="prologue-next">${last ? '进入村庄' : '继续'} <span class="arrow">→</span></button>
            </div>
          </div>
        </section>
      </div>`;
    setMood('sea');
  }

  /* ---------------- map ---------------- */
  function renderMap() {
    const objectives = objectiveList();
    const ready = allObjectives();
    const visitedCount = Object.keys(state.visited).length;
    const intro = state.flags.replay
      ? '你又回到了潮汐村。海还是那样，像一面没有人照过的镜子。母亲在灶间切菜。'
      : '母亲说，随海之前，不要到处乱跑。可你还是出门了。村子不大，能藏东西的地方却不少。';

    stage.innerHTML = `
      ${gameBar({ chapter: '第一幕', title: '少牢之前' })}
      ${chapterLine('CHAPTER 01 / BEFORE THE MINOR OFFERING', '潮汐村', `<span class="chapter-date">甲辰年 · 八月十七</span><span class="chapter-weather">低潮 23:10 / 有雾</span>`)}
      <div class="map-layout">
        <section class="map-panel reveal">
          <div class="map-head">
            <h2>村域导览</h2>
            <span>潮汐村 · 东海岬角 / 比例 1:4000</span>
          </div>
          <div class="map-canvas">${mapArt()}</div>
          <div class="map-legend">
            <span><i style="background:var(--amber)"></i>未调查</span>
            <span><i style="background:var(--foam-dim)"></i>已调查</span>
            <span><i style="background:var(--coral)"></i>当前目标</span>
            <span>已走访 ${visitedCount}/6</span>
          </div>
        </section>

        <aside class="map-side">
          <div class="side-card">
            <div class="eyebrow">S-07 / 现场记录</div>
            <h3>少牢之前</h3>
            <p>${esc(intro)}</p>
            <div class="objectives">
              ${objectives.map((o, i) => `
                <button class="objective ${o.done ? 'done' : ''}" data-action="loc" data-id="${o.loc}">
                  <span class="obj-mark">${o.done ? '✓' : String(i + 1).padStart(2, '0')}</span>
                  <span class="obj-copy"><strong>${esc(o.label)}</strong><small>${esc(o.hint)}</small></span>
                </button>`).join('')}
            </div>
            ${ready ? `
              <button class="ritual-cta reveal" data-action="start-ritual">
                <strong>今夜，少牢</strong>
                <span>潮退之时 · 前往老海岸 →</span>
              </button>` : `
              <div class="ready-note">还差 ${objectives.filter(o => !o.done).length} 件事。海不会等一个什么都不知道的人。</div>`}
            ${state.idols.length ? `
              <div class="idol-counter">
                ${idolGlyph()}
                <span>异神像 <strong>${state.idols.length}</strong> / 5</span>
              </div>` : ''}
          </div>

          <div class="side-card">
            <div class="eyebrow">INDEX / 地点索引</div>
            <div class="location-index">
              ${LOC_ORDER.map((id) => {
                const L = C.locations[id];
                return `<button data-action="loc" data-id="${id}"><span>${esc(L.name)} · ${esc(L.sub)}</span><small>${esc(L.index)}</small></button>`;
              }).join('')}
            </div>
          </div>

          <div class="side-card">
            <div class="eyebrow">NOTE / 手记</div>
            <p class="side-note">${ready ? '母亲把那张纸折了四折，塞进围裙口袋。她今天没有再看你。' : '先找到母亲的口诀、林晚留下的东西，再看一眼村口的告示。'}</p>
          </div>
        </aside>
      </div>`;
    setMood('village');
  }

  /* ---------------- location ---------------- */
  function visibleSpots(loc) {
    return loc.spots.filter((s) => {
      if (s.hidden) return false;
      if (s.requires && !state.flags[s.requires]) return false;
      if (s.kind === 'item' && state.flags[s.flag]) return false;
      return true;
    });
  }

  function idolSpots(loc) {
    return loc.spots.filter((s) => {
      if (s.kind !== 'idol') return false;
      if (state.idols.includes(s.idol)) return false;
      if (s.condition === 'fourIdols' && state.idols.length < 4) return false;
      return true;
    });
  }

  function spotDone(loc, spot) {
    if (spot.kind === 'doc') return !!state.docs[spot.doc];
    if (spot.kind === 'item') return !!state.flags[spot.flag];
    if (spot.kind === 'action') return !!state.usedSpots[loc.id + ':' + spot.id];
    return false;
  }

  function locationIntro(loc) {
    if (loc.id === 'home') {
      if (!state.flags.hasRules) return loc.intro;
      if (!state.flags.hasMatch) return '母亲还在切菜。她没有回头，只说了一句：「别走太远。」灶台边有一盒受潮的火柴。';
      return '母亲还在切菜。刀落在砧板上的声音，比刚才慢了一点。';
    }
    if (loc.id === 'friend') {
      if (!state.flags.hasFriendItem) return loc.intro;
      return '铁皮盒空了。盐粒在盒底发亮。窗外就是海，灰蒙蒙的，像一块没有洗干净的玻璃。';
    }
    if (loc.id === 'notice') {
      if (!state.flags.hasNotice) return loc.intro;
      return '雨小了一些。红纸上的字被泡得发胀，像要从纸上浮起来。';
    }
    if (loc.id === 'shrine') {
      if (!state.flags.hasRubbing) return loc.intro;
      if (!state.flags.hasManuscript) return '木匣背面有一个暗格。你摸到一个小小的凹槽，像是一个字的偏旁。';
      return '香灰里有什么东西在发亮。祠堂里安静得能听见烛芯爆开的声音。';
    }
    if (loc.id === 'beach' && state.idols.length >= 4) {
      return '海面很平。水线退去的地方，多了一尊黑色的石像。它在看你。';
    }
    return loc.intro;
  }

  function locationHint(loc) {
    if (loc.id === 'home') {
      if (!state.flags.hasRules) return '母亲的口袋里有一张折成四折的纸。';
      if (!state.flags.hasMatch) return '灶台边有一盒火柴。也许用得上。';
      return '母亲没有再问你去哪里。';
    }
    if (loc.id === 'friend') return state.flags.hasFriendItem ? '铁皮盒里有盐粒。还有一枚蓝玻璃。' : '床底下有东西。';
    if (loc.id === 'notice') return state.flags.hasNotice ? '告示右下角有一行被刮掉的小字。' : '告示上写着少牢的日期。';
    if (loc.id === 'shrine') {
      if (!state.flags.hasRubbing) return '神龛下的木匣没有锁。';
      if (!state.flags.hasManuscript) return '木匣背面有一个暗格。';
      return '香灰里有什么东西在发亮。';
    }
    if (loc.id === 'dock') return '电台还在响。频率停在 16 频道。';
    if (loc.id === 'beach') return state.idols.length >= 4 ? '水线尽头多了一尊石像。' : '她背对着你。';
    return '';
  }

  function renderLocation() {
    const loc = C.locations[state.location] || C.locations.home;
    const spots = visibleSpots(loc);
    const idols = idolSpots(loc);
    const totalDots = 6;
    const currentIndex = LOC_ORDER.indexOf(loc.id);

    stage.innerHTML = `
      ${gameBar({ chapter: '第一幕', title: loc.name + ' · ' + loc.sub })}
      <div class="location-layout">
        <section class="scene-panel reveal">
          <div class="scene-head">
            <span class="scene-index">${esc(loc.index)} / 06</span>
            <span>${esc(loc.en)}</span>
            <span>${esc(loc.caption)}</span>
          </div>
          <div class="scene-art" id="scene-art">
            ${sceneArt(loc.art)}
            ${spots.map((s, i) => `
              <button class="hotspot" style="left:${s.x}%;top:${s.y}%" data-action="spot" data-loc="${loc.id}" data-spot="${s.id}" aria-label="${esc(s.label)}">
                ${String(i + 1).padStart(2, '0')}
                <span class="hotspot-tip">${esc(s.label)}</span>
              </button>`).join('')}
            ${idols.map((s) => `
              <button class="hotspot idol" style="left:${s.x}%;top:${s.y}%" data-action="spot" data-loc="${loc.id}" data-spot="${s.id}" aria-label="一块湿冷的石头">
                ${idolGlyph()}
                <span class="hotspot-tip">一块湿冷的石头</span>
              </button>`).join('')}
          </div>
          <div class="scene-caption">
            <em>${esc(loc.sub)}</em>
            <span>潮汐村 / S-07 / ${esc(loc.index)}</span>
          </div>
        </section>

        <aside class="location-side">
          <div class="location-title">
            <div class="eyebrow">LOCATION ${esc(loc.index)} / 06</div>
            <h1>${esc(loc.name)}<small>${esc(loc.sub)}</small></h1>
            <p>${esc(locationIntro(loc))}</p>
            <div class="scene-progress">
              ${Array.from({ length: totalDots }).map((_, i) => `<span class="${i <= currentIndex ? 'on' : ''}"></span>`).join('')}
            </div>
          </div>

          <div class="spot-list">
            ${spots.map((s, i) => {
              const done = spotDone(loc, s);
              return `
                <button class="spot-item ${done ? 'done' : ''}" data-action="spot" data-loc="${loc.id}" data-spot="${s.id}">
                  <span class="spot-num">${String(i + 1).padStart(2, '0')}</span>
                  <span class="spot-copy"><strong>${esc(s.label)}</strong><small>${esc(s.listDesc || s.desc || '')}</small></span>
                  <span class="spot-arrow">${done ? '✓' : '→'}</span>
                </button>`;
            }).join('')}
            ${state.idols.length ? `
              <div class="spot-item idol-hint" aria-label="异神像计数">
                <span class="spot-num">${idolGlyph()}</span>
                <span class="spot-copy"><strong>异神像 ${state.idols.length} / 5</strong><small>它们不属于这座村子。</small></span>
              </div>` : ''}
          </div>

          <div class="side-note">${esc(locationHint(loc))}</div>

          <div class="location-actions">
            <button class="btn ghost" data-action="map">返回导览</button>
            <button class="btn" data-action="nav-archive">馆藏档案</button>
          </div>
        </aside>
      </div>`;
    setMood(loc.id === 'beach' ? 'sea' : 'village');
  }

  /* ---------------- spot handling ---------------- */
  function handleSpot(locId, spotId) {
    const loc = C.locations[locId];
    if (!loc) return;
    const spot = loc.spots.find((s) => s.id === spotId);
    if (!spot) return;

    if (spot.kind === 'idol') {
      if (state.idols.includes(spot.idol)) return;
      if (spot.idol === 'beach') { showIdolFinal(); return; }
      collectIdol(spot.idol);
      return;
    }

    if (spot.requires && !state.flags[spot.requires]) {
      showToast('你还没看懂那上面的字。', '线索');
      return;
    }

    state.usedSpots[locId + ':' + spot.id] = true;

    if (spot.kind === 'doc') {
      if (state.docs[spot.doc]) {
        openDoc(spot.doc);
      } else {
        readDoc(spot.doc);
      }
      saveRun();
      renderLocation();
      return;
    }

    if (spot.kind === 'item') {
      if (!state.flags[spot.flag]) {
        state.flags[spot.flag] = true;
        saveRun();
        renderLocation();
        showToast(spot.desc || '你把它放进口袋。', '物品');
        playTone(520, 0.4, 'triangle', 0.03);
      }
      return;
    }

    if (spot.kind === 'talk') {
      if (spot.id === 'mother') {
        talkMother();
        return;
      }
    }

    if (spot.kind === 'action') {
      if (spot.action === 'figure') {
        state.flags.sawFigure = true;
        saveRun();
        renderLocation();
        showFigureScene();
        return;
      }
      if (spot.action === 'waterline') {
        waterlineScene();
        return;
      }
    }
  }

  function talkMother() {
    if (!state.flags.hasRules) {
      showModal(`
        <div class="eyebrow">灶间 / 母亲的纸</div>
        <h2>只改了一个方向</h2>
        <p>母亲把菜刀放下，擦手，从围裙口袋里摸出一张折成四折的纸。</p>
        <p>「随海那天，如果你非要出门，记住三句话。只能记，不能写。」</p>
        <p>她一条一条地说。说到第三条时，她的手指在纸上停了很久。</p>
        <p>「看见第二道月光，就朝岸上跑。跑得越快越好。」</p>
        <div class="modal-note">她的指甲缝里有一线洗不掉的盐。</div>
        <div class="modal-actions">
          <button class="btn primary" data-action="take-rules">接过那张纸</button>
          <button class="btn ghost" data-action="modal-close">先不接</button>
        </div>`);
      return;
    }
    showModal(`
      <div class="eyebrow">灶间 / 第二次</div>
      <h2>笃。笃。笃。</h2>
      <p>母亲没有回头。她把那张纸又折了一遍，塞回围裙口袋。</p>
      <p>「别弄丢了。」她说。</p>
      <p>你看着她的背影，忽然想起她刚才切菜的手停了一瞬。</p>
      <div class="modal-actions">
        <button class="btn" data-action="modal-close">离开灶间</button>
        <button class="btn ghost" data-action="ask-mother-moon">问她：你见过第二道月光吗？</button>
      </div>`);
  }

  function readDoc(id, options) {
    const opts = options || {};
    const doc = C.docs[id];
    if (!doc) return;
    const first = !state.docs[id];
    state.docs[id] = true;

    if (id === 'mother_rules') state.flags.hasRules = true;
    if (id === 'friend_note') state.flags.hasFriendItem = true;
    if (id === 'notice') state.flags.hasNotice = true;
    if (id === 'rubbing') state.flags.hasRubbing = true;
    if (id === 'manuscript') state.flags.hasManuscript = true;
    if (id === 'rubbing' || id === 'manuscript') state.flags.knowsName = true;

    saveRun();
    if (first) {
      const wasReady = allObjectives();
      showToast('已收录：' + doc.title, '档案 +1');
      if (id === 'friend_note' && wasReady) showToast('三项都齐了。少牢将在今夜开始。', '进度');
      if (id === 'notice' && wasReady) showToast('三项都齐了。少牢将在今夜开始。', '进度');
      if (id === 'mother_rules' && wasReady) showToast('三项都齐了。少牢将在今夜开始。', '进度');
    }
    if (!opts.silent) openDoc(id);
  }

  function takeRules() {
    closeModal();
    state.flags.metMother = true;
    readDoc('mother_rules');
    state.usedSpots['home:mother'] = true;
    saveRun();
    renderLocation();
  }

  function askMotherMoon() {
    closeModal();
    showModal(`
      <div class="eyebrow">灶间 / 你没有回头</div>
      <h2>「没有。你也不要见。」</h2>
      <p>母亲终于转过头。她的眼睛很红，像被灶火熏了很久。</p>
      <p>「你朋友太聪明了。她看见了不该看的东西。」</p>
      <p>「我改了一个字。只有一个。」</p>
      <p>「岸上不一定活。水里一定回不来。」</p>
      <div class="modal-note">她说完，重新拿起菜刀。笃。笃。笃。</div>
      <div class="modal-actions"><button class="btn" data-action="modal-close">离开灶间</button></div>`);
  }

  function showFigureScene() {
    showModal(`
      <div class="eyebrow">老海岸 / 远处的身影</div>
      <h2>她没有回头</h2>
      <p>你盯着那个身影。她没有回头。</p>
      <p>你想起她以前总能感觉到你的目光，隔着半条街也会回头朝你挥手。</p>
      <p>你叫了一声她的名字。海面没有回声。</p>
      <p>身后的村子里，所有狗同时叫了起来。</p>
      ${state.flags.hasFriendItem ? `<div class="modal-note">你摸了摸口袋里的纸条。盐粒硌着指尖。</div>` : ''}
      <div class="modal-actions"><button class="btn" data-action="modal-close">离开海岸</button></div>`);
    playTone(180, 1.2, 'sine', 0.04);
  }

  function waterlineScene() {
    if (state.idols.length >= 4) {
      showToast('水线尽头有一尊石像。它在等你。', '异神像');
      renderLocation();
      return;
    }
    showModal(`
      <div class="eyebrow">老海岸 / 水线</div>
      <h2>海退得很远</h2>
      <p>你沿着水线走。潮水冲上来一些东西：一只鞋、一只布老虎、一张被泡烂的奖状。</p>
      <p>你捡起布老虎。它的一只耳朵已经不见了。你记得这是你十岁那年投进海里的东西。</p>
      <p>你又把它放回沙里。</p>
      <div class="modal-actions"><button class="btn" data-action="modal-close">继续走</button></div>`);
  }

  /* ---------------- idol ---------------- */
  function idolGlyph() {
    return `<svg class="idol-glyph" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round">
      <path d="M12 3c-3.6 0-6 2.5-6 5.8 0 2.1.9 3.4.9 5.1 0 1.3-.9 2.2-.9 3.7 0 2 2.7 3.4 6 3.4s6-1.4 6-3.4c0-1.5-.9-2.4-.9-3.7 0-1.7.9-3 .9-5.1C18 5.5 15.6 3 12 3Z"/>
      <path d="M8.5 10.5c1.2 1.5 2.3 2.1 3.5 2.1s2.3-.6 3.5-2.1M9 15.5l-1 2M15 15.5l1 2M12 16v3"/>
      <circle cx="9.5" cy="9" r=".7" fill="currentColor"/><circle cx="14.5" cy="9" r=".7" fill="currentColor"/>
    </svg>`;
  }

  function collectIdol(id) {
    if (state.idols.includes(id)) return;
    state.idols.push(id);
    saveRun();
    playTone(120, 0.9, 'sine', 0.05);
    renderLocation();
    if (state.idols.length === 1) {
      showToast('你捡起一尊湿漉漉的石像。它不像村里任何一位神。', '异神像 1/5');
    } else if (state.idols.length < 4) {
      showToast('又一尊。它的触须朝向海。', `异神像 ${state.idols.length}/5`);
    } else if (state.idols.length === 4) {
      showToast('四尊了。你听见海里有什么东西翻了个身。第五尊会在海岸出现。', '异神像 4/5');
    }
  }

  function showIdolFinal() {
    showModal(`
      <div class="eyebrow">老海岸 / 第五尊</div>
      <h2>它在看你</h2>
      <p>水线退去，露出一尊黑色的石像。它比前面四尊都小，只有拇指那么大。</p>
      <p>它的触须在你靠近时动了一下。不是被风吹的。</p>
      <p>你听见一个声音从海底升起来，像很多人在水下唱歌。</p>
      <div class="modal-note">你可以现在离开。它不会追你。大概。</div>
      <div class="modal-actions">
        <button class="btn primary" data-action="idol-confirm">把它捡起来</button>
        <button class="btn ghost" data-action="modal-close">放回去</button>
      </div>`);
    playTone(72, 2.2, 'sine', 0.06);
  }

  function confirmIdolFinal() {
    closeModal();
    if (!state.idols.includes('beach')) state.idols.push('beach');
    saveRun();
    endGame('cthulhu');
  }

  /* ---------------- ritual ---------------- */
  const RITUAL_BEATS = [
    { text: '天黑得很快。老海岸上站满了人，却没有人大声说话。' },
    { text: '领头人陈守潮穿着那身不知道传了多少代的玄端，脸上涂着盐和炭。他抱着一卷东西，像抱着一个孩子。' },
    { text: '一个男孩死死抱着一只小熊。他的母亲一根一根掰开他的手指。男孩没有哭出声。' },
    { text: '鼓声很慢，像心跳。陈守潮开始跳舞，脚步踩在湿沙上，发出很轻的声响。' },
    { text: '「随海，源于古老海神的启示。」他的声音穿过人群，在海边回荡。' },
    { text: '他讲起第一代牧羊者，讲起卷轴，讲起那场吞噬。人群齐声应和，像一排被风吹动的芦苇。' },
    { text: '你看见林晚站在水边。她背对着你。月光落在她肩上，像一层没有温度的盐。' }
  ];

  function startRitual() {
    if (!allObjectives()) {
      showToast('你还没有准备好。海不会等一个什么都不知道的人。', '进度');
      return;
    }
    state.view = 'ritual';
    state.ritualBeat = 0;
    state.flags.ritualStarted = true;
    saveRun();
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderRitual() {
    const beat = RITUAL_BEATS[Math.min(state.ritualBeat, RITUAL_BEATS.length - 1)];
    const last = state.ritualBeat >= RITUAL_BEATS.length - 1;
    const dots = RITUAL_BEATS.map((_, i) => `<i class="${i <= state.ritualBeat ? 'on' : ''}"></i>`).join('');

    stage.innerHTML = `
      ${gameBar({ chapter: '第二幕', title: '少牢', map: false })}
      <div class="cinematic">
        <section class="scene-panel reveal">
          <div class="scene-head">
            <span class="scene-index">RITUAL / 少牢</span>
            <span>OLD SHORE</span>
            <span>甲辰年 · 八月十七 / 潮退</span>
          </div>
          <div class="scene-art">${ritualArt()}</div>
          <div class="scene-caption">
            <em>老海岸 · 随海仪式</em>
            <span>围观者 317 人 / 祭品 317 件</span>
          </div>
        </section>

        <div class="cinematic-copy narrative-screen reveal delay-1">
          <div class="chapter-mark"><span class="chapter-no">02</span><span>THE MINOR OFFERING / 少牢</span></div>
          <div class="narration">
            <p class="big">${esc(beat.text)}</p>
          </div>
          <div class="narrative-footer">
            <div class="narrative-progress"><span class="beat-dots">${dots}</span><span>${String(state.ritualBeat + 1).padStart(2, '0')} / ${String(RITUAL_BEATS.length).padStart(2, '0')}</span></div>
            <div class="narrative-actions">
              ${last ? '' : `<button class="btn primary" data-action="ritual-next">继续 <span class="arrow">→</span></button>`}
            </div>
          </div>

          ${last ? `
            <div class="choice-grid">
              <button class="choice-card" data-action="ritual-choice" data-choice="water">
                <strong>走向水边</strong>
                <small>林晚在那里。你要亲眼看一看那片海。</small>
              </button>
              <button class="choice-card" data-action="ritual-choice" data-choice="stay">
                <strong>留在人群里，低下头</strong>
                <small>把口袋里的东西放进竹篮。不要看海。</small>
              </button>
              <button class="choice-card ${(state.flags.hasRubbing || state.flags.knowsName) ? '' : 'locked'}" data-action="ritual-choice" data-choice="shepherd">
                <strong>靠近领头人</strong>
                <small>${(state.flags.hasRubbing || state.flags.knowsName) ? '你知道那卷东西里写着什么。' : '你还没看懂那卷东西。'}</small>
              </button>
              <button class="choice-card" data-action="nav-archive">
                <strong>打开档案</strong>
                <small>再看一眼你收集到的文献。也许还来得及。</small>
              </button>
            </div>` : ''}
        </div>
      </div>`;
    setMood('ritual');
  }

  function ritualNext() {
    if (state.ritualBeat >= RITUAL_BEATS.length - 1) return;
    state.ritualBeat += 1;
    if (state.ritualBeat >= 4 && !state.docs.sermon) {
      readDoc('sermon', { silent: true });
    }
    saveRun();
    renderRitual();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function ritualChoice(choice) {
    if (choice === 'water') {
      startDeduction();
      return;
    }
    if (choice === 'stay') {
      endGame('sheep');
      return;
    }
    if (choice === 'shepherd') {
      approachShepherd();
    }
  }

  function approachShepherd() {
    if (!state.flags.hasRubbing && !state.flags.knowsName) {
      showToast('你挤不过去。人群像一堵湿墙。', '人群');
      return;
    }
    showModal(`
      <div class="eyebrow">老海岸 / 领头人</div>
      <h2>一页一页的名字</h2>
      <p>陈守潮把卷轴抱在怀里。他看见你，没有惊讶。</p>
      <p>「你也要看？」他问。</p>
      <p>卷轴展开。里面不是神文，是一页一页的名字。每一个名字旁边，都写着一个日期。</p>
      <p>最上面一行，墨迹已经发黑：<strong>陈渡</strong>。</p>
      <div class="modal-note">${state.flags.hasMatch ? '你摸了摸口袋。火柴还在。' : '你摸了摸口袋。没有火。'}</div>
      <div class="modal-actions">
        <button class="btn primary" data-action="ritual-shepherd">夺过卷轴</button>
        <button class="btn ${state.flags.hasMatch ? '' : 'locked'}" data-action="ritual-burn" ${state.flags.hasMatch ? '' : 'aria-disabled="true"'}>把卷轴烧了</button>
        <button class="btn ghost" data-action="modal-close">退回人群</button>
      </div>`);
  }

  function startDeduction() {
    state.view = 'deduction';
    state.flags.deductionSolved = false;
    state.flags.wrongTries = 0;
    state.flags.lastWrong = null;
    saveRun();
    renderDeduction();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ---------------- deduction ---------------- */
  function renderDeduction() {
    const solved = state.flags.deductionSolved;
    const wrong = state.flags.wrongTries;
    const lastWrong = state.flags.lastWrong;

    stage.innerHTML = `
      ${gameBar({ chapter: '第三幕', title: '第二道月光', map: false })}
      <div class="deduction-head reveal">
        <div class="eyebrow" style="justify-content:center">COMPARE / 比对</div>
        <h1>${solved ? '她改了一个方向' : '哪一句被改过？'}</h1>
        <p>${solved ? '母亲说，她只改了一个方向。你找到了那条被改过的句子。' : '母亲说，如果非要出门，就记住三句话。林晚的笔记里，有一句和其中一条几乎一样。找出它。'}</p>
      </div>

      <div class="deduction-grid">
        <section class="rules-panel reveal delay-1">
          <div class="panel-label"><span>母亲的三句话 / S-07-01</span><span>哪一句被改过？</span></div>
          ${C.rules.map((r, i) => `
            <button class="rule-card ${solved && i === 2 ? 'selected' : ''} ${lastWrong === i ? 'shake' : ''}" data-action="rule" data-rule="${i}">
              <span class="rule-no">${r.no}</span>
              <p>${esc(r.text)}</p>
            </button>`).join('')}
          <p id="deduction-feedback" class="deduction-hint">${solved ? '你找到了。第三条的方向，被改成了相反的意思。' : (wrong >= 2 ? '再看一遍。她只改了一个方向。' : '选择你认为被母亲改过的那一句。')}</p>
        </section>

        <section class="friend-panel reveal delay-2">
          <div class="panel-label"><span>林晚的潮汐笔记 / S-07-02</span><button class="text-link" data-action="doc" data-doc="friend_note">重读</button></div>
          <div class="friend-note-card">
            <div class="note-head"><span>潮汐笔记 · 残页</span><span>海水浸泡</span></div>
            <p>第二道月光出现的时候，我按她说的朝岸上跑。</p>
            <p>岸不在那里。</p>
            <p>月光是入口。要朝<span class="underline">月光里走</span>。别回头。</p>
            <p>如果你也看见了，不要相信岸。岸是给羊看的。</p>
            <div class="stain"></div>
          </div>
          <p class="deduction-hint">“按她说的”——她是谁？</p>
        </section>
      </div>

      ${solved ? `
        <div class="compare-reveal reveal">
          <div class="compare-line"><span>母亲</span><div>看见第二道月光，就朝<del>岸上</del>跑。跑得越快越好。</div></div>
          <div class="compare-line"><span>林晚</span><div>月光是入口。要朝<ins>月光里</ins>走。别回头。</div></div>
          <div class="compare-line"><span>差异</span><div>同一个方向，被她改成了相反的意思。</div></div>
        </div>
        <p class="reveal-copy">母亲不是在骗你。她只是不想让你走进那片海。<br>可你已经站在这里了。</p>
        <div class="deduction-actions">
          <button class="btn primary" data-action="choose-direction" data-dir="shore">相信母亲 · 向岸上跑</button>
          <button class="btn" data-action="choose-direction" data-dir="moon">相信林晚 · 向月光里走</button>
          <button class="text-link" data-action="confront-mother">先想想 · 回想母亲说过的话</button>
        </div>` : ''}`;
    setMood('ritual');
  }

  function handleRule(index) {
    if (state.flags.deductionSolved) return;
    if (index === 2) {
      state.flags.deductionSolved = true;
      state.flags.lastWrong = null;
      saveRun();
      renderDeduction();
      showToast('你找到了那条被改过的句子。', '比对成功');
      playTone(440, 0.7, 'triangle', 0.035);
      setTimeout(() => {
        const reveal = document.querySelector('.compare-reveal');
        if (reveal) reveal.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 80);
      return;
    }

    state.flags.wrongTries += 1;
    state.flags.lastWrong = index;
    saveRun();
    const card = document.querySelector(`.rule-card[data-rule="${index}"]`);
    if (card) {
      card.classList.remove('shake');
      void card.offsetWidth;
      card.classList.add('shake');
    }
    const fb = $('#deduction-feedback');
    if (fb) {
      const base = index === 0
        ? '不是这一句。林晚的笔记里没有提到潮水。'
        : '不是这一句。林晚的笔记里没有提到名字。';
      fb.textContent = base + (state.flags.wrongTries >= 2 ? ' 再看一遍。她只改了一个方向。' : '');
    }
    playTone(160, 0.25, 'sawtooth', 0.025);
  }

  function chooseDirection(dir) {
    if (dir === 'shore') {
      endGame('shore');
      return;
    }
    startCrossing();
  }

  function confrontMother() {
    showModal(`
      <div class="eyebrow">回想 / 出门之前</div>
      <h2>「只改了一个方向」</h2>
      <p>你想起出门前，母亲站在灶台边，没有回头。</p>
      <p>「妈，你改过那三句话吗？」</p>
      <p>她切菜的手停了一瞬。</p>
      <p>「只改了一个方向。」</p>
      <p>「为什么？」</p>
      <p>「岸上不一定活。水里一定回不来。」</p>
      <div class="modal-note">她说完，把那张纸塞回围裙口袋。纸角已经被她摸得发软。</div>
      <div class="modal-actions"><button class="btn" data-action="modal-close">回到海边</button></div>`);
  }

  /* ---------------- crossing ---------------- */
  const CROSS_BEATS = [
    { text: '你朝月光里走。水没过脚踝。' },
    { text: '身后有人叫你的名字。是母亲的声音。她没有喊「回来」，她喊的是你的乳名。' },
    { text: '你没有回头。水没过胸口。你听见海在你耳边说：「欢迎回来。」' },
    { text: '没有窒息。没有黑暗。你站在另一片海岸上。' },
    { text: '林晚在那里。她笑着朝你挥手，像从前一样。' },
    { text: '这里的人都在笑。他们的眼睛里有光。天上有两个月亮。' },
    { text: '你抬头，看见天的外面还有一层海。' }
  ];

  function startCrossing() {
    state.view = 'crossing';
    state.crossBeat = 0;
    saveRun();
    renderCrossing();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderCrossing() {
    const beat = CROSS_BEATS[Math.min(state.crossBeat, CROSS_BEATS.length - 1)];
    const last = state.crossBeat >= CROSS_BEATS.length - 1;
    const dots = CROSS_BEATS.map((_, i) => `<i class="${i <= state.crossBeat ? 'on' : ''}"></i>`).join('');

    stage.innerHTML = `
      ${gameBar({ chapter: '第四幕', title: '第二片海', map: false })}
      <div class="cinematic">
        <section class="scene-panel reveal">
          <div class="scene-head">
            <span class="scene-index">CROSSING / 越海</span>
            <span>THE SECOND SEA</span>
            <span>第二道月光</span>
          </div>
          <div class="scene-art">${crossingArt()}</div>
          <div class="scene-caption">
            <em>第二片海岸</em>
            <span>无坐标 / 无潮汐 / 两个月亮</span>
          </div>
        </section>

        <div class="cinematic-copy narrative-screen reveal delay-1">
          <div class="chapter-mark"><span class="chapter-no">03</span><span>THE SECOND SEA / 越海</span></div>
          <div class="narration">
            <p class="big">${esc(beat.text)}</p>
          </div>
          <div class="narrative-footer">
            <div class="narrative-progress"><span class="beat-dots">${dots}</span><span>${String(state.crossBeat + 1).padStart(2, '0')} / ${String(CROSS_BEATS.length).padStart(2, '0')}</span></div>
            <div class="narrative-actions">
              ${last ? '' : `<button class="btn primary" data-action="cross-next">继续 <span class="arrow">→</span></button>`}
            </div>
          </div>

          ${last ? `
            <div class="choice-grid">
              <button class="choice-card" data-action="cross-choice" data-choice="light">
                <strong>留下来，和林晚一起</strong>
                <small>这里很好。好得有点假。</small>
              </button>
              <button class="choice-card" data-action="cross-choice" data-choice="name">
                <strong>回头叫她的名字</strong>
                <small>「林晚。」</small>
              </button>
              <button class="choice-card" data-action="cross-choice" data-choice="further">
                <strong>继续走，去看海的外面</strong>
                <small>${state.flags.knowsName ? '你知道该叫谁的名字。' : '你还没读懂那卷东西。'}</small>
              </button>
              <button class="choice-card" data-action="cross-choice" data-choice="back">
                <strong>转身，回到岸上</strong>
                <small>母亲还在岸上。她也许还在等你。</small>
              </button>
            </div>` : ''}
        </div>
      </div>`;
    setMood('void');
  }

  function crossNext() {
    if (state.crossBeat >= CROSS_BEATS.length - 1) return;
    state.crossBeat += 1;
    saveRun();
    renderCrossing();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function crossChoice(choice) {
    if (choice === 'light') { endGame('light'); return; }
    if (choice === 'name') { endGame('name'); return; }
    if (choice === 'back') { endGame('shore'); return; }
    if (choice === 'further') {
      if (state.flags.knowsName) {
        showNameModal();
      } else {
        showUnknownNameModal();
      }
    }
  }

  function showNameModal() {
    showModal(`
      <div class="eyebrow">第二片海 / 海面问你</div>
      <h2>你要找谁？</h2>
      <p>海面像一张纸，慢慢绷紧。你想起拓片背面的铅笔字，和那页脆得掉屑的手记。</p>
      <div class="name-options">
        <button class="name-option" data-action="name-choice" data-name="陈守潮">陈守潮</button>
        <button class="name-option" data-action="name-choice" data-name="陈渡">陈渡</button>
        <button class="name-option" data-action="name-choice" data-name="林晚">林晚</button>
        <button class="name-option" data-action="name-choice" data-name="沈素云">沈素云</button>
      </div>
      <div class="modal-note">叫错名字，海面会合拢。</div>
      <div class="modal-actions"><button class="btn ghost" data-action="modal-close">再想想</button></div>`);
  }

  function showUnknownNameModal() {
    showModal(`
      <div class="eyebrow">第二片海 / 没有名字</div>
      <h2>你叫不出那个名字</h2>
      <p>你张开嘴，却不知道该叫谁。海面在你面前慢慢合拢，像一张被人从中间折起来的纸。</p>
      <p>你还可以继续走。也可以回到岸上。</p>
      <div class="modal-actions">
        <button class="btn" data-action="unknown-name-continue">继续走</button>
        <button class="btn ghost" data-action="cross-choice" data-choice="back">回到岸边</button>
      </div>`);
  }

  function nameChoice(name) {
    closeModal();
    if (name === '陈渡') {
      endGame('further');
    } else {
      showToast('你叫错了名字。海面合拢了。', '第二片海');
      endGame('shepherd');
    }
  }

  /* ---------------- endings ---------------- */
  function endGame(id) {
    const E = C.endings[id];
    if (!E) return;
    hideToast();
    if (!meta.endings.includes(id)) meta.endings.push(id);
    if (id === 'cthulhu') meta.cthulhu = true;
    saveMeta();
    clearRunSave();
    state.view = 'ending';
    state.ending = id;
    document.body.classList.toggle('cthulhu-mode', id === 'cthulhu');
    renderEnding();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (id === 'further') playTone(330, 1.6, 'sine', 0.04);
    if (id === 'cthulhu') { playTone(65, 2.6, 'sine', 0.07); playTone(98, 2.2, 'triangle', 0.03); }
  }

  function renderEnding() {
    const E = C.endings[state.ending] || C.endings.shore;
    const art = endingArt(E.id);
    const count = endingCount();
    const isCthulhu = E.id === 'cthulhu';

    stage.innerHTML = `
      ${isCthulhu ? `<div class="tentacles" aria-hidden="true">${tentaclesArt()}</div>` : ''}
      <div class="ending-screen">
        <div class="game-bar">
          <div class="game-bar-left"><span class="chapter-label">记录终止</span><strong>S-07 / ${esc(E.title)}</strong></div>
          <div class="game-bar-right">
            <button class="game-bar-btn" data-action="nav-endings"><span>结局</span><em>${count}/${TOTAL_ENDINGS}</em></button>
            <button class="game-bar-btn" data-action="nav-archive"><span>档案</span><em>${readCount()}/${TOTAL_DOCS}</em></button>
          </div>
        </div>

        <section class="ending-hero">
          ${art}
          <div class="ending-tint ${esc(E.id)}"></div>
          <div class="ending-hero-copy">
            <span class="ending-type">${esc(E.type)} · ENDING ${esc(E.no)}</span>
            <h1 class="ending-title">${esc(E.title)}<small>${esc(E.en)}</small></h1>
            <p class="ending-quote">${esc(E.quote)}</p>
          </div>
        </section>

        <div class="ending-body">
          <article class="ending-text">
            <div class="narration">
              ${E.body.map((b) => b.type === 'p' ? `<p>${esc(b.text)}</p>` : b.type === 'quote' ? `<blockquote>${esc(b.text)}</blockquote>` : '').join('')}
            </div>
            <div class="doc-pagenum" style="color:var(--muted);border-color:var(--line)">潮汐村数字方志馆 / 口述史 S-07 / 记录终止</div>
          </article>

          <aside class="ending-side">
            <div class="eyebrow">ARCHIVE STATUS</div>
            <h3>${isCthulhu ? '第五尊像已归位' : '这一片海已经合上'}</h3>
            <p>${esc(E.hint)}</p>
            <div class="ending-count">已记录结局<br><strong>${count}</strong> / ${TOTAL_ENDINGS}</div>
            <div class="ending-actions">
              <button class="btn primary" data-action="new-run">再次随海</button>
              <button class="btn" data-action="nav-endings">查看结局图鉴</button>
              <button class="btn ghost" data-action="title">回到档案封面</button>
            </div>
            <button class="ending-gallery-link" data-action="about">关于本档案 / 虚构声明</button>
          </aside>
        </div>
      </div>`;
    setMood(isCthulhu ? 'void' : 'sea');
  }

  /* ---------------- modal / overlay ---------------- */
  function showModal(html) {
    hideToast();
    modal.innerHTML = `<div class="modal-panel">${html}</div>`;
    modal.hidden = false;
    syncScrollLock();
    const close = $('[data-action="modal-close"]', modal);
    if (close) close.focus();
  }

  function closeModal() {
    modal.hidden = true;
    modal.innerHTML = '';
    syncScrollLock();
  }

  function overlayShell(title, body, extraActions) {
    return `
      <div class="overlay-panel">
        <div class="overlay-bar">
          <span class="overlay-title">${esc(title)}</span>
          <div class="overlay-actions">
            ${extraActions || ''}
            <button class="overlay-close" data-action="close-overlay">关闭 / ESC</button>
          </div>
        </div>
        <div class="overlay-body">${body}</div>
      </div>`;
  }

  function openOverlay(html) {
    hideToast();
    overlay.innerHTML = html;
    overlay.hidden = false;
    syncScrollLock();
    const close = $('[data-action="close-overlay"]', overlay);
    if (close) close.focus();
  }

  function closeOverlay() {
    overlay.hidden = true;
    overlay.innerHTML = '';
    currentDocId = null;
    syncScrollLock();
    if (location.hash.indexOf('#doc=') === 0) {
      try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* ignore */ }
    }
  }

  /* ---------------- document renderer ---------------- */
  function renderBlocks(blocks) {
    return (blocks || []).map((b) => {
      if (!b) return '';
      switch (b.type) {
        case 'p': return `<p>${esc(b.text)}</p>`;
        case 'h3': return `<h3>${esc(b.text)}</h3>`;
        case 'h4': return `<h4>${esc(b.text)}</h4>`;
        case 'quote':
          return `<blockquote>${esc(b.text)}${b.cite ? `<cite>${esc(b.cite)}</cite>` : ''}</blockquote>`;
        case 'note': return `<div class="doc-note">${esc(b.text)}</div>`;
        case 'list': {
          const tag = b.ordered ? 'ol' : 'ul';
          return `<${tag}>${(b.items || []).map((it) => `<li>${esc(it)}</li>`).join('')}</${tag}>`;
        }
        case 'table':
          return `<table class="doc-table"><thead><tr>${(b.head || []).map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${(b.rows || []).map((row) => `<tr>${row.map((cell) => `<td>${esc(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
        case 'transcript':
          return `<div class="doc-transcript">${(b.lines || []).map((l) => `<div class="line"><span class="ts">${esc(l.ts)}</span><span class="${esc(l.cls || '')}">${esc(l.text)}</span></div>`).join('')}</div>`;
        case 'redact':
          return `<span class="doc-redact" data-action="redact" role="button" tabindex="0" aria-label="被涂黑的部分"><span class="redact-black">${esc(b.text)}</span><span class="redact-hint">${esc(b.hidden)}</span></span>`;
        case 'sig': return `<div class="doc-sig">${esc(b.text)}</div>`;
        case 'html': return b.html || '';
        default: return '';
      }
    }).join('');
  }

  function docHTML(id) {
    const d = C.docs[id];
    if (!d) return '';
    return `
      <article class="doc-paper ${esc(d.type)}${d.type === 'flyer' ? ' doc-flyer' : ''}" data-doc="${esc(d.id)}">
        <div class="doc-top">
          <span class="doc-id">${esc(d.accession)} / ${esc(d.en)}</span>
          <span>${esc(d.category)} · ${esc(d.pages)}</span>
        </div>
        ${d.stamp ? `<div class="doc-stamp ${esc(d.stampClass || '')}">${esc(d.stamp)}</div>` : ''}
        <h2 class="doc-title">${esc(d.title)}</h2>
        <div class="doc-sub">${esc(d.summary)}</div>
        <dl class="doc-meta">
          <div><dt>日期 / DATE</dt><dd>${esc(d.date)}</dd></div>
          <div><dt>来源 / SOURCE</dt><dd>${esc(d.source)}</dd></div>
          <div><dt>状态 / STATUS</dt><dd>${esc(d.status)}</dd></div>
        </dl>
        <div class="doc-body">${renderBlocks(d.body)}</div>
        ${(d.annotations || []).map((a) => `<div class="doc-annotation">${esc(a)}</div>`).join('')}
        <div class="doc-pagenum">潮汐村数字方志馆 · ${esc(d.accession)} · 数字化副本</div>
      </article>`;
  }

  let currentDocId = null;

  function openDoc(id, options) {
    const opts = options || {};
    if (!C.docs[id]) return;
    if (!state.docs[id] && !opts.force) {
      showToast('你还没有找到这份档案。', '档案');
      return;
    }
    currentDocId = id;
    const doc = C.docs[id];
    openOverlay(overlayShell(
      '馆藏档案 / ' + doc.accession + ' / ' + doc.category,
      docHTML(id),
      `<button class="overlay-close" data-action="copy-link" data-doc="${esc(id)}">复制链接</button>`
    ));
    try {
      if (location.protocol !== 'file:') history.replaceState(null, '', '#doc=' + encodeURIComponent(id));
    } catch (e) { /* ignore */ }
  }

  /* ---------------- archive ---------------- */
  let archiveFilter = '全部';
  let archiveSelected = null;

  function openArchive(selected) {
    if (state.view === 'cover') {
      showToast('请先打开卷宗。', '档案');
      return;
    }
    archiveSelected = selected || archiveSelected || C.docOrder.find((id) => state.docs[id]) || null;
    renderArchiveOverlay();
  }

  function renderArchiveOverlay() {
    const list = C.docOrder
      .map((id) => C.docs[id])
      .filter((d) => archiveFilter === '全部' || d.category === archiveFilter);

    const listHTML = list.map((d) => {
      const unlocked = !!state.docs[d.id];
      if (!unlocked) {
        return `<div class="archive-item locked">
          <div class="ai-top"><span>${esc(d.accession)}</span><span>未收集</span></div>
          <span class="ai-title">未编目档案</span>
          <div class="ai-tags"><span>${esc(d.category)}</span><span>·</span><span>${esc(d.type)}</span></div>
        </div>`;
      }
      return `<button class="archive-item ${archiveSelected === d.id ? 'on' : ''}" data-action="archive-select" data-doc="${esc(d.id)}">
        <div class="ai-top"><span>${esc(d.accession)}</span><span>${esc(d.category)}</span></div>
        <span class="ai-title">${esc(d.title)}</span>
        <div class="ai-tags"><span>${esc(d.type)}</span><span>·</span><span>${esc(d.status)}</span></div>
      </button>`;
    }).join('');

    const selected = archiveSelected && state.docs[archiveSelected] ? C.docs[archiveSelected] : null;
    const body = `
      <div class="archive-layout">
        <aside class="archive-side">
          <div class="archive-side-head">
            <h3>馆藏档案</h3>
            <p>S-07 / 已收录 ${readCount()} / ${TOTAL_DOCS}</p>
            <div class="archive-search"><input id="archive-search" type="search" placeholder="检索标题、来源、关键词" autocomplete="off" aria-label="检索档案"></div>
          </div>
          <div class="archive-filters">
            ${C.categories.map((cat) => `<button class="filter-chip ${archiveFilter === cat ? 'on' : ''}" data-action="archive-filter" data-filter="${esc(cat)}">${esc(cat)}</button>`).join('')}
          </div>
          <div class="archive-list" id="archive-list">${listHTML || '<div class="archive-empty"><span><span class="glyph">NO RECORD</span>没有符合条件的档案</span></div>'}</div>
          <div class="archive-stats"><span>未编目 ${TOTAL_DOCS - readCount()}</span><span>·</span><span>数字化 2024</span></div>
        </aside>
        <div class="archive-reader" id="archive-reader">
          ${selected ? docHTML(selected.id) : `<div class="archive-empty"><span><span class="glyph">S-07 / EMPTY</span>从左侧选择一份已收录的档案。<br><br>未收集的档案不会显示内容。</span></div>`}
        </div>
      </div>`;
    openOverlay(overlayShell('馆藏档案 / 潮汐村数字方志馆', body));
    if (selected) {
      const reader = $('#archive-reader');
      if (reader) reader.scrollTop = 0;
    }
  }

  function archiveSelect(id) {
    if (!state.docs[id]) return;
    archiveSelected = id;
    renderArchiveOverlay();
  }

  function archiveSetFilter(cat) {
    archiveFilter = cat;
    renderArchiveOverlay();
  }

  /* ---------------- clue board ---------------- */
  function openClues() {
    if (state.view === 'cover') {
      showToast('请先打开卷宗。', '线索');
      return;
    }
    const hasRules = state.flags.hasRules;
    const hasNote = state.flags.hasFriendItem;
    const hasBoth = hasRules && hasNote;
    const idols = state.idols;

    const rulesCard = hasRules ? `
      <div class="pin-card">
        <span class="pin"></span>
        <h3>母亲的三句话</h3>
        <ol>${C.rules.map((r) => `<li>${esc(r.text)}</li>`).join('')}</ol>
        <div class="note-meta">S-07-01 / 口述 / 沈素云</div>
      </div>` : `
      <div class="pin-card empty"><span class="pin"></span><h3>母亲的三句话</h3><p>还没有拿到。母亲在灶间切菜。</p></div>`;

    const noteCard = hasNote ? `
      <div class="pin-card">
        <span class="pin"></span>
        <h3>林晚的笔记</h3>
        <p>第二道月光出现的时候，我按她说的朝岸上跑。<br>岸不在那里。<br>月光是入口。要朝月光里走。别回头。</p>
        <div class="note-meta">S-07-02 / 海水浸泡 / 铁皮盒</div>
      </div>` : `
      <div class="pin-card empty"><span class="pin"></span><h3>林晚的笔记</h3><p>还没有找到。她家床底下有一只铁皮盒。</p></div>`;

    const compareCard = hasBoth ? `
      <div class="pin-card">
        <span class="pin"></span>
        <h3>两个方向</h3>
        <p>母亲：朝<strong>岸上</strong>跑。<br>林晚：朝<strong>月光里</strong>走。</p>
        <p>她只改了一个方向。哪一句才是她改过的？</p>
        <div class="note-meta">比对 / 需要做出选择</div>
      </div>` : `
      <div class="pin-card empty"><span class="pin"></span><h3>两个方向</h3><p>需要同时拿到母亲的口诀和林晚的笔记。</p></div>`;

    const nameCard = state.flags.knowsName ? `
      <div class="pin-card">
        <span class="pin"></span>
        <h3>第一代牧羊者</h3>
        <p style="font-family:var(--font-serif);font-size:24px;letter-spacing:.2em;color:#2b241c">陈 渡</p>
        <p>「余越海而归，见岸上灯火，忽大哭。」</p>
        <div class="note-meta">S-07-15 / S-07-16 / 祠藏</div>
      </div>` : `
      <div class="pin-card empty"><span class="pin"></span><h3>第一代牧羊者</h3><p>祠堂里也许有他的名字。神龛下的木匣还没有打开。</p></div>`;

    const idolCard = `
      <div class="pin-card">
        <span class="pin"></span>
        <h3>异神像</h3>
        <p>${idols.length ? '它们不属于这座村子。第五尊只会在前四尊找齐后出现。' : '村里有一些不该出现在这里的石头。它们长着触须。'}</p>
        <div class="idol-slots">
          ${[0,1,2,3,4].map((i) => `<span class="idol-slot ${idols[i] ? 'on' : ''}">${idols[i] ? idolGlyph() : '·'}</span>`).join('')}
        </div>
        <div class="note-meta">${idols.length} / 5 / 建议不要捡第五尊</div>
      </div>`;

    const progressCard = `
      <div class="pin-card">
        <span class="pin"></span>
        <h3>档案进度</h3>
        <p>已收录文献 ${readCount()} / ${TOTAL_DOCS}。<br>已走访地点 ${Object.keys(state.visited).length} / 6。<br>已记录结局 ${endingCount()} / ${TOTAL_ENDINGS}。</p>
        <div class="note-meta">S-07 / 未结案</div>
      </div>`;

    const body = `
      <div class="board-wrap">
        <div class="board-head">
          <div class="eyebrow">EVIDENCE BOARD / 线索板</div>
          <h2>把所有碎片钉在一起</h2>
          <p>这里只收录你已经找到的东西。缺失的卡片不会凭空出现。</p>
        </div>
        <div class="board-grid">
          ${rulesCard}
          ${noteCard}
          ${compareCard}
          ${nameCard}
          ${idolCard}
          ${progressCard}
        </div>
        <div class="board-footer">
          <span>比对不是猜测。找到那句几乎一样的话。</span>
          <button class="text-link" data-action="nav-archive">打开馆藏档案</button>
        </div>
      </div>`;
    openOverlay(overlayShell('线索板 / S-07', body));
  }

  /* ---------------- ending gallery ---------------- */
  function openGallery() {
    const cards = C.endingOrder.map((id) => {
      const E = C.endings[id];
      const unlocked = meta.endings.includes(id);
      if (!unlocked) {
        return `<div class="ending-card locked">
          <span class="ec-lock">未记录</span>
          <span class="ec-num">ENDING ${esc(E.no)}</span>
          <span class="ec-type">${esc(E.type)}</span>
          <span class="ec-title">？？？</span>
          <span class="ec-en">${esc(E.en)}</span>
          <span class="ec-desc">${esc(E.hint)}</span>
          <span class="ec-watermark">海</span>
        </div>`;
      }
      return `<button class="ending-card" data-action="view-ending" data-id="${esc(id)}">
        <span class="ec-num">ENDING ${esc(E.no)}</span>
        <span class="ec-type">${esc(E.type)}</span>
        <span class="ec-title">${esc(E.title)}</span>
        <span class="ec-en">${esc(E.en)}</span>
        <span class="ec-desc">${esc(E.quote)}</span>
        <span class="ec-watermark">${esc(E.title.slice(0, 1))}</span>
      </button>`;
    }).join('');

    const body = `
      <div class="gallery-wrap">
        <div class="gallery-head">
          <div>
            <div class="eyebrow">ENDINGS / 结局图鉴</div>
            <h2>每一片海都会合上</h2>
            <p>结局会保存在这台设备的浏览器里。清除浏览器数据会一起消失。</p>
          </div>
          <div class="gallery-count"><strong>${endingCount()}</strong> / ${TOTAL_ENDINGS} 已记录</div>
        </div>
        <div class="gallery-grid">${cards}</div>
      </div>`;
    openOverlay(overlayShell('结局图鉴 / S-07', body));
  }

  function viewEndingDetail(id) {
    const E = C.endings[id];
    if (!E) return;
    showModal(`
      <div class="eyebrow">${esc(E.type)} / ENDING ${esc(E.no)}</div>
      <h2>${esc(E.title)}</h2>
      <p>${esc(E.quote)}</p>
      <div style="margin-top:16px;color:var(--muted);font-size:12px;line-height:1.9">${E.body.map((b) => esc(b.text)).join('<br><br>')}</div>
      <div class="modal-actions"><button class="btn" data-action="modal-close">关闭</button></div>`);
  }

  /* ---------------- about ---------------- */
  function openAbout() {
    showModal(`
      <div class="eyebrow">ABOUT / 虚构声明</div>
      <h2>关于《随海》</h2>
      <p>《随海》是一份虚构的“未编目口述史”。故事发生在并不存在的潮汐村，所有人物、机构、报刊、病历与档案均为创作，不构成任何真实史料或地方志。</p>
      <p>这是一个关于习俗、规训与层层嵌套的谎言的互动叙事作品。你会在村庄里收集 20 件文献，比对母亲与朋友留下的线索，并在少牢之夜做出选择。</p>
      <p><strong>体量：</strong>约 20–30 分钟 / 8 个结局 / 20 件文献 / 5 尊石像。<br>
      <strong>操作：</strong>点击地图、场景热点或档案；顶部按钮切换环境音；ESC 关闭弹窗。<br>
      <strong>保存：</strong>进度与结局保存在本机浏览器 localStorage 中，不上传任何数据。</p>
      <p>内容提示：民俗恐怖、溺水意象、精神压迫、对儿童的规训描写。建议在安静环境中阅读。</p>
      <p><a class="text-link" href="archive.html" target="_blank" rel="noopener">数字方志馆 · 公开版</a>　<a class="text-link" href="forum.html" target="_blank" rel="noopener">旧论坛快照</a></p>
      <div class="modal-note">版本 1.0 / 纯 HTML + CSS + JS / 无外部依赖</div>
      <div class="modal-actions">
        <button class="btn" data-action="modal-close">继续阅读</button>
        <button class="btn ghost" data-action="reset-meta">清除本机记录</button>
      </div>`);
  }

  function resetMeta() {
    if (!window.confirm('清除本机记录？所有已解锁结局、档案进度和石像都会消失。')) return;
    meta = { endings: [], cthulhu: false, sound: false };
    saveMeta();
    clearRunSave();
    state = freshRun(false);
    closeModal();
    closeOverlay();
    renderCover();
    showToast('本机记录已清除。', '档案');
  }

  /* ---------------- document redactions ---------------- */
  function toggleRedact(el) {
    if (!el) return;
    el.classList.toggle('revealed');
    if (el.classList.contains('revealed')) playTone(300, 0.25, 'triangle', 0.02);
  }

  function copyDocLink(id) {
    const url = location.href.split('#')[0] + '#doc=' + encodeURIComponent(id);
    const done = () => showToast('档案链接已复制。', '链接');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(done).catch(() => window.prompt('复制这个链接：', url));
    } else {
      window.prompt('复制这个链接：', url);
    }
  }

  /* ---------------- navigation / events ---------------- */
  function enterLocation(id) {
    const loc = C.locations[id];
    if (!loc) return;
    state.visited[id] = true;
    state.location = id;
    state.view = 'location';
    saveRun();
    renderLocation();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function goMap() {
    if (state.view === 'ritual' || state.view === 'deduction' || state.view === 'crossing') {
      showToast('你现在不能离开海边。', '进度');
      return;
    }
    state.view = 'map';
    saveRun();
    renderMap();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function startNewRun(skipIntro) {
    state = freshRun(!!skipIntro);
    if (!skipIntro) state.view = 'prologue';
    document.body.classList.remove('cthulhu-mode');
    closeModal();
    closeOverlay();
    saveRun();
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (skipIntro) showToast('你又回到了潮汐村。档案进度已重置。', '新周目');
  }

  function goCover() {
    if (state.view !== 'ending' && state.view !== 'cover') saveRun();
    state.view = 'cover';
    renderCover();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  document.addEventListener('click', (event) => {
    if (event.target === overlay) { closeOverlay(); return; }
    if (event.target === modal) { closeModal(); return; }

    const el = event.target.closest('[data-action]');
    if (!el) return;
    const action = el.getAttribute('data-action');
    if (!action) return;
    if (action !== 'redact') event.preventDefault();

    switch (action) {
      case 'home':
        goCover();
        break;
      case 'start':
        if (hasRunSave() && !window.confirm('重新开始会覆盖当前未完成的卷宗。继续？')) break;
        startNewRun(false);
        break;
      case 'continue':
        restoreRun();
        break;
      case 'sound':
        toggleSound();
        break;
      case 'about':
        openAbout();
        break;
      case 'prologue-next':
        if (state.prologue >= PROLOGUE.length - 1) {
          state.view = 'map';
          saveRun();
          renderMap();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          state.prologue += 1;
          saveRun();
          renderPrologue();
        }
        break;
      case 'skip-prologue':
        state.view = 'map';
        saveRun();
        renderMap();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        break;
      case 'map':
        goMap();
        break;
      case 'loc':
        enterLocation(el.getAttribute('data-id'));
        break;
      case 'spot':
        handleSpot(el.getAttribute('data-loc'), el.getAttribute('data-spot'));
        break;
      case 'take-rules':
        takeRules();
        break;
      case 'ask-mother-moon':
        askMotherMoon();
        break;
      case 'start-ritual':
        startRitual();
        break;
      case 'ritual-next':
        ritualNext();
        break;
      case 'ritual-choice':
        ritualChoice(el.getAttribute('data-choice'));
        break;
      case 'ritual-shepherd':
        closeModal();
        endGame('shepherd');
        break;
      case 'ritual-burn':
        if (state.flags.hasMatch) {
          closeModal();
          endGame('burn');
        } else {
          showToast('你摸了摸口袋。没有火。', '物品');
        }
        break;
      case 'rule':
        handleRule(Number(el.getAttribute('data-rule')));
        break;
      case 'choose-direction':
        chooseDirection(el.getAttribute('data-dir'));
        break;
      case 'confront-mother':
        confrontMother();
        break;
      case 'cross-next':
        crossNext();
        break;
      case 'cross-choice':
        crossChoice(el.getAttribute('data-choice'));
        break;
      case 'name-choice':
        nameChoice(el.getAttribute('data-name'));
        break;
      case 'unknown-name-continue':
        closeModal();
        endGame('shepherd');
        break;
      case 'new-run':
        startNewRun(true);
        break;
      case 'title':
        goCover();
        break;
      case 'nav-archive':
        openArchive();
        break;
      case 'nav-clues':
        openClues();
        break;
      case 'nav-endings':
        openGallery();
        break;
      case 'close-overlay':
        closeOverlay();
        break;
      case 'modal-close':
        closeModal();
        break;
      case 'archive-select':
        archiveSelect(el.getAttribute('data-doc'));
        break;
      case 'archive-filter':
        archiveSetFilter(el.getAttribute('data-filter'));
        break;
      case 'doc':
        openDoc(el.getAttribute('data-doc'), { force: true });
        break;
      case 'redact':
        toggleRedact(el);
        break;
      case 'copy-link':
        copyDocLink(el.getAttribute('data-doc'));
        break;
      case 'view-ending':
        viewEndingDetail(el.getAttribute('data-id'));
        break;
      case 'idol-confirm':
        confirmIdolFinal();
        break;
      case 'reset-meta':
        resetMeta();
        break;
      default:
        break;
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (!modal.hidden) { closeModal(); return; }
      if (!overlay.hidden) { closeOverlay(); return; }
    }
    if ((event.key === 'Enter' || event.key === ' ') && document.activeElement && document.activeElement.matches('[data-action]') && document.activeElement.tagName !== 'BUTTON' && document.activeElement.tagName !== 'INPUT') {
      event.preventDefault();
      document.activeElement.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    }
  });

  document.addEventListener('input', (event) => {
    if (event.target && event.target.id === 'archive-search') {
      const q = event.target.value.trim().toLowerCase();
      $$('.archive-item', overlay).forEach((item) => {
        const matched = !q || item.textContent.toLowerCase().indexOf(q) !== -1;
        item.style.display = matched ? '' : 'none';
      });
    }
  });

  window.addEventListener('hashchange', () => {
    const match = location.hash.match(/^#doc=([^&]+)/);
    if (!match) return;
    const id = decodeURIComponent(match[1]);
    if (state.view !== 'cover' && state.view !== 'ending' && C.docs[id]) openDoc(id);
  });

  /* ---------------- boot ---------------- */
  function boot() {
    updateSoundButton();
    renderCover();
    document.body.dataset.archive = 'S-07';
    console.log('%c随 海', 'color:#c96a4b;font-size:28px;font-family:serif;letter-spacing:.3em');
    console.log('%c潮汐村数字方志馆 / 未编目口述史 S-07', 'color:#d4a45a;font-family:monospace;font-size:11px');
    console.log('%c第二道月光不是月光。不要朝岸上跑。', 'color:#8b9f99;font-family:serif;font-size:13px');
    window.__SUIHAI_STATE__ = function () { return JSON.parse(JSON.stringify(state)); };

    if (meta.sound) {
      const unlock = () => {
        if (meta.sound) {
          initAudio();
          if (audio.ctx && audio.ctx.state === 'suspended') audio.ctx.resume();
          setMood(audio.mood);
        }
        document.removeEventListener('pointerdown', unlock);
      };
      document.addEventListener('pointerdown', unlock);
    }

    const deep = location.hash.match(/^#doc=([^&]+)/);
    if (deep) {
      const id = decodeURIComponent(deep[1]);
      if (!C.docs[id]) return;
      if (!hasRunSave()) {
        showToast('这份档案需要在卷宗内查阅。请先打开卷宗。', '档案');
        return;
      }
      restoreRun();
      if (state.docs[id]) {
        setTimeout(() => openDoc(id), 80);
      } else {
        showToast('这份档案还没有解锁。', '档案');
      }
    }
  }

  /* ---------------- art ---------------- */
  // Art functions are defined below. All SVGs are authored for this piece.

  function svgWrap(content, viewBox) {
    return `<svg viewBox="${viewBox || '0 0 1200 675'}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${content}</svg>`;
  }

  function coverArt() {
    return svgWrap(`
      <defs>
        <linearGradient id="cvSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#061114"/><stop offset=".55" stop-color="#0b2528"/><stop offset="1" stop-color="#123b3c"/>
        </linearGradient>
        <linearGradient id="cvSea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#174a4a"/><stop offset=".55" stop-color="#0a292c"/><stop offset="1" stop-color="#051315"/>
        </linearGradient>
        <radialGradient id="cvMoon"><stop offset="0" stop-color="#f4ecd6"/><stop offset=".62" stop-color="#ded4ba"/><stop offset="1" stop-color="#b8ad91"/></radialGradient>
        <filter id="cvBlur"><feGaussianBlur stdDeviation="22"/></filter>
        <filter id="cvBlur2"><feGaussianBlur stdDeviation="7"/></filter>
      </defs>
      <rect width="1200" height="675" fill="url(#cvSky)"/>
      <circle cx="820" cy="150" r="62" fill="url(#cvMoon)"/>
      <circle cx="820" cy="150" r="92" fill="#f4ecd6" opacity=".12" filter="url(#cvBlur)"/>
      <g fill="#e9dfc7" opacity=".5">
        <circle cx="180" cy="110" r="1.3"/><circle cx="248" cy="168" r="1"/><circle cx="350" cy="84" r="1.6"/><circle cx="420" cy="180" r=".9"/><circle cx="560" cy="72" r="1.2"/><circle cx="660" cy="140" r=".8"/><circle cx="1010" cy="92" r="1.3"/><circle cx="1080" cy="210" r=".9"/><circle cx="910" cy="56" r="1"/>
      </g>
      <path d="M0 370 Q200 345 400 366 T800 360 T1200 372 V675 H0Z" fill="url(#cvSea)"/>
      <path d="M0 370 Q200 345 400 366 T800 360 T1200 372" fill="none" stroke="#8fb6aa" stroke-width="1.4" opacity=".35"/>
      <path d="M760 195 L880 195 L940 675 L700 675Z" fill="#f4ecd6" opacity=".07" filter="url(#cvBlur2)"/>
      <g stroke="#7ca79c" fill="none" opacity=".25">
        <path d="M0 430 Q90 418 180 430 T360 428 T540 432 T720 430 T900 433 T1080 430 T1260 432" stroke-width="1.5"/>
        <path d="M0 470 Q90 458 180 470 T360 468 T540 472 T720 470 T900 473 T1080 470 T1260 472" stroke-width="1.2"/>
        <path d="M0 520 Q90 508 180 520 T360 518 T540 522 T720 520 T900 523 T1080 520 T1260 522" stroke-width="1"/>
      </g>
      <path d="M0 560 C120 536 240 550 360 566 C480 582 600 578 720 560 C840 542 960 548 1080 564 C1140 572 1180 576 1200 574 V675 H0Z" fill="#051114"/>
      <path d="M470 528 C466 498 468 470 474 448 C480 470 482 498 478 528Z" fill="#0b1716"/>
      <circle cx="474" cy="434" r="9" fill="#0b1716"/>
      <path d="M474 444 C456 456 450 480 452 503 M474 444 C492 456 498 480 496 503" stroke="#0b1716" stroke-width="7" fill="none" stroke-linecap="round"/>
      <path d="M452 503 L447 530 M496 503 L501 530" stroke="#0b1716" stroke-width="5" stroke-linecap="round"/>
      <circle cx="474" cy="434" r="24" fill="#f4ecd6" opacity=".07" filter="url(#cvBlur2)"/>
      <path d="M1060 540 L1110 540 L1120 555 L1050 555Z" fill="#081615"/>
      <path d="M1085 540 V510" stroke="#081615" stroke-width="3"/>
      <path d="M1078 510 L1092 518 L1078 526Z" fill="#081615"/>
    `);
  }

  function mapArt() {
    const mapSpots = {
      home: { x: 300, y: 310 },
      friend: { x: 435, y: 235 },
      notice: { x: 565, y: 365 },
      shrine: { x: 390, y: 480 },
      dock: { x: 170, y: 570 },
      beach: { x: 760, y: 520 }
    };
    const markers = LOC_ORDER.map((id) => {
      const L = C.locations[id];
      const p = mapSpots[id];
      const visited = !!state.visited[id];
      const isCurrent = id === 'home' && !state.flags.hasRules || id === 'friend' && !state.flags.hasFriendItem || id === 'notice' && !state.flags.hasNotice;
      return `<g class="map-marker ${visited ? '' : 'unvisited'}" data-action="loc" data-id="${id}" tabindex="0" role="button" aria-label="前往${esc(L.name)}">
        <circle class="marker-pulse" cx="${p.x}" cy="${p.y}" r="14"/>
        <circle class="marker-ring" cx="${p.x}" cy="${p.y}" r="11"/>
        <circle class="marker-dot" cx="${p.x}" cy="${p.y}" r="3.2"/>
        <text class="marker-label" x="${p.x + 18}" y="${p.y + 4}">${esc(L.name)}${isCurrent ? ' ·' : ''}</text>
        <text class="marker-sub" x="${p.x + 18}" y="${p.y + 17}">${esc(L.sub)}</text>
      </g>`;
    }).join('');

    return svgWrap(`
      <defs>
        <linearGradient id="mpSea" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#092528"/><stop offset=".55" stop-color="#0c3437"/><stop offset="1" stop-color="#061619"/>
        </linearGradient>
        <linearGradient id="mpLand" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#112b2b"/><stop offset="1" stop-color="#0b1d1f"/>
        </linearGradient>
        <pattern id="mpGrid" width="50" height="50" patternUnits="userSpaceOnUse">
          <path d="M50 0H0V50" fill="none" stroke="#8fb6aa" stroke-width=".5" opacity=".12"/>
        </pattern>
        <filter id="mpGlow"><feGaussianBlur stdDeviation="18"/></filter>
      </defs>
      <rect width="1000" height="680" fill="url(#mpSea)"/>
      <rect width="1000" height="680" fill="url(#mpGrid)"/>
      <circle cx="780" cy="125" r="44" fill="#e8dfc8" opacity=".16"/>
      <circle cx="780" cy="125" r="65" fill="#e8dfc8" opacity=".05" filter="url(#mpGlow)"/>
      <path d="M0 0 H250 C280 95 250 185 320 265 C390 345 450 390 500 490 C540 575 620 610 700 680 H0 Z" fill="url(#mpLand)"/>
      <path d="M0 0 H250 C280 95 250 185 320 265 C390 345 450 390 500 490 C540 575 620 610 700 680" fill="none" stroke="#8fb6aa" stroke-width="1.6" opacity=".34"/>
      <g fill="none" stroke="#8fb6aa" stroke-width=".7" opacity=".16">
        <path d="M250 80 C290 180 300 250 390 330 C470 400 500 480 560 570"/>
        <path d="M210 130 C250 220 280 290 370 370 C450 440 490 520 550 610"/>
        <path d="M180 40 C220 140 230 230 330 310 C410 375 440 460 500 560"/>
      </g>
      <path d="M300 310 L435 235 L565 365 L760 520" fill="none" stroke="#d4a45a" stroke-width="1" stroke-dasharray="5 7" opacity=".38"/>
      <path d="M300 310 C250 390 250 450 390 480 C500 505 560 560 620 620" fill="none" stroke="#d4a45a" stroke-width="1" stroke-dasharray="3 8" opacity=".18"/>
      <g fill="#173331" stroke="#3f625b" stroke-width=".8" opacity=".9">
        <path d="M275 295 l20 -14 l20 14 v22 h-40z"/><path d="M410 220 l18 -12 l18 12 v20 h-36z"/><path d="M540 350 l22 -14 l22 14 v24 h-44z"/><path d="M370 465 l26 -18 l26 18 v30 h-52z"/><path d="M145 555 l22 -14 l22 14 v24 h-44z"/>
      </g>
      <g fill="none" stroke="#8fb6aa" stroke-width="1" opacity=".25">
        <path d="M240 320 C270 300 300 300 330 320 M380 250 C410 230 440 230 470 250 M500 385 C530 365 560 365 590 385 M320 500 C355 475 390 475 425 500 M115 585 C145 565 175 565 205 585"/>
      </g>
      <g font-family="Georgia, 'Songti SC', serif" fill="#8fb6aa" opacity=".5">
        <text x="790" y="300" font-size="11" letter-spacing="6">东 海</text>
        <text x="690" y="450" font-size="9" letter-spacing="3">老海岸</text>
        <text x="60" y="640" font-size="9" letter-spacing="3">望潮路</text>
        <text x="710" y="610" font-size="8" letter-spacing="2">−42m</text>
      </g>
      <g font-family="monospace" fill="#8fb6aa" opacity=".32">
        <text x="40" y="40" font-size="7">N 31°17′ / E 122°04′</text>
        <text x="40" y="56" font-size="7">TIDE CHART / S-07</text>
      </g>
      <g transform="translate(910 590)" opacity=".45" stroke="#8fb6aa" fill="none" stroke-width="1">
        <circle r="26"/><path d="M0 -36 V-28 M0 28 V36 M-36 0 H-28 M28 0 H36"/>
        <path d="M0 -22 L6 4 L0 0 L-6 4Z" fill="#8fb6aa" stroke="none"/>
        <text x="-3" y="-42" fill="#8fb6aa" stroke="none" font-size="8" font-family="monospace">N</text>
      </g>
      ${markers}
    `, '0 0 1000 680');
  }

  function sceneArt(kind) {
    switch (kind) {
      case 'home': return homeArt();
      case 'friend': return friendArt();
      case 'notice': return noticeArt();
      case 'shrine': return shrineArt();
      case 'dock': return dockArt();
      case 'beach': return beachArt();
      default: return beachArt();
    }
  }

  function homeArt() {
    return svgWrap(`
      <defs>
        <linearGradient id="hmBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#101b19"/><stop offset=".7" stop-color="#191310"/><stop offset="1" stop-color="#0b0b09"/></linearGradient>
        <radialGradient id="hmLamp"><stop offset="0" stop-color="#f0c982" stop-opacity=".8"/><stop offset=".5" stop-color="#b9773e" stop-opacity=".25"/><stop offset="1" stop-color="#b9773e" stop-opacity="0"/></radialGradient>
        <linearGradient id="hmWin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b2429"/><stop offset=".56" stop-color="#123b3d"/><stop offset="1" stop-color="#061416"/></linearGradient>
        <filter id="hmBlur"><feGaussianBlur stdDeviation="12"/></filter>
        <filter id="hmSoft"><feGaussianBlur stdDeviation="4"/></filter>
      </defs>
      <rect width="1200" height="675" fill="url(#hmBg)"/>
      <g stroke="#2b1d15" stroke-width="2" opacity=".7">
        <path d="M0 65 H1200 M0 130 H1200 M0 195 H1200 M0 260 H1200"/>
        <path d="M70 0 V430 M190 0 V430 M310 0 V430 M430 0 V430 M550 0 V430 M670 0 V430"/>
      </g>
      <rect x="808" y="54" width="310" height="286" fill="#071619" stroke="#38271b" stroke-width="12"/>
      <rect x="822" y="68" width="282" height="258" fill="url(#hmWin)"/>
      <circle cx="1010" cy="132" r="27" fill="#e9dfc3" opacity=".76"/>
      <circle cx="1010" cy="132" r="48" fill="#e9dfc3" opacity=".08" filter="url(#hmBlur)"/>
      <path d="M822 230 Q910 218 1104 232 V326 H822Z" fill="#0a2428" opacity=".8"/>
      <g stroke="#7da39a" fill="none" opacity=".3">
        <path d="M822 250 Q910 240 1104 252" stroke-width="1.4"/>
        <path d="M822 272 Q910 262 1104 274" stroke-width="1"/>
        <path d="M822 294 Q910 286 1104 296" stroke-width=".8"/>
      </g>
      <path d="M964 68 V326 M822 190 H1104" stroke="#38271b" stroke-width="7"/>
      <path d="M780 54 C770 120 770 240 786 340" fill="none" stroke="#6a4a33" stroke-width="14" opacity=".5"/>
      <rect x="846" y="226" width="300" height="9" fill="#3c2a1b"/>
      <g fill="#2d2b22" stroke="#5d4b34" stroke-width="1">
        <rect x="862" y="188" width="34" height="38" rx="3"/><rect x="904" y="196" width="28" height="30" rx="3"/><rect x="944" y="186" width="40" height="40" rx="4"/><rect x="994" y="198" width="30" height="28" rx="3"/>
      </g>
      <path d="M1080 198 C1074 186 1076 174 1082 166 C1089 174 1090 186 1084 198Z" fill="#1b2c27" opacity=".75"/>
      <g transform="translate(1070 166) scale(.52)" opacity=".6" fill="#1b2c27" stroke="#47645a" stroke-width="1.2">
        <path d="M12 3c-3.6 0-6 2.5-6 5.8 0 2.1.9 3.4.9 5.1 0 1.3-.9 2.2-.9 3.7 0 2 2.7 3.4 6 3.4s6-1.4 6-3.4c0-1.5-.9-2.4-.9-3.7 0-1.7.9-3 .9-5.1C18 5.5 15.6 3 12 3Z"/>
        <path d="M9 15.5l-2 4M15 15.5l2 4M12 16v4"/>
      </g>
      <path d="M340 0 V76" stroke="#2b1d15" stroke-width="4"/>
      <path d="M296 76 H384 L368 116 H312Z" fill="#3c2a1b"/>
      <circle cx="340" cy="132" r="150" fill="url(#hmLamp)" opacity=".55"/>
      <ellipse cx="340" cy="132" rx="38" ry="10" fill="#f4d49a" opacity=".55" filter="url(#hmSoft)"/>
      <path d="M0 430 H780 L840 675 H0Z" fill="#1b110d"/>
      <path d="M0 430 H780" stroke="#4f3826" stroke-width="9"/>
      <path d="M0 475 H810 V675 H0Z" fill="#120c09" opacity=".6"/>
      <rect x="372" y="430" width="220" height="32" rx="5" fill="#6b4c32"/>
      <path d="M438 414 L510 450 L501 460 L432 424Z" fill="#b9b3a1"/>
      <path d="M510 450 L570 438" stroke="#2b1d15" stroke-width="9" stroke-linecap="round"/>
      <g fill="#3e3021" stroke="#6d563b" stroke-width="1">
        <rect x="626" y="438" width="96" height="12" rx="2"/><rect x="634" y="450" width="80" height="8" rx="2"/>
      </g>
      <g fill="#8a6d45" opacity=".7">
        <rect x="744" y="456" width="20" height="10" rx="2"/><rect x="750" y="450" width="8" height="7" rx="1"/>
      </g>
      <g fill="#2a1c12" stroke="#59422d" stroke-width="1.2">
        <rect x="858" y="390" width="44" height="42" rx="5"/><rect x="910" y="398" width="34" height="34" rx="4"/><rect x="954" y="384" width="52" height="48" rx="6"/>
      </g>
      <path d="M170 430 H330 V675 H150Z" fill="#221710"/>
      <rect x="178" y="450" width="142" height="7" fill="#4c3725"/>
      <path d="M198 470 H286 V610 H198Z" fill="#0c0c0a" opacity=".55"/>
      <path d="M250 675 C248 548 258 462 300 446 C342 462 352 548 350 675Z" fill="#080b0a"/>
      <circle cx="300" cy="406" r="47" fill="#080b0a"/>
      <path d="M300 452 C270 466 258 500 260 540" stroke="#080b0a" stroke-width="42" stroke-linecap="round"/>
      <path d="M300 452 C330 466 342 500 340 540" stroke="#080b0a" stroke-width="40" stroke-linecap="round" opacity=".85"/>
      <path d="M338 540 L372 500" stroke="#080b0a" stroke-width="17" stroke-linecap="round"/>
      <path d="M372 500 L392 486" stroke="#080b0a" stroke-width="12" stroke-linecap="round"/>
      <g transform="translate(15 470)">
        <path d="M0 50 H210 V205 H0Z" fill="#3a2618"/>
        <path d="M0 50 H210" stroke="#7a5636" stroke-width="7"/>
        <path d="M0 205 H210" stroke="#0b0907" stroke-width="10" opacity=".55"/>
        <path d="M42 50 L132 18 L166 34 L78 66Z" fill="#efe3ca" opacity=".88"/>
        <path d="M78 66 L166 34" stroke="#8c7a5d" stroke-width="1.5" opacity=".5"/>
        <path d="M58 54 L114 34 M74 62 L130 42 M92 70 L148 50" stroke="#7a6850" stroke-width="1" opacity=".45"/>
        <rect x="170" y="20" width="27" height="30" rx="3" fill="#5a3f28" stroke="#8a6646" stroke-width="1"/>
        <path d="M178 20 V8" stroke="#e3d3b4" stroke-width="1.5" opacity=".4"/>
      </g>
      <g stroke="#e9dfc3" opacity=".2" fill="none" stroke-width="10" filter="url(#hmBlur)">
        <path d="M420 350 C396 306 438 282 414 238"/>
        <path d="M456 372 C432 330 474 306 450 264"/>
      </g>
      <g fill="#d9cba8" opacity=".2">
        <circle cx="520" cy="220" r="2"/><circle cx="610" cy="160" r="1.4"/><circle cx="700" cy="250" r="1.1"/><circle cx="190" cy="180" r="1.6"/>
      </g>
      <rect x="0" y="640" width="1200" height="35" fill="#070706" opacity=".5"/>
    `);
  }

  function friendArt() {
    return svgWrap(`
      <defs>
        <linearGradient id="frBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c1b20"/><stop offset=".7" stop-color="#101b1e"/><stop offset="1" stop-color="#080f11"/></linearGradient>
        <linearGradient id="frWin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#12333a"/><stop offset=".58" stop-color="#1b5456"/><stop offset="1" stop-color="#08191c"/></linearGradient>
        <radialGradient id="frLamp"><stop offset="0" stop-color="#e7c186" stop-opacity=".75"/><stop offset="1" stop-color="#e7c186" stop-opacity="0"/></radialGradient>
        <filter id="frBlur"><feGaussianBlur stdDeviation="14"/></filter>
        <filter id="frSoft"><feGaussianBlur stdDeviation="3"/></filter>
      </defs>
      <rect width="1200" height="675" fill="url(#frBg)"/>
      <g opacity=".12" stroke="#9ab1a6" stroke-width="1">
        <path d="M0 0 V675 M60 0 V675 M120 0 V675 M180 0 V675 M240 0 V675 M300 0 V675 M360 0 V675 M420 0 V675 M480 0 V675 M540 0 V675 M600 0 V675 M660 0 V675 M720 0 V675 M780 0 V675 M840 0 V675 M900 0 V675 M960 0 V675 M1020 0 V675 M1080 0 V675 M1140 0 V675"/>
      </g>
      <rect x="790" y="62" width="300" height="282" fill="#071619" stroke="#2c3e3c" stroke-width="10"/>
      <rect x="802" y="74" width="276" height="258" fill="url(#frWin)"/>
      <circle cx="982" cy="132" r="29" fill="#e8dfc8" opacity=".7"/>
      <circle cx="982" cy="132" r="52" fill="#e8dfc8" opacity=".06" filter="url(#frBlur)"/>
      <path d="M802 238 Q900 226 1078 240 V332 H802Z" fill="#0c292c"/>
      <g stroke="#8fb6aa" fill="none" opacity=".28">
        <path d="M802 258 Q900 248 1078 260" stroke-width="1.3"/>
        <path d="M802 282 Q900 272 1078 284" stroke-width="1"/>
      </g>
      <path d="M939 74 V332 M802 198 H1078" stroke="#2c3e3c" stroke-width="6"/>
      <path d="M770 62 C752 140 758 260 786 350" fill="none" stroke="#50635b" stroke-width="18" opacity=".35"/>
      <path d="M1104 62 C1122 140 1116 260 1090 350" fill="none" stroke="#50635b" stroke-width="14" opacity=".25"/>
      <rect x="100" y="338" width="430" height="58" rx="8" fill="#1a292b" stroke="#3d5551" stroke-width="2"/>
      <path d="M110 396 H520 V520 H110Z" fill="#243638"/>
      <path d="M118 402 H512 V488 C450 506 300 512 118 494Z" fill="#6a7770" opacity=".33"/>
      <path d="M118 410 H512 V448 C430 464 260 466 118 452Z" fill="#8a9288" opacity=".18"/>
      <rect x="118" y="380" width="100" height="42" rx="7" fill="#b9b3a1" opacity=".35"/>
      <path d="M100 520 H530" stroke="#0a1112" stroke-width="12"/>
      <g fill="none" stroke="#0a1112" stroke-width="8"><path d="M120 520 V610 M500 520 V610"/></g>
      <g transform="translate(330 470)">
        <rect x="0" y="0" width="128" height="58" rx="5" fill="#3b3024" stroke="#796348" stroke-width="2"/>
        <rect x="10" y="10" width="108" height="38" rx="2" fill="#1d1b17"/>
        <circle cx="22" cy="29" r="4" fill="#c9a66b" opacity=".8"/>
        <path d="M14 18 H114" stroke="#8f7b5e" stroke-width="1" opacity=".6"/>
        <path d="M14 38 H78" stroke="#8f7b5e" stroke-width="1" opacity=".5"/>
      </g>
      <g transform="translate(694 398)">
        <rect x="0" y="0" width="300" height="24" fill="#2e2218" stroke="#5a432d" stroke-width="2"/>
        <path d="M18 24 V142 M278 24 V142" stroke="#2e2218" stroke-width="10"/>
        <rect x="26" y="36" width="120" height="90" fill="#0b1112"/>
        <circle cx="86" cy="80" r="24" fill="#d8ad70" opacity=".18"/>
        <path d="M62 104 Q86 90 110 104" stroke="#d8ad70" stroke-width="2" fill="none" opacity=".4"/>
        <rect x="164" y="52" width="108" height="62" rx="4" fill="#1b1a16" stroke="#65533d" stroke-width="1.5"/>
        <rect x="174" y="62" width="88" height="30" rx="2" fill="#3a3930"/>
        <circle cx="190" cy="77" r="7" fill="#a9a48d" opacity=".5"/>
      </g>
      <circle cx="820" cy="430" r="120" fill="url(#frLamp)" opacity=".3"/>
      <g transform="translate(772 208) rotate(-2)">
        <rect x="0" y="0" width="150" height="110" fill="#0d0d0b" stroke="#d5cbb5" stroke-width="5"/>
        <rect x="9" y="9" width="132" height="92" fill="#173236"/>
        <circle cx="98" cy="38" r="16" fill="#d9d0b7" opacity=".5"/>
        <path d="M9 78 Q50 66 141 78 V101 H9Z" fill="#071416"/>
        <path d="M67 78 C66 64 68 56 73 50 C78 56 79 64 77 78Z" fill="#1a2422"/>
      </g>
      <g transform="translate(930 190) rotate(3)">
        <rect x="0" y="0" width="92" height="112" fill="#0d0d0b" stroke="#d5cbb5" stroke-width="4"/>
        <rect x="7" y="7" width="78" height="84" fill="#243b3c"/>
        <path d="M7 72 Q40 60 85 72 V91 H7Z" fill="#071416"/>
      </g>
      <rect x="1054" y="322" width="86" height="9" fill="#3d4f4b"/>
      <g transform="translate(1086 280) scale(.42)" fill="#1b2c27" stroke="#5c756b" stroke-width="1.2">
        <path d="M12 3c-3.6 0-6 2.5-6 5.8 0 2.1.9 3.4.9 5.1 0 1.3-.9 2.2-.9 3.7 0 2 2.7 3.4 6 3.4s6-1.4 6-3.4c0-1.5-.9-2.4-.9-3.7 0-1.7.9-3 .9-5.1C18 5.5 15.6 3 12 3Z"/>
        <path d="M9 15.5l-2 4M15 15.5l2 4M12 16v4"/>
      </g>
      <path d="M0 610 H1200 V675 H0Z" fill="#070d0e"/>
      <g fill="#d9cba8" opacity=".18">
        <circle cx="180" cy="180" r="1.3"/><circle cx="265" cy="255" r=".9"/><circle cx="620" cy="146" r="1.2"/><circle cx="710" cy="305" r=".8"/>
      </g>
    `);
  }

  function noticeArt() {
    const rain = Array.from({ length: 70 }).map((_, i) => {
      const x = (i * 47 + 31) % 1200;
      const y = (i * 83 + 20) % 675;
      return `<path d="M${x} ${y} l-8 42" />`;
    }).join('');
    return svgWrap(`
      <defs>
        <linearGradient id="ntBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#122527"/><stop offset=".65" stop-color="#0c1d1e"/><stop offset="1" stop-color="#071112"/></linearGradient>
        <linearGradient id="ntWood" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3b2a1d"/><stop offset="1" stop-color="#24180f"/></linearGradient>
        <filter id="ntBlur"><feGaussianBlur stdDeviation="8"/></filter>
      </defs>
      <rect width="1200" height="675" fill="url(#ntBg)"/>
      <path d="M0 420 C120 380 200 392 310 410 C430 430 510 390 630 404 C760 420 850 388 980 402 C1080 412 1150 404 1200 396 V675 H0Z" fill="#0a1516"/>
      <g fill="#0d1d1e" stroke="#29403b" stroke-width="1.2" opacity=".8">
        <path d="M40 300 l60 -40 l60 40 v100 h-120z"/><path d="M960 280 l55 -36 l55 36 v105 h-110z"/><path d="M820 330 l40 -26 l40 26 v82 h-80z"/>
      </g>
      <g fill="#cfae72" opacity=".22"><rect x="76" y="330" width="12" height="18"/><rect x="110" y="330" width="12" height="18"/><rect x="1000" y="314" width="10" height="16"/></g>
      <path d="M258 130 H760 V590 H258Z" fill="url(#ntWood)" stroke="#5c422c" stroke-width="8"/>
      <path d="M290 130 V590 M728 130 V590" stroke="#1d130c" stroke-width="10" opacity=".6"/>
      <g fill="#cbbfa4" stroke="#8f7d63" stroke-width="1">
        <rect x="300" y="166" width="190" height="140" transform="rotate(-1.4 300 166)"/>
        <rect x="510" y="156" width="190" height="160" transform="rotate(1.2 510 156)"/>
        <rect x="300" y="328" width="180" height="118" transform="rotate(.6 300 328)"/>
        <rect x="500" y="336" width="212" height="150" transform="rotate(-1 500 336)"/>
        <rect x="300" y="470" width="180" height="92" transform="rotate(-.8 300 470)"/>
      </g>
      <g fill="#a83c32">
        <rect x="396" y="188" width="4" height="96" opacity=".6"/><rect x="428" y="188" width="4" height="96" opacity=".6"/>
      </g>
      <g stroke="#5f503c" stroke-width="1.2" opacity=".7">
        <path d="M326 196 H456 M326 214 H468 M326 232 H444 M326 250 H470 M326 268 H430"/>
        <path d="M330 354 H452 M330 372 H464 M330 390 H438 M330 408 H456"/>
        <path d="M326 494 H452 M326 512 H434 M326 530 H460"/>
        <path d="M536 184 H666 M536 202 H650 M536 220 H672 M536 238 H638 M536 256 H660"/>
        <path d="M526 364 H684 M526 382 H660 M526 400 H676 M526 418 H632 M526 436 H668"/>
      </g>
      <g transform="rotate(2 700 180)">
        <rect x="700" y="180" width="140" height="175" fill="#d9cfb6" stroke="#8f7d63" stroke-width="1"/>
        <path d="M718 204 H822 M718 222 H806 M718 240 H828 M718 258 H796 M718 276 H820" stroke="#806d53" stroke-width="1" opacity=".6"/>
        <circle cx="770" cy="315" r="24" fill="#7a6a52" opacity=".25"/>
        <text x="718" y="334" font-size="9" fill="#7a5a42" font-family="Georgia, serif" letter-spacing="2">寻人</text>
      </g>
      <g transform="translate(168 430) rotate(-2)">
        <rect x="0" y="0" width="112" height="150" fill="#d8cdb4" stroke="#8f7d63" stroke-width="1"/>
        <path d="M14 20 H98 M14 36 H86 M14 52 H96 M14 68 H78 M14 84 H92" stroke="#806d53" stroke-width="1" opacity=".6"/>
        <circle cx="56" cy="112" r="21" fill="#7a6a52" opacity=".3"/>
        <text x="14" y="144" font-size="8" fill="#7a5a42" font-family="Georgia, serif" letter-spacing="2">寻人启事</text>
      </g>
      <g transform="translate(212 476) scale(.42)" fill="#1b2c27" stroke="#5c756b" stroke-width="1.2">
        <path d="M12 3c-3.6 0-6 2.5-6 5.8 0 2.1.9 3.4.9 5.1 0 1.3-.9 2.2-.9 3.7 0 2 2.7 3.4 6 3.4s6-1.4 6-3.4c0-1.5-.9-2.4-.9-3.7 0-1.7.9-3 .9-5.1C18 5.5 15.6 3 12 3Z"/>
        <path d="M9 15.5l-2 4M15 15.5l2 4M12 16v4"/>
      </g>
      <g stroke="#b7d0c5" stroke-width="1" opacity=".2">${rain}</g>
      <path d="M0 590 H1200 V675 H0Z" fill="#071112"/>
      <g stroke="#7ca79c" opacity=".18"><path d="M0 620 Q180 606 360 620 T720 618 T1080 622 T1260 620" fill="none" stroke-width="2"/><path d="M0 650 Q180 638 360 650 T720 648 T1080 652 T1260 650" fill="none" stroke-width="1.2"/></g>
      <g fill="#d9cba8" opacity=".2"><circle cx="900" cy="600" r="2"/><circle cx="840" cy="630" r="1.2"/><circle cx="300" cy="640" r="1.5"/></g>
    `);
  }

  function shrineArt() {
    return svgWrap(`
      <defs>
        <linearGradient id="shBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d0f0c"/><stop offset=".7" stop-color="#2a1510"/><stop offset="1" stop-color="#0d0806"/></linearGradient>
        <radialGradient id="shGlow"><stop offset="0" stop-color="#e6a35c" stop-opacity=".55"/><stop offset="1" stop-color="#e6a35c" stop-opacity="0"/></radialGradient>
        <linearGradient id="shAltar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a2418"/><stop offset="1" stop-color="#24110c"/></linearGradient>
        <filter id="shBlur"><feGaussianBlur stdDeviation="10"/></filter>
        <filter id="shSoft"><feGaussianBlur stdDeviation="3"/></filter>
      </defs>
      <rect width="1200" height="675" fill="url(#shBg)"/>
      <g stroke="#160b08" stroke-width="8" opacity=".8">
        <path d="M90 0 V675 M130 0 V675 M170 0 V675 M1030 0 V675 M1070 0 V675 M1110 0 V675"/>
        <path d="M70 120 H1130 M70 300 H1130 M70 480 H1130"/>
      </g>
      <g fill="#1b0c08" stroke="#3e1d13" stroke-width="2">
        <rect x="90" y="80" width="150" height="440"/><rect x="960" y="80" width="150" height="440"/>
      </g>
      <g stroke="#d4a45a" stroke-width="1" opacity=".25">
        <path d="M120 120 V460 M145 120 V460 M980 120 V460 M1005 120 V460"/>
      </g>
      <g transform="translate(250 80)">
        <rect x="0" y="0" width="120" height="250" fill="#b9a37f" opacity=".2" stroke="#5b422d"/>
        <path d="M20 30 H100 M20 50 H86 M20 70 H94 M20 90 H72" stroke="#d4a45a" stroke-width="2" opacity=".4"/>
        <text x="60" y="150" text-anchor="middle" fill="#d4a45a" font-size="28" opacity=".55" font-family="Georgia, serif">海</text>
      </g>
      <g transform="translate(820 80)">
        <rect x="0" y="0" width="120" height="250" fill="#b9a37f" opacity=".2" stroke="#5b422d"/>
        <path d="M20 30 H100 M20 50 H86 M20 70 H94 M20 90 H72" stroke="#d4a45a" stroke-width="2" opacity=".4"/>
        <text x="60" y="150" text-anchor="middle" fill="#d4a45a" font-size="28" opacity=".55" font-family="Georgia, serif">晏</text>
      </g>
      <path d="M0 520 H1200 V675 H0Z" fill="#120907"/>
      <path d="M260 390 H940 V520 H260Z" fill="url(#shAltar)" stroke="#5b3320" stroke-width="4"/>
      <path d="M280 390 H920 V408 H280Z" fill="#6b3b23" opacity=".5"/>
      <g fill="#2b1710" stroke="#6b4228" stroke-width="2">
        <rect x="320" y="356" width="60" height="34" rx="4"/><rect x="820" y="356" width="60" height="34" rx="4"/><rect x="560" y="350" width="80" height="40" rx="5"/>
      </g>
      <g fill="#d4a45a" opacity=".7"><circle cx="350" cy="346" r="4"/><circle cx="850" cy="346" r="4"/><circle cx="600" cy="340" r="4"/></g>
      <g stroke="#d4a45a" stroke-width="2" opacity=".5"><path d="M350 346 V326 M850 346 V326 M600 340 V320"/></g>
      <g fill="#f1c47c" opacity=".9"><circle cx="350" cy="322" r="4"/><circle cx="850" cy="322" r="4"/><circle cx="600" cy="316" r="4"/></g>
      <circle cx="350" cy="322" r="44" fill="url(#shGlow)"/><circle cx="850" cy="322" r="44" fill="url(#shGlow)"/><circle cx="600" cy="316" r="54" fill="url(#shGlow)"/>
      <g stroke="#c9bda2" opacity=".22" fill="none" stroke-width="7" filter="url(#shBlur)">
        <path d="M470 340 C450 280 500 250 480 190"/>
        <path d="M700 340 C680 280 730 250 710 190"/>
      </g>
      <g transform="translate(140 250)">
        <path d="M0 80 Q40 60 80 80 L70 110 H10Z" fill="#2b1a10" stroke="#6b4228" stroke-width="2"/>
        <path d="M30 76 C28 60 44 60 42 76" stroke="#c9bda2" stroke-width="2" fill="none" opacity=".4"/>
      </g>
      <g transform="translate(150 250) scale(.45)" fill="#151f1c" stroke="#6f8b7c" stroke-width="1.2">
        <path d="M12 3c-3.6 0-6 2.5-6 5.8 0 2.1.9 3.4.9 5.1 0 1.3-.9 2.2-.9 3.7 0 2 2.7 3.4 6 3.4s6-1.4 6-3.4c0-1.5-.9-2.4-.9-3.7 0-1.7.9-3 .9-5.1C18 5.5 15.6 3 12 3Z"/>
        <path d="M9 15.5l-2 4M15 15.5l2 4M12 16v4"/>
      </g>
      <g transform="translate(570 392)">
        <rect x="0" y="0" width="120" height="74" fill="#d8cdb4" stroke="#8f7d63" stroke-width="1" transform="rotate(-1)"/>
        <path d="M14 16 H106 M14 30 H88 M14 44 H102 M14 58 H72" stroke="#806d53" stroke-width="1" opacity=".6" transform="rotate(-1)"/>
      </g>
      <g transform="translate(660 500)">
        <rect x="0" y="0" width="100" height="58" fill="#2a1710" stroke="#6b4228" stroke-width="2"/>
        <circle cx="50" cy="28" r="9" fill="#1b0c08" stroke="#c9a66b" stroke-width="1" opacity=".8"/>
      </g>
      <g transform="translate(890 410)">
        <rect x="0" y="0" width="120" height="70" rx="5" fill="#1a1b17" stroke="#5d533d" stroke-width="2"/>
        <circle cx="22" cy="35" r="7" fill="#a83c32" opacity=".7"/><rect x="40" y="24" width="58" height="22" fill="#2e2d25"/>
        <circle cx="55" cy="35" r="5" fill="#d4a45a" opacity=".5"/>
      </g>
      <path d="M0 620 H1200 V675 H0Z" fill="#080504"/>
      <g fill="#d4a45a" opacity=".3"><circle cx="350" cy="288" r="1.2"/><circle cx="850" cy="286" r="1.4"/><circle cx="600" cy="280" r="1"/></g>
    `);
  }

  function dockArt() {
    return svgWrap(`
      <defs>
        <linearGradient id="dkBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#102328"/><stop offset=".6" stop-color="#17373a"/><stop offset="1" stop-color="#071416"/></linearGradient>
        <linearGradient id="dkSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b5a5a"/><stop offset="1" stop-color="#0b2427"/></linearGradient>
        <linearGradient id="dkShack" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2f332d"/><stop offset="1" stop-color="#171b18"/></linearGradient>
        <filter id="dkBlur"><feGaussianBlur stdDeviation="16"/></filter>
        <filter id="dkSoft"><feGaussianBlur stdDeviation="3"/></filter>
      </defs>
      <rect width="1200" height="675" fill="url(#dkBg)"/>
      <circle cx="930" cy="140" r="46" fill="#e8dfc8" opacity=".2"/>
      <circle cx="930" cy="140" r="76" fill="#e8dfc8" opacity=".06" filter="url(#dkBlur)"/>
      <path d="M0 300 H1200 V675 H0Z" fill="url(#dkSea)"/>
      <g stroke="#7ca79c" opacity=".24" fill="none">
        <path d="M0 330 Q120 320 240 330 T480 328 T720 332 T960 330 T1200 332" stroke-width="1.6"/>
        <path d="M0 365 Q120 355 240 365 T480 363 T720 367 T960 365 T1200 367" stroke-width="1.2"/>
        <path d="M0 405 Q120 395 240 405 T480 403 T720 407 T960 405 T1200 407" stroke-width="1"/>
      </g>
      <path d="M700 250 L980 250 L1020 520 L660 520Z" fill="#070f10" opacity=".4"/>
      <g transform="translate(720 170)">
        <rect x="0" y="0" width="330" height="250" fill="url(#dkShack)" stroke="#4b4b3e" stroke-width="4"/>
        <rect x="20" y="30" width="110" height="90" fill="#0c191a" stroke="#55513f" stroke-width="2"/>
        <path d="M20 30 L130 120 M130 30 L20 120" stroke="#55513f" stroke-width="1.5" opacity=".5"/>
        <rect x="180" y="32" width="120" height="180" fill="#121b19" stroke="#4b4b3e" stroke-width="2"/>
        <circle cx="240" cy="76" r="12" fill="#a83c32" opacity=".6"/>
        <path d="M240 88 V150" stroke="#4b4b3e" stroke-width="2"/>
        <path d="M180 180 H300" stroke="#4b4b3e" stroke-width="2"/>
      </g>
      <path d="M800 170 V70" stroke="#4b4b3e" stroke-width="4"/>
      <path d="M840 170 V52 M880 170 V86" stroke="#4b4b3e" stroke-width="3" opacity=".7"/>
      <circle cx="800" cy="68" r="4" fill="#a83c32" opacity=".8"><animate attributeName="opacity" values=".2;1;.2" dur="3.2s" repeatCount="indefinite"/></circle>
      <g transform="translate(250 330)">
        <rect x="0" y="0" width="180" height="120" fill="#2b2d26" stroke="#5a5847" stroke-width="3"/>
        <rect x="14" y="16" width="90" height="52" fill="#0c1110"/>
        <circle cx="42" cy="42" r="10" fill="#d4a45a" opacity=".4"/>
        <path d="M14 82 H158 M14 96 H122" stroke="#6f6a53" stroke-width="2" opacity=".6"/>
      </g>
      <path d="M0 610 L900 500 L1200 675 H0Z" fill="#14120d"/>
      <g stroke="#3e3425" stroke-width="3" opacity=".8">
        <path d="M0 610 L900 500 M60 640 L930 520 M140 670 L960 540"/>
        <path d="M240 590 L330 675 M410 568 L500 675 M580 545 L670 675 M750 522 L840 675"/>
      </g>
      <path d="M0 610 L900 500 L1200 675 H0Z" fill="#0b0c08" opacity=".25"/>
      <g transform="translate(590 400)">
        <rect x="0" y="0" width="140" height="90" fill="#1d211d" stroke="#4e4c3d" stroke-width="3"/>
        <rect x="10" y="10" width="120" height="70" fill="#0d1413"/>
        <path d="M10 45 H130 M70 10 V80" stroke="#4e4c3d" stroke-width="1.5"/>
      </g>
      <g transform="translate(820 440)">
        <rect x="0" y="0" width="120" height="80" fill="#2b2318" stroke="#6b573c" stroke-width="2"/>
        <path d="M0 20 H120 M0 60 H120" stroke="#6b573c" stroke-width="1" opacity=".5"/>
        <path d="M18 32 H90 M18 46 H72" stroke="#c9bda2" stroke-width="2" opacity=".3"/>
      </g>
      <g transform="translate(470 210)">
        <rect x="0" y="0" width="120" height="90" fill="#d8cdb4" opacity=".5" stroke="#6b573c" stroke-width="1" transform="rotate(-2)"/>
        <path d="M12 20 H108 M12 34 H88 M12 48 H102 M12 62 H74" stroke="#6b573c" stroke-width="1" opacity=".5" transform="rotate(-2)"/>
      </g>
      <g transform="translate(930 480)">
        <path d="M0 40 Q30 12 60 40 L50 90 H10Z" fill="#2f3a32" stroke="#5d6b5b" stroke-width="2"/>
        <path d="M20 42 Q30 28 40 42" stroke="#c9bda2" stroke-width="2" fill="none" opacity=".4"/>
      </g>
      <g fill="#7ca79c" opacity=".22"><circle cx="220" cy="500" r="2"/><circle cx="280" cy="540" r="1.2"/><circle cx="1060" cy="560" r="1.5"/></g>
      <path d="M0 640 H1200 V675 H0Z" fill="#080a07" opacity=".7"/>
    `);
  }

  function beachArt() {
    return svgWrap(`
      <defs>
        <linearGradient id="bcSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#07161b"/><stop offset=".58" stop-color="#12383c"/><stop offset="1" stop-color="#1b5656"/></linearGradient>
        <linearGradient id="bcSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c6866"/><stop offset=".45" stop-color="#16484a"/><stop offset="1" stop-color="#07181a"/></linearGradient>
        <radialGradient id="bcMoon"><stop offset="0" stop-color="#f4ecd6"/><stop offset=".62" stop-color="#ded4ba"/><stop offset="1" stop-color="#b8ad91"/></radialGradient>
        <filter id="bcBlur"><feGaussianBlur stdDeviation="24"/></filter>
        <filter id="bcSoft"><feGaussianBlur stdDeviation="5"/></filter>
      </defs>
      <rect width="1200" height="675" fill="url(#bcSky)"/>
      <circle cx="880" cy="150" r="58" fill="url(#bcMoon)"/>
      <circle cx="880" cy="150" r="96" fill="#f4ecd6" opacity=".1" filter="url(#bcBlur)"/>
      <g fill="#e9dfc7" opacity=".45">
        <circle cx="120" cy="90" r="1.2"/><circle cx="240" cy="150" r=".9"/><circle cx="360" cy="70" r="1.4"/><circle cx="520" cy="130" r=".8"/><circle cx="640" cy="60" r="1.1"/><circle cx="1020" cy="100" r="1.3"/><circle cx="1100" cy="220" r=".8"/>
      </g>
      <path d="M0 330 Q200 318 400 328 T800 326 T1200 332 V675 H0Z" fill="url(#bcSea)"/>
      <path d="M0 330 Q200 318 400 328 T800 326 T1200 332" fill="none" stroke="#9dc0b2" stroke-width="1.5" opacity=".32"/>
      <path d="M820 208 L940 208 L1060 675 L760 675Z" fill="#f4ecd6" opacity=".1" filter="url(#bcSoft)"/>
      <g stroke="#8fb6aa" fill="none" opacity=".24">
        <path d="M0 372 Q100 360 200 372 T400 370 T600 374 T800 372 T1000 375 T1200 372" stroke-width="1.5"/>
        <path d="M0 414 Q100 402 200 414 T400 412 T600 416 T800 414 T1000 417 T1200 414" stroke-width="1.2"/>
        <path d="M0 462 Q100 450 200 462 T400 460 T600 464 T800 462 T1000 465 T1200 462" stroke-width="1"/>
      </g>
      <path d="M0 540 C160 512 260 530 380 548 C500 566 620 560 740 548 C860 536 980 540 1100 552 C1140 556 1180 558 1200 556 V675 H0Z" fill="#0b1b1c"/>
      <path d="M0 575 C160 550 280 566 400 584 C520 602 660 592 780 580 C900 568 1030 576 1200 592 V675 H0Z" fill="#071213"/>
      <path d="M0 620 C200 600 380 614 560 628 C740 642 930 626 1120 610 L1200 675 H0Z" fill="#050d0e"/>
      <g transform="translate(650 315)">
        <path d="M0 160 C-2 110 4 78 14 58 C24 78 30 110 28 160Z" fill="#0a1312"/>
        <circle cx="14" cy="46" r="11" fill="#0a1312"/>
        <path d="M14 58 C-8 74 -14 104 -12 130 M14 58 C36 74 42 104 40 130" stroke="#0a1312" stroke-width="7" fill="none" stroke-linecap="round"/>
        <path d="M-12 130 L-18 160 M40 130 L46 160" stroke="#0a1312" stroke-width="5" stroke-linecap="round"/>
        <circle cx="14" cy="46" r="28" fill="#f4ecd6" opacity=".05" filter="url(#bcSoft)"/>
      </g>
      <path d="M650 475 C720 500 780 510 860 505" stroke="#071213" stroke-width="5" fill="none" opacity=".45" stroke-dasharray="2 9"/>
      <g transform="translate(250 500) rotate(-14)">
        <path d="M0 0 C8 -10 18 -8 24 0 L18 14 H4Z" fill="#7da39a" opacity=".5" stroke="#c9bda2" stroke-width="1"/>
        <path d="M8 0 V-14" stroke="#c9bda2" stroke-width="2" opacity=".6"/>
      </g>
      <g transform="translate(1000 368) scale(.45)" fill="#0e1a17" stroke="#6f8b7c" stroke-width="1.2" opacity=".8">
        <path d="M12 3c-3.6 0-6 2.5-6 5.8 0 2.1.9 3.4.9 5.1 0 1.3-.9 2.2-.9 3.7 0 2 2.7 3.4 6 3.4s6-1.4 6-3.4c0-1.5-.9-2.4-.9-3.7 0-1.7.9-3 .9-5.1C18 5.5 15.6 3 12 3Z"/>
        <path d="M9 15.5l-2 4M15 15.5l2 4M12 16v4"/>
      </g>
      <g fill="#d9cba8" opacity=".2"><circle cx="150" cy="600" r="1.4"/><circle cx="520" cy="620" r="1"/><circle cx="900" cy="610" r="1.7"/></g>
    `);
  }

  function ritualArt() {
    return svgWrap(`
      <defs>
        <linearGradient id="rtSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#080f14"/><stop offset=".55" stop-color="#132c30"/><stop offset="1" stop-color="#1d4342"/></linearGradient>
        <linearGradient id="rtSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#235152"/><stop offset="1" stop-color="#071416"/></linearGradient>
        <radialGradient id="rtFire"><stop offset="0" stop-color="#f2b45f" stop-opacity=".9"/><stop offset=".5" stop-color="#d06c36" stop-opacity=".35"/><stop offset="1" stop-color="#d06c36" stop-opacity="0"/></radialGradient>
        <filter id="rtBlur"><feGaussianBlur stdDeviation="16"/></filter>
        <filter id="rtSoft"><feGaussianBlur stdDeviation="4"/></filter>
      </defs>
      <rect width="1200" height="675" fill="url(#rtSky)"/>
      <circle cx="940" cy="122" r="48" fill="#e8dfc8" opacity=".34"/>
      <circle cx="940" cy="122" r="80" fill="#e8dfc8" opacity=".08" filter="url(#rtBlur)"/>
      <path d="M0 300 H1200 V675 H0Z" fill="url(#rtSea)"/>
      <path d="M0 300 H1200" stroke="#8fb6aa" stroke-width="1.2" opacity=".25"/>
      <g stroke="#8fb6aa" fill="none" opacity=".16">
        <path d="M0 340 Q120 330 240 340 T480 338 T720 342 T960 340 T1200 342" stroke-width="1.3"/>
        <path d="M0 385 Q120 375 240 385 T480 383 T720 387 T960 385 T1200 387" stroke-width="1"/>
      </g>
      <path d="M0 540 C180 512 320 530 460 548 C600 566 740 558 880 548 C1000 540 1100 544 1200 552 V675 H0Z" fill="#0a1616"/>
      <path d="M0 590 C200 570 380 590 560 606 C740 622 940 606 1200 586 V675 H0Z" fill="#060f10"/>
      <circle cx="610" cy="500" r="150" fill="url(#rtFire)" opacity=".6"/>
      <g transform="translate(590 470)">
        <path d="M0 80 C20 30 32 6 44 0 C50 32 66 48 78 80Z" fill="#d06c36" opacity=".75"/>
        <path d="M20 80 C28 48 38 36 44 28 C50 48 58 62 64 80Z" fill="#f2b45f" opacity=".8"/>
      </g>
      <g fill="#0a1211">
        <path d="M0 560 C60 520 120 540 160 590 L180 675 H0Z"/>
        <path d="M80 590 C130 540 190 550 230 600 L250 675 H60Z"/>
        <path d="M1040 570 C1090 530 1150 540 1200 590 V675 H1020Z"/>
      </g>
      <g fill="#07100f">
        ${Array.from({ length: 18 }).map((_, i) => {
          const x = 60 + i * 62 + (i % 3) * 9;
          const h = 86 + (i * 17) % 54;
          return `<path d="M${x} 560 C${x - 14} 520 ${x - 8} 490 ${x} 470 C${x + 8} 490 ${x + 14} 520 ${x + 18} 560Z"/><circle cx="${x}" cy="${455 - (i % 4) * 4}" r="${10 + (i % 3)}"/>`;
        }).join('')}
      </g>
      <g transform="translate(600 300)">
        <path d="M0 180 C-8 120 4 84 20 62 C36 84 44 120 38 180Z" fill="#0a1211"/>
        <circle cx="20" cy="48" r="15" fill="#0a1211"/>
        <path d="M20 64 L-24 -26 M20 64 L64 -22" stroke="#0a1211" stroke-width="12" stroke-linecap="round"/>
        <path d="M-24 -26 L-38 -46 M64 -22 L80 -42" stroke="#0a1211" stroke-width="8" stroke-linecap="round"/>
        <path d="M-8 180 L-16 220 M36 180 L46 220" stroke="#0a1211" stroke-width="9" stroke-linecap="round"/>
      </g>
      <g fill="#0b1211" opacity=".9">
        <path d="M320 420 V220 L340 220 V420Z"/><path d="M330 220 H510 L500 250 H330Z"/>
        <path d="M820 420 V220 L840 220 V420Z"/><path d="M830 220 H1010 L1000 250 H830Z"/>
      </g>
      <path d="M360 230 C390 250 420 250 450 230" stroke="#d4a45a" stroke-width="2" fill="none" opacity=".3"/>
      <path d="M860 230 C890 250 920 250 950 230" stroke="#d4a45a" stroke-width="2" fill="none" opacity=".3"/>
      <g fill="#d4a45a" opacity=".22">
        <circle cx="540" cy="120" r="1.5"/><circle cx="720" cy="86" r="1.2"/><circle cx="1080" cy="160" r="1.4"/>
      </g>
    `);
  }

  function crossingArt() {
    return svgWrap(`
      <defs>
        <linearGradient id="crSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a5f60"/><stop offset=".5" stop-color="#5d9b8f"/><stop offset=".72" stop-color="#c6ad7a"/><stop offset="1" stop-color="#163f43"/></linearGradient>
        <linearGradient id="crSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#174a4b"/><stop offset="1" stop-color="#0a2226"/></linearGradient>
        <radialGradient id="crDoor"><stop offset="0" stop-color="#fff5dc" stop-opacity=".95"/><stop offset=".45" stop-color="#f1d49c" stop-opacity=".45"/><stop offset="1" stop-color="#f1d49c" stop-opacity="0"/></radialGradient>
        <filter id="crBlur"><feGaussianBlur stdDeviation="18"/></filter>
        <filter id="crSoft"><feGaussianBlur stdDeviation="4"/></filter>
      </defs>
      <rect width="1200" height="675" fill="url(#crSky)"/>
      <path d="M0 0 H1200 V230 C1000 250 900 220 760 236 C620 252 480 226 340 240 C220 252 100 238 0 246Z" fill="#123d40" opacity=".95"/>
      <path d="M0 230 C180 214 300 236 470 226 C620 216 760 240 920 228 C1030 220 1120 226 1200 232" stroke="#cbe0d1" stroke-width="2" fill="none" opacity=".4"/>
      <g stroke="#cbe0d1" fill="none" opacity=".22">
        <path d="M0 60 Q140 46 280 60 T560 58 T840 62 T1120 60 T1280 62" stroke-width="1.2"/>
        <path d="M0 110 Q140 96 280 110 T560 108 T840 112 T1120 110 T1280 112" stroke-width="1"/>
      </g>
      <circle cx="820" cy="150" r="58" fill="#f4ecd6" opacity=".8"/>
      <circle cx="820" cy="150" r="92" fill="#f4ecd6" opacity=".16" filter="url(#crBlur)"/>
      <circle cx="360" cy="110" r="26" fill="#f4ecd6" opacity=".28"/>
      <circle cx="360" cy="110" r="44" fill="#f4ecd6" opacity=".08" filter="url(#crBlur)"/>
      <path d="M0 330 C180 310 300 332 460 322 C620 312 760 334 920 324 C1040 316 1130 322 1200 328 V675 H0Z" fill="url(#crSea)"/>
      <path d="M550 120 C540 250 540 420 560 600 L640 600 C660 420 660 250 650 120Z" fill="url(#crDoor)" opacity=".45"/>
      <path d="M585 150 C580 280 580 440 590 570 M620 150 C625 280 625 440 615 570" stroke="#fff5dc" stroke-width="2" fill="none" opacity=".5"/>
      <g stroke="#cbe0d1" fill="none" opacity=".2">
        <path d="M0 380 Q120 370 240 380 T480 378 T720 382 T960 380 T1200 382" stroke-width="1.4"/>
        <path d="M0 430 Q120 420 240 430 T480 428 T720 432 T960 430 T1200 432" stroke-width="1.1"/>
        <path d="M0 490 Q120 480 240 490 T480 488 T720 492 T960 490 T1200 492" stroke-width=".9"/>
      </g>
      <g fill="#0a1819" opacity=".9">
        ${Array.from({ length: 14 }).map((_, i) => {
          const x = 80 + i * 80 + (i % 2) * 13;
          const y = 540 + (i % 3) * 12;
          return `<path d="M${x} ${y} C${x - 13} ${y - 50} ${x - 7} ${y - 76} ${x} ${y - 92} C${x + 7} ${y - 76} ${x + 13} ${y - 50} ${x + 18} ${y}Z"/><circle cx="${x}" cy="${y - 106}" r="${9 + (i % 3)}"/>`;
        }).join('')}
      </g>
      <g fill="#ffe6a8" opacity=".75">
        ${Array.from({ length: 14 }).map((_, i) => {
          const x = 80 + i * 80 + (i % 2) * 13;
          const y = 540 + (i % 3) * 12 - 106;
          return `<circle cx="${x - 3}" cy="${y}" r="1.5"/><circle cx="${x + 4}" cy="${y}" r="1.5"/>`;
        }).join('')}
      </g>
      <g fill="#ffe6a8" opacity=".4">
        <circle cx="180" cy="280" r="1.2"/><circle cx="280" cy="360" r="1"/><circle cx="720" cy="260" r="1.4"/><circle cx="980" cy="340" r="1.1"/><circle cx="1080" cy="250" r="1.5"/>
      </g>
      <path d="M0 600 C200 580 380 606 560 620 C740 634 960 616 1200 596 V675 H0Z" fill="#071416" opacity=".8"/>
    `);
  }

  function endingArt(id) {
    if (id === 'sheep' || id === 'burn') return homeArt();
    if (id === 'shepherd') return shrineArt();
    if (id === 'light' || id === 'further') return crossingArt();
    return beachArt();
  }

  function tentaclesArt() {
    return `<svg viewBox="0 0 1200 800" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="ttA" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#2a0c0b"/><stop offset=".55" stop-color="#641f1b"/><stop offset="1" stop-color="#1c0707"/></linearGradient>
        <linearGradient id="ttB" x1="1" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#1b0808"/><stop offset=".5" stop-color="#4f1815"/><stop offset="1" stop-color="#260b0a"/></linearGradient>
        <filter id="ttBlur"><feGaussianBlur stdDeviation="6"/></filter>
      </defs>
      <g fill="none" stroke-linecap="round" opacity=".72">
        <path d="M-80 820 C120 680 150 520 80 380 C30 280 90 160 200 80" stroke="url(#ttA)" stroke-width="70"/>
        <path d="M-20 840 C180 720 240 590 210 470 C190 390 260 300 380 260" stroke="url(#ttA)" stroke-width="46" opacity=".7"/>
        <path d="M1280 820 C1080 700 1020 540 1090 390 C1140 280 1080 160 970 90" stroke="url(#ttB)" stroke-width="78"/>
        <path d="M1180 850 C1000 740 940 610 960 500 C980 410 900 320 790 290" stroke="url(#ttB)" stroke-width="44" opacity=".7"/>
      </g>
      <g fill="#e2b49c" opacity=".45">
        <ellipse cx="168" cy="170" rx="9" ry="4" transform="rotate(28 168 170)"/>
        <ellipse cx="214" cy="126" rx="7" ry="3" transform="rotate(18 214 126)"/>
        <ellipse cx="1002" cy="170" rx="9" ry="4" transform="rotate(-24 1002 170)"/>
        <ellipse cx="950" cy="118" rx="6" ry="3" transform="rotate(-12 950 118)"/>
      </g>
      <g fill="#d9a28d" opacity=".28">
        <circle cx="90" cy="740" r="13"/><circle cx="108" cy="680" r="11"/><circle cx="118" cy="620" r="10"/><circle cx="108" cy="560" r="8"/><circle cx="90" cy="500" r="7"/><circle cx="78" cy="440" r="6"/>
        <circle cx="1120" cy="750" r="14"/><circle cx="1100" cy="690" r="12"/><circle cx="1092" cy="630" r="10"/><circle cx="1104" cy="570" r="8"/><circle cx="1122" cy="510" r="7"/><circle cx="1130" cy="450" r="6"/>
      </g>
      <g fill="none" stroke="#f0d5b6" opacity=".18">
        <circle cx="600" cy="680" r="46"/><circle cx="600" cy="680" r="24"/><circle cx="600" cy="680" r="7"/>
      </g>
    </svg>`;
  }

  boot();
})();

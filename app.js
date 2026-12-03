(() => {
  const KEY = 'study-tracker-v1';
  const $ = id => document.getElementById(id);
  const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const DAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

  let state = load();
  let view = new Date(); view.setDate(1);

  function load() {
    try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.subjects) return s; } catch (e) {}
    return { subjects: [
      { id: 1, name: 'Mathematics', goal: 20 },
      { id: 2, name: 'Physics', goal: 15 },
      { id: 3, name: 'Reading', goal: 12 }
    ], checks: {}, theme: null, mode: 'month', bg: null, pattern: 'none' };
  }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} };
  const pad = n => String(n).padStart(2, '0');
  const esc = s => s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const keyOf = (id, y, m, d) => `${id}:${y}-${pad(m + 1)}-${pad(d)}`;
  const pct = (a, b) => b ? Math.round(a / b * 100) : 0;

  function compute() {
    const y = view.getFullYear(), m = view.getMonth();
    const n = new Date(y, m + 1, 0).getDate();
    const now = new Date();
    const isCur = now.getFullYear() === y && now.getMonth() === m;
    const today = isCur ? now.getDate() : (new Date(y, m, 1) > now ? 0 : 99);
    const perDay = Array(n + 1).fill(0);
    const perSub = state.subjects.map(s => {
      let c = 0;
      for (let d = 1; d <= n; d++) if (state.checks[keyOf(s.id, y, m, d)]) { c++; perDay[d]++; }
      return c;
    });
    let run = 0, best = 0, cur = 0;
    for (let d = 1; d <= n; d++) {
      run = perDay[d] ? run + 1 : 0;
      best = Math.max(best, run);
      if (d <= Math.min(today, n)) cur = run;
    }
    if (isCur && !perDay[today]) { // today not done yet doesn't break the streak
      let r = 0; for (let d = today - 1; d >= 1 && perDay[d]; d--) r++;
      cur = r;
    }
    return { y, m, n, today, isCur, perDay, perSub, best, cur };
  }

  function render() {
    const c = compute();
    const subs = state.subjects;
    $('title').textContent = `${MONTHS[c.m]} ${c.y}`;

    const goalTotal = subs.reduce((a, s) => a + s.goal, 0);
    const doneTotal = c.perSub.reduce((a, v) => a + v, 0);
    $('overall').textContent = Math.min(100, pct(doneTotal, goalTotal)) + '%';
    $('done').textContent = doneTotal;
    $('doneOf').textContent = `of ${goalTotal} planned sessions`;
    $('streak').textContent = c.cur;
    $('best').textContent = c.best;

    // daily bars
    let bars = '';
    for (let d = 1; d <= c.n; d++) {
      const p = pct(c.perDay[d], subs.length);
      bars += `<div class="bar${c.perDay[d] ? '' : ' empty'}${d === c.today ? ' now' : ''}" title="${d}: ${p}%">
        <i style="height:${Math.max(p, 2)}%"></i><span>${d}</span></div>`;
    }
    $('bars').style.gridTemplateColumns = `repeat(${c.n},1fr)`;
    $('bars').innerHTML = bars;

    // grid
    let h = '<thead><tr><th class="sub"></th>';
    for (let d = 1; d <= c.n; d++) {
      h += `<th class="${d === c.today ? 'now' : ''}">${d}<small>${DAYS[new Date(c.y, c.m, d).getDay()][0]}</small></th>`;
    }
    h += '<th class="meta">Progress</th></tr></thead><tbody>';
    if (!subs.length) h += `<tr><td colspan="${c.n + 2}" class="empty-note" style="padding:16px 0;text-align:left">No subjects yet. Add one above to start tracking.</td></tr>`;
    subs.forEach((s, i) => {
      h += `<tr><th class="sub" scope="row"><b>${esc(s.name)}<button class="rm" data-rm="${s.id}" aria-label="Remove ${esc(s.name)}">&times;</button></b>
        <small>${c.perSub[i]} / <input type="number" min="1" max="31" value="${s.goal}" data-goal="${s.id}" aria-label="Goal for ${esc(s.name)}" style="width:38px;border:0;border-bottom:1px solid var(--line);background:transparent;color:inherit;text-align:center;font:inherit"> days</small></th>`;
      for (let d = 1; d <= c.n; d++) {
        const on = state.checks[keyOf(s.id, c.y, c.m, d)];
        h += `<td class="d"><button class="cell${on ? ' on' : ''}" ${d > c.today ? 'disabled' : ''} data-s="${s.id}" data-d="${d}" aria-pressed="${!!on}" aria-label="${esc(s.name)}, day ${d}"></button></td>`;
      }
      const p = pct(c.perSub[i], s.goal);
      h += `<td class="meta">${p}%<div class="meter"><i style="width:${Math.min(p, 100)}%"></i></div></td></tr>`;
    });
    $('grid').innerHTML = h + '</tbody>';

    // weeks (7-day blocks)
    let w = '';
    for (let k = 0, start = 1; start <= c.n; k++, start += 7) {
      const end = Math.min(start + 6, c.n), len = end - start + 1;
      let done = 0;
      for (let d = start; d <= end; d++) done += c.perDay[d];
      const goal = Math.round(goalTotal * len / c.n);
      const p = pct(done, goal);
      w += `<div class="wk"><span>Week ${k + 1}</span><div class="meter"><i style="width:${Math.min(p, 100)}%"></i></div><span>${done} / ${goal}</span></div>`;
    }
    $('weeks').innerHTML = w;

    // progress: donut + per subject
    const p = Math.min(100, pct(doneTotal, goalTotal));
    $('donut').innerHTML = `<svg viewBox="0 0 36 36" role="img" aria-label="${p}% of monthly goal done">
      <circle class="tr" cx="18" cy="18" r="15.9155"/>
      <circle class="fg" cx="18" cy="18" r="15.9155" stroke-dasharray="${p} ${100 - p}"/></svg>
      <div><b>${p}%</b><span>${doneTotal} of ${goalTotal}</span></div>`;
    const ranked = subs.map((s, i) => ({ s, p: pct(c.perSub[i], s.goal) })).sort((a, b) => b.p - a.p);
    $('top').innerHTML = ranked.length
      ? ranked.map(r => `<li><span>${esc(r.s.name)}</span><em>${r.p}%</em></li>`).join('')
      : '<li class="empty-note">Nothing to rank yet.</li>';

    // today list
    const now = new Date();
    $('todayTitle').textContent = now.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
    $('todayList').innerHTML = subs.length ? subs.map((s, i) => {
      const on = state.checks[keyOf(s.id, now.getFullYear(), now.getMonth(), now.getDate())];
      return `<li><button class="${on ? 'done' : ''}" data-t="${s.id}" aria-pressed="${!!on}">
        <span class="box"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>
        <span><span class="nm">${esc(s.name)}</span><small>${monthCount(s)} / ${s.goal} days this month</small></span></button></li>`;
    }).join('') : '<li class="empty-note">No subjects yet. Switch to Month view to add one.</li>';
  }

  function monthCount(s) {
    const now = new Date(), pre = `${s.id}:${now.getFullYear()}-${pad(now.getMonth() + 1)}-`;
    return Object.keys(state.checks).filter(k => k.startsWith(pre)).length;
  }

  function applyMode() {
    document.body.dataset.mode = state.mode;
    $('vMonth').classList.toggle('on', state.mode === 'month');
    $('vToday').classList.toggle('on', state.mode === 'today');
  }
  function setMode(m) {
    state.mode = m;
    if (m === 'today') { view = new Date(); view.setDate(1); }
    save(); applyMode(); render();
  }

  // background customisation
  const PRESETS = ['#f2f3f5', '#efe9df', '#e3ebe4', '#e1ebf5', '#f3e4e6', '#13181f', '#0f1a2b', '#12201a'];
  const PATTERNS = {
    none: ['none', 'auto'],
    dots: ['radial-gradient(rgba(128,128,128,.28) 1px,transparent 1px)', '18px 18px'],
    grid: ['linear-gradient(rgba(128,128,128,.16) 1px,transparent 1px),linear-gradient(90deg,rgba(128,128,128,.16) 1px,transparent 1px)', '24px 24px'],
    lines: ['repeating-linear-gradient(45deg,rgba(128,128,128,.14) 0 1px,transparent 1px 12px)', 'auto']
  };
  function isDark(hex) {
    const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    return (0.299 * r + 0.587 * g + 0.114 * b) < 128;
  }
  function setTheme(t) {
    state.theme = t; document.documentElement.dataset.theme = t;
    $('darkToggle').checked = t === 'dark';
  }
  function applyBg() {
    const r = document.documentElement.style;
    if (state.bg) {
      r.setProperty('--bg', state.bg);
      r.setProperty('--on-bg', isDark(state.bg) ? '#e6e9ee' : '#1c2430');
    } else { r.removeProperty('--bg'); r.removeProperty('--on-bg'); }
    const [img, size] = PATTERNS[state.pattern] || PATTERNS.none;
    r.setProperty('--pat', img); r.setProperty('--pat-size', size);
    document.querySelectorAll('#swatches button').forEach(b => b.classList.toggle('on', b.dataset.c === state.bg));
    document.querySelectorAll('#patterns button').forEach(b => b.classList.toggle('on', b.dataset.p === state.pattern));
    if (state.bg) $('bgColor').value = state.bg;
  }
  function pickBg(c) {
    state.bg = c; setTheme(isDark(c) ? 'dark' : 'light'); save(); applyBg();
  }
  $('swatches').innerHTML = PRESETS.map(c => `<button type="button" data-c="${c}" style="background:${c}" aria-label="Background ${c}"></button>`).join('');
  $('swatches').addEventListener('click', e => { const b = e.target.closest('button'); if (b) pickBg(b.dataset.c); });
  $('bgColor').addEventListener('input', e => pickBg(e.target.value));
  $('patterns').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { state.pattern = b.dataset.p; save(); applyBg(); } });
  $('darkToggle').addEventListener('change', e => { setTheme(e.target.checked ? 'dark' : 'light'); save(); });
  $('resetBg').onclick = () => { state.bg = null; state.pattern = 'none'; save(); applyBg(); };
  $('custom').onclick = () => $('dlg').showModal();

  // events
  $('grid').addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.rm) {
      const s = state.subjects.find(x => x.id == t.dataset.rm);
      if (s && confirm(`Remove ${s.name}? Its history will be deleted.`)) {
        state.subjects = state.subjects.filter(x => x.id != s.id);
        Object.keys(state.checks).forEach(k => { if (k.startsWith(s.id + ':')) delete state.checks[k]; });
        save(); render();
      }
    } else if (t.dataset.s) {
      if (+t.dataset.d > compute().today) return;
      const k = keyOf(t.dataset.s, view.getFullYear(), view.getMonth(), t.dataset.d);
      state.checks[k] ? delete state.checks[k] : state.checks[k] = true;
      save(); render();
    }
  });
  $('todayList').addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t) return;
    const n = new Date(), k = keyOf(t.dataset.t, n.getFullYear(), n.getMonth(), n.getDate());
    state.checks[k] ? delete state.checks[k] : state.checks[k] = true;
    save(); render();
  });
  $('vMonth').onclick = () => setMode('month');
  $('vToday').onclick = () => setMode('today');
  $('grid').addEventListener('change', e => {
    if (!e.target.dataset.goal) return;
    const s = state.subjects.find(x => x.id == e.target.dataset.goal);
    s.goal = Math.min(31, Math.max(1, parseInt(e.target.value) || 1));
    save(); render();
  });
  $('add').addEventListener('submit', e => {
    e.preventDefault();
    const name = $('name').value.trim(); if (!name) return;
    state.subjects.push({ id: Date.now(), name, goal: Math.min(31, Math.max(1, parseInt($('goal').value) || 12)) });
    $('name').value = ''; save(); render();
  });
  const shift = n => { view.setMonth(view.getMonth() + n); render(); };
  $('prev').onclick = () => shift(-1);
  $('next').onclick = () => shift(1);
  if (state.theme) setTheme(state.theme);
  else $('darkToggle').checked = matchMedia('(prefers-color-scheme: dark)').matches;
  applyBg(); applyMode(); render();
})();

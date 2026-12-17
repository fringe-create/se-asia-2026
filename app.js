/* Where's Ab? Reads trip.yml, works out where he is right now, and draws the route.
   You should never need to edit this file: all trip details live in trip.yml.
   Tip: add ?now=2026-12-22T10:00 to the address to see the page as it will look then
   (time in Thailand/Vietnam). */
(() => {
  'use strict';

  /* ── small helpers ─────────────────────────────────────── */
  const $ = (s, r = document) => r.querySelector(s);
  const el = (tag, attrs = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else if (k === 'style') n.style.cssText = v;
      else n.setAttribute(k, v === true ? '' : v);
    }
    kids.flat().forEach((c) => c != null && c !== false && n.append(c));
    return n;
  };
  const SVGNS = 'http://www.w3.org/2000/svg';
  const sv = (tag, attrs = {}) => {
    const n = document.createElementNS(SVGNS, tag);
    for (const [k, v] of Object.entries(attrs)) if (v != null) n.setAttribute(k, v);
    return n;
  };
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const range = (v, a, b) => clamp((v - a) / (b - a));
  const smooth = (t) => t * t * (3 - 2 * t);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── drawings: the plane and the pin icons (24-unit grid, centred) ── */
  const PLANE = 'M0 -12 C1.3 -12 2 -10.6 2 -9 L2 -3.2 L11 2.2 L11 4.6 L2 2.6 L2 7.6 L4.6 9.6 L4.6 11.4 L0 10.4 L-4.6 11.4 L-4.6 9.6 L-2 7.6 L-2 2.6 L-11 4.6 L-11 2.2 L-2 -3.2 L-2 -9 C-2 -10.6 -1.3 -12 0 -12 Z';
  const ICONS = {
    peak: 'M-10 7 L-3.5 -4.5 L0 1 L3 -2.5 L10 7 Z M-3.5 -4.5 L-3.5 -10 L0.5 -8.6 L-3.5 -7.2',
    elephant: 'M-9 7 V0 C-9 -5 -5 -7 0 -7 C4 -7 6 -5 7 -2 C8 1 8 4 10 6 M-9 7 H-6 V3 M-3 3 V7 H0 V3 M3 3 V7 H6 V1 M1 -6 C-2 -5 -2 0 1 1 C3 1 4 -1 4 -3 M-9 0 C-10.5 0 -11 1.5 -11 3',
    balloon: 'M0 -11 C5.5 -11 8 -7 8 -3.5 C8 0.5 4 3.5 2.2 5.5 H-2.2 C-4 3.5 -8 0.5 -8 -3.5 C-8 -7 -5.5 -11 0 -11 Z M0 -11 C-3 -7 -3 1 -2.2 5.5 M0 -11 C3 -7 3 1 2.2 5.5 M-2.2 5.5 L-2.6 8 M2.2 5.5 L2.6 8 M-3 8 H3 V11 H-3 Z',
    temple: 'M0 -12 V-7.5 M-1.6 -9 H1.6 M-4 0 C-4 -4 -1.4 -5 0 -7.5 C1.4 -5 4 -4 4 0 Z M-7 0 H7 V3.5 H-7 Z M-10 3.5 H10 V7.5 H-10 Z',
    food: 'M-9.5 0 H9.5 C9.5 5 5.5 8 0 8 C-5.5 8 -9.5 5 -9.5 0 Z M3 -2 L9 -10 M6 -1 L11.5 -7.5 M-5 -3 C-6.5 -5 -3.5 -6 -5 -9 M-1 -3 C-2.5 -5 0.5 -6 -1 -9',
    waterfall: 'M-10 -9 H10 M-5 -9 V5 M-1 -9 V8 M3 -9 V4 M7 -9 V6 M-10 10 C-6 7.5 -2 7.5 0 9 C2 10.5 6 10.5 10 8.5',
    kayak: 'M-11.5 3 C-6 6.5 6 6.5 11.5 3 C6 0.5 -6 0.5 -11.5 3 Z M-7 -9 L7 9 M-9.5 -10 L-6.5 -10.5 L-5 -7.5 L-8 -7 Z M9.5 10 L6.5 10.5 L5 7.5 L8 7 Z',
    bike: 'M-6.5 4 m-4.5 0 a4.5 4.5 0 1 0 9 0 a4.5 4.5 0 1 0 -9 0 M6.5 4 m-4.5 0 a4.5 4.5 0 1 0 9 0 a4.5 4.5 0 1 0 -9 0 M-6.5 4 L-2.5 -4 H4.5 L6.5 4 M-2.5 -4 L0.5 4 L4.5 -4 M-4.5 -6.5 H-1 M4.5 -4 L3.5 -7.5 H6.5',
    boat: 'M-11.5 2 H11.5 L8.5 7 H-8.5 Z M-5 2 C-5 -4 5 -4 5 2 M0 -2.5 V-10 M-2 -10 H2',
    lantern: 'M0 -12 V-9.5 M-3 -9.5 H3 M-6 -5.5 C-6 -8.5 6 -8.5 6 -5.5 V3.5 C6 6.5 -6 6.5 -6 3.5 Z M-6 -1 H6 M-3 6 H3 M0 6.5 V11 M-1.6 11 H1.6',
    sunrise: 'M-11 5 H11 M-6.5 5 A6.5 6.5 0 0 1 6.5 5 M0 -10 V-6 M-8.5 -6.5 L-6 -4 M8.5 -6.5 L6 -4 M-7 9 H7',
    museum: 'M-10.5 -4.5 L0 -10.5 L10.5 -4.5 Z M-8 -2 V6 M-3 -2 V6 M3 -2 V6 M8 -2 V6 M-10.5 6 H10.5 V9 H-10.5 Z',
    glove: 'M-6 -6.5 C-6 -10.5 6 -10.5 6 -5 V2.5 C6 5.5 4 6.5 2 6.5 H-4 C-6 6.5 -7 5 -7 3 V-1 M-7 -1 C-9.5 -1 -9.5 -5 -6 -5 M-5 6.5 V10.5 H3 V6.5',
    star: 'M0 -10.5 L2.6 -3.4 L10 -3.2 L4.2 1.4 L6.3 8.6 L0 4.4 L-6.3 8.6 L-4.2 1.4 L-10 -3.2 L-2.6 -3.4 Z',
  };
  /** a small plane, pointing right, for use in text and flight strips */
  const planeIcon = (cls = 'plane-ico') => {
    const s = sv('svg', { class: cls, viewBox: '-12 -12 24 24', 'aria-hidden': 'true' });
    s.append(sv('path', { d: PLANE, transform: 'rotate(90)' }));
    return s;
  };

  /* ── dates ─────────────────────────────────────────────── */
  const offMin = (s) => {
    const m = /^([+-])(\d{2}):?(\d{2})$/.exec(String(s).trim());
    return m ? (m[1] === '-' ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3])) : 420;
  };
  const offStr = (min) => {
    const a = Math.abs(min);
    return `${min < 0 ? '-' : '+'}${String(Math.floor(a / 60)).padStart(2, '0')}:${String(a % 60).padStart(2, '0')}`;
  };
  const ymd = (v) => (v instanceof Date ? v.toISOString().slice(0, 10) : String(v).slice(0, 10));
  function parseWhen(s, defOff) {
    if (s instanceof Date) return { at: s, off: defOff };
    const m = /^(\d{4}-\d{2}-\d{2})[ T](\d{1,2}):(\d{2})\s*([+-]\d{2}:?\d{2})?$/.exec(String(s).trim());
    if (!m) throw new Error(`Couldn't read the time "${s}". Use the form 2026-12-20 13:25`);
    const off = m[4] ? offMin(m[4]) : defOff;
    return { at: new Date(`${m[1]}T${m[2].padStart(2, '0')}:${m[3]}:00${offStr(off)}`), off };
  }
  const wall = (t, off) => new Date(t.getTime() + off * 60000);
  const wallDay = (t, off) => ymd(wall(t, off));
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const dayLabel = (iso, withMonth = true) => {
    const d = new Date(`${iso}T12:00:00Z`);
    return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()}${withMonth ? ' ' + MONTHS[d.getUTCMonth()] : ''}`;
  };
  const hhmm = (w) => `${String(w.getUTCHours()).padStart(2, '0')}:${String(w.getUTCMinutes()).padStart(2, '0')}`;
  const ampm = (w) => {
    const h = w.getUTCHours(), m = w.getUTCMinutes();
    return `${((h + 11) % 12) + 1}${m ? ':' + String(m).padStart(2, '0') : ''}${h < 12 ? 'am' : 'pm'}`;
  };
  const dur = (ms) => {
    const m = Math.max(0, Math.round(ms / 60000));
    const h = Math.floor(m / 60);
    return h ? `${h}h ${String(m % 60).padStart(2, '0')}m` : `${m}m`;
  };
  function dateRange(a, b) {
    if (a === b) return dayLabel(a);
    const A = new Date(`${a}T12:00:00Z`), B = new Date(`${b}T12:00:00Z`);
    if (A.getUTCMonth() === B.getUTCMonth()) return `${dayLabel(a, false)} – ${dayLabel(b)}`;
    return `${dayLabel(a)} – ${dayLabel(b)}`;
  }
  const skyFor = (h) => (h >= 5 && h < 7 ? 'dawn' : h >= 7 && h < 17 ? 'day' : h >= 17 && h < 20 ? 'dusk' : 'night');
  const skyWords = { dawn: 'Early morning there', day: 'Daytime there', dusk: 'Evening there', night: 'Night-time there' };

  /* ── the trip model ────────────────────────────────────── */
  const AIRPORTS = {
    LAX: { city: 'Los Angeles', lat: 33.94, lon: -118.41 }, HKG: { city: 'Hong Kong', lat: 22.31, lon: 113.91 },
    BKK: { city: 'Bangkok', lat: 13.69, lon: 100.75 }, CNX: { city: 'Chiang Mai', lat: 18.77, lon: 98.96 },
    HAN: { city: 'Hanoi', lat: 21.22, lon: 105.81 }, DAD: { city: 'Da Nang', lat: 16.04, lon: 108.2 },
    SGN: { city: 'Ho Chi Minh City', lat: 10.82, lon: 106.66 }, HND: { city: 'Tokyo', lat: 35.55, lon: 139.78 },
  };
  function buildModel(raw) {
    const localOff = offMin(raw.local_offset || '+07:00');
    const airports = { ...AIRPORTS };
    Object.entries(raw.airports || {}).forEach(([k, v]) => { airports[k.toUpperCase()] = { ...(airports[k.toUpperCase()] || {}), ...v }; });
    const apt = (code) => airports[String(code || '').toUpperCase()] || { city: code || '?' };
    const stops = (raw.stops || []).map((s, i) => ({ ...s, i, name: s.label || s.city }));
    const byId = Object.fromEntries(stops.map((s) => [s.id, s]));
    const days = (raw.days || []).map((d) => ({
      ...d, date: ymd(d.date),
      big: Array.isArray(d.big) ? d.big : d.big ? [d.big] : [],
      pins: (Array.isArray(d.pins) ? d.pins : []).filter((p) => p && isFinite(p.lat) && isFinite(p.lon)),
    }));
    days.forEach((d) => { if (!byId[d.stop]) throw new Error(`Day ${d.date} says stop "${d.stop}", but there's no stop with that id.`); });
    stops.forEach((s) => {
      s.days = days.filter((d) => d.stop === s.id);
      s.first = s.days[0]?.date;
      s.last = s.days[s.days.length - 1]?.date;
    });
    const moves = (raw.moves || []).map((m) => {
      const L = parseWhen(m.leave, localOff), A = parseWhen(m.arrive, localOff);
      return { ...m, leave: L.at, leaveOff: L.off, arrive: A.at, arriveOff: A.off };
    }).sort((a, b) => a.leave - b.leave);
    const lastDay = days[days.length - 1]?.date || '';
    const flights = (raw.flights || []).map((f) => {
      const D = f.depart ? parseWhen(f.depart, localOff) : null, A = f.arrive ? parseWhen(f.arrive, localOff) : null;
      const date = D ? wallDay(D.at, D.off) : f.date ? ymd(f.date) : '';
      const arrLocal = A ? wallDay(A.at, localOff) : date;
      const st = stops.find((s) => s.first === arrLocal) || (arrLocal > lastDay ? null : stops.find((s) => s.first >= arrLocal));
      return {
        ...f, from: String(f.from || '').toUpperCase(), to: String(f.to || '').toUpperCase(), date,
        dep: D?.at, depOff: D?.off, arr: A?.at, arrOff: A?.off, stop: st ? st.id : 'home',
      };
    }).sort((a, b) => (a.dep ? +a.dep : Date.parse(a.date + 'T12:00:00Z')) - (b.dep ? +b.dep : Date.parse(b.date + 'T12:00:00Z')));
    const homeOff = moves.find((m) => m.from === 'home')?.leaveOff ?? flights[0]?.depOff ?? -480;
    return {
      traveller: raw.traveller || 'Ab', note: String(raw.note || '').trim(), updated: raw.updated ? ymd(raw.updated) : '',
      localOff, homeOff, stops, byId, days, moves, flights, apt,
    };
  }

  /** Where is he at instant t? */
  function whereAt(T, t) {
    const first = T.moves[0], last = T.moves[T.moves.length - 1];
    if (first && first.from === 'home' && t < first.leave) return { kind: 'before', off: T.homeOff, move: first };
    if (last && last.to === 'home' && t >= last.arrive) return { kind: 'home', off: T.homeOff, move: last };
    const today = wallDay(t, T.localOff);
    const moving = T.moves.find((m) => t >= m.leave && t < m.arrive);
    const air = T.flights.find((f) => f.dep && f.arr && t >= f.dep && t < f.arr);
    if (air) return { kind: 'air', off: air.arrOff, flight: air, move: moving, today };
    if (moving) {
      const inMove = T.flights.filter((f) => f.dep && f.arr && f.dep >= moving.leave && f.arr <= moving.arrive);
      const landed = inMove.filter((f) => f.arr <= t).pop();
      const next = inMove.find((f) => f.dep > t);
      if (landed && next) return { kind: 'layover', off: landed.arrOff, landed, flight: next, move: moving, today };
      return { kind: 'moving', off: T.localOff, move: moving, today };
    }
    const day = T.days.find((d) => d.date === today) || [...T.days].reverse().find((d) => d.date <= today) || T.days[0];
    let stop = T.byId[day.stop];
    const leavingLater = T.moves.find((m) => wallDay(m.leave, T.localOff) === today && t < m.leave && m.to === day.stop);
    if (leavingLater && T.byId[leavingLater.from]) stop = T.byId[leavingLater.from];
    return { kind: 'here', off: T.localOff, stop, day, today };
  }

  /* ── flights: status and the strip used everywhere ─────── */
  function flightStatus(f, t) {
    if (!f.dep || !f.arr) {
      const today = wallDay(t, T.localOff);
      if (today > f.date) return { kind: 'landed', text: 'Done', p: 1 };
      if (today === f.date) return { kind: 'tbc', text: 'Today · time set by the tour', p: 0 };
      return { kind: 'tbc', text: 'Time set by the tour', p: 0 };
    }
    if (t >= f.arr) return { kind: 'landed', text: 'Landed', p: 1 };
    if (t >= f.dep) {
      const p = (t - f.dep) / (f.arr - f.dep);
      return { kind: 'air', text: `In the air · ${dur(f.arr - t)} to go`, p };
    }
    const ms = f.dep - t, h = ms / 3600000;
    const text = h > 36 ? `In ${Math.round(h / 24)} days` : h >= 1 ? `Departs in ${dur(ms)}` : 'Boarding soon';
    return { kind: 'soon', text, p: 0 };
  }

  function flightStrip(f, t, cls = '') {
    const A = T.apt(f.from), B = T.apt(f.to);
    const st = flightStatus(f, t);
    const dW = f.dep ? wall(f.dep, f.depOff) : null, aW = f.arr ? wall(f.arr, f.arrOff) : null;
    const pct = (st.p * 100).toFixed(1);
    const arrDayDiff = dW && aW && ymd(dW) !== ymd(aW);
    const path = el('div', { class: 'flt__path' },
      el('span', { class: 'flt__track' }),
      el('span', { class: 'flt__done', style: `width:${pct}%` }),
      el('span', { class: 'flt__plane', style: `left:${pct}%` }, planeIcon()),
      el('span', { class: 'flt__dur mono', text: f.dep && f.arr ? dur(f.arr - f.dep) : '' }));
    return el('div', { class: `flt is-${st.kind} ${cls}`.trim() },
      el('div', { class: 'flt__top' },
        el('span', { class: 'flt__no', text: f.flight || 'Flight' }),
        f.airline ? el('span', { class: 'flt__air', text: f.airline }) : null,
        el('span', { class: 'flt__date mono', text: dayLabel(f.date) }),
        el('span', { class: 'flt__status mono', text: st.text })),
      el('div', { class: 'flt__route' },
        el('div', { class: 'flt__end' },
          el('b', { class: 'flt__code', text: f.from }),
          el('span', { class: 'flt__time', text: dW ? ampm(dW) : 'Time tbc' }),
          el('span', { class: 'flt__city', text: A.city })),
        path,
        el('div', { class: 'flt__end flt__end--to' },
          el('b', { class: 'flt__code', text: f.to }),
          el('span', { class: 'flt__time' }, aW ? ampm(aW) : 'Time tbc', arrDayDiff ? el('small', { text: ` ${dayLabel(ymd(aW), false)}` }) : null),
          el('span', { class: 'flt__city', text: B.city }))));
  }

  /* ── 1 · the "now" block ───────────────────────────────── */
  let T = null, NOW = null, NOW_SET = 0, map = null;
  const nowInstant = () => (NOW ? new Date(NOW.getTime() + (performance.now() - NOW_SET)) : new Date());

  function nextChange(fromIso, stopId) {
    const d = T.days.find((x) => x.date > fromIso && x.stop !== stopId);
    return d ? { stop: T.byId[d.stop], date: d.date } : null;
  }
  const L_city = (w) => (w.landed ? T.apt(w.landed.to).city : '');
  const stopFor = (f) => (f && T.byId[f.stop]) || null;

  function renderNow() {
    const t = nowInstant();
    const w = whereAt(T, t);
    const his = wall(t, w.off);
    document.documentElement.dataset.sky = skyFor(his.getUTCHours());
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = getComputedStyle(document.documentElement).getPropertyValue('--ground').trim() || '#0b1022';

    $('#now-his-time').textContent = hhmm(his);
    $('#now-his-day').textContent = `${dayLabel(ymd(his))} · ${skyWords[skyFor(his.getUTCHours())]}`;
    const youOff = -t.getTimezoneOffset();
    const you = wall(t, youOff);
    $('#now-your-time').textContent = hhmm(you);
    $('#now-your-day').textContent = dayLabel(ymd(you));
    $('#now-your-wrap').hidden = youOff === w.off;

    let kicker = '', place = '', country = '', sleep = '', today = '', next = '', jump = '#journey', pill = '';
    let sleepLabel = 'Sleeping tonight', todayLabel = 'Today', strip = null;
    const firstStop = T.stops[0];

    if (w.kind === 'before') {
      const L = wall(w.move.leave, w.move.leaveOff), A = wall(w.move.arrive, T.localOff);
      kicker = `${T.traveller} hasn't left yet. Still in`;
      place = 'Los Angeles';
      country = `Leaves for ${firstStop.country}`;
      todayLabel = 'Leaves';
      today = `${dayLabel(ymd(L))}, ${ampm(L)} from LAX. ${w.move.what}.`;
      sleepLabel = 'Lands';
      sleep = `${firstStop.city}, ${dayLabel(ymd(A))} at ${ampm(A)} local time`;
      next = `${firstStop.name}, ${firstStop.country}`;
      jump = '#trip-start';
      pill = 'Los Angeles';
      const f0 = T.flights.find((f) => f.dep && f.dep >= w.move.leave);
      if (f0) strip = f0;
    } else if (w.kind === 'home') {
      const A = wall(w.move.arrive, w.move.arriveOff);
      kicker = `${T.traveller} is back.`;
      place = 'Home';
      country = 'Los Angeles';
      todayLabel = 'Landed';
      today = `${dayLabel(ymd(A))}, ${ampm(A)} at LAX`;
      sleep = 'His own bed';
      next = 'Unpacking, probably';
      jump = '#trip-end';
      pill = 'Home';
    } else if (w.kind === 'air' || w.kind === 'layover') {
      const f = w.flight;
      const A = T.apt(f.from), B = T.apt(f.to);
      const dest = w.move ? T.byId[w.move.to] : stopFor(f);
      const aW = f.arr ? wall(f.arr, f.arrOff) : null, dW = f.dep ? wall(f.dep, f.depOff) : null;
      strip = f;
      if (w.kind === 'air') {
        kicker = `Right now ${T.traveller} is`;
        place = 'In the air';
        country = `${A.city} → ${B.city} · ${f.flight}${f.airline ? ', ' + f.airline : ''}`;
        sleepLabel = 'Lands';
        sleep = `${dayLabel(ymd(aW))} around ${ampm(aW)} ${B.city} time`;
        todayLabel = 'Flight';
        today = `Took off from ${A.city} at ${ampm(dW)}. ${dur(f.arr - t)} to go.`;
        const after = w.move ? T.flights.find((x) => x.dep && x.dep > f.arr && x.arr <= w.move.arrive) : null;
        next = after ? `Changes planes in ${B.city}, then on to ${T.apt(after.to).city}` : dest ? dest.name : 'Home to Los Angeles';
      } else {
        const L = T.apt(w.landed.to);
        kicker = `Right now ${T.traveller} is`;
        place = 'Changing planes';
        country = `At ${L.name || L.city + ' airport'}, ${L.city} · not leaving the airport`;
        sleepLabel = 'Next flight';
        sleep = `${f.flight} to ${B.city} at ${ampm(dW)}`;
        todayLabel = 'Then';
        today = `Lands in ${B.city} ${dayLabel(ymd(aW))} at ${ampm(aW)}.`;
        next = dest ? dest.name : 'Home to Los Angeles';
      }
      jump = dest ? `#stop-${dest.id}` : '#trip-end';
      if (!w.move && dest === null) jump = '#journey';
      if (w.move && w.move.from === 'home') jump = '#trip-start';
      pill = w.kind === 'air' ? place : `${L_city(w)} airport`;
    } else if (w.kind === 'moving') {
      const m = w.move, to = T.byId[m.to], from = T.byId[m.from];
      kicker = `Right now ${T.traveller} is`;
      place = /train/i.test(m.what || '') ? 'On the train' : 'On the road';
      country = `${from ? from.city : 'Los Angeles'} → ${to ? to.city : 'Los Angeles'}`;
      const A = wall(m.arrive, m.arriveOff);
      todayLabel = 'Journey';
      today = `${m.what}.`;
      sleepLabel = 'Arrives';
      sleep = `${dayLabel(ymd(A))} around ${ampm(A)} his time`;
      if (to) {
        const toDay = to.days.find((d) => d.date === wallDay(m.arrive, T.localOff));
        next = toDay ? `${to.name}. Sleeping at ${toDay.sleep}.` : to.name;
        jump = `#stop-${to.id}`;
      } else { next = 'Home to Los Angeles'; jump = '#trip-end'; }
      pill = place;
    } else {
      const s = w.stop, d = w.day;
      kicker = `Right now ${T.traveller} is in`;
      place = s.city;
      country = s.country + (s.label && s.label !== s.city && !/back/i.test(s.label) ? ` · ${s.label}` : '');
      sleep = d.sleep;
      today = d.plan || '';
      const fToday = T.flights.find((f) => f.dep && t < f.dep && wallDay(f.dep, T.localOff) === w.today);
      const leaving = T.moves.find((m) => m.from === s.id && t < m.leave && wallDay(m.leave, T.localOff) === w.today);
      if (fToday) {
        const L = wall(fToday.dep, fToday.depOff);
        next = `Flies to ${T.apt(fToday.to).city} at ${ampm(L)} (${fToday.flight})`;
        strip = fToday;
      } else if (leaving) {
        next = `${leaving.what}, leaving ${ampm(wall(leaving.leave, leaving.leaveOff))}`;
      } else {
        const n = nextChange(d.date, s.id);
        next = n ? `${n.stop.name}, ${dayLabel(n.date)}` : 'Home';
      }
      jump = `#stop-${s.id}`;
      pill = s.city;
    }

    $('#now-kicker').textContent = kicker;
    if ($('#now-place').textContent !== place) { $('#now-place').textContent = place; fitPlace(); }
    $('#now-country').textContent = country;
    $('#now-sleep-label').textContent = sleepLabel;
    $('#now-sleep').textContent = sleep;
    $('#now-today-label').textContent = todayLabel;
    $('#now-today').textContent = today;
    $('#now-next').textContent = next;
    $('#now-jump').setAttribute('href', jump);
    $('#nowpill').setAttribute('href', jump);
    $('#nowpill-place').textContent = pill;
    const nf = $('#now-flight');
    nf.hidden = !strip;
    nf.replaceChildren(strip ? flightStrip(strip, t, 'flt--hero') : '');

    const hereId = w.kind === 'here' ? w.stop.id : null;
    document.querySelectorAll('.stop').forEach((a) => a.classList.toggle('is-here', a.dataset.stop === hereId));
    document.querySelectorAll('.stop__days li').forEach((li) => li.classList.toggle('is-today', !!hereId && li.dataset.date === w.today && li.closest('.stop').dataset.stop === hereId));
    renderRail(t, w);
    renderFlightBoards(t);
    map && map.setHere(w);
  }

  /** Size the big place name to its width, by measuring. */
  function fitPlace() {
    const h = $('.now__place'), span = $('#now-place');
    const avail = $('.now__inner').clientWidth;
    h.style.fontSize = '100px';
    const w = span.getBoundingClientRect().width || 1;
    const max = Math.min(window.innerHeight * 0.3, 300);
    h.style.fontSize = `${Math.max(36, Math.min(max, (avail / w) * 100 * 0.995))}px`;
  }

  /* the rail: every stop as a segment sized by its days */
  let railBuilt = false;
  function renderRail(t, w) {
    const rail = $('#rail');
    const total = T.days.length;
    if (!railBuilt) {
      railBuilt = true;
      const bar = el('div', { class: 'rail__bar' });
      const labels = el('div', { class: 'rail__labels mono', 'aria-hidden': 'true' });
      let lastCountry = '';
      T.stops.forEach((s) => {
        const n = Math.max(1, s.days.length);
        bar.append(el('a', {
          class: 'rail__seg', href: `#stop-${s.id}`, style: `--days:${n}`, 'data-stop': s.id,
          'aria-label': `${s.name}, ${dateRange(s.first, s.last)}`, title: `${s.name} · ${dateRange(s.first, s.last)}`,
        }));
        const isCountry = s.country !== lastCountry;
        lastCountry = s.country;
        labels.append(el('span', { class: isCountry ? 'is-country' : 'is-city', style: `--days:${n}`, text: isCountry ? s.country : '' }));
      });
      rail.append(bar, labels, el('div', { class: 'rail__foot mono' }, el('span', { id: 'rail-day' }), el('span', { id: 'rail-home' })));
    }
    const idxToday = w.kind === 'here' ? T.days.findIndex((d) => d.date === w.today) : -1;
    const segs = [...rail.querySelectorAll('.rail__seg')];
    const hereI = w.kind === 'here' ? w.stop.i : -1;
    const toI = w.move && T.byId[w.move.to] ? T.byId[w.move.to].i : w.flight && stopFor(w.flight) ? stopFor(w.flight).i : T.stops.length;
    const lastDone = w.kind === 'home' ? T.stops.length : w.kind === 'before' ? 0 : w.kind === 'here' ? hereI : toI;
    segs.forEach((seg, i) => {
      seg.classList.toggle('is-here', i === hereI);
      seg.classList.toggle('is-done', i < lastDone && i !== hereI);
      seg.querySelector('.rail__marker')?.remove();
    });
    if (w.kind === 'here' && segs[hereI]) {
      const s = w.stop;
      const di = s.days.findIndex((d) => d.date === w.today);
      const lw = wall(t, T.localOff);
      const frac = clamp((Math.max(0, di) + (lw.getUTCHours() + lw.getUTCMinutes() / 60) / 24) / Math.max(1, s.days.length));
      segs[hereI].append(el('span', { class: 'rail__marker', style: `left:${(frac * 100).toFixed(2)}%` }));
    }
    $('#rail-day').textContent =
      w.kind === 'before' ? `${total}-day trip, starts ${dayLabel(T.days[0].date)}` :
      w.kind === 'home' ? 'Trip complete' : idxToday >= 0 ? `Day ${idxToday + 1} of ${total}` : 'Travelling';
    const last = T.moves[T.moves.length - 1];
    $('#rail-home').textContent = last && last.to === 'home' ? `Home ${dayLabel(ymd(wall(last.arrive, last.arriveOff)))}` : '';
  }

  /* flight lists: the board, plus strips inside stops; refreshed with the clock */
  function renderFlightBoards(t) {
    document.querySelectorAll('[data-flights]').forEach((box) => {
      const which = box.dataset.flights;
      const list = which === 'all' ? T.flights : T.flights.filter((f) => f.stop === which);
      const groups = which === 'all';
      const kids = [];
      let lastG = '';
      list.forEach((f) => {
        if (groups) {
          const g = f.stop === T.stops[0]?.id ? 'Getting there' : f.stop === 'home' ? 'Coming home' : 'On the way';
          if (g !== lastG) { kids.push(el('p', { class: 'flights__group mono', text: g })); lastG = g; }
        }
        kids.push(flightStrip(f, t, groups ? '' : 'flt--compact'));
      });
      box.replaceChildren(...kids);
    });
  }

  /* ── 2 · the stops ─────────────────────────────────────── */
  const BY = { plane: 'Arrives by plane', car: 'Arrives by car', train: 'Arrives by overnight train', boat: 'Arrives by road and ferry' };

  function buildStops() {
    const root = $('#stops');
    const first = T.moves[0], last = T.moves[T.moves.length - 1];
    const countries = [];
    T.stops.forEach((s) => {
      const c = countries.find((x) => x.name === s.country);
      if (c) c.last = s.last; else countries.push({ name: s.country, first: s.first, last: s.last });
    });
    $('#journey-dates').textContent = countries.map((c) => `${c.name} ${dateRange(c.first, c.last)}`).join('  ·  ');
    $('#journey-title').textContent = `${T.days.length} days, ${countries.length} ${countries.length === 1 ? 'country' : 'countries'}`;
    $('#journey-lede').textContent = `${T.stops.length} stops, from ${T.stops[0].city} to ${T.stops[T.stops.length - 1].city}. Scroll to follow the route. The orange line is the way he goes; dashes are flights.`;

    if (first && first.from === 'home') {
      const L = wall(first.leave, first.leaveOff), A = wall(first.arrive, first.arriveOff);
      root.append(el('div', { class: 'trip-edge trip-edge--start', id: 'trip-start' },
        el('p', { class: 'mono eyebrow', 'data-reveal': true, text: `${dayLabel(ymd(L))}, ${ampm(L)} · Los Angeles` }),
        el('h3', { 'data-reveal': true, text: 'Leaves home' }),
        el('p', { 'data-reveal': true, text: `${first.what}. Lands in ${T.stops[0].city} ${dayLabel(ymd(A))} at ${ampm(A)} local time.` }),
        el('div', { class: 'stop__flights', 'data-flights': T.stops[0].id })));
    }

    T.stops.forEach((s, si) => {
      const sleeps = [];
      s.days.forEach((d) => {
        const prev = sleeps[sleeps.length - 1];
        if (prev && prev.name === d.sleep) prev.to = d.date;
        else sleeps.push({ name: d.sleep, from: d.date, to: d.date });
      });
      const bigs = s.days.flatMap((d) => d.big.map((b) => ({ b, date: d.date })));
      const fl = T.flights.filter((f) => f.stop === s.id);
      const mv = T.moves.find((m) => m.to === s.id);
      let getting = null;
      if (fl.length && si > 0) getting = el('div', { class: 'stop__flights', 'data-flights': s.id });
      else if (fl.length) {
        const lf = fl[fl.length - 1];
        getting = el('p', { class: 'stop__by' }, planeIcon('plane-ico plane-ico--inline'), ` Lands ${ampm(wall(lf.arr, lf.arrOff))} on ${lf.flight} from ${T.apt(lf.from).city}`);
      } else if (mv) getting = el('p', { class: 'stop__by', text: `${mv.what}. Leaves ${ampm(wall(mv.leave, mv.leaveOff))}, arrives around ${ampm(wall(mv.arrive, mv.arriveOff))}.` });
      else if (s.by && BY[s.by]) getting = el('p', { class: 'stop__by', text: BY[s.by] });

      const article = el('article', { class: 'stop', id: `stop-${s.id}`, 'data-stop': s.id, 'aria-labelledby': `h-${s.id}` },
        el('p', { class: 'stop__when mono' },
          el('span', { text: dateRange(s.first, s.last) }),
          el('span', { text: `${s.days.length} ${s.days.length === 1 ? 'day' : 'days'}` }),
          el('span', { class: 'stop__country', text: s.country }),
          el('span', { class: 'here-tag', text: `${T.traveller} is here now` })),
        el('h2', { class: 'stop__city', id: `h-${s.id}`, text: s.name }),
        getting,
        el('dl', { class: 'stop__sleep' },
          el('dt', { class: 'mono', text: 'Sleeping at' }),
          sleeps.map((x) => el('dd', {}, String(x.name).replace(/ (\S+)$/, '\u00a0$1'), sleeps.length > 1 ? el('span', { text: dateRange(x.from, x.to) }) : null))),
        bigs.length ? el('ul', { class: 'stop__big', 'aria-label': 'Highlights' },
          bigs.map((x) => el('li', {}, x.b, el('small', { text: dayLabel(x.date, false) })))) : null,
        el('ol', { class: 'stop__days', 'aria-label': 'Day by day' },
          s.days.map((d) => el('li', { 'data-date': d.date }, el('time', { class: 'mono', datetime: d.date, text: dayLabel(d.date, false) }), el('span', { text: d.plan || '' })))),
        s.weather ? el('p', { class: 'stop__weather mono', text: `Weather · ${s.weather}` }) : null);
      [...article.children].forEach((c, i) => { c.setAttribute('data-reveal', ''); c.style.setProperty('--i', i); });
      root.append(article);
    });

    if (last && last.to === 'home') {
      const L = wall(last.leave, last.leaveOff), A = wall(last.arrive, last.arriveOff);
      root.append(el('div', { class: 'trip-edge trip-edge--end', id: 'trip-end' },
        el('p', { class: 'mono eyebrow', 'data-reveal': true, text: `${dayLabel(ymd(A))}, ${ampm(A)} · Los Angeles` }),
        el('h3', { 'data-reveal': true, text: 'Home' }),
        el('p', { 'data-reveal': true, text: `${last.what}. Leaves ${dayLabel(ymd(L))} at ${ampm(L)}, lands ${dayLabel(ymd(A))} at ${ampm(A)} Los Angeles time.` }),
        el('div', { class: 'stop__flights', 'data-flights': 'home' })));
    }

    $('#foot-updated').textContent = T.updated ? `Last updated by ${T.traveller} · ${dayLabel(T.updated)}` : '';
    if (T.note) {
      const n = $('#now-note');
      n.hidden = false;
      n.replaceChildren(el('span', { class: 'mono', text: `From ${T.traveller}${T.updated ? ' · ' + dayLabel(T.updated) : ''}` }), T.note);
    }
  }

  /* ── 3 · the map: a camera that follows the route ──────── */
  function buildMap() {
    const B = window.BASEMAP;
    const svg = $('#map');
    const K = B.scale, [TX, TY] = B.translate, ROT = B.rotate || 0;
    const DEG = (K * Math.PI) / 180; // map units per degree of longitude
    const P = (lon, lat) => {
      const l = ((((lon + ROT + 540) % 360) + 360) % 360) - 180;
      const p = (lat * Math.PI) / 180;
      return [TX + (K * l * Math.PI) / 180, TY - K * Math.log(Math.tan(Math.PI / 4 + p / 2))];
    };
    const defs = sv('defs');
    svg.append(defs);
    svg.setAttribute('viewBox', `0 0 ${B.width} ${B.height}`);
    svg.append(sv('path', { class: 'land', d: B.land }));
    svg.append(sv('path', { class: 'land-hi', d: B.th }));
    svg.append(sv('path', { class: 'land-hi', d: B.vn }));
    svg.append(sv('path', { class: 'borders', d: B.borders }));

    const labels = [
      ['THAILAND', 101.15, 15.4, 'ctry ctry--main near'], ['VIETNAM', 107.55, 14.1, 'ctry ctry--main near'],
      ['LAOS', 102.9, 19.0, 'ctry near'], ['CAMBODIA', 104.9, 12.75, 'ctry near'], ['MYANMAR', 96.6, 21.7, 'ctry near'],
      ['CHINA', 103.3, 23.6, 'ctry near'],
      ['Gulf of Thailand', 101.2, 10.0, 'sea-lbl near'], ['South China Sea', 112.5, 13.0, 'sea-lbl near'],
      ['Andaman Sea', 96.4, 12.0, 'sea-lbl near'], ['Gulf of Tonkin', 107.9, 19.4, 'sea-lbl near'],
      ['Pacific Ocean', -160, 24, 'sea-lbl far'], ['JAPAN', 137.5, 38.6, 'ctry far'], ['UNITED STATES', -100, 44, 'ctry far'],
    ];
    const gl = sv('g');
    labels.forEach(([txt, lon, lat, cls]) => {
      const [x, y] = P(lon, lat);
      const t = sv('text', { x, y, class: cls, 'text-anchor': 'middle' });
      t.textContent = txt;
      gl.append(t);
    });
    svg.append(gl);

    const pts = T.stops.map((s) => P(s.lon, s.lat));
    const n = pts.length;
    const arc = (a, b, bowMax, bowFrac = 0.22) => {
      const [x1, y1] = a, [x2, y2] = b, dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
      const bow = Math.min(bowFrac * len, bowMax);
      const cx = (x1 + x2) / 2 - (dy / len) * bow, cy = (y1 + y2) / 2 + (dx / len) * bow;
      return ` Q${cx.toFixed(2)} ${cy.toFixed(2)} ${x2.toFixed(2)} ${y2.toFixed(2)}`;
    };
    const chain = (list, bowMax, frac) => list.slice(1).reduce((d, p, i) => d + arc(list[i], p, bowMax, frac), `M${list[0][0].toFixed(2)} ${list[0][1].toFixed(2)}`);

    // legs between stops (dashes for flights, solid for the road), plus the flights in and out
    const gGhost = sv('g'), gLegs = sv('g');
    svg.append(gGhost, gLegs);
    let mid = 0;
    function makeLeg(d, air) {
      gGhost.append(sv('path', { class: 'ghost', d }));
      if (!air) {
        const p = sv('path', { class: 'leg', d, pathLength: 1, 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1 });
        gLegs.append(p);
        return { reveal: p, geo: p, air };
      }
      const id = `legmask-${mid++}`;
      const m = sv('mask', { id, maskUnits: 'userSpaceOnUse', x: -1e5, y: -1e5, width: 2e5, height: 2e5 });
      const r = sv('path', { class: 'leg-mask', d, pathLength: 1, 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1 });
      m.append(r);
      defs.append(m);
      const p = sv('path', { class: 'leg leg--air', d, mask: `url(#${id})` });
      gLegs.append(p);
      return { reveal: r, geo: p, air };
    }
    const legs = [];
    for (let i = 0; i < n - 1; i++) legs.push(makeLeg(chain([pts[i], pts[i + 1]], 3.5 * DEG), T.stops[i + 1].by === 'plane'));

    const inFlights = T.flights.filter((f) => f.stop === T.stops[0].id && T.apt(f.from).lat != null);
    const outFlights = T.flights.filter((f) => f.stop === 'home' && T.apt(f.to).lat != null);
    const aptPt = (c) => P(T.apt(c).lon, T.apt(c).lat);
    const inPts = inFlights.length ? [aptPt(inFlights[0].from), ...inFlights.slice(0, -1).map((f) => aptPt(f.to)), pts[0]] : null;
    const outPts = outFlights.length ? [pts[n - 1], ...outFlights.map((f) => aptPt(f.to))] : null;
    const intro = inPts ? makeLeg(chain(inPts, 1e9, 0.16), true) : null;
    const outro = outPts ? makeLeg(chain(outPts, 1e9, 0.16), true) : null;

    // airports on the long flights
    const gApt = sv('g');
    const aptCodes = [...new Set([...inFlights.map((f) => f.from), ...inFlights.slice(0, -1).map((f) => f.to), ...outFlights.map((f) => f.to)])];
    aptCodes.forEach((c) => {
      const [x, y] = aptPt(c);
      gApt.append(sv('circle', { class: 'apt-dot', cx: x, cy: y, r: 3 }));
      const t = sv('text', { class: 'stop-lbl apt-lbl', 'data-x': x, 'data-y': y, 'dominant-baseline': 'middle', 'text-anchor': x > pts[0][0] ? 'start' : 'end' });
      t.dataset.side = x > pts[0][0] ? '1' : '-1';
      t.textContent = T.apt(c).city;
      gApt.append(t);
    });
    svg.append(gApt);

    // pins: one per day item, shown when the scroll reaches its day
    const gPins = sv('g', { class: 'pins' });
    const pins = [];
    T.stops.forEach((s) => s.days.forEach((d, di) => d.pins.forEach((p) => {
      const [x, y] = P(p.lon, p.lat);
      const g = sv('g', { class: 'pin' });
      const lead = sv('line', { class: 'pin__lead' });
      const spot = sv('circle', { class: 'pin__spot', cx: x, cy: y, r: 1 });
      const badge = sv('g', { class: 'pin__badge' });
      badge.append(sv('circle', { class: 'pin__disc', r: 15 }));
      badge.append(sv('path', { class: 'pin__ico', d: ICONS[p.icon] || ICONS.star, transform: 'scale(0.72)' }));
      const label = sv('text', { class: 'pin__lbl', 'dominant-baseline': 'middle' });
      label.textContent = p.name;
      g.append(lead, spot, badge, label);
      gPins.append(g);
      pins.push({ s: s.i, di, nd: s.days.length, x, y, g, lead, spot, badge, label, sx: 0, sy: 0 });
    })));
    svg.append(gPins);

    // stop markers + labels (one label per place)
    const gStops = sv('g');
    const dots = [], lbls = [];
    const seen = new Map();
    T.stops.forEach((s, i) => {
      const [x, y] = pts[i];
      const dot = sv('circle', { class: `stop-dot${i === 0 || i === n - 1 ? ' keep-far' : ''}`, cx: x, cy: y, r: 5 });
      dots.push(dot);
      gStops.append(dot);
      const key = `${s.lat},${s.lon}`;
      if (seen.has(key)) { lbls.push(seen.get(key)); return; }
      const crowdRight = T.stops.some((o, j) => j !== i && `${o.lat},${o.lon}` !== key && pts[j][0] - x > 0 && pts[j][0] - x < 1.9 * DEG && Math.abs(pts[j][1] - y) < 0.5 * DEG);
      const t = sv('text', { class: `stop-lbl${i === 0 || i === n - 1 ? ' keep-far' : ''}`, 'text-anchor': crowdRight ? 'end' : 'start', 'dominant-baseline': 'middle' });
      t.textContent = s.city;
      t.dataset.side = crowdRight ? '-1' : '1';
      t.dataset.x = x; t.dataset.y = y;
      gStops.append(t);
      seen.set(key, t);
      lbls.push(t);
    });
    svg.append(gStops);
    const ring = sv('circle', { class: 'here-ring', r: 8, cx: -1e6, cy: -1e6 });
    const halo = sv('circle', { class: 'rider-halo', r: 14 });
    const core = sv('circle', { class: 'rider-core', r: 6 });
    const plane = sv('g', { class: 'plane' });
    plane.append(sv('path', { d: PLANE }));
    svg.append(ring, halo, core, plane);

    /* camera boxes, as centre + size so long zooms feel even */
    const bbox = (list) => [Math.min(...list.map((q) => q[0])), Math.min(...list.map((q) => q[1])), Math.max(...list.map((q) => q[0])), Math.max(...list.map((q) => q[1]))];
    const toBox = (b, pad, min) => {
      const cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
      return { cx, cy, w: Math.max(b[2] - b[0] + 2 * pad, min), h: Math.max(b[3] - b[1] + 2 * pad, min) };
    };
    const stopBox = pts.map((p, i) => {
      const own = T.stops[i].days.flatMap((d) => d.pins.map((q) => P(q.lon, q.lat)));
      return toBox(bbox([p, ...own]), 0.3 * DEG, 1.1 * DEG);
    });
    const unionBox = (a, b) => toBox(bbox([[a.cx - a.w / 2, a.cy - a.h / 2], [a.cx + a.w / 2, a.cy + a.h / 2], [b.cx - b.w / 2, b.cy - b.h / 2], [b.cx + b.w / 2, b.cy + b.h / 2]]), 0.4 * DEG, 0);
    const overview = toBox(bbox(pts), 1.5 * DEG, 0);
    const wide = (list) => { const b = bbox([...list, ...pts]); return toBox([b[0] - 4 * DEG, b[1], b[2] + 30 * DEG, b[3]], 7 * DEG, 0); };
    const pacIn = inPts ? wide(inPts) : overview;
    const pacOut = outPts ? wide(outPts) : overview;
    const mixBox = (a, b, t) => ({ cx: lerp(a.cx, b.cx, t), cy: lerp(a.cy, b.cy, t), w: a.w * Math.pow(b.w / a.w, t), h: a.h * Math.pow(b.h / a.h, t) });
    // stop i to stop i+1: pull out to frame both, then settle on the next
    const via = (a, b, t) => (t < 0.5 ? mixBox(a, unionBox(a, b), smooth(t * 2)) : mixBox(unionBox(a, b), b, smooth(t * 2 - 1)));

    let here = null;
    const setHere = (w) => { here = w; };
    const ptAt = (leg, k) => {
      const L = leg.geo.getTotalLength();
      const a = leg.geo.getPointAtLength(L * k), b = leg.geo.getPointAtLength(Math.min(L, L * k + 0.5));
      const c = k > 0.99 ? leg.geo.getPointAtLength(L * k - 0.5) : null;
      const ang = c ? Math.atan2(a.y - c.y, a.x - c.x) : Math.atan2(b.y - a.y, b.x - a.x);
      return { x: a.x, y: a.y, deg: (ang * 180) / Math.PI + 90 };
    };
    const reveal = (leg, v) => { if (leg) leg.reveal.style.strokeDashoffset = String(1 - v); };

    function frame(u, vw, vh) {
      // u: -1 = the flight from home, 0..n-1 = at stop i, n = whole route, n+1 = the flight home
      let box, rider = null, flying = false, atStop;
      if (u < 0) {
        const k = smooth(range(u, -0.92, -0.4));
        box = u < -0.4 ? pacIn : mixBox(pacIn, stopBox[0], smooth(range(u, -0.4, 0)));
        reveal(intro, k);
        if (intro && k > 0 && k < 1) { rider = ptAt(intro, k); flying = true; } else rider = k >= 1 || !intro ? { x: pts[0][0], y: pts[0][1] } : { x: inPts[0][0], y: inPts[0][1] };
        atStop = k >= 1 ? 0 : -1;
      } else if (u < n) {
        reveal(intro, 1);
        const i = Math.floor(u), f = u - i;
        const last = i >= n - 1;
        const k = last ? 0 : smooth(range(f, 0.5, 0.95));
        box = last ? stopBox[n - 1] : via(stopBox[i], stopBox[i + 1], range(f, 0.45, 1));
        legs.forEach((l, j) => reveal(l, j < i ? 1 : j === i ? k : 0));
        if (!last && legs[i] && k > 0 && k < 1) { rider = ptAt(legs[i], k); flying = legs[i].air; } else { const at = k >= 1 ? i + 1 : i; rider = { x: pts[at][0], y: pts[at][1] }; }
        atStop = k >= 0.5 ? i + 1 : i;
        reveal(outro, 0);
      } else {
        reveal(intro, 1);
        legs.forEach((l) => reveal(l, 1));
        atStop = n - 1;
        if (u <= n + 1) box = mixBox(stopBox[n - 1], overview, smooth(range(u, n, n + 0.8)));
        else box = mixBox(overview, pacOut, smooth(range(u, n + 1, n + 1.45)));
        const k = smooth(range(u, n + 1.3, n + 1.95));
        reveal(outro, k);
        if (outro && k > 0 && k < 1) { rider = ptAt(outro, k); flying = true; } else rider = k >= 1 && outPts ? { x: outPts[outPts.length - 1][0], y: outPts[outPts.length - 1][1] } : { x: pts[n - 1][0], y: pts[n - 1][1] };
      }

      // fit the box to the screen's shape
      const aspect = vw / vh;
      let bw = box.w, bh = box.h;
      if (bw / bh < aspect) bw = bh * aspect; else bh = bw / aspect;
      let x0 = box.cx - bw / 2, y0 = box.cy - bh / 2;
      // never show past the edge of the base map
      if (bh <= B.height) y0 = clamp(y0, 0, B.height - bh);
      if (bw <= B.width) x0 = clamp(x0, 0, B.width - bw);
      svg.setAttribute('viewBox', `${x0.toFixed(2)} ${y0.toFixed(2)} ${bw.toFixed(2)} ${bh.toFixed(2)}`);
      const unit = bw / vw;
      svg.style.setProperty('--u', unit.toFixed(5));
      const far = unit > 0.12 * DEG; // zoomed out past south-east Asia
      svg.classList.toggle('is-far', far);
      svg.classList.toggle('is-near', unit < 0.012 * DEG);

      // the rider: a plane on flights, a dot on the ground
      plane.style.display = flying ? '' : 'none';
      halo.style.display = core.style.display = flying ? 'none' : '';
      if (flying) plane.setAttribute('transform', `translate(${rider.x.toFixed(2)} ${rider.y.toFixed(2)}) rotate(${rider.deg.toFixed(1)}) scale(${(unit * 1.15).toFixed(5)})`);
      else {
        halo.setAttribute('cx', rider.x); halo.setAttribute('cy', rider.y); halo.setAttribute('r', 15 * unit);
        core.setAttribute('cx', rider.x); core.setAttribute('cy', rider.y); core.setAttribute('r', 6 * unit);
      }
      dots.forEach((d, i) => {
        d.setAttribute('r', 5 * unit);
        d.classList.toggle('is-done', i <= atStop);
        d.classList.toggle('is-here', !!(here && here.kind === 'here' && here.stop.i === i));
      });
      gApt.querySelectorAll('.apt-dot').forEach((c) => c.setAttribute('r', 3.5 * unit));
      [...lbls, ...gApt.querySelectorAll('.apt-lbl')].forEach((t) => {
        if (!t) return;
        t.setAttribute('x', Number(t.dataset.x) + Number(t.dataset.side) * 12 * unit);
        t.setAttribute('y', t.dataset.y);
      });
      T.stops.forEach((s, i) => lbls[i] && lbls[i].classList.toggle('is-future', i > atStop && !T.stops.slice(0, Math.max(0, atStop) + 1).some((o) => o.lat === s.lat && o.lon === s.lon)));
      if (here && here.kind === 'here') {
        const [hx, hy] = pts[here.stop.i];
        ring.setAttribute('cx', hx); ring.setAttribute('cy', hy); ring.setAttribute('r', 9 * unit);
      } else ring.setAttribute('cx', -1e6);

      layoutPins(u, unit, far, x0, vw);

      const s = T.stops[clamp(atStop, 0, n - 1)];
      const txt = u < -0.4 ? (inPts ? `Los Angeles → ${T.stops[0].city}` : `${n} stops`) :
        u > n + 1.2 ? 'Flying home' : u >= n ? 'The whole route' :
        `${s.lat.toFixed(2)}°N ${s.lon.toFixed(2)}°E · ${s.name}`;
      const ro = $('#map-readout');
      if (ro.textContent !== txt) ro.textContent = txt;
      $('#map-progress').style.transform = `scaleX(${range(u, -1, n + 2).toFixed(4)})`;
    }

    /* pins appear day by day while a stop is on screen, then stay as quiet marks */
    function layoutPins(u, unit, far, x0, vw) {
      const small = vw < 600;
      const bs = small ? 0.84 : 1; // badge scale
      const live = [];
      pins.forEach((p) => {
        const local = u - p.s; // 0 = arriving at this stop
        const appear = 0.04 + (0.42 * p.di) / Math.max(1, p.nd);
        let state = 'off';
        if (!far && local >= appear - 0.02) state = local > 0.75 ? 'past' : 'on';
        p.g.dataset.state = state;
        if (state === 'off') return;
        p.sx = p.x / unit; p.sy = p.y / unit; // screen px
        p.ox = p.sx; p.oy = p.sy;
        live.push(p);
      });
      // nudge badges apart and off the town dots, then draw a lead line back to the real spot
      const R = small ? 15 : 17;
      const fixed = [];
      pts.forEach(([x, y], i) => {
        fixed.push([x / unit, y / unit]);
        const t = lbls[i];
        if (!t || t.classList.contains('is-future')) return;
        const side = Number(t.dataset.side), len = t.textContent.length * 8.5;
        for (let d = 24; d < len + 14; d += 16) fixed.push([x / unit + side * d, y / unit]);
      });
      for (let it = 0; it < 24; it++) {
        for (let a = 0; a < live.length; a++) {
          const A = live[a];
          for (let b = a + 1; b < live.length; b++) {
            const Bp = live[b];
            let dx = Bp.sx - A.sx, dy = Bp.sy - A.sy, d = Math.hypot(dx, dy);
            if (d < 2 * R + 4) {
              if (d < 0.01) { dx = 1; dy = 0.3; d = 1; }
              const push = (2 * R + 4 - d) / 2;
              A.sx -= (dx / d) * push; A.sy -= (dy / d) * push;
              Bp.sx += (dx / d) * push; Bp.sy += (dy / d) * push;
            }
          }
          fixed.forEach(([fx, fy]) => {
            let dx = A.sx - fx, dy = A.sy - fy, d = Math.hypot(dx, dy);
            if (d < R + 12) {
              if (d < 0.01) { dx = -0.7; dy = -0.7; d = 1; }
              const push = R + 12 - d;
              A.sx += (dx / d) * push; A.sy += (dy / d) * push;
            }
          });
        }
      }
      live.forEach((p) => {
        const x = p.sx * unit, y = p.sy * unit;
        p.badge.setAttribute('transform', `translate(${x.toFixed(3)} ${y.toFixed(3)}) scale(${(unit * bs).toFixed(5)})`);
        const moved = Math.hypot(p.sx - p.ox, p.sy - p.oy) > 16;
        p.lead.style.display = p.spot.style.display = moved ? '' : 'none';
        if (moved) {
          p.lead.setAttribute('x1', p.x); p.lead.setAttribute('y1', p.y);
          p.lead.setAttribute('x2', x); p.lead.setAttribute('y2', y);
          p.spot.setAttribute('r', 2.2 * unit);
        }
        // label beside the badge, on the side with room
        const sxView = (x - x0) / unit;
        const tw = p.label.getComputedTextLength() / unit;
        const fits = (r) => (r ? sxView + 22 * bs + tw < vw - 6 : sxView - 22 * bs - tw > 6);
        const clear = (r) => !live.some((o) => o !== p && Math.abs(o.sy - p.sy) < R + 6 &&
          (r ? o.sx > p.sx && o.sx - R < p.sx + 22 * bs + tw : o.sx < p.sx && o.sx + R > p.sx - 22 * bs - tw));
        let right = p.sx >= p.ox - 1;
        if (!fits(right) || (!clear(right) && fits(!right) && clear(!right))) right = !right;
        p.label.setAttribute('x', x + (right ? 1 : -1) * 22 * bs * unit);
        p.label.setAttribute('y', y);
        p.label.setAttribute('text-anchor', right ? 'start' : 'end');
      });
    }
    return { frame, setHere };
  }

  /* ── scroll: one loop drives the map ───────────────────── */
  let lenis = null;
  let goTo = () => false;
  function startScroll() {
    // Phones and tablets keep native scrolling (it's what thumbs expect) and only redraw when the
    // page actually moves. Mouse and trackpad get Lenis smoothing.
    const coarse = matchMedia('(pointer: coarse)').matches;
    if (!reduced && !coarse && window.Lenis) lenis = new window.Lenis({ lerp: 0.09, smoothWheel: true, wheelMultiplier: 0.9 });
    const mapBox = $('.journey__map');
    const svg = $('#map');
    const arts = [...document.querySelectorAll('.stop')];
    const intro = $('.journey__intro');
    const endEl = $('#trip-end');
    const pill = $('#nowpill');
    let lastKey = '';
    const n = arts.length;
    const render = () => {
      const vh = window.innerHeight;
      const wide = window.innerWidth >= 900;
      const mapRect = mapBox.getBoundingClientRect();
      const focus = wide ? vh * 0.5 : mapRect.height + (vh - mapRect.height) * 0.35;
      const tops = arts.map((a) => a.getBoundingClientRect().top);
      const endR = endEl ? endEl.getBoundingClientRect() : null;
      const endTop = endR ? endR.top : arts.length ? arts[n - 1].getBoundingClientRect().bottom : 0;
      const endLen = endR ? Math.max(endR.height - vh * 0.3, vh * 0.6) : vh;
      let u;
      if (!n) u = -1;
      else if (focus < tops[0]) u = -1 + range(focus, intro.getBoundingClientRect().top + vh * 0.1, tops[0]);
      else if (focus >= endTop) u = n + 2 * range(focus, endTop, endTop + endLen);
      else {
        u = n - 0.001;
        for (let i = 0; i < n; i++) {
          const next = i + 1 < n ? tops[i + 1] : endTop;
          if (focus < next) { u = i + Math.min(0.999, range(focus, tops[i], next)); break; }
        }
      }
      const key = `${u.toFixed(4)}|${mapRect.width}|${mapRect.height}`;
      if (key !== lastKey) {
        lastKey = key;
        map.frame(u, svg.clientWidth || mapRect.width, svg.clientHeight || mapRect.height);
      }
      pill.classList.toggle('is-on', $('#now').getBoundingClientRect().bottom < vh * 0.25);
    };
    if (lenis) {
      const loop = (time) => { lenis.raf(time); render(); requestAnimationFrame(loop); };
      requestAnimationFrame(loop);
    } else {
      let queued = false;
      const queue = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; render(); }); } };
      addEventListener('scroll', queue, { passive: true });
      addEventListener('resize', queue);
      queue();
    }

    goTo = (hash, instant) => {
      const target = hash && document.querySelector(hash);
      if (!target) return false;
      const wide = window.innerWidth >= 900;
      const inJourney = !!target.closest('.journey__stops');
      const offset = inJourney && !wide ? -mapBox.offsetHeight + 1 : 0;
      if (lenis) lenis.scrollTo(target, { offset, duration: instant ? 0 : 1.6, immediate: !!instant });
      else window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY + offset, behavior: instant || reduced ? 'auto' : 'smooth' });
      return true;
    };
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (!a) return;
      if (!goTo(a.getAttribute('href'))) return;
      e.preventDefault();
      history.replaceState(null, '', a.getAttribute('href'));
    });
  }

  function watchReveals() {
    const show = (n) => n.classList.add('is-in');
    if (!('IntersectionObserver' in window)) { document.querySelectorAll('[data-reveal]').forEach(show); return; }
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('[data-reveal]').forEach((n) => io.observe(n));
    setTimeout(() => document.querySelectorAll('[data-reveal]').forEach((n) => { if (n.getBoundingClientRect().top < innerHeight) show(n); }), 1800);
  }

  function showError(msg) {
    document.documentElement.classList.remove('js');
    $('#now-kicker').textContent = 'The trip details could not be loaded';
    $('#now-place').textContent = 'Hmm.';
    fitPlace();
    $('.now__facts').after(el('p', { class: 'error' }, `${msg} (If you're Ab: check trip.yml for a typo, often a missing space or an unquoted colon.)`));
  }

  /* ── go ────────────────────────────────────────────────── */
  async function main() {
    const q = new URLSearchParams(location.search).get('now');
    try {
      const res = await fetch('trip.yml', { cache: 'no-cache' });
      if (!res.ok) throw new Error(`trip.yml answered ${res.status}.`);
      T = buildModel(window.jsyaml.load(await res.text()));
      if (q) { NOW = parseWhen(q.replace('T', ' '), T.localOff).at; NOW_SET = performance.now(); }
    } catch (err) {
      showError(err.message || String(err));
      return;
    }
    buildStops();
    map = buildMap();
    renderNow();
    watchReveals();
    startScroll();
    setInterval(renderNow, 20000);
    document.fonts?.ready.then(fitPlace);
    let rz = 0;
    addEventListener('resize', () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(fitPlace); });
    if (location.hash) {
      // jump once now, and again once fonts have settled the layout
      setTimeout(() => goTo(location.hash, true), 60);
      document.fonts?.ready.then(() => setTimeout(() => goTo(location.hash, true), 120));
    }
  }
  main();
})();

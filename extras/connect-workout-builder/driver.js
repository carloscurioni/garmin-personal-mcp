// Garmin Connect web: build, save and schedule running workouts by driving the page UI.
// Paste into the page console (or inject with a browser-automation tool) on
// https://connect.garmin.com/app/workout/create/running , then call __gw.make(name, steps, dates).
// Step spec: {t:'wu'|'run'|'rec'|'cd', d:{km}|{sec}|{}, g:{pace:[fastSec,slowSec]}|{hr:[lo,hi]}|undefined, n:'note'}
// Repeat spec: {rep:n, steps:[spec, spec]}
(() => {
  const W = ms => new Promise(r => setTimeout(r, ms));
  const nsI = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  const nsT = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
  const ev = (e, t) => e.dispatchEvent(new Event(t, { bubbles: true }));
  const commit = async el => { ev(el, 'change'); el.dispatchEvent(new FocusEvent('blur', { bubbles: true })); el.dispatchEvent(new FocusEvent('focusout', { bubbles: true })); await W(120); };
  const set = async (el, v) => { el.focus(); nsI.call(el, String(v)); ev(el, 'input'); await W(60); await commit(el); };
  // minutes/seconds fields only accept digit-by-digit entry
  const num2 = async (el, n) => { const s = String(n).padStart(2, '0'); el.focus(); nsI.call(el, ''); ev(el, 'input'); await W(40); nsI.call(el, s[0]); ev(el, 'input'); await W(40); nsI.call(el, s); ev(el, 'input'); await W(60); await commit(el); };
  // final minutes go in as a single digit: a leading 0 makes 0:00, which the page rejects
  const numM = async (el, n) => { el.focus(); nsI.call(el, ''); ev(el, 'input'); await W(40); nsI.call(el, String(n)); ev(el, 'input'); await W(60); await commit(el); };
  const btn = t => [...document.querySelectorAll('button')].find(b => b.offsetParent && b.innerText.trim() === t);
  const ed = () => document.querySelector('[class*=stepEditOpenWrapper]');
  const ro = () => [...document.querySelectorAll('[class*=WorkoutStep_stepReadOnlyWrapper]')];
  const grp = (id, n) => { const all = [...ed().querySelectorAll('input')]; const i = all.findIndex(x => x.id === id); return all.slice(i, i + n); };
  const pick = async (id, label) => {
    const b = document.getElementById(id); if (b.innerText.trim() === label) return;
    b.click(); await W(300);
    const o = [...document.getElementById(id + '-listbox').querySelectorAll('[role=option],li')].find(x => x.innerText.trim() === label);
    if (!o) throw new Error('option not found: ' + label); o.click(); await W(500);
  };
  const TYPE = { wu: 'Warm up', run: 'Run', rec: 'Recover', cd: 'Cool down' };
  const editOpen = async s => {
    for (let i = 0; i < 20 && !ed(); i++) await W(150);
    await pick('select-details', TYPE[s.t]);
    const d = s.d || {};
    if (d.km != null) { await pick('select-duration-rest-options', 'Distance'); await set(document.getElementById('duration-distance-input'), d.km.toFixed(2)); }
    else if (d.sec != null) { await pick('select-duration-rest-options', 'Time'); const t = grp('duration-time-input', 3); await num2(t[0], Math.floor(d.sec / 3600)); await num2(t[1], Math.floor(d.sec % 3600 / 60)); await num2(t[2], d.sec % 60); }
    else await pick('select-duration-rest-options', 'Lap Button Press');
    const g = s.g || {};
    if (g.pace) {
      await pick('select-intensity_target', 'Pace'); const f = grp('target-pace-input', 2), sl = grp('target-pace-to', 2);
      // order matters: the page clamps slow >= fast while typing
      await num2(f[0], 3); await num2(sl[0], Math.floor(g.pace[1] / 60)); await num2(sl[1], g.pace[1] % 60); await num2(f[1], g.pace[0] % 60); await numM(f[0], Math.floor(g.pace[0] / 60));
    } else if (g.hr) {
      await pick('select-intensity_target', 'Custom Heart Rate');
      await set(document.getElementById('target-hr-to'), g.hr[1]); await set(document.getElementById('target-hr-input'), g.hr[0]);
    } else await pick('select-intensity_target', 'No Target');
    if (s.n) { const ta = document.getElementById('workout-step-note'); ta.focus(); nsT.call(ta, s.n); ev(ta, 'input'); ev(ta, 'change'); await W(100); }
    [...ed().querySelectorAll('button')].find(b => b.innerText.trim() === 'Done').click();
    for (let i = 0; i < 20 && ed(); i++) await W(150);
  };
  const remove = async wrapper => {
    let c = wrapper; while (c && !c.querySelector('button[aria-label="More Options"]')) c = c.parentElement;
    c.querySelector('button[aria-label="More Options"]').click(); await W(400);
    [...document.querySelectorAll('button')].find(e => e.offsetParent && e.innerText.trim() === 'Remove').click(); await W(500);
    const d = btn('Delete'); if (d) { d.click(); await W(800); }
  };
  const build = async steps => {
    let r = ro(); await remove(r[0]); r = ro(); await remove(r[r.length - 1]);   // drop default warm up / cool down
    const first = ro()[0];                                                        // default Run, removed at the end
    for (const s of steps) {
      if (s.rep) {
        const before = new Set(ro()); btn('Add Repeat').click(); await W(1200);
        const kids = ro().filter(x => !before.has(x));
        const cnt = [...document.querySelectorAll('input[aria-label="Repeat"]')].pop(); await set(cnt, s.rep);
        for (let i = 0; i < kids.length; i++) { const k = ro().filter(x => !before.has(x))[i]; k.click(); await W(500); await editOpen(s.steps[i]); }
      } else { btn('Add Step').click(); await W(900); await editOpen(s); }
    }
    await remove(first);
  };
  const name = async nm => {
    const t = document.querySelector('[class*=WorkoutName_inlineButton]');
    ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'].forEach(e => (t.querySelector('svg') || t).dispatchEvent(new MouseEvent(e, { bubbles: true, cancelable: true, view: window })));
    await W(600); const el = document.querySelector('[class*=WorkoutName_workoutName]'); el.focus();
    document.execCommand('selectAll'); document.execCommand('insertText', false, nm); await W(300);
    const sv = document.querySelector('[class*=inlineEditSave]') || document.querySelectorAll('[class*=WorkoutName_buttonIcon]')[0]; sv.click(); await W(500);
  };
  const show = () => [...document.querySelectorAll('[class*=WorkoutRepeatStep_repeatStepWrapper],[class*=WorkoutStep_stepReadOnlyWrapper]')]
    .filter(e => !e.className.includes('ReadOnly') || !e.closest('[class*=WorkoutRepeatStep_repeatStepWrapper]'))
    .map(e => e.className.includes('Repeat') ? (e.querySelector('input[aria-label="Repeat"]')?.value || e.innerText.match(/\d+/)?.[0] || '?') + 'x[ ' + [...e.querySelectorAll('[class*=WorkoutStep_stepReadOnlyWrapper]')].map(k => k.innerText.replace(/\n+/g, ' ')).join(' / ') + ' ]' : e.innerText.replace(/\n+/g, ' '))
    .join('\n').replace(/ (Total Distance|Total Time|Est Distance|Est Time|Intensity Target|Duration)/g, '');
  const save = async () => { btn('Save Workout').click(); for (let i = 0; i < 60 && !/\/workout\/\d+/.test(location.pathname); i++) await W(250); await W(1200); return location.pathname; };
  const dlgOpen = () => { const e = document.querySelector('[class*=AddToCalendarModal_calendarDialog]'); return !!e && e.getBoundingClientRect().width > 0; };
  const sched = async dates => {
    const out = [];
    for (const d of dates) {
      if (!dlgOpen()) { btn('Add to Calendar').click(); await W(900); }
      const MON = ['January','February','March','April','May','June','July','August','September','October','November','December'];
      const want = MON[+d.slice(5, 7) - 1] + ' ' + d.slice(0, 4);
      for (let i = 0; i < 14; i++) {
        const lab = document.querySelector('[class*=AddToCalendarModal_month]')?.innerText.trim() || ''; if (lab.includes(want)) break;
        const [m, y] = [MON.indexOf(lab.split(' ')[0]), +lab.split(' ')[1]]; const fwd = y * 12 + m < +d.slice(0, 4) * 12 + (+d.slice(5, 7) - 1);
        const nav = [...document.querySelectorAll('[class*=AddToCalendarModal] button')].find(b => new RegExp(fwd ? 'next' : 'prev', 'i').test(b.getAttribute('aria-label') || '')); nav.click(); await W(600);
      }
      const day = document.querySelector('button[aria-label="' + d + '"]'); if (!day) { out.push(d + ':NO-DAY'); continue; }
      day.click(); await W(400); const ok = day.getAttribute('aria-pressed');
      [...document.querySelector('[class*=AddToCalendarModal_calendarDialog]').querySelectorAll('button')].find(b => b.innerText.trim() === 'Add to Calendar').click(); for (let i = 0; i < 20 && dlgOpen(); i++) await W(200); await W(600);
      out.push(d + ':' + (ok === 'true' ? 'ok' : 'pressed=' + ok));
    }
    return out.join(' ');
  };
  const make = async (nm, steps, dates) => { await build(steps); await name(nm); const body = show(); const p = await save(); const s = dates && dates.length ? await sched(dates) : ''; return nm + ' ' + p + '\n' + body + '\nSCHED ' + s; };
  window.__gw = { make, build, name, save, sched, show, editOpen, remove,
    go: (...a) => { window.__res = 'RUNNING'; make(...a).then(r => window.__res = r, e => window.__res = 'ERR ' + e.message + ' @ ' + (e.stack || '').split('\n')[1]); return 'started'; } };
})();

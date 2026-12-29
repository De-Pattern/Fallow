// M8: the game menu (Esc). Carry on, keep the game in one of three places, bring one back, begin again, write the game to a file and read one in.
import { $ } from '../core/util.js';
import { SITES } from '../world/land.js';
import { G, P, say } from './state.js';
import { A, setMute } from '../core/audio.js';
import { keysOn } from './keys.js';
import { FILM, shoot, filmToggle, kinds } from './film.js';
import { R as REC, delAll, delShort } from './recorder.js';
import { save, slots, saveSlot, loadSlot, wipe, exportGame, importGame } from './save.js';

const NAMES = { camp: 'the camp', ware: 'the warehouse', manor: 'the house', lab: 'the lab', pond: 'the pond', carcass: 'the carcass', growth: 'the growth', stones: 'the stones', under: 'the underpass', tower: 'the water tower', church: 'the church', rail: 'the rail yard', green: 'the greenhouse', mast: 'the mast', quarry: 'the quarry', culvert: 'the culvert', fill: 'the landfill', sub: 'the substation', tunnel: 'the tunnel' };
// where a point is, in words: the nearest place, or the open country between
function whereName(x, z) { let best = null, bd = 1e9; for (const k in SITES) { const s = SITES[k], d = Math.hypot(x - s[0], z - s[1]) - s[2]; if (d < bd) { bd = d; best = k; } } return bd < 14 ? (NAMES[best] || best) : 'open country near ' + (NAMES[best] || best); }
// one line for a kept game, every field a fixed width so the lines stand in columns
function slotLine(s) { if (!s) return 'empty'; const g = s.g || {}, hr = Math.floor((g.tod || 0) * 24), mn = Math.floor(((g.tod || 0) * 24 % 1) * 60), n = s.rec && s.rec.files ? s.rec.files.length : 0, d = new Date(s.when);
  return 'day ' + String(g.day || 1).padStart(3) + '  ' + String(hr).padStart(2, '0') + ':' + String(mn).padStart(2, '0') + '  ' + String(n).padStart(3) + ' takes  ' + (s.where || whereName(s.P.x, s.P.z)).padEnd(34).slice(0, 34) + '  kept ' + d.toISOString().slice(0, 16).replace('T', ' '); }
const M = { arm: null, busy: '', list: null, close: null };
// with the menu open, P goes straight to playing by keys
addEventListener('keydown', e => { if (G.panel === 'menu' && e.code === 'KeyP' && !e.repeat && M.close && !/INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || '')) { e.preventDefault(); M.close(); keysOn(true); } });
// a way to shut the sound off, always there: the small mark under the clock, or the 0 key
const muteEl = document.createElement('div'); muteEl.id = 'mute'; const showMute = () => { muteEl.textContent = A.muted ? 'sound off  [0]' : 'sound on   [0]'; muteEl.className = A.muted ? 'off' : ''; }; const toggleMute = () => { setMute(!A.muted); showMute(); try { localStorage.setItem('fallow-mute', A.muted ? '1' : '0'); } catch (e) { /* no store */ } };
// a way out of every close view that needs no key: a small ESC at the upper left, there whenever a panel is up
const CLOSE_VIEWS = ['knot', 'box', 'tree', 'radio', 'rec', 'deck', 'table', 'sleep', 'watch'], escEl = document.createElement('div'); escEl.id = 'esc'; escEl.textContent = 'ESC'; escEl.setAttribute('role', 'button'); escEl.setAttribute('aria-label', 'step back'); document.body.appendChild(escEl); let escT = 0; const stepBack = e => { e.stopPropagation(); e.preventDefault(); const t = performance.now(); if (t - escT < 350) return; escT = t; dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true })); dispatchEvent(new KeyboardEvent('keyup', { code: 'Escape', key: 'Escape', bubbles: true })); };
escEl.addEventListener('click', stepBack); escEl.addEventListener('touchstart', stepBack, { passive: false }); escEl.addEventListener('mousedown', e => e.stopPropagation()); setInterval(() => { const on = G.started && CLOSE_VIEWS.includes(G.panel) ? 'block' : 'none'; if (escEl.style.display !== on) escEl.style.display = on; }, 100);
try { A.muted = localStorage.getItem('fallow-mute') === '1'; } catch (e) { /* no store */ } showMute(); document.body.appendChild(muteEl); muteEl.addEventListener('click', e => { e.stopPropagation(); toggleMute(); }); muteEl.addEventListener('touchstart', e => { e.stopPropagation(); e.preventDefault(); toggleMute(); }, { passive: false });
addEventListener('keydown', e => { if (e.code === 'Digit0' && !e.repeat && G.started && G.panel !== 'box' && !/INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || '')) toggleMute(); });
function drawMenu(p, el, redraw, open, slider) { M.close = () => open(null);
  const S = el('div', 'wide'); S.id = 'menu'; if (!M.list) { slots().then(l => { M.list = l; if (G.panel === 'menu') redraw(); }); }
  const act = async (label, fn) => { if (M.busy) return; M.busy = label; redraw(); try { await fn(); } finally { M.busy = ''; M.list = null; M.arm = null; if (G.panel === 'menu') redraw(); } };
  const top = el('div', 'btns'); top.append(el('button', 'go', 'carry on', () => open(null)), el('button', '', 'settings', () => open('settings')), el('button', '', 'bag', () => open('bag')), el('button', '', 'play by keys  [P]', () => { open(null); keysOn(true); }), el('button', '', 'a picture  [F9]', () => { open(null); setTimeout(shoot, 400); }), ...(kinds().length ? [el('button', FILM.on ? 'on' : '', FILM.on ? 'stop the film  [F10]' : 'film the game  [F10]', () => { open(null); filmToggle(); })] : []), el('button', '', 'the manual', () => { try { window.open('https://github.com/De-Pattern/Fallow/blob/main/docs/MANUAL.md', '_blank', 'noopener'); } catch (e) { /* no window */ } }), el('button', '', 'send feedback', () => open('feedback')), el('button', '', 'the list of keys', () => { open(null); const h = $('help'); h.style.display = 'block'; h.scrollTop = 0; })); S.append(top);
  if (M.busy) S.append(el('p', '', M.busy + ' …'));
  S.append(el('h3', '', 'Kept games')); S.append(el('p', 'dim', 'The game in play keeps itself every twenty seconds. A kept game is a copy of it, with its takes and tapes, that stays as it was.'));
  const L = M.list || [];
  { const r = el('div', 'row slot'); r.append(el('span', 'num', 'in play  ' + slotLine(L[0] || null))); S.append(r); }
  for (let n = 1; n <= 3; n++) { const s = L[n], r = el('div', 'row slot'), b = el('span', 'btns'); r.append(el('span', 'num', 'place ' + n + '  ' + slotLine(s)));
    b.append(el('button', M.arm === 'k' + n ? 'on' : '', M.arm === 'k' + n ? 'over what is there?' : 'keep here', () => { if (s && M.arm !== 'k' + n) { M.arm = 'k' + n; redraw(); return; } act('keeping', async () => { const ok = await saveSlot(n); say(ok ? 'Kept in place ' + n + '.' : 'That could not be kept.'); }); }));
    if (s) b.append(el('button', M.arm === 'l' + n ? 'on' : '', M.arm === 'l' + n ? 'leave the game in play?' : 'go back to this', () => { if (M.arm !== 'l' + n) { M.arm = 'l' + n; redraw(); return; } act('going back', async () => { if (await loadSlot(n)) location.reload(); }); }));
    r.append(b); S.append(r); }
  S.append(el('h3', '', 'A file')); const fb = el('div', 'btns');
  fb.append(el('button', '', 'write the game to a file', () => act('writing', async () => { const b = await exportGame(); if (!b) { say('Nothing to write yet.'); return; } const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'fallow-day' + (G.day || 1) + '.fallow'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); })),
    el('button', M.arm === 'f' ? 'on' : '', M.arm === 'f' ? 'it replaces the game in play: choose the file' : 'read a game from a file', () => { if (M.arm !== 'f') { M.arm = 'f'; redraw(); return; } const i = document.createElement('input'); i.type = 'file'; i.accept = '.fallow'; i.onchange = () => { const f = i.files[0]; if (f) act('reading', async () => { if (await importGame(f)) location.reload(); else say('That file is not a game of this.'); }); }; i.click(); })); S.append(fb);
  S.append(el('h3', '', 'The recorder'));
  { const rb = el('div', 'btns'), n = REC.files.length, sh = REC.files.filter(f => f.len > 0 && f.len < 10).length; rb.append(el('span', 'num', String(n).padStart(3) + ' takes, ' + String(sh).padStart(3) + ' under ten seconds  '), el('button', M.arm === 'da' ? 'on' : '', M.arm === 'da' ? 'all ' + n + ' gone for good?' : 'delete every take', () => { if (M.arm !== 'da') { M.arm = 'da'; redraw(); return; } const k = delAll(); M.arm = null; say(k + ' takes deleted.'); redraw(); }),
      el('button', M.arm === 'ds' ? 'on' : '', M.arm === 'ds' ? sh + ' short takes gone for good?' : 'delete takes under 10 s', () => { if (M.arm !== 'ds') { M.arm = 'ds'; redraw(); return; } const k = delShort(10); M.arm = null; say(k + ' short takes deleted.'); redraw(); }), el('button', REC.tidy ? 'on' : '', 'let go of takes under 10 s by themselves: ' + (REC.tidy ? 'on' : 'off'), () => { REC.tidy = !REC.tidy; redraw(); })); S.append(rb);
    if (slider && G.steps) { const fs2 = el('div', 'btns'); fs2.append(slider('footsteps', G.steps.v, 0, 1, v => { G.steps.v = v; try { localStorage.setItem('fallow.steps', String(v)); } catch (e) { /* none */ } })); S.append(fs2); } }
  S.append(el('h3', '', 'Begin again')); const nb = el('div', 'btns'); nb.append(el('button', M.arm === 'new' ? 'on' : '', M.arm === 'new' ? 'the game in play is lost, kept games stay: begin' : 'a new game', () => { if (M.arm !== 'new') { M.arm = 'new'; redraw(); return; } act('clearing', async () => { await wipe(); G.started = false; location.reload(); }); })); S.append(nb);
  p.append(S); void save; void P;
}
const menuReset = () => { M.arm = null; M.list = null; };
export { toggleMute, drawMenu, menuReset, whereName, slotLine, M as MENU };

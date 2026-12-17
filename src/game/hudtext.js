// How a line of options is set out: each option stands a little apart from the next and is never broken across lines; its key is bright, in deep red brackets, and
// its words a shade quieter. The text itself is unchanged, so whatever reads the line reads what it always did.
const KEYED = /^(\[[^\]]+\]|(?:hold |right |Shift \+ |Shift\+|Alt\+)?(?:Enter|Esc|Del|Delete|Space|Tab|click|right click|wheel|arrows|[A-Z](?:-[A-Z])?|\d-\d)(?=:))/, last = new WeakMap();
function options(el, text) {
  if (last.get(el) === text) return; last.set(el, text); el.textContent = ''; const lines = text.split('\n');
  lines.forEach((line, i) => {
    if (i) el.append('\n'); const seg = line.split(/(\s{3,}(?:·\s+)?)/); let before = null;
    for (let k = 0; k < seg.length; k += 2) {
      const s = seg[k], gap = seg[k - 1], m = s.match(KEYED); if (gap !== undefined) el.append(gap); if (!s) continue; if (!m && !before) { if (s) el.append(s); before = null; continue; }
      const o = document.createElement('span'); o.className = 'opt'; if (m) { const b = document.createElement('b'); const q = m[1].match(/^(\[)(.*)(\])$/); if (q) for (const [t, c] of [[q[1], 'br'], [q[2], ''], [q[3], 'br']]) { const e = document.createElement(c ? 'i' : 'span'); e.textContent = t; b.append(e); } else b.textContent = m[1]; o.append(b, s.slice(m[1].length)); } else o.append(s); if (before) before.classList.add('sep'); el.append(o); before = o;
    }
  });
}
export { options };

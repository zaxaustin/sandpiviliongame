/* ================================================================
   [FRICTION] — the positive loop (ROADMAP, after step 4; 2026-12-19).

   The steward lives in the Pavilion daily and lets that use steer the work.
   "fix: the reader lost my page" in Sebastian's bar becomes a note tagged
   `friction`, stamped with where you were. This file turns those notes into
   ONE markdown file you can drop into the repo's feedback/ folder, which
   every working session reads first. No server; nothing leaves by itself —
   the file is written only when you press Export, to where you choose.

   Pure. Newest first. Every friction note goes in: a list handed to the next
   session must not be silently cut, so there is no cap here — the file is
   yours, not a prompt.
   ================================================================ */

export const FRICTION_TAG = 'friction';
export const isFriction = (n) => !!(n && Array.isArray(n.tags) && n.tags.includes(FRICTION_TAG));

export function frictionNotes(notes) {
  return (notes || []).filter(isFriction);
}

export function frictionMarkdown(notes, today) {
  const list = frictionNotes(notes);
  const lines = [
    `# Friction from daily use — exported ${today}`,
    '',
    `${list.length} note${list.length === 1 ? '' : 's'}, newest first. Written in the Pavilion with`,
    '"fix:", "bug:" or "friction:" in Sebastian\'s bar. Drop this file into the',
    "repo's `feedback/` folder; each working session reads it first.",
    '',
  ];
  for (const n of list) {
    const body = String(n.body || '').trim();
    const rest = body.startsWith(String(n.title || '').replace(/…$/, '')) ? body.slice(String(n.title || '').replace(/…$/, '').length).trim() : body;
    lines.push(`## ${n.title || 'Untitled'}`, '', `*${n.created || '?'}*${n.updated && n.updated !== n.created ? ` · edited ${n.updated}` : ''}`, '');
    if (rest) lines.push(rest, '');
  }
  if (!list.length) lines.push('_Nothing yet. Type "fix: …" into Sebastian\'s bar ( ` ) the next time something gets in your way._', '');
  return lines.join('\n');
}

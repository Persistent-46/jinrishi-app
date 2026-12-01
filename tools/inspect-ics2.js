const fs = require('fs');
const p = 'D:\\QQ\\GUET校园圈2026-2027上学期_课程表_20261128_221112.ics';
const raw = fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, '');
const text = raw.replace(/\r?\n[ \t]/g, '');
const events = [...text.matchAll(/BEGIN:VEVENT([\s\S]*?)END:VEVENT/g)].map(m => m[1]);
const types = new Map(); const statuses = new Map();
const samples = [];
for (const ev of events) {
  const props = {};
  for (const line of ev.split(/\r?\n/)) {
    if (line === 'BEGIN:VALARM') break;
    const i = line.indexOf(':');
    if (i > 0) {
      const key = line.slice(0, i).split(';')[0];
      if (!(key in props)) props[key] = line.slice(i + 1);
    }
  }
  const fields = {};
  for (const part of (props.DESCRIPTION || '').split(' | ')) {
    const j = part.indexOf(':');
    if (j > 0) fields[part.slice(0, j).trim()] = part.slice(j + 1).trim();
  }
  const t = fields['类型'] || '(无类型)';
  types.set(t, (types.get(t) || 0) + 1);
  statuses.set(props.STATUS || '', (statuses.get(props.STATUS || '') || 0) + 1);
  if (samples.length < 4 || t !== '课程') {
    if (samples.length < 12) samples.push({ summary: props.SUMMARY, desc: props.DESCRIPTION, location: props.LOCATION, start: props.DTSTART, end: props.DTEND });
  }
}
console.log('types', [...types]);
console.log('statuses', [...statuses]);
for (const s of samples) console.log(JSON.stringify(s, null, 2));

const fs = require('fs');
const p = 'D:\\QQ\\GUET校园圈2026-2027上学期_课程表_20261128_221112.ics';
const raw = fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, '');
const text = raw.replace(/\r?\n[ \t]/g, '');
const events = [...text.matchAll(/BEGIN:VEVENT([\s\S]*?)END:VEVENT/g)].map(m => m[1]);
const summaries = new Map();
const types = new Map();
const statuses = new Map();
const descs = new Map();
let min = '99999999', max = '00000000';
for (const ev of events) {
  const props = {};
  for (const line of ev.split(/\r?\n/)) {
    const i = line.indexOf(':');
    if (i > 0) {
      const key = line.slice(0, i).split(';')[0];
      props[key] = line.slice(i + 1);
    }
  }
  const s = props.SUMMARY || '';
  summaries.set(s, (summaries.get(s) || 0) + 1);
  statuses.set(props.STATUS || '', (statuses.get(props.STATUS || '') || 0) + 1);
  const dt = (props.DTSTART || '').match(/(\d{8})T(\d{6})/);
  if (dt) { if (dt[1] < min) min = dt[1]; if (dt[1] > max) max = dt[1]; }
  const desc = props.DESCRIPTION || '';
  descs.set(desc, (descs.get(desc) || 0) + 1);
  const fields = {};
  for (const part of desc.split(' | ')) {
    const j = part.indexOf(':');
    if (j > 0) fields[part.slice(0, j).trim()] = part.slice(j + 1).trim();
  }
  const t = fields['类型'] || '(无类型)';
  types.set(t, (types.get(t) || 0) + 1);
}
console.log('events', events.length, 'range', min, max);
console.log('statuses', [...statuses]);
console.log('types', [...types]);
console.log('summaries');
for (const [k, v] of summaries) console.log(v, k);
console.log('sample descriptions');
let n = 0;
for (const [k, v] of descs) { if (n++ > 5) break; console.log(v, JSON.stringify(k)); }

/* Uzoq yashaydigan psql ulanishi — tranzaksiyani OCHIQ ushlab turish uchun.
   `execFileSync` bunga yaramaydi: har chaqiruv yangi ulanish ochadi. */
import { spawn } from 'node:child_process';

export function open(db, env) {
  const p = spawn('psql', ['-q', '-At', '-d', db], { env, stdio: ['pipe', 'pipe', 'pipe'] });
  let buf = '', err = '', waiting = null;
  const pump = () => {
    if (!waiting) return;
    const i = buf.indexOf(waiting.mark);
    if (i < 0) return;
    const out = buf.slice(0, i);
    buf = buf.slice(i + waiting.mark.length);
    const w = waiting; waiting = null;
    w.res(out.split('\n').map(s => s.trim()).filter(Boolean));
  };
  p.stdout.on('data', d => { buf += d; pump(); });
  p.stderr.on('data', d => { err += d; });
  const q = sql => new Promise((res, rej) => {
    const mark = '__M' + Math.random().toString(36).slice(2) + '__';
    waiting = { mark, res, rej };
    p.stdin.write(sql + ";\nselect '" + mark + "';\n");
    pump();
    setTimeout(() => { if (waiting && waiting.mark === mark) { waiting = null; rej(new Error('timeout: ' + sql.slice(0, 60) + (err ? ' | ' + err.slice(-200) : ''))); } }, 15000);
  });
  /* Javobni KUTMAYDI — ataylab bloklanadigan so'rov uchun */
  const fire = sql => { p.stdin.write(sql + ";\n"); };
  const close = () => { try { p.stdin.end(); } catch (e) {} try { p.kill(); } catch (e) {} };
  return { q, fire, close, errText: () => err };
}

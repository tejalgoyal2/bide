// Service days: 3 am to 3 am in Victoria, so late-night trips stay with
// their day. The scorer, the nightly run and the health check share these.
export const TZ = 'America/Vancouver';
// Recordings are kept 30 days (worker/index.js); stop a little short of that.
export const LOOK_BACK = 28;

function tzOffset(t) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', { timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })
      .formatToParts(new Date(t)).map((x) => [x.type, x.value]),
  );
  return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - t;
}
function localTime(date, hour) {
  const [y, m, d] = date.split('-').map(Number);
  let t = Date.UTC(y, m - 1, d, hour);
  t -= tzOffset(t);
  t = Date.UTC(y, m - 1, d, hour) - tzOffset(t);
  return t / 1000;
}

// A service day's [from, to) in unix seconds.
export function dayWindow(date) {
  const from = Math.floor(localTime(date, 3));
  return [from, from + 86400];
}

const addDays = (date, n) => new Date(Date.parse(date + 'T12:00:00Z') + n * 86400e3).toISOString().slice(0, 10);

// The latest service day that is over, whatever time it is now.
export function lastFinished(now = Date.now()) {
  let date = new Date(now).toLocaleDateString('en-CA', { timeZone: TZ });
  while (dayWindow(date)[1] * 1000 > now) date = addDays(date, -1);
  return date;
}

// Finished days with no score, or scored before they were over, oldest
// first. `days` is what /api/scores returns. Nothing is expected from before
// the first scored day.
export function unscored(days, now = Date.now(), back = LOOK_BACK) {
  const done = new Set(days.filter((d) => Date.parse(d.generated) >= dayWindow(d.date)[1] * 1000).map((d) => d.date));
  const first = days.map((d) => d.date).sort()[0];
  const last = lastFinished(now);
  const out = [];
  for (let i = back - 1; i >= 0; i--) {
    const date = addDays(last, -i);
    if (!done.has(date) && (!first || date > first)) out.push(date);
  }
  return out;
}

// Smoke test against the real API and socket.
// Usage:  TOKEN=<jwt> node scripts/smoke-test.mjs
// Reads VITE_API_URL / VITE_SOCKET_URL from .env.local (or .env.example).
import { existsSync, readFileSync } from 'node:fs';
import { io } from 'socket.io-client';

function loadEnv() {
  const file = ['.env.local', '.env.example'].find((f) => existsSync(f));
  const env = {};
  if (file) {
    for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
      if (m) env[m[1]] = m[2];
    }
  }
  return env;
}

const env = loadEnv();
const API = process.env.VITE_API_URL ?? env.VITE_API_URL;
const SOCKET = process.env.VITE_SOCKET_URL ?? env.VITE_SOCKET_URL;
const TOKEN = process.env.TOKEN;
if (!TOKEN) {
  console.error('Set TOKEN to a valid JWT (localStorage "cms_auth_token").');
  process.exit(2);
}

let failures = 0;
const check = (ok, label, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? `  (${detail})` : ''}`);
  if (!ok) failures += 1;
};

async function api(method, path, body) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => null);
  return { status: res.status, data };
}

/** Midnight of a YYYY-MM-DD day in an IANA timezone, as epoch ms. */
function zonedMidnight(day, timeZone) {
  const [y, m, d] = day.split('-').map(Number);
  const guess = Date.UTC(y, m - 1, d);
  const offset = (ts) => {
    const p = Object.fromEntries(
      new Intl.DateTimeFormat('en-US', {
        timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit',
      }).formatToParts(ts).map((x) => [x.type, x.value]),
    );
    return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - Math.floor(ts / 1000) * 1000;
  };
  return guess - offset(guess - offset(guess));
}

const sites = await api('GET', '/sites');
check(sites.status === 200 && Array.isArray(sites.data) && sites.data.length > 0, 'GET /sites', `${sites.data?.length ?? 0} sites`);
if (sites.status !== 200) process.exit(1);

for (const site of sites.data) {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: site.timezone }).format(Date.now());
  const from = zonedMidnight(today, site.timezone);
  const range = { siteId: site.siteId, fromUtc: from, toUtc: Date.now() };
  const pastDay = { siteId: site.siteId, fromUtc: from - 3 * 86_400_000, toUtc: from - 2 * 86_400_000 - 1 };
  console.log(`\n${site.name} (${site.timezone}), today = ${today}`);

  const footfall = await api('POST', '/analytics/footfall', range);
  check(footfall.status === 200 && typeof footfall.data?.footfall === 'number', 'footfall', footfall.data?.footfall);
  const dwell = await api('POST', '/analytics/dwell', range);
  check(dwell.status === 200 && typeof dwell.data?.avgDwellMinutes === 'number', 'dwell', dwell.data?.avgDwellMinutes);

  const occ = await api('POST', '/analytics/occupancy', range);
  const hours = (occ.data?.buckets ?? []).map((b) => b.local.split(' ')[1]?.slice(0, 2));
  check(occ.status === 200 && Array.isArray(occ.data?.buckets), 'occupancy', `${hours.length} buckets`);
  // Buckets are UTC-hour aligned, so the first one may start up to an hour before site midnight.
  const first = occ.data?.buckets?.[0];
  check(!first || (first.utc <= from && from < first.utc + 3_600_000), 'occupancy starts at site midnight', first?.local);
  check(new Set(hours).size === hours.length, 'occupancy has no duplicate hours');

  const demo = await api('POST', '/analytics/demographics', range);
  check(demo.status === 200 && Array.isArray(demo.data?.buckets), 'demographics', `${demo.data?.buckets?.length ?? 0} buckets`);

  const entries = await api('POST', '/analytics/entry-exit', { ...range, pageSize: 10, pageNumber: 1 });
  check(entries.status === 200 && Array.isArray(entries.data?.records), 'entry-exit page 1', `${entries.data?.totalRecords ?? 0} records`);
  check((entries.data?.records ?? []).length <= 10, 'entry-exit honours pageSize 10');
  if ((entries.data?.totalPages ?? 0) > 1) {
    const p2 = await api('POST', '/analytics/entry-exit', { ...range, pageSize: 10, pageNumber: 2 });
    const overlap = (p2.data?.records ?? []).some((r) =>
      entries.data.records.some((q) => q.personId === r.personId && q.entryUtc === r.entryUtc));
    check(p2.status === 200 && !overlap, 'entry-exit page 2 differs from page 1');
  }

  const past = await api('POST', '/analytics/occupancy', pastDay);
  check(past.status === 200, 'occupancy for a past day (date picker)', `${past.data?.buckets?.length ?? 0} buckets`);
}

// The app ends the session on 401, or 403 with a token message.
const bad = await fetch(`${API}/sites`, { headers: { Authorization: 'Bearer invalid' } });
const badBody = await bad.json().catch(() => ({}));
check(bad.status === 401 || (bad.status === 403 && /token/i.test(badBody.message ?? badBody.errorMessage ?? '')),
  'invalid token is rejected in a way the app logs out on', `${bad.status} ${badBody.message ?? ''}`);
const none = await fetch(`${API}/sites`);
check(none.status === 401, 'missing token is rejected with 401', none.status);

console.log('\nListening to the socket for 15 s...');
const counts = {};
await new Promise((resolve) => {
  const socket = io(SOCKET, { auth: { token: TOKEN }, transports: ['websocket'] });
  socket.on('connect_error', (e) => { check(false, 'socket connects', e.message); resolve(); });
  socket.onAny((event, payload) => {
    counts[event] = (counts[event] ?? 0) + 1;
    if (counts[event] === 1 && event === 'live_occupancy') {
      check(typeof payload?.siteOccupancy === 'number' && payload?.genderCount, 'live_occupancy payload shape');
    }
    if (counts[event] === 1 && event === 'alert') {
      check(Boolean(payload?.eventId && payload?.personName && payload?.zoneName && payload?.severity), 'alert payload shape');
    }
  });
  setTimeout(() => { socket.close(); resolve(); }, 15_000);
});
check((counts.live_occupancy ?? 0) > 0, 'received live_occupancy events', counts.live_occupancy ?? 0);
check((counts.alert ?? 0) > 0, 'received alert events', counts.alert ?? 0);

console.log(`\n${failures === 0 ? 'All checks passed' : `${failures} check(s) failed`}`);
process.exit(failures === 0 ? 0 : 1);

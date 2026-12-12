import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { functionsFrom } from '../../../../docs/tests/mod-view.mjs';
import { AGENTS, AGENT_IDS, QUOTA_AGENT_IDS, agentOf, hasQuota } from './usage-agents.js';
import { HOUR_MS, WEEK_MS } from './pace.js';

// Only the tests that create a fixture connection require a read-only-capable node:sqlite.
async function fixtureDatabase() {
  const [major, minor] = process.versions.node.split('.').map(Number);
  if (major < 22 || (major === 22 && minor < 12) || (major === 23 && minor < 2)) return;
  const emit = process.emitWarning;
  process.emitWarning = function (warning, type, ...args) {
    if ((type?.type ?? type ?? warning?.name) === 'ExperimentalWarning' && /sqlite/i.test(String(warning))) return;
    return emit.call(this, warning, type, ...args);
  };
  try { return (await import('node:sqlite')).DatabaseSync; }
  catch (e) { if (e.code !== 'ERR_UNKNOWN_BUILTIN_MODULE') throw e; }
  finally { process.emitWarning = emit; }
}
const DatabaseSync = await fixtureDatabase();
const fixture = DatabaseSync ? test : test.skip;

const collector = fileURLToPath(new URL('./collect.mjs', import.meta.url));
const source = name => new URL(name, import.meta.url);
const now = new Date(2026, 10, 24, 12).getTime();
const recent = now - 3_600_000;
const project = '/work/code/alpha';
const repo = '/work/code/beta';
const schema = `
  CREATE TABLE sessions(id TEXT PRIMARY KEY, title TEXT, cwd TEXT, git_repo_root TEXT, parent_session_id TEXT, started_at REAL);
  CREATE TABLE session_model_usage(session_id TEXT, model TEXT, billing_provider TEXT, billing_base_url TEXT,
    billing_mode TEXT, task TEXT, api_call_count INTEGER, input_tokens INTEGER, output_tokens INTEGER,
    cache_read_tokens INTEGER, cache_write_tokens INTEGER, reasoning_tokens INTEGER, estimated_cost_usd REAL,
    actual_cost_usd REAL, cost_status TEXT, cost_source TEXT, first_seen REAL, last_seen REAL);
  CREATE TABLE messages(id INTEGER PRIMARY KEY, session_id TEXT, role TEXT, content TEXT, timestamp REAL, token_count INTEGER);`;

function homeOf(t) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'usage-hermes-'));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  return home;
}
const dbFile = home => path.join(home, '.hermes', 'state.db');
function database(file, write) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  try { db.exec(schema); write?.(db); } finally { db.close(); }
}
function session(db, id, { title = null, cwd = project, git = null, parent = null } = {}) {
  db.prepare('INSERT INTO sessions VALUES(?,?,?,?,?,?)').run(id, title, cwd, git, parent, recent / 1000);
}
function usage(db, sessionId, { model = 'glm-5.3', task = '', calls = 1, input = 10, output = 5, read = 0, write = 0,
  reasoning = 0, estimated = 0, actual = 0, first = (recent - 3_600_000) / 1000, last = recent / 1000 } = {}) {
  db.prepare(`INSERT INTO session_model_usage(session_id, model, billing_provider, billing_base_url, billing_mode, task,
    api_call_count, input_tokens, output_tokens, cache_read_tokens, cache_write_tokens, reasoning_tokens,
    estimated_cost_usd, actual_cost_usd, cost_status, cost_source, first_seen, last_seen)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
    .run(sessionId, model, 'zai', '', '', task, calls, input, output, read, write, reasoning, estimated, actual, 'unknown', 'none', first, last);
}
function reply(db, sessionId, ts, role = 'assistant') {
  db.prepare('INSERT INTO messages(session_id, role, content, timestamp, token_count) VALUES(?,?,?,?,?)')
    .run(sessionId, role, 'x', ts / 1000, null);
}
function run(home, { args = [] } = {}) {
  const r = spawnSync(process.execPath, [collector, '--no-devcontainers', '--no-rg', '--now', String(now), '--no-state',
    '--home', home, ...args], {
    encoding: 'utf8', env: { ...process.env, HOME: home, USERPROFILE: home, COPILOT_HOME: '', COPILOT_CACHE_HOME: '',
      XDG_CACHE_HOME: home, LOCALAPPDATA: home, XDG_DATA_HOME: '', OPENCODE_DB: '', HERDR_USAGE_SQLITE: '' },
  });
  assert.equal(r.status, 0, r.error?.message || r.stderr);
  assert.equal(r.stderr, '');
  return JSON.parse(r.stdout);
}
const srcOf = doc => doc.took.sources.find(s => s.agent === 'hermes');

fixture('a session’s usage is a row in its folder, and one spanning days is split over them by its replies', t => {
  const home = homeOf(t);
  const first = new Date(2026, 10, 22, 10).getTime();
  const last = new Date(2026, 10, 23, 11).getTime();
  database(dbFile(home), db => {
    session(db, 'local-a', { title: 'Long session' });
    usage(db, 'local-a', { calls: 4, input: 100, output: 40, read: 800, estimated: 0.5, first: first / 1000, last: last / 1000 });
    reply(db, 'local-a', first);
    reply(db, 'local-a', first + 60_000);
    reply(db, 'local-a', last);
    reply(db, 'local-a', last + 60_000);
    reply(db, 'local-a', last + 120_000, 'user'); // not a reply: no weight
  });
  const doc = run(home);
  assert.deepEqual(srcOf(doc), { agent: 'hermes', where: 'host', box: null, files: 1, bytes: fs.statSync(dbFile(home)).size });
  const rows = doc.rows.filter(r => r.agent === 'hermes');
  assert.deepEqual(rows.map(r => [r.d, r.n, r.in, r.out, r.cr]), [
    ['2026-11-22', 2, 50, 20, 400],
    ['2026-11-23', 2, 50, 20, 400],
  ]);
  assert.equal(Math.round(rows.reduce((a, r) => a + r.cost, 0) * 1e6) / 1e6, 0.5);
  assert.ok(rows.every(r => r.project === project && r.model === 'glm-5.3' && r.where === 'host'));

  const top = doc.top.find(x => x.agent === 'hermes');
  assert.equal(top.title, 'Long session');
  assert.equal(top.n, 4);
  assert.equal(top.tok, 940);
  assert.deepEqual(doc.sessions.filter(s => s.agent === 'hermes').map(s => [s.d, s.n]), [['2026-11-22', 1], ['2026-11-23', 1]]);
});

fixture('tokens with no cost are unpriced, an auxiliary task is its own row, and an empty folder comes from the repo', t => {
  const home = homeOf(t);
  database(dbFile(home), db => {
    session(db, 'local-b', { title: 'Aux', cwd: '', git: repo });
    usage(db, 'local-b', { model: 'glm-5.4', task: 'vision', calls: 2, input: 30, output: 7, actual: 0.02 });
    usage(db, 'local-b', { model: 'glm-5.3', input: 5, output: 1 });
    reply(db, 'local-b', recent);
  });
  const doc = run(home);
  const rows = doc.rows.filter(r => r.agent === 'hermes').sort((a, b) => (a.model < b.model ? -1 : 1));
  assert.deepEqual(rows.map(r => [r.model, r.n, r.in, r.cost]), [['glm-5.3', 1, 5, null], ['glm-5.4', 2, 30, 0.02]]);
  assert.ok(rows.every(r => r.project === repo));
});

fixture('a database without Hermes’ usage tables is that source’s error alone, and --no-hermes leaves it out', t => {
  const home = homeOf(t);
  assert.equal(srcOf(run(home)), undefined); // no database: empty, never an error
  database(dbFile(home), db => db.exec('DROP TABLE session_model_usage'));
  const doc = run(home);
  assert.match(srcOf(doc).error, /no sessions or usage table/);
  assert.equal(doc.rows.some(r => r.agent === 'hermes'), false);
  const off = run(home, { args: ['--no-hermes'] });
  assert.deepEqual(off.off, ['hermes']);
  assert.equal(srcOf(off), undefined);
});

test('Hermes is registered as a usage-only agent, and the dialog knows it by program key or app name', () => {
  const a = agentOf('hermes');
  assert.deepEqual([a.id, a.name, a.long, a.icon, a.files, a.cost], ['hermes', 'Hermes', 'Hermes', 'icons/hermes.svg', '~/.hermes/state.db', 'usd']);
  assert.equal(hasQuota(a), false);
  assert.equal(QUOTA_AGENT_IDS.includes('hermes'), false);
  assert.ok(AGENT_IDS.includes('hermes'));
  const { kindOf } = functionsFrom(source('main.js'), { AGENT_LIST: AGENTS, AGENT_IDS, QUOTA_AGENT_IDS, agentOf,
    agentsOn: () => AGENT_IDS, HOUR_MS, WEEK_MS, View: class {} }, ['kindOf']);
  assert.equal(kindOf({ program: { key: 'hermes' }, app: 'claude' }), 'hermes');
  assert.equal(kindOf({ app: 'Hermes Agent' }), 'hermes');
});

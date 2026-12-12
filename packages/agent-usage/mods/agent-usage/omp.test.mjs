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
const day = 86_400_000;
const recent = now - 60_000;
const project = '/work/code/alpha';
const schema = `CREATE TABLE messages(id INTEGER PRIMARY KEY, session_file TEXT, folder TEXT, model TEXT, provider TEXT,
  timestamp INTEGER, input_tokens INTEGER, output_tokens INTEGER, cache_read_tokens INTEGER, cache_write_tokens INTEGER,
  cost_total REAL, agent_type TEXT);`;

function put(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}
function homeOf(t) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'usage-omp-'));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  return home;
}
const dbFile = home => path.join(home, '.omp', 'stats.db');
const sessionsDir = home => path.join(home, '.omp', 'agent', 'sessions', '-work-code-alpha');
function database(file, write) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  try { db.exec(schema); write?.(db); } finally { db.close(); }
}
// A transcript as oh-my-pi starts one: a title line, then the session's own line with its folder.
function transcript(file, { cwd = project, title = '', parent = null } = {}) {
  put(file, [
    { type: 'title', v: 1, title, updatedAt: new Date(recent).toISOString() },
    { type: 'session', version: 3, id: path.basename(file, '.jsonl'), timestamp: new Date(now - 20 * day).toISOString(), cwd,
      ...(parent ? { parentSession: parent } : {}) },
    { type: 'model_change', id: 'm1' },
  ].map(o => JSON.stringify(o)).join('\n') + '\n');
}
function call(db, { file, ts = recent, model = 'glm-5.3', agent = 'main', input = 10, output = 5, read = 0, write = 0, cost = 0.25 }) {
  db.prepare(`INSERT INTO messages(session_file, folder, model, provider, timestamp, input_tokens, output_tokens,
    cache_read_tokens, cache_write_tokens, cost_total, agent_type) VALUES(?,?,?,?,?,?,?,?,?,?,?)`)
    .run(file, '-work-code-alpha', model, 'zai', ts, input, output, read, write, cost, agent);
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
const srcOf = doc => doc.took.sources.find(s => s.agent === 'omp');
const sum = rows => rows.reduce((a, r) => [a[0] + r.n, a[1] + r.in, a[2] + r.out, a[3] + r.cr, a[4] + r.cw, a[5] + (r.cost ?? 0)],
  [0, 0, 0, 0, 0, 0]);

fixture('a call is a row in the folder its transcript names, with the cost oh-my-pi recorded', async t => {
  const home = homeOf(t);
  const main = path.join(sessionsDir(home), 'root.jsonl');
  const sub = path.join(sessionsDir(home), 'root', 'worker.jsonl');
  transcript(main, { title: 'Root session' });
  transcript(sub, { title: 'Worker', parent: main });
  database(dbFile(home), db => {
    call(db, { file: main, input: 30, output: 6, read: 80, write: 10, cost: 1.25 });
    call(db, { file: sub, agent: 'subagent', model: 'glm-5.4', input: 10, output: 50, cost: 0.5 });
    call(db, { file: main, model: 'glm-5.3-flash-free', input: 0, output: 0, cost: 0 }); // nothing spent: left out
    call(db, { file: main, ts: null, input: 5, cost: 0.1 }); // no time: left out
  });
  const doc = run(home);
  assert.deepEqual(srcOf(doc), { agent: 'omp', where: 'host', box: null, files: 1, bytes: fs.statSync(dbFile(home)).size });
  const rows = doc.rows.filter(r => r.agent === 'omp');
  assert.deepEqual(rows.map(r => [r.d, r.project, r.where, r.sub]), [['2026-11-24', project, 'host', false], ['2026-11-24', project, 'host', true]]);
  assert.deepEqual(sum(rows), [2, 40, 56, 80, 10, 1.75]);

  const top = doc.top.find(x => x.agent === 'omp');
  assert.equal(top.title, 'Root session');
  assert.equal(top.n, 2);
  assert.equal(top.tok, 186);
  assert.equal(top.sub, Math.round((60 / 186) * 1e4) / 1e4);

  const { prepare, rangeView } = await import('./reduce.js');
  const week = rangeView(prepare([{ machine: null, doc }], now), 'week', null, now, []);
  const group = week.byAgent.omp;
  assert.ok(group, 'oh-my-pi has a models group of its own');
  assert.deepEqual(group.models.map(m => [m.id, m.priced]), [['glm-5.3', true], ['glm-5.4', true]]);
  assert.equal(week.byAgent.claude?.models?.length ?? 0, 0);
});

fixture('a database oh-my-pi cannot answer is that source’s error alone, and --no-omp leaves the agent out', t => {
  const home = homeOf(t);
  assert.equal(srcOf(run(home)), undefined); // no database: empty, never an error
  put(dbFile(home), 'not a database');
  const doc = run(home);
  assert.match(srcOf(doc).error, /database/i);
  assert.equal(doc.rows.some(r => r.agent === 'omp'), false);
  const off = run(home, { args: ['--no-omp'] });
  assert.deepEqual(off.off, ['omp']);
  assert.equal(srcOf(off), undefined);
  assert.equal(off.rows.some(r => r.agent === 'omp'), false);
});

test('oh-my-pi is registered as a usage-only agent, and the dialog knows it by program key or app name', () => {
  const a = agentOf('omp');
  assert.deepEqual([a.id, a.name, a.long, a.icon, a.files, a.cost], ['omp', 'oh-my-pi', 'oh-my-pi', 'icons/omp.svg', '~/.omp/stats.db', 'usd']);
  assert.equal(hasQuota(a), false);
  assert.equal(QUOTA_AGENT_IDS.includes('omp'), false);
  assert.ok(AGENT_IDS.includes('omp'));
  const { kindOf } = functionsFrom(source('main.js'), { AGENT_LIST: AGENTS, AGENT_IDS, QUOTA_AGENT_IDS, agentOf,
    agentsOn: () => AGENT_IDS, HOUR_MS, WEEK_MS, View: class {} }, ['kindOf']);
  assert.equal(kindOf({ program: { key: 'omp' }, app: 'claude' }), 'omp');
  assert.equal(kindOf({ app: 'oh-my-pi' }), 'omp');
});

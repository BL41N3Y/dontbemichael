'use strict';

/**
 * md-whatsapp MCP server (docs/designs/whatsapp-channel.md): the real script,
 * spawned as a child process, talking to a real IntegrationBroker whose
 * WhatsApp handler is a stub. The token rides every call, refusals come back
 * as tool errors, the tool list matches the access map, and a worker token
 * (no team member) never reaches WhatsApp.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const path = require('node:path');
const { spawn } = require('node:child_process');
const loadTs = require('./load-ts.cjs');

const { IntegrationBroker } = loadTs('src/main/integrationBroker.ts');
const { WHATSAPP_TOOL_OPS } = loadTs('src/shared/whatsapp.ts');
const SCRIPT = path.resolve(__dirname, '..', 'resources', 'md-whatsapp-mcp.cjs');

function rpc(child) {
  let buf = '';
  const waiting = new Map();
  child.stdout.setEncoding('utf8');
  child.stdout.on('data', (d) => {
    buf += d;
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i); buf = buf.slice(i + 1);
      if (!line.trim()) continue;
      const msg = JSON.parse(line);
      const w = waiting.get(msg.id);
      if (w) { waiting.delete(msg.id); w(msg); }
    }
  });
  let next = 1;
  return {
    send(method, params) {
      const id = next++;
      return new Promise((resolve) => { waiting.set(id, resolve); child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n'); });
    },
    raw(line, id = null) {
      return new Promise((resolve) => { waiting.set(id, resolve); child.stdin.write(line + '\n'); });
    }
  };
}

function post(url, token, body) {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify(body);
    const req = http.request(url, { method: 'POST', headers: { 'content-type': 'application/json', 'content-length': Buffer.byteLength(payload), 'x-md-broker-token': token } }, (res) => {
      let data = '';
      res.on('data', (d) => { data += d; });
      res.on('end', () => resolve({ status: res.statusCode, body: data }));
    });
    req.on('error', reject);
    req.end(payload);
  });
}

test('md-whatsapp relays tool calls to the broker with the member token', { timeout: 15_000 }, async (t) => {
  const calls = [];
  const broker = new IntegrationBroker({
    getRecord: () => undefined,
    getSecret: () => undefined,
    whatsapp: async (agentId, op, body) => {
      calls.push({ agentId, op, body });
      if (op === 'suggest_reply') return { status: 403, body: { error: 'The owner has not given you WhatsApp in your Capabilities.' } };
      return { status: 200, body: { chats: [{ contact: '+15551112222', name: 'Dana', waiting: 1 }] } };
    }
  });
  await broker.start();
  t.after(() => broker.stop());
  const token = broker.grant('pty-ana', [], 'ana');

  const child = spawn(process.execPath, [SCRIPT], { env: { ...process.env, MD_BROKER_URL: broker.url(), MD_BROKER_TOKEN: token }, stdio: ['pipe', 'pipe', 'pipe'] });
  t.after(() => child.kill());
  const c = rpc(child);

  const init = await c.send('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '1' } });
  assert.equal(init.result.serverInfo.name, 'md-whatsapp');
  const list = await c.send('tools/list', {});
  assert.deepEqual(list.result.tools.map((x) => x.name).sort(), Object.keys(WHATSAPP_TOOL_OPS).sort(), 'every tool has an access rule and every rule a tool');
  for (const tool of list.result.tools) assert.doesNotMatch(tool.description, /[–—]/, `${tool.name} has no dashes`);

  const ok = await c.send('tools/call', { name: 'list_chats', arguments: {} });
  assert.equal(ok.result.isError, false);
  assert.match(ok.result.content[0].text, /Dana/);
  assert.equal(calls[0].agentId, 'ana', 'the broker resolved the token to the member');
  assert.equal(calls[0].op, 'list_chats');

  const refused = await c.send('tools/call', { name: 'suggest_reply', arguments: { contact: '+15551112222', text: 'hi' } });
  assert.equal(refused.result.isError, true);
  assert.match(refused.result.content[0].text, /Capabilities/);

  const unknown = await c.send('tools/call', { name: 'send', arguments: {} });
  assert.equal(unknown.error.code, -32602);

  const bad = await c.raw('{not json');
  assert.equal(bad.error.code, -32700);
  const still = await c.send('ping', {});
  assert.deepEqual(still.result, {});
});

test('a worker token and an unknown token never reach WhatsApp', { timeout: 15_000 }, async (t) => {
  let called = 0;
  const broker = new IntegrationBroker({ getRecord: () => undefined, getSecret: () => undefined, whatsapp: async () => { called++; return { status: 200, body: {} }; } });
  await broker.start();
  t.after(() => broker.stop());
  const worker = broker.grant('pty-worker', []);
  assert.equal((await post(new URL('/whatsapp/list_chats', broker.url()), worker, {})).status, 404);
  assert.equal((await post(new URL('/whatsapp/list_chats', broker.url()), 'nope', {})).status, 401);
  assert.equal(called, 0);
});

test('without a broker the server says WhatsApp is not connected', { timeout: 15_000 }, async (t) => {
  const child = spawn(process.execPath, [SCRIPT], { env: { ...process.env, MD_BROKER_URL: '', MD_BROKER_TOKEN: '' }, stdio: ['pipe', 'pipe', 'pipe'] });
  t.after(() => child.kill());
  const c = rpc(child);
  const r = await c.send('tools/call', { name: 'list_chats', arguments: {} });
  assert.equal(r.result.isError, true);
  assert.match(r.result.content[0].text, /WhatsApp is not connected/);
});

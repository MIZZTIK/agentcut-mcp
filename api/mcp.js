// Read-only MCP server over Streamable HTTP (stateless JSON responses). No auth, no writes.
// Tools: search_tools, get_tool, list_apps. Data: the same tools.json the site is built from.
import fs from 'node:fs';
const tools = JSON.parse(fs.readFileSync(new URL('../data/tools.json', import.meta.url), 'utf8'));
const apps = JSON.parse(fs.readFileSync(new URL('../data/apps.json', import.meta.url), 'utf8'));
const SOLVES = JSON.parse(fs.readFileSync(new URL('../data/solves.json', import.meta.url), 'utf8'));
const CASES = JSON.parse(fs.readFileSync(new URL('../data/use-cases.json', import.meta.url), 'utf8')).cases;
const SITE = 'https://agentcut.dev';
const VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
const brief = t => ({ slug: t.slug, name: t.name, solves: SOLVES[t.slug] || null, real_use_cases: CASES.filter(c => c.tools.includes(t.slug)).map(c => ({ who: c.who, summary: c.summary, source: c.url, date: c.date })), kind: t.kind, apps: t.apps, what_it_does: t.what_it_does, setup_difficulty: t.setup_difficulty, resolve_edition: t.resolve_edition, pricing: t.pricing, license: t.license, stars: t.stars, last_updated: t.last_updated, verified_on: t.verified_on, page: `${SITE}/tools/${t.slug}/`, source: t.url });
const TOOLS = [
  { name: 'search_tools', title: 'Search AgentCut tools', description: 'Find AI agent tools (MCP servers, CLIs, workflows) for video and motion apps. Filter by app key, setup difficulty, price or DaVinci Resolve edition, and/or a free text query. Use list_apps for valid app keys.',
    inputSchema: { type: 'object', properties: { query: { type: 'string', description: 'Free text, e.g. "captions" or "keyframes"' }, app: { type: 'string', description: 'App key, e.g. after-effects, premiere-pro, davinci-resolve, capcut, final-cut-pro, ffmpeg' }, setup_difficulty: { type: 'string', enum: ['easy', 'medium', 'hard'] }, pricing: { type: 'string', enum: ['free', 'freemium', 'paid', 'unknown'] }, resolve_edition: { type: 'string', enum: ['free', 'studio'], description: 'free = works on Resolve Free (free or both); studio = Studio only' }, limit: { type: 'integer', minimum: 1, maximum: 62, default: 10 } } },
    annotations: { readOnlyHint: true, openWorldHint: false } },
  { name: 'get_tool', title: 'Get one tool', description: 'Full AgentCut record for one tool by slug: setup steps, supported versions, safety notes, license, stars and check date.',
    inputSchema: { type: 'object', properties: { slug: { type: 'string' } }, required: ['slug'] }, annotations: { readOnlyHint: true, openWorldHint: false } },
  { name: 'list_apps', title: 'List apps', description: 'App categories on AgentCut with their keys, page URLs and tool counts.',
    inputSchema: { type: 'object', properties: {} }, annotations: { readOnlyHint: true, openWorldHint: false } },
];
function call(name, a = {}) {
  if (name === 'list_apps') return apps.map(x => ({ key: x.key, label: x.label, page: SITE + x.path, tools: tools.filter(t => t.apps.includes(x.key)).length }));
  if (name === 'get_tool') { const t = tools.find(t => t.slug === a.slug); if (!t) throw new Error(`No tool with slug "${a.slug}". Use search_tools to find slugs.`); return { ...t, solves: SOLVES[t.slug] || null, real_use_cases: CASES.filter(c => c.tools.includes(t.slug)).map(c => ({ who: c.who, summary: c.summary, quote: c.quote || null, source: c.url, date: c.date })), page: `${SITE}/tools/${t.slug}/` }; }
  if (name === 'search_tools') {
    const terms = String(a.query || '').toLowerCase().split(/\s+/).filter(Boolean);
    let r = tools.filter(t => (!a.app || t.apps.includes(a.app)) && (!a.setup_difficulty || t.setup_difficulty === a.setup_difficulty) && (!a.pricing || t.pricing === a.pricing)
      && (!a.resolve_edition || (a.resolve_edition === 'free' ? ['free', 'both'].includes(t.resolve_edition) : t.resolve_edition === 'studio'))
      && terms.every(w => [t.name, SOLVES[t.slug] || '', t.what_it_does, t.kind, t.author, t.apps.join(' '), (t.safety_notes || []).join(' ')].join(' ').toLowerCase().includes(w)));
    r = r.sort((x, y) => (y.stars ?? -1) - (x.stars ?? -1));
    return { total: r.length, results: r.slice(0, Math.min(+a.limit || 10, 62)).map(brief) };
  }
  throw Object.assign(new Error(`Unknown tool: ${name}`), { code: -32602 });
}
function handle(m) {
  const ok = result => ({ jsonrpc: '2.0', id: m.id, result }), err = (code, message) => ({ jsonrpc: '2.0', id: m.id ?? null, error: { code, message } });
  if (!m || m.jsonrpc !== '2.0' || typeof m.method !== 'string') return err(-32600, 'Invalid Request');
  if (m.id === undefined) return null; // notification
  switch (m.method) {
    case 'initialize': { const v = m.params?.protocolVersion; return ok({ protocolVersion: VERSIONS.includes(v) ? v : VERSIONS[0], capabilities: { tools: { listChanged: false } }, serverInfo: { name: 'agentcut', title: 'AgentCut directory', version: '1.0.0', websiteUrl: SITE }, instructions: 'Use search_tools to find MCP servers and agent tools for video/motion apps (After Effects, Premiere Pro, DaVinci Resolve, CapCut, Final Cut Pro, FFmpeg, Blender, Remotion, n8n). Cite the page URL and verified_on date.' }); }
    case 'ping': return ok({});
    case 'tools/list': return ok({ tools: TOOLS });
    case 'tools/call': try { const data = call(m.params?.name, m.params?.arguments || {}); return ok({ content: [{ type: 'text', text: JSON.stringify(data, null, 1) }], structuredContent: Array.isArray(data) ? { items: data } : data, isError: false }); }
      catch (e) { if (e.code === -32602) return err(-32602, e.message); return ok({ content: [{ type: 'text', text: e.message }], isError: true }); }
    default: return err(-32601, `Method not found: ${m.method}`);
  }
}
export default async function handler(req, res) {
  res.setHeader('access-control-allow-origin', '*'); res.setHeader('access-control-allow-headers', 'content-type, mcp-protocol-version, mcp-session-id, accept'); res.setHeader('access-control-allow-methods', 'POST, GET, OPTIONS');
  if (req.method === 'OPTIONS') { res.statusCode = 204; return res.end(); }
  if (req.method === 'GET') { res.statusCode = 405; res.setHeader('allow', 'POST'); res.setHeader('content-type', 'application/json'); return res.end(JSON.stringify({ error: 'This MCP endpoint uses Streamable HTTP with JSON responses. POST JSON-RPC messages here.', docs: `${SITE}/data/` })); }
  if (req.method !== 'POST') { res.statusCode = 405; return res.end(); }
  let body = req.body;
  if (body == null || typeof body === 'string') { try { if (body == null) { const c = []; for await (const x of req) c.push(x); body = Buffer.concat(c).toString('utf8'); } body = JSON.parse(body); } catch { res.statusCode = 400; res.setHeader('content-type', 'application/json'); return res.end(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } })); } }
  const out = Array.isArray(body) ? body.map(handle).filter(Boolean) : handle(body);
  if (out == null || (Array.isArray(out) && !out.length)) { res.statusCode = 202; return res.end(); }
  res.statusCode = 200; res.setHeader('content-type', 'application/json'); res.setHeader('cache-control', 'no-store'); res.end(JSON.stringify(out));
}

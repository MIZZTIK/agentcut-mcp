// Run the same handler locally: node server.js, then POST JSON-RPC to http://localhost:3000/mcp
import http from 'node:http';
import handler from './api/mcp.js';
const port = process.env.PORT || 3000;
http.createServer((req, res) => {
  if (!req.url.startsWith('/mcp')) { res.statusCode = 404; return res.end(); }
  handler(req, res).catch(() => { res.statusCode = 500; res.end(); });
}).listen(port, () => console.log(`AgentCut MCP on http://localhost:${port}/mcp`));

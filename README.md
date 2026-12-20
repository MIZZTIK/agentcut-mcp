# AgentCut MCP

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-mizztik-agentcut-mcp-7c411f53/badge.svg)](https://www.tensorblock.co/mcp/servers/github-mizztik-agentcut-mcp-7c411f53)

AgentCut is a directory of AI agent tools and MCP servers for video editors. It focuses on editing with Claude Code and making motion graphics with Claude, across After Effects, Premiere Pro, DaVinci Resolve, CapCut, Final Cut Pro, FFmpeg, Blender, Remotion and n8n

This MCP server lets your agent search that directory while you work. It is read only and needs no account or key

Site: https://agentcut.dev

## Hosted endpoint

```
https://agentcut.dev/mcp
```

Streamable HTTP with plain JSON responses. No auth, no sessions, nothing is written

## Tools

**search_tools** finds MCP servers, CLIs and workflows for video and motion apps. Every parameter is optional

| Param | Type | Notes |
|---|---|---|
| query | string | Free text, for example "captions" or "keyframes" |
| app | string | App key such as after-effects, premiere-pro, davinci-resolve, capcut, final-cut-pro, ffmpeg. Call list_apps for all keys |
| setup_difficulty | string | easy, medium or hard |
| pricing | string | free, freemium, paid or unknown |
| resolve_edition | string | free (works on Resolve Free) or studio (Studio only) |
| limit | integer | 1 to 62, default 10 |

Results are sorted by GitHub stars and include the AgentCut page URL and the date each tool was last checked

**get_tool** returns the full record for one tool: setup steps, supported versions, safety notes, license, stars and check date

| Param | Type | Notes |
|---|---|---|
| slug | string | Required. Get slugs from search_tools |

**list_apps** lists the app categories with their keys, page URLs and tool counts. No params

## Add it to your client

Claude Code

```
claude mcp add --transport http agentcut https://agentcut.dev/mcp
```

Claude Desktop, Cursor and other clients that take a JSON config

```json
{
  "mcpServers": {
    "agentcut": {
      "type": "http",
      "url": "https://agentcut.dev/mcp"
    }
  }
}
```

If your Claude Desktop version only runs local servers, you can bridge it with mcp-remote

```json
{
  "mcpServers": {
    "agentcut": {
      "command": "npx",
      "args": ["-y", "mcp-remote", "https://agentcut.dev/mcp"]
    }
  }
}
```

## Try it with curl

```
curl -s https://agentcut.dev/mcp \
  -H 'content-type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"search_tools","arguments":{"app":"after-effects","limit":3}}}'
```

## Run it yourself

The code is one file with no dependencies. `api/mcp.js` is the handler that runs on agentcut.dev and `data/` is a snapshot of the directory it reads from

```
npm start
```

That serves it on http://localhost:3000/mcp. Node 20 or newer

The snapshot here gets updated now and then. The hosted endpoint always has the latest data

## License

MIT

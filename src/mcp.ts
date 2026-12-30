import { StdioServerTransport } from '@modelcontextprotocol/server/stdio';
import { server } from './mcpServer.js';

await server.connect(new StdioServerTransport());
console.error('MCP server ready');
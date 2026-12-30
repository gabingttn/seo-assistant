import { McpServer } from '@modelcontextprotocol/server';
import { StdioServerTransport } from '@modelcontextprotocol/server/stdio';
import { z } from 'zod';

const server = new McpServer({ name: 'seo-assistant', version: '1.0.0' });

server.registerTool(
  'sayHello',
  {
    description: 'Says hello to someone',
    inputSchema: z.object({ name: z.string() }),
  },
  async ({ name }) => {
    return { content: [{ type: 'text', text: `Bonjour ${name}!` }] };
  }
);

await server.connect(new StdioServerTransport());
console.error('MCP server ready');
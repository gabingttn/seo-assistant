import { McpServer } from '@modelcontextprotocol/server';
import { StdioServerTransport } from '@modelcontextprotocol/server/stdio';
import { z } from 'zod';
import { getOpportunities } from './tools/seoTools.js';

const WEBSITE_ID = 1; // provisoire, on le règle à la 9.3

const server = new McpServer({ name: 'seo-assistant', version: '1.0.0' });

server.registerTool(
    'getOpportunities',
    {
        description: 'Finds SEO "quick wins": search queries where a page of the site gets many impressions in Google ' +
            'but ranks in the middle of the results (often page 2), so a small improvement could bring a lot more clicks. ' +
            'Use it when the user asks what to work on, how to gain traffic, or which keywords have potential. ' +
            'Returns a list sorted by impressions (highest first).',
        inputSchema: z.object({
            startDate: z.string().describe('Date de début, format AAAA-MM-JJ'),
            endDate: z.string().describe('Date de fin, format AAAA-MM-JJ'),
        }),
    },
    async (input) => {
        const rows = await getOpportunities(WEBSITE_ID, input);
        return { content: [{ type: 'text', text: JSON.stringify(rows) }] };
    }
);

await server.connect(new StdioServerTransport());
console.error('MCP server ready');
import { McpServer } from '@modelcontextprotocol/server';
import { StdioServerTransport } from '@modelcontextprotocol/server/stdio';
import { z } from 'zod';
import { getOpportunities, getPageMetrics } from './tools/seoTools.js';
import { pool } from './db.js';
import { ACCOUNT_ID } from './config.js';

const WEBSITE_ID = 1; // provisoire, on le règle à la 9.3

const server = new McpServer({ name: 'seo-assistant', version: '1.0.0' });

server.registerTool(
  'listWebsites',
  {
    description: 'Lists the websites available, with their id, name and url. Use it first, to find the id of the website the user is talking about.',
  },
  async () => {
    const result = await pool.query(
          `SELECT id::int, name, url FROM websites WHERE account_id = $1 ORDER BY name`,
          [ACCOUNT_ID]
    );
    return { content: [{ type: 'text', text: JSON.stringify(result.rows) }] };
  }
);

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

server.registerTool(
    'getPageMetrics',
    {
        description: "Returns Google Analytics 4 traffic totals for ONE page over a date range: sessions, page views, and the sum of daily active users. " +
            "Use it to check how much real traffic a page receives, for example after getOpportunities flagged it. " +
            "Note: active_users_sum adds up daily active users, so a visitor who comes back on several days is counted several times. It is not a count of unique users.",
        inputSchema: z.object({
            url: z.string().describe("Full page URL exactly as returned by getOpportunities, e.g. 'https://ulul-couture.fr/baby-banane/'"),
            startDate: z.string().describe('Date de début, format AAAA-MM-JJ'),
            endDate: z.string().describe('Date de fin, format AAAA-MM-JJ'),
        }),
    },
    async (input) => {
        const metrics = await getPageMetrics(WEBSITE_ID, input);
        return { content: [{ type: 'text', text: JSON.stringify(metrics) }] };
    }
);

await server.connect(new StdioServerTransport());
console.error('MCP server ready');
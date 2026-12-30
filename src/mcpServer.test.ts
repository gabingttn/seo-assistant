import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest';
import { Client } from '@modelcontextprotocol/client';
import { InMemoryTransport } from '@modelcontextprotocol/server';
import { server } from './mcpServer.js';
import { pool } from './db.js';
import { getOpportunities } from './tools/seoTools.js';

vi.mock('./db.js', () => ({ pool: { query: vi.fn() } }));
vi.mock('./tools/seoTools.js', () => ({ getOpportunities: vi.fn(), getPageMetrics: vi.fn() }));

const client = new Client({ name: 'test', version: '1.0.0' });
const dates = { startDate: '2026-11-01', endDate: '2026-11-30' };

beforeAll(async () => {
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await server.connect(serverSide);
  await client.connect(clientSide);
});

beforeEach(() => {
  vi.clearAllMocks();
});

describe('MCP server', () => {
  it('refuses a website of another account', async () => {
    vi.mocked(pool.query).mockResolvedValueOnce({ rows: [] } as any);

    const result = await client.callTool({ name: 'getOpportunities', arguments: { websiteId: 999, ...dates } });

    expect(result.isError).toBe(true);
    expect(getOpportunities).not.toHaveBeenCalled();
  });

  it('calls getOpportunities on the right website', async () => {
    vi.mocked(pool.query).mockResolvedValueOnce({ rows: [{ id: 23 }] } as any);
    vi.mocked(getOpportunities).mockResolvedValueOnce([]);

    await client.callTool({ name: 'getOpportunities', arguments: { websiteId: 23, ...dates } });

    expect(getOpportunities).toHaveBeenCalledWith(23, dates);
  });
});
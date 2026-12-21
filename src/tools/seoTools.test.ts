import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import { pool } from '../db.js';
import { getOpportunities, getPageMetrics } from './seoTools.js';

beforeEach(async () => {
  if (!process.env.DATABASE_URL?.includes('_test')) {
    throw new Error('DB tests must run on the test database');
  }
  await pool.query('TRUNCATE accounts RESTART IDENTITY CASCADE');
});

afterAll(async () => {
  await pool.end();
});

describe('getOpportunities', () => {
  it('only returns the rows of the requested website', async () => {
    await pool.query(`INSERT INTO accounts (company, email) VALUES ('Test', 'test@test.fr')`);
    await pool.query(
      `INSERT INTO websites (account_id, name, url) VALUES
         (1, 'Site A', 'https://site-a.fr/'),
         (1, 'Site B', 'https://site-b.fr/')`
    );

    await pool.query(
      `INSERT INTO pages (website_id, url) VALUES
         (1, 'https://site-a.fr/robes/'),
         (2, 'https://site-b.fr/chaussures/')`
    );
    await pool.query(
      `INSERT INTO search_queries (website_id, query) VALUES
         (1, 'robe rouge'),
         (2, 'chaussures cuir')`
    );

    await pool.query(
      `INSERT INTO gsc_daily_metrics (page_id, query_id, date, clicks, impressions, position) VALUES
         (1, 1, '2026-11-15', 5, 100, 8),
         (2, 2, '2026-11-15', 3, 50, 12)`
    );

    const rows = await getOpportunities(2, { startDate: '2026-11-01', endDate: '2026-11-30' });

    expect(rows).toEqual([
      {
        url: 'https://site-b.fr/chaussures/',
        query: 'chaussures cuir',
        impressions: 50,
        clicks: 3,
        avg_position: 12,
      },
    ]);
  });
});

describe('getPageMetrics', () => {
  it('returns zeros when the page has no GA4 data', async () => {
    await pool.query(`INSERT INTO accounts (company, email) VALUES ('Test', 'test@test.fr')`);
    await pool.query(
      `INSERT INTO websites (account_id, name, url) VALUES
         (1, 'Site A', 'https://site-a.fr/')`
    );

    await pool.query(
      `INSERT INTO pages (website_id, url) VALUES
         (1, 'https://site-a.fr/robes/')`
    );

    const metrics = await getPageMetrics(1, { url: 'https://site-a.fr/robes/', startDate: '2026-11-01', endDate: '2026-11-30' });

    expect(metrics).toEqual(
      {
        sessions_sum : 0,
        page_views_sum : 0,
        active_users_sum : 0
      }
    );
  });
});
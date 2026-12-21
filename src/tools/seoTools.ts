import { pool } from '../db.js';
import Anthropic from '@anthropic-ai/sdk';

export type OpportunitiesParam = {
  minPosition?: number;
  maxPosition?: number;
  minImpressions?: number;
  resultsNb?: number;
  startDate: string;
  endDate: string;
};

export type MetricsParam = {
  url: string;
  startDate: string;
  endDate: string;
}

export const getOpportunitiesDeclaration: Anthropic.Tool = {
  name: 'getOpportunities',
  description:
    'Finds SEO "quick wins": search queries where a page of the site gets many impressions in Google ' +
    'but ranks in the middle of the results (often page 2), so a small improvement could bring a lot more clicks. ' +
    'Use it when the user asks what to work on, how to gain traffic, or which keywords have potential. ' +
    'Returns a list sorted by impressions (highest first).',
  input_schema: {
    type: 'object',
    properties: {
      minPosition: {
        type: 'number',
        description: 'Best average Google position to include (1 = top of Google). Default: 5.',
      },
      maxPosition: {
        type: 'number',
        description: 'Worst average Google position to include. Default: 20 (end of page 2).',
      },
      minImpressions: {
        type: 'integer',
        description: 'Minimum total impressions over the period, to ignore insignificant queries. Default: 2.',
      },
      resultsNb: {
        type: 'integer',
        description: 'Maximum number of opportunities to return. Default: 10.',
      },
      startDate: {
        type: 'string',
        description: 'Start of the period, format YYYY-MM-DD.',
      },
      endDate: {
        type: 'string',
        description: 'End of the period, format YYYY-MM-DD. Search Console data has a 2-3 day delay.',
      },
    },
    required: ['startDate', 'endDate'],
  },
};

export const getOpportunities = async (websiteId : number , { minPosition = 5, maxPosition = 20, minImpressions = 2, resultsNb = 10, startDate, endDate }: OpportunitiesParam) => {
  const results = await pool.query(
    `SELECT url, query, SUM(impressions)::int as impressions, SUM(clicks)::int as clicks, ROUND(AVG(position)::numeric, 1)::float AS avg_position
            FROM gsc_daily_metrics as gsc
            JOIN pages as p ON gsc.page_id = p.id 
            JOIN search_queries as sq ON gsc.query_id = sq.id
            WHERE date BETWEEN $1 AND $2 AND p.website_id = $3
            GROUP BY p.url, sq.query
            HAVING AVG(gsc.position) BETWEEN $4 AND $5 AND SUM(gsc.impressions) >= $6
            ORDER BY impressions DESC
            LIMIT $7`,
    [startDate, endDate, websiteId, minPosition, maxPosition, minImpressions, resultsNb]
  )
  return results.rows;
}

export const getPageMetricsDeclaration: Anthropic.Tool = {
  name: 'getPageMetrics',
  description:
    "Returns Google Analytics 4 traffic totals for ONE page over a date range: sessions, page views, and the sum of daily active users. " +
    "Use it to check how much real traffic a page receives, for example after getOpportunities flagged it. " +
    "Note: active_users_sum adds up daily active users, so a visitor who comes back on several days is counted several times. It is not a count of unique users.",
  input_schema: {
    type: 'object',
    properties: {
      url: {
        type: 'string',
        description: "Full page URL exactly as returned by getOpportunities, e.g. 'https://ulul-couture.fr/baby-banane/'",
      },
      startDate: { type: 'string', description: 'Start date, format YYYY-MM-DD (inclusive)' },
      endDate: { type: 'string', description: 'End date, format YYYY-MM-DD (inclusive)' },
    },
    required: ['url', 'startDate', 'endDate'],
  },
};

export const getPageMetrics = async (websiteId : number, { url, startDate, endDate }: MetricsParam) => {
  const results = await pool.query(
    `SELECT COALESCE(SUM(sessions),0)::int as sessions_sum, COALESCE(SUM(page_views),0)::int as page_views_sum, COALESCE(SUM(active_users),0)::int as active_users_sum
            FROM ga4_daily_metrics as ga4
            JOIN pages as p ON ga4.page_id = p.id 
            WHERE date BETWEEN $1 AND $2 AND p.url = $3 AND p.website_id = $4
            `,
    [startDate, endDate, url, websiteId]
  )
  return results.rows[0];
}
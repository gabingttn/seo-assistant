import { google } from 'googleapis';
import { pool } from './db.js';
import { decrypt } from './crypto.js';
import { ACCOUNT_ID } from './config.js';

export const scopes = [
  'https://www.googleapis.com/auth/webmasters.readonly',
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/analytics.readonly'
];

export const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.GOOGLE_REDIRECT_URI
);

export const daysAgo = (days : number) => {
    const date = new Date();
    date.setDate(date.getDate() - days);
    return date.toISOString().slice(0, 10);
}

const searchconsole = google.searchconsole({ version: 'v1', auth: oauth2Client });
const analyticsdata = google.analyticsdata({ version: 'v1beta', auth: oauth2Client });

const getWebsiteIdByUrl = async (url: string) => {
  const result = await pool.query<{ id: number }>(
    `SELECT id::int FROM websites WHERE url = $1 AND account_id = $2`,
    [url, ACCOUNT_ID]
  );
  const row = result.rows[0];
  if (!row) {
    console.log(`The following url could not be found : ${url}`);
    return;
  }
  return row.id;
};

export const loadGoogleCredentials = async () => {
  try {
    const result = await pool.query(
      'SELECT refresh_token_encrypted FROM google_connections WHERE account_id = $1',
      [ACCOUNT_ID]
    );
    if (result.rows.length === 0) {
      console.log('No Google credentials found in the database.');
      return;
    }
    const refreshToken = decrypt(result.rows[0].refresh_token_encrypted);
    oauth2Client.setCredentials({ refresh_token: refreshToken });
    console.log('Google credentials loaded successfully.');
  } catch (error) {
    console.error('Error loading Google credentials:', error);
    throw error;
  }
};

export const fetchSearchConsoleData = async (startDate : string, endDate: string) => {
  const siteUrl = process.env.GSC_SITE_URL;
  if (!siteUrl) {
    console.log('No GSC website url found');
    return;
  }
  try {
    const websiteId = await getWebsiteIdByUrl(siteUrl);
    if (!websiteId) return;
    const searchAnalytics = await searchconsole.searchanalytics.query({
      siteUrl: siteUrl,
      requestBody: {
        startDate: startDate,
        endDate: endDate,
        dimensions: ['query', 'page', 'date'],
        rowLimit: 25000
      }
    });
    const rows = searchAnalytics.data.rows;
    if (!rows) {
      console.log('No data found in the requested query');
      return;
    }
    console.log(rows.length + " rows GSC found");
    for (const row of rows) {
      if (!row.keys) {
        continue;
      }
      const [query, page, date] = row.keys;
      if (!query || !page || !date) {
        continue;
      }
      const pageResult = await pool.query(
        `INSERT INTO pages (website_id, url)
          VALUES ($1, $2)
          ON CONFLICT (website_id, url)
          DO UPDATE SET url = EXCLUDED.url
          RETURNING id`,
        [websiteId, page]
      );
      const pageId = pageResult.rows[0].id;
      const queryResult = await pool.query(
        `INSERT INTO search_queries (website_id, query)
          VALUES ($1, $2)
          ON CONFLICT (website_id, query)
          DO UPDATE SET query = EXCLUDED.query
          RETURNING id`,
        [websiteId, query]
      );
      const queryId = queryResult.rows[0].id;
      await pool.query(
        `INSERT INTO gsc_daily_metrics (page_id, query_id, date, clicks, impressions, position)
          VALUES ($1, $2, $3, $4, $5, $6)
          ON CONFLICT (page_id, query_id, date)
          DO UPDATE SET clicks = EXCLUDED.clicks, impressions = EXCLUDED.impressions, position = EXCLUDED.position`,
        [pageId, queryId, date, row.clicks, row.impressions, row.position]
      );
    }
  } catch (error) {
    console.error('Error loading GSC data:', error);
    throw error;
  }
};

export const fetchAnalyticsData = async (startDate : string, endDate: string) => {
  const siteProperty = process.env.GA4_PROPERTY_ID;
  const siteUrl = process.env.GSC_SITE_URL;
  if (!siteProperty || !siteUrl) {
    console.log('No GA4 property or website Url found');
    return;
  }
  try {
    const websiteId = await getWebsiteIdByUrl(siteUrl);
    if (!websiteId) return;
    const analyticsData = await analyticsdata.properties.runReport({
      property: `properties/${siteProperty}`,
      requestBody: {
        dateRanges: [{
          startDate: startDate,
          endDate: endDate
        }],
        dimensions: [{ name: 'date' }, { name: 'pagePath' }],
        metrics: [{ name: 'sessions' }, { name: 'screenPageViews' }, { name: 'activeUsers' }]
      }
    });
    const rows = analyticsData.data.rows;
    if (!rows) {
      console.log('No data found in the requested query');
      return;
    }
    console.log(rows.length + " rows GA4 found");

    for (const row of rows) {
      if (!row.dimensionValues || !row.metricValues) {
        continue;
      }
      const [date, pagePath] = row.dimensionValues;
      const [sessions, screenPageViews, activeUsers] = row.metricValues;
      if (!date?.value || !pagePath?.value || !sessions?.value || !screenPageViews?.value || !activeUsers?.value) {
        continue;
      }
      const pageUrl = new URL(pagePath.value, siteUrl).href;
      const pageResult = await pool.query(
        `INSERT INTO pages (website_id, url)
          VALUES ($1, $2)
          ON CONFLICT (website_id, url)
          DO UPDATE SET url = EXCLUDED.url
          RETURNING id`,
        [websiteId, pageUrl]
      );
      const pageId = pageResult.rows[0].id;
      await pool.query(
        `INSERT INTO ga4_daily_metrics (page_id, date, sessions, page_views, active_users)
        VALUES ($1, $2, $3, $4, $5)
        ON CONFLICT (page_id, date)
        DO UPDATE SET sessions = EXCLUDED.sessions, page_views = EXCLUDED.page_views, active_users = EXCLUDED.active_users`,
        [pageId, date.value, Number(sessions.value), Number(screenPageViews.value), Number(activeUsers.value)]
      );
    }
  } catch (error) {
    console.error('Error loading GA4 data:', error);
    throw error;
  }
};

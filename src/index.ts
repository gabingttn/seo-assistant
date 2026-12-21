import express from 'express';
import { google } from 'googleapis';
import { pool } from './db.js';
import { encrypt, decrypt } from './crypto.js';
import { askAssistant } from './assistant.js';


const ACCOUNT_ID = 1;

// ---------- Google ----------
const scopes = [
  'https://www.googleapis.com/auth/webmasters.readonly',
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/analytics.readonly'
];

const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.GOOGLE_REDIRECT_URI
);

const searchconsole = google.searchconsole({ version: 'v1', auth: oauth2Client });
const analyticsdata = google.analyticsdata({ version: 'v1beta', auth: oauth2Client })

const getWebsiteIdByUrl = async (url: string) => {
  const result = await pool.query<{ id: number }>(
    `SELECT id::int FROM websites WHERE url = $1 AND account_id = $2`,
    [url, ACCOUNT_ID]
  )
  const row = result.rows[0];
  if (!row) {
    console.log(`The following url could not be found : ${url}`);
    return;
  }
  return row.id;
}

const loadGoogleCredentials = async () => {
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
  }
};

const fetchSearchConsoleData = async () => {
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
        startDate: '2026-09-10',
        endDate: '2026-12-10',
        dimensions: ['query', 'page', 'date']
      }
    });
    const rows = searchAnalytics.data.rows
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
  }
}

const fetchAnalyticsData = async () => {
  const siteProperty = process.env.GA4_PROPERTY_ID;
  const siteUrl = process.env.GSC_SITE_URL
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
          startDate: '2026-11-30',
          endDate: '2026-12-06'
        }],
        dimensions: [{ name: 'date' }, { name: 'pagePath' }],
        metrics: [{ name: 'sessions' }, { name: 'screenPageViews' }, { name: 'activeUsers' }]
      }
    });
    const rows = analyticsData.data.rows
    if (!rows) {
      console.log('No data found in the requested query');
      return;
    }
    console.log(rows.length + " rows GA4 found");

    for (const row of rows) {
      if (!row.dimensionValues || !row.metricValues) {
        continue
      }
      const [date, pagePath] = row.dimensionValues;
      const [sessions, screenPageViews, activeUsers] = row.metricValues;
      if (!date?.value || !pagePath?.value || !sessions?.value || !screenPageViews?.value || !activeUsers?.value) {
        continue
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
      )
    }
  }
  catch (error) {
    console.error('Error loading GA4 data:', error);
  }
}

// ---------- App ----------
const app = express();
app.use(express.json());
const port = 3000;

// Santé
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.get('/db-health', async (req, res) => {
  try {
    const result = await pool.query('SELECT NOW()');
    res.json({ result: result.rows[0].now });
  } catch (error) {
    console.error('Database health check failed:', error);
    res.status(500).json({ error: 'Database health check failed' });
  }
});

// Auth Google
app.get('/auth/google', (req, res) => {
  const url = oauth2Client.generateAuthUrl({
    access_type: 'offline', // pour recevoir un refresh token
    prompt: 'consent',      // pour le recevoir à chaque connexion
    scope: scopes,
  });
  res.redirect(url);
});

app.get('/auth/google/callback', async (req, res) => {
  const code = req.query.code;
  if (typeof code !== 'string') {
    return res.status(400).json({ error: 'Code is required' });
  }

  try {
    const { tokens } = await oauth2Client.getToken(code);
    if (!tokens.refresh_token) {
      return res.status(400).json({ error: 'No refresh token received' });
    }
    oauth2Client.setCredentials(tokens);

    const userInfo = await google.oauth2({ version: 'v2', auth: oauth2Client }).userinfo.get();
    const googleEmail = userInfo.data.email;
    if (!googleEmail) {
      return res.status(400).json({ error: 'No Google email received' });
    }

    await pool.query(
      `INSERT INTO google_connections (account_id, google_email, scopes, refresh_token_encrypted)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (account_id, google_email)
       DO UPDATE SET scopes = EXCLUDED.scopes, refresh_token_encrypted = EXCLUDED.refresh_token_encrypted`,
      [ACCOUNT_ID, googleEmail, scopes.join(' '), encrypt(tokens.refresh_token)]
    );

    res.json({ status: 'ok' });
  } catch (error) {
    console.error('Google auth callback failed:', error);
    res.status(500).json({ error: 'Google authentication failed' });
  }
});

// Website
app.get('/websites', async (req, res) => {
  try {
    const result = await pool.query(`SELECT id::int, name, url FROM websites WHERE account_id = $1 ORDER BY name`,
      [ACCOUNT_ID]
    );
    res.json({ websites: result.rows });
  } catch (error) {
    console.error('GET /websites failed:', error);
    res.status(500).json({ error: 'Could not load websites' });
  }
})

// Front 
app.post('/ask', async (req, res) => {
  try {
    const messages = req.body.messages;
    const websiteId = req.body.websiteId;

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'Messages must be a non-empty array' });
    }
    const lastMessage = messages.at(-1);
    if (typeof lastMessage?.content !== 'string' || lastMessage.content.trim() === "") {
      return res.status(400).json({ error: "The question musn't be empty" });
    }
    if (!Number.isInteger(websiteId)) {
      return res.status(400).json({ error: 'Website ID must be an Integer' })
    }
    const website = await pool.query(
      'SELECT id FROM websites WHERE id = $1 AND account_id = $2',
      [websiteId, ACCOUNT_ID]
    );
    if (website.rows.length === 0) {
      return res.status(404).json({ error: 'Website not found' });
    }
    res.json({ answer: await askAssistant(messages, websiteId) });
  } catch (error) {
    console.error('POST /ask failed:', error);
    res.status(500).json({ error: 'Question failed' });
  }
})

// ---------- Démarrage ----------
app.listen(port, async () => {
  await loadGoogleCredentials();
  await fetchSearchConsoleData();
  await fetchAnalyticsData();
  console.log(`Server launched on http://localhost:${port}`);
});
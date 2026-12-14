import express from 'express';
import { google } from 'googleapis';
import fs from 'fs/promises';
import { pool } from './db.js';
import { encrypt, decrypt } from './crypto.js';

type SearchAnalyticsRow = {
  keys: string[];      // une liste de textes
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
};

type SearchAnalyticsResponse = {
  rows: SearchAnalyticsRow[];
};

const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.GOOGLE_REDIRECT_URI
);

const searchconsole = google.searchconsole({
  version: 'v1',
  auth: oauth2Client
})

const scopes = [
  'https://www.googleapis.com/auth/webmasters.readonly',
  'https://www.googleapis.com/auth/userinfo.email'
];

const readMockData = async (): Promise<SearchAnalyticsResponse> => {
  const fileContent = await fs.readFile('./mock/searchAnalytics.json', 'utf8');
  const data = JSON.parse(fileContent);
  return data;
};

const app = express();
const port = 3000;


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


app.get('/search-analytics', async (req, res) => {
  try {
    const data = await readMockData();
    res.json(data);
  }
  catch (error) {
    console.error('Error reading mock data:', error);
    res.status(500).json({ error: 'Failed to read mock data' });
  }
});

app.get('/opportunities', async (req, res) => {
  try {
    const data = await readMockData();
    const filteredData = data.rows.filter((row) => row.position > 10 && row.impressions > 1000);
    res.json(filteredData);
  }
  catch (error) {
    console.error('Error reading mock data:', error);
    res.status(500).json({ error: 'Failed to read mock data' });
  }
});

app.get('/auth/google', (req, res) => {
  const url = oauth2Client.generateAuthUrl({
    // 'offline' -> (gets refresh_token)
    prompt: 'consent',
    access_type: 'offline',

    scope: scopes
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

    await pool.query('INSERT INTO google_connections (account_id, google_email, scopes, refresh_token_encrypted) VALUES ($1, $2, $3, $4) ON CONFLICT (account_id, google_email) DO UPDATE SET scopes = EXCLUDED.scopes, refresh_token_encrypted = EXCLUDED.refresh_token_encrypted', [
      1,
      googleEmail,
      scopes.join(' '),
      encrypt(tokens.refresh_token)
    ])

    const sitesList = await searchconsole.sites.list();
    const siteUrl = sitesList.data.siteEntry?.[0]?.siteUrl;
    if (!siteUrl) {
      return res.status(400).json({ error: 'No site found' });
    }

    const searchAnalytics = await searchconsole.searchanalytics.query({
      siteUrl: siteUrl,
      requestBody: {
        startDate: '2026-11-11',
        endDate: '2026-12-09',
        dimensions: ['query']
      }
    });
    console.log(searchAnalytics.data);
    res.json({ status: 'ok' });
  } catch (error) {
    console.error('Google auth callback failed:', error);
    res.status(500).json({ error: 'Google authentication failed' });
  }
});

const loadGoogleCredentials = async () => {
  try {
    const result = await pool.query('SELECT refresh_token_encrypted FROM google_connections WHERE account_id = $1', [1]);
    if (result.rows.length === 0) {
      console.log('No Google credentials found in the database.');
      return;
    }
    const refreshTokenEncrypted = result.rows[0].refresh_token_encrypted;
    const refreshToken = decrypt(refreshTokenEncrypted);
    oauth2Client.setCredentials({ refresh_token: refreshToken });
    console.log('Google credentials loaded successfully.');
  } catch (error) {
    console.error('Error loading Google credentials:', error);
  }
};


app.listen(port, async () => {
  await loadGoogleCredentials();
  console.log(`Server launched on http://localhost:${port}`);
});
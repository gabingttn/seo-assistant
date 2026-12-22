import express from 'express';
import { google } from 'googleapis';
import { pool } from './db.js';
import { encrypt } from './crypto.js';
import { askAssistant } from './assistant.js';
import { ACCOUNT_ID } from './config.js';
import { oauth2Client, scopes } from './google.js';
import { requirePassword } from './auth.js';

export const app = express();
app.use(express.json());

// Santé
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use(requirePassword); 

app.use(express.static('frontend/dist'));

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
    const result = await pool.query(
      `SELECT id::int, name, url FROM websites WHERE account_id = $1 ORDER BY name`,
      [ACCOUNT_ID]
    );
    res.json({ websites: result.rows });
  } catch (error) {
    console.error('GET /websites failed:', error);
    res.status(500).json({ error: 'Could not load websites' });
  }
});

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
      return res.status(400).json({ error: "The question mustn't be empty" });
    }
    if (!Number.isInteger(websiteId)) {
      return res.status(400).json({ error: 'Website ID must be an Integer' });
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
});

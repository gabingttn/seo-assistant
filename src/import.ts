import { pool } from './db.js';
import { loadGoogleCredentials, fetchSearchConsoleData, fetchAnalyticsData, daysAgo } from './google.js';

const days = Number(process.env.IMPORT_DAYS ?? 10);

await loadGoogleCredentials();
await fetchSearchConsoleData(daysAgo(days), daysAgo(1));
await fetchAnalyticsData(daysAgo(days), daysAgo(1));

await pool.end();
console.log('Import finished');
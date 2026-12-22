import { app } from './app.js';
import { loadGoogleCredentials, fetchSearchConsoleData, fetchAnalyticsData } from './google.js';

const port = Number(process.env.PORT ?? 3000);

app.listen(port, async () => {
  await loadGoogleCredentials();
  await fetchSearchConsoleData();
  await fetchAnalyticsData();
  console.log(`Server launched on http://localhost:${port}`);
});

import { app } from './app.js';

const port = Number(process.env.PORT ?? 3000);

app.listen(port, async () => {
  console.log(`Server launched on http://localhost:${port}`);
});

// Vercel serverless entry point. Every /api/* request is rewritten here (see vercel.json),
// and the Express app handles routing from the original URL.
import app from '../server/app.js';

export default app;

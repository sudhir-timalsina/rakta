import express from 'express';
import cors from 'cors';
import { connectDB } from './db.js';
import authRoutes from './routes/auth.js';
import requestRoutes from './routes/requests.js';
import meRoutes from './routes/me.js';
import statsRoutes from './routes/stats.js';

const app = express();

app.disable('x-powered-by');

// On Vercel the API and the React app share one domain, so CORS only matters
// if you host the frontend somewhere else. Set CLIENT_ORIGIN to allow it.
const origins = (process.env.CLIENT_ORIGIN || '').split(',').map((s) => s.trim()).filter(Boolean);
app.use(cors({ origin: origins.length ? origins : true }));
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (req, res) => {
  res.json({ ok: true, time: new Date().toISOString() });
});

// Make sure MongoDB is connected before any route that needs it.
app.use('/api', async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    next(err);
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/me', meRoutes);
app.use('/api/stats', statsRoutes);

app.use('/api', (req, res) => {
  res.status(404).json({ error: `No API route for ${req.method} ${req.originalUrl}` });
});

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  let status = err.status || 500;
  let message = err.message;

  if (err.name === 'ValidationError') {
    status = 400;
    message = Object.values(err.errors)[0]?.message || 'Some fields are not valid.';
  } else if (err.name === 'CastError') {
    status = 400;
    message = 'Some fields are not valid.';
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'The request body is not valid JSON.';
  } else if (err.code === 11000) {
    status = 409;
    message = 'That already exists.';
  }

  if (status >= 500) {
    console.error(err);
    message = 'Something went wrong on the server. Check the server logs for details.';
  }
  res.status(status).json({ error: message });
});

export default app;

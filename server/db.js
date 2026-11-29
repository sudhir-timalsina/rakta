import mongoose from 'mongoose';

// Serverless functions (Vercel) reuse the same process between requests while it's warm.
// Caching the connection on globalThis stops us from opening a new pool on every request.
const cached = globalThis.__raktaMongo || (globalThis.__raktaMongo = { conn: null, promise: null });

export async function connectDB() {
  if (cached.conn) return cached.conn;

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not set. Add it to .env locally or to your Vercel project settings.');
  }

  if (!cached.promise) {
    mongoose.set('strictQuery', true);
    cached.promise = mongoose.connect(uri, {
      bufferCommands: false,
      serverSelectionTimeoutMS: 10000,
      maxPoolSize: 10,
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (err) {
    cached.promise = null;
    throw err;
  }
  return cached.conn;
}

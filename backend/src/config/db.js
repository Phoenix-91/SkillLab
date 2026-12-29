import mongoose from 'mongoose';

let pending;

export default async function connectDB() {
  if (mongoose.connection.readyState === 1) return;
  if (!pending) {
    const uri = process.env.MONGODB_URI?.trim();
    if (!uri) {
      console.error('Missing MONGODB_URI');
      throw new Error('Missing MONGODB_URI');
    }
    pending = mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 })
      .catch((error) => {
        console.error('MongoDB connection failed', error.name, error.code, error.syscall);
        throw error;
      })
      .finally(() => { pending = undefined; });
  }
  await pending;
}

export async function requireDB(req, res, next) {
  try {
    await connectDB();
  } catch {
    return res.status(503).json({ message: 'Database temporarily unavailable.' });
  }
  next();
}

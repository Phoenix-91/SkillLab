import { verifyToken } from '@clerk/express';

export async function requireAuth(req, res, next) {
  const token = req.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1];
  const unauthorized = () => res.status(401).json({ message: 'Sign in again to continue.' });
  if (!token) return unauthorized();
  try {
    const authorizedParties = [
      process.env.FRONTEND_URL,
      ...(process.env.NODE_ENV === 'development'
        ? ['http://localhost:5173', 'http://localhost:3000']
        : []),
    ].filter(Boolean);
    const claims = await verifyToken(token, {
      secretKey: process.env.CLERK_SECRET_KEY,
      authorizedParties,
    });
    if (!claims.sid || !claims.sub || claims.sts === 'pending') return unauthorized();
    req.userId = claims.sub;
    res.set('Cache-Control', 'private, no-store');
  } catch {
    return unauthorized();
  }
  next();
}

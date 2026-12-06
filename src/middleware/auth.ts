import type { NextFunction, Request, Response } from 'express';
import { findUserByUid } from '../db/users.ts';
import { verifySessionToken } from '../lib/auth-crypto.ts';
import { adminAuth } from '../lib/firebase-admin.ts';

export interface AuthenticatedUser {
  uid: string;
  email: string | null;
  phone: string | null;
  name: string | null;
  provider: 'google' | 'email' | 'phone';
  isFirebase: boolean;
}

export interface AuthRequest extends Request {
  authUser?: AuthenticatedUser;
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Sign in required to access chat.' });
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    return res.status(401).json({ error: 'Sign in required to access chat.' });
  }

  if (token.startsWith('local.')) {
    const payload = verifySessionToken(token);
    if (!payload) {
      return res.status(401).json({ error: 'Invalid or expired sign-in session.' });
    }

    try {
      const existing = await findUserByUid(payload.uid);
      if (!existing) {
        return res.status(401).json({ error: 'Account session is no longer valid.' });
      }

      req.authUser = {
        uid: existing.uid,
        email: existing.email,
        phone: existing.phone,
        name: existing.displayName,
        provider: payload.provider,
        isFirebase: false,
      };
      return next();
    } catch (error) {
      console.error('Error verifying local session:', error);
      return res.status(500).json({ error: 'Unable to verify session.' });
    }
  }

  try {
    const decodedToken = await adminAuth.verifyIdToken(token);
    const firebaseProvider = decodedToken.firebase?.sign_in_provider;
    const provider: 'google' | 'email' | 'phone' =
      firebaseProvider === 'password'
        ? 'email'
        : firebaseProvider === 'phone'
          ? 'phone'
          : 'google';

    req.authUser = {
      uid: decodedToken.uid,
      email: decodedToken.email ?? null,
      phone: decodedToken.phone_number ?? null,
      name: decodedToken.name ?? null,
      provider,
      isFirebase: true,
    };
    return next();
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    return res.status(401).json({ error: 'Invalid or expired sign-in session.' });
  }
};

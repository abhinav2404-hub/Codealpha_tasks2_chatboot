import crypto from 'node:crypto';
import { asc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import { chatMessages, unansweredQuestions, users } from './schema.ts';

export async function getOrCreateUser(
  uid: string,
  email: string | null,
  displayName?: string | null,
  authProvider = 'google',
) {
  try {
    const result = await db
      .insert(users)
      .values({
        uid,
        email: email || null,
        displayName: displayName ?? null,
        authProvider,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: email || null,
          displayName: displayName ?? null,
        },
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error('Database query failed in getOrCreateUser:', error);
    throw new Error('Failed to synchronize user profile.', { cause: error });
  }
}

export async function findUserByUid(uid: string) {
  try {
    const rows = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database query failed in findUserByUid:', error);
    throw new Error('Failed to look up user.', { cause: error });
  }
}

export async function findUserByEmail(email: string) {
  try {
    const rows = await db.select().from(users).where(eq(users.email, email)).limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database query failed in findUserByEmail:', error);
    throw new Error('Failed to look up user by email.', { cause: error });
  }
}

export async function findUserByPhone(phone: string) {
  try {
    const rows = await db.select().from(users).where(eq(users.phone, phone)).limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database query failed in findUserByPhone:', error);
    throw new Error('Failed to look up user by phone.', { cause: error });
  }
}

export async function createLocalUser(input: {
  email?: string | null;
  phone?: string | null;
  passwordHash: string;
  authProvider: 'email' | 'phone';
  displayName?: string | null;
}) {
  try {
    return await db.transaction(async (tx) => {
      if (input.email) {
        const existingEmail = await tx
          .select({ id: users.id })
          .from(users)
          .where(eq(users.email, input.email))
          .limit(1);
        if (existingEmail.length > 0) {
          return { conflict: true as const, user: null };
        }
      }

      if (input.phone) {
        const existingPhone = await tx
          .select({ id: users.id })
          .from(users)
          .where(eq(users.phone, input.phone))
          .limit(1);
        if (existingPhone.length > 0) {
          return { conflict: true as const, user: null };
        }
      }

      const uid = `local:${crypto.randomUUID()}`;
      const inserted = await tx
        .insert(users)
        .values({
          uid,
          email: input.email ?? null,
          phone: input.phone ?? null,
          passwordHash: input.passwordHash,
          authProvider: input.authProvider,
          displayName: input.displayName ?? null,
        })
        .returning();

      return { conflict: false as const, user: inserted[0] };
    });
  } catch (error) {
    console.error('Database query failed in createLocalUser:', error);
    throw new Error('Failed to create user account.', { cause: error });
  }
}

export async function getChatHistory(userId: number) {
  try {
    return await db
      .select()
      .from(chatMessages)
      .where(eq(chatMessages.userId, userId))
      .orderBy(asc(chatMessages.id))
      .limit(100);
  } catch (error) {
    console.error('Database query failed in getChatHistory:', error);
    throw new Error('Failed to load chat history.', { cause: error });
  }
}

export interface SaveMessageInput {
  userId: number;
  role: 'user' | 'assistant';
  content: string;
  matchedQuestion?: string | null;
  topic?: string | null;
  inScopeProb?: number | null;
  clarityScore?: number | null;
  confidenceScore?: number | null;
  suggestions?: Array<{ question: string; score: number }> | null;
}

export async function saveChatMessage(input: SaveMessageInput) {
  try {
    const result = await db
      .insert(chatMessages)
      .values({
        userId: input.userId,
        role: input.role,
        content: input.content,
        matchedQuestion: input.matchedQuestion ?? null,
        topic: input.topic ?? null,
        inScopeProb: input.inScopeProb ?? null,
        clarityScore: input.clarityScore ?? null,
        confidenceScore: input.confidenceScore ?? null,
        suggestions: input.suggestions ?? null,
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error('Database query failed in saveChatMessage:', error);
    throw new Error('Failed to save chat message.', { cause: error });
  }
}

export async function clearChatHistory(userId: number) {
  try {
    await db.delete(chatMessages).where(eq(chatMessages.userId, userId));
  } catch (error) {
    console.error('Database query failed in clearChatHistory:', error);
    throw new Error('Failed to clear chat history.', { cause: error });
  }
}

export async function logUnansweredQuestion(input: {
  userId: number;
  question: string;
  topic?: string | null;
  inScopeProb?: number | null;
  bestScore?: number | null;
  topSuggestion?: string | null;
}) {
  try {
    await db.insert(unansweredQuestions).values({
      userId: input.userId,
      question: input.question,
      topic: input.topic ?? null,
      inScopeProb: input.inScopeProb ?? null,
      bestScore: input.bestScore ?? null,
      topSuggestion: input.topSuggestion ?? null,
    });
  } catch (error) {
    console.error('Database query failed in logUnansweredQuestion:', error);
    throw new Error('Failed to log unanswered question.', { cause: error });
  }
}

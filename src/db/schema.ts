import { relations } from 'drizzle-orm';
import {
  doublePrecision,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email'),
  phone: text('phone'),
  passwordHash: text('password_hash'),
  authProvider: text('auth_provider').default('google').notNull(),
  displayName: text('display_name'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const chatMessages = pgTable('chat_messages', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  role: text('role').notNull(),
  content: text('content').notNull(),
  matchedQuestion: text('matched_question'),
  topic: text('topic'),
  inScopeProb: doublePrecision('in_scope_prob'),
  clarityScore: doublePrecision('clarity_score'),
  confidenceScore: doublePrecision('confidence_score'),
  suggestions: jsonb('suggestions').$type<Array<{ question: string; score: number }>>(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const unansweredQuestions = pgTable('unanswered_questions', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  question: text('question').notNull(),
  topic: text('topic'),
  inScopeProb: doublePrecision('in_scope_prob'),
  bestScore: doublePrecision('best_score'),
  topSuggestion: text('top_suggestion'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  messages: many(chatMessages),
  unanswered: many(unansweredQuestions),
}));

export const chatMessagesRelations = relations(chatMessages, ({ one }) => ({
  user: one(users, {
    fields: [chatMessages.userId],
    references: [users.id],
  }),
}));

export const unansweredQuestionsRelations = relations(unansweredQuestions, ({ one }) => ({
  user: one(users, {
    fields: [unansweredQuestions.userId],
    references: [users.id],
  }),
}));

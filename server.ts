import 'dotenv/config';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { findTopFaqMatches } from './src/data/faqs.ts';
import {
  clearChatHistory,
  createLocalUser,
  findUserByEmail,
  findUserByPhone,
  findUserByUid,
  getChatHistory,
  getOrCreateUser,
  logUnansweredQuestion,
  saveChatMessage,
} from './src/db/users.ts';
import {
  createSessionToken,
  hashPassword,
  normalizeEmail,
  normalizePhone,
  verifyPassword,
} from './src/lib/auth-crypto.ts';
import { type AuthRequest, type AuthenticatedUser, requireAuth } from './src/middleware/auth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const decisionsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const authAttempts = new Map<string, number[]>();
const chatAttempts = new Map<string, number[]>();
const AUTH_WINDOW_MS = 15 * 60 * 1000;
const AUTH_MAX_ATTEMPTS = 15;
const CHAT_WINDOW_MS = 60 * 1000;
const CHAT_MAX_REQUESTS = 30;
const AUTH_MAX_TRACKED_IPS = 10_000;

function checkRateLimit(
  attempts: Map<string, number[]>,
  key: string,
  windowMs: number,
  maxAttempts: number,
): boolean {
  const now = Date.now();
  const recent = (attempts.get(key) ?? []).filter((ts) => now - ts < windowMs);
  if (recent.length === 0) {
    attempts.delete(key);
  } else {
    attempts.set(key, recent);
  }

  if (recent.length >= maxAttempts) {
    return false;
  }

  if (!attempts.has(key) && attempts.size >= AUTH_MAX_TRACKED_IPS) {
    const oldestKey = attempts.keys().next().value;
    if (oldestKey) attempts.delete(oldestKey);
  }

  recent.push(now);
  attempts.set(key, recent);
  return true;
}

function checkAuthRateLimit(ip: string) {
  return checkRateLimit(authAttempts, ip, AUTH_WINDOW_MS, AUTH_MAX_ATTEMPTS);
}

async function resolveDatabaseUser(authUser: AuthenticatedUser) {
  if (authUser.isFirebase) {
    return getOrCreateUser(authUser.uid, authUser.email, authUser.name, authUser.provider);
  }
  const existing = await findUserByUid(authUser.uid);
  if (!existing) {
    throw new Error('User record not found.');
  }
  return existing;
}

function detectSocialIntent(raw: string): 'greeting' | 'thanks' | 'goodbye' | null {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return null;

  const greetings = new Set([
    'hi',
    'hello',
    'hey',
    'hii',
    'helo',
    'good morning',
    'good afternoon',
    'good evening',
    'hi there',
    'hello there',
  ]);
  if (greetings.has(cleaned)) return 'greeting';

  const thanks = new Set([
    'thanks',
    'thank you',
    'thx',
    'ty',
    'thank u',
    'thanks a lot',
    'thank you so much',
  ]);
  if (thanks.has(cleaned)) return 'thanks';

  const goodbyes = new Set(['bye', 'goodbye', 'see you', 'cya', 'bye bye']);
  if (goodbyes.has(cleaned)) return 'goodbye';

  return null;
}

function buildGeminiHistory(
  rows: Array<{ role: string; content: string }>,
): Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> {
  const mapped = rows
    .slice(-10)
    .filter((r) => (r.role === 'user' || r.role === 'assistant') && r.content.trim().length > 0)
    .map((r) => ({
      role: (r.role === 'assistant' ? 'model' : 'user') as 'user' | 'model',
      parts: [{ text: r.content }],
    }));

  const alternating: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];
  for (const turn of mapped) {
    if (alternating.length === 0 && turn.role !== 'user') {
      continue;
    }
    if (alternating.length > 0 && alternating[alternating.length - 1].role === turn.role) {
      continue;
    }
    alternating.push(turn);
  }

  if (alternating.length > 0 && alternating[alternating.length - 1].role === 'user') {
    alternating.pop();
  }

  return alternating;
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`${label} timed out after ${ms}ms`));
    }, ms);
    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

const CLARITY_CRITERIA = [
  'Vague or ambiguous question missing key context.',
  'Understandable question with minor ambiguity.',
  'Clear, specific question ready for a direct FAQ answer.',
];

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });
  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/auth/signup', async (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (!checkAuthRateLimit(clientIp)) {
      return res
        .status(429)
        .json({ error: 'Too many attempts. Please wait a few minutes and try again.' });
    }

    const mode = req.body?.mode === 'phone' ? 'phone' : req.body?.mode === 'email' ? 'email' : null;
    const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';
    const rawDisplayName =
      typeof req.body?.displayName === 'string' ? req.body.displayName.trim() : '';

    if (!mode) {
      return res.status(400).json({ error: 'Select email or phone sign-up.' });
    }
    if (rawPassword.length < 8 || rawPassword.length > 128) {
      return res
        .status(400)
        .json({ error: 'Password must be between 8 and 128 characters.' });
    }
    if (rawDisplayName.length > 80) {
      return res.status(400).json({ error: 'Name must be 80 characters or fewer.' });
    }

    let email: string | null = null;
    let phone: string | null = null;

    if (mode === 'email') {
      const rawEmail = typeof req.body?.email === 'string' ? req.body.email : '';
      email = normalizeEmail(rawEmail);
      if (!email) {
        return res.status(400).json({ error: 'Please enter a valid email address.' });
      }
    } else {
      const rawPhone = typeof req.body?.phone === 'string' ? req.body.phone : '';
      phone = normalizePhone(rawPhone);
      if (!phone) {
        return res
          .status(400)
          .json({ error: 'Please enter a valid 10–15 digit phone number.' });
      }
    }

    try {
      const passwordHash = await hashPassword(rawPassword);
      const created = await createLocalUser({
        email,
        phone,
        passwordHash,
        authProvider: mode,
        displayName: rawDisplayName || null,
      });

      if (created.conflict || !created.user) {
        return res.status(409).json({
          error:
            mode === 'email'
              ? 'An account with this email already exists. Please sign in instead.'
              : 'An account with this phone number already exists. Please sign in instead.',
        });
      }

      const token = createSessionToken({
        uid: created.user.uid,
        userId: created.user.id,
        email: created.user.email,
        phone: created.user.phone,
        name: created.user.displayName,
        provider: mode,
      });

      return res.status(201).json({
        token,
        user: {
          uid: created.user.uid,
          email: created.user.email,
          phone: created.user.phone,
          displayName: created.user.displayName,
          provider: mode,
        },
      });
    } catch (error) {
      console.error('Error in POST /api/auth/signup:', error);
      return res.status(500).json({ error: 'Unable to create your account right now.' });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (!checkAuthRateLimit(clientIp)) {
      return res
        .status(429)
        .json({ error: 'Too many attempts. Please wait a few minutes and try again.' });
    }

    const mode = req.body?.mode === 'phone' ? 'phone' : req.body?.mode === 'email' ? 'email' : null;
    const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!mode || !rawPassword) {
      return res.status(400).json({ error: 'Please fill in all required sign-in fields.' });
    }

    try {
      let userRecord = null;
      if (mode === 'email') {
        const email = normalizeEmail(typeof req.body?.email === 'string' ? req.body.email : '');
        if (!email) {
          return res.status(400).json({ error: 'Please enter a valid email address.' });
        }
        userRecord = await findUserByEmail(email);
      } else {
        const phone = normalizePhone(typeof req.body?.phone === 'string' ? req.body.phone : '');
        if (!phone) {
          return res
            .status(400)
            .json({ error: 'Please enter a valid 10–15 digit phone number.' });
        }
        userRecord = await findUserByPhone(phone);
      }

      if (!userRecord || !userRecord.passwordHash) {
        return res
          .status(401)
          .json({ error: 'Invalid credentials. Please check your details and try again.' });
      }

      const valid = await verifyPassword(rawPassword, userRecord.passwordHash);
      if (!valid) {
        return res
          .status(401)
          .json({ error: 'Invalid credentials. Please check your details and try again.' });
      }

      const token = createSessionToken({
        uid: userRecord.uid,
        userId: userRecord.id,
        email: userRecord.email,
        phone: userRecord.phone,
        name: userRecord.displayName,
        provider: mode,
      });

      return res.json({
        token,
        user: {
          uid: userRecord.uid,
          email: userRecord.email,
          phone: userRecord.phone,
          displayName: userRecord.displayName,
          provider: mode,
        },
      });
    } catch (error) {
      console.error('Error in POST /api/auth/login:', error);
      return res.status(500).json({ error: 'Unable to sign in right now.' });
    }
  });

  app.get('/api/auth/me', requireAuth, async (req: AuthRequest, res) => {
    const authUser = req.authUser!;
    return res.json({
      user: {
        uid: authUser.uid,
        email: authUser.email,
        phone: authUser.phone,
        displayName: authUser.name,
        provider: authUser.provider,
      },
    });
  });

  app.get('/api/history', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = await resolveDatabaseUser(req.authUser!);
      const messages = await getChatHistory(dbUser.id);
      return res.json({ messages });
    } catch (error) {
      console.error('Error loading chat history:', error);
      return res.status(500).json({ error: 'Unable to load your saved chat history.' });
    }
  });

  app.delete('/api/history', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUser = await resolveDatabaseUser(req.authUser!);
      await clearChatHistory(dbUser.id);
      return res.json({ ok: true });
    } catch (error) {
      console.error('Error clearing chat history:', error);
      return res.status(500).json({ error: 'Unable to clear your chat history.' });
    }
  });

  app.post('/api/chat', requireAuth, async (req: AuthRequest, res) => {
    const rawMessage = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    const fastMode = req.body?.fastMode !== false;

    if (!rawMessage) {
      return res.status(400).json({ error: 'Please enter a question before sending.' });
    }
    if (rawMessage.length > 1000) {
      return res.status(400).json({ error: 'Question must be 1,000 characters or fewer.' });
    }
    if (!checkRateLimit(chatAttempts, req.authUser!.uid, CHAT_WINDOW_MS, CHAT_MAX_REQUESTS)) {
      return res.status(429).json({ error: 'You are sending messages too quickly. Please wait a minute and try again.' });
    }

    try {
      const dbUser = await resolveDatabaseUser(req.authUser!);

      const socialIntent = detectSocialIntent(rawMessage);
      if (socialIntent) {
        const userMessage = await saveChatMessage({
          userId: dbUser.id,
          role: 'user',
          content: rawMessage,
        });

        let socialReply =
          'Hello! Ask me anything about the CodeAlpha AI internship tasks, GitHub rules, submission form, certificate, or LinkedIn video requirements.';
        if (socialIntent === 'thanks') {
          socialReply =
            'You are welcome! Feel free to ask if you have more questions about your CodeAlpha AI internship tasks or LinkedIn posts.';
        } else if (socialIntent === 'goodbye') {
          socialReply =
            'Goodbye and good luck with your CodeAlpha AI internship projects! Come back anytime if you need help.';
        }

        const assistantMessage = await saveChatMessage({
          userId: dbUser.id,
          role: 'assistant',
          content: socialReply,
          topic: 'greeting',
        });

        return res.json({ userMessage, assistantMessage });
      }

      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({ error: 'Server Gemini API key is not configured.' });
      }

      const [priorHistory, topMatches] = await Promise.all([
        getChatHistory(dbUser.id),
        Promise.resolve(findTopFaqMatches(rawMessage)),
      ]);

      const recentContext = priorHistory
        .slice(-4)
        .map((m) => `${m.role === 'user' ? 'Intern' : 'Bot'}: ${m.content}`)
        .join('\n');

      let decisionResult;
      try {
        decisionResult = await withTimeout(
          decisionsAi.decisions.create({
            model: 'gemini-decision-1',
            input: [
              {
                type: 'text',
                text: JSON.stringify({
                  recent_context: recentContext || null,
                  current_message: rawMessage,
                }),
              },
            ],
            questions: {
              in_scope: {
                type: 'noul',
                instructions:
                  'Is `current_message` (considering `recent_context` if it is a follow-up) asking about the CodeAlpha AI internship projects, tasks, GitHub rules, deadlines, submission, certificates, support contacts, or LinkedIn post/video/tagging requirements?',
                criteria: {
                  true_description:
                    'Questions about CodeAlpha AI tasks (Language Translation, FAQ Chatbot, Music Generation, Object Detection), GitHub repo naming/files/visibility, submission form, certificate/LOR, placement support, contact details, or LinkedIn status, videos, tags, captions, and hashtags.',
                  false_description:
                    'Unrelated general knowledge, coding homework help unrelated to CodeAlpha rules, weather, math, personal chat, or other internships.',
                },
              },
              topic: {
                type: 'choice',
                instructions: 'Which CodeAlpha FAQ topic best matches `current_message`?',
                criteria: {
                  project_tasks:
                    'AI internship tasks (Language Translation, FAQ Chatbot, Music Generation, Object Detection), task count, or deadlines.',
                  github_submission:
                    'GitHub repository naming (CodeAlpha_ProjectName), README, requirements file, public visibility, or WhatsApp submission form.',
                  linkedin_requirements:
                    'LinkedIn internship status, @CodeAlpha tagging, project demo videos, captions, hashtags, or GitHub link placement.',
                  certificate_support:
                    'Certificate, Letter of Recommendation, placement support, or CodeAlpha contact details.',
                  other:
                    'Anything outside CodeAlpha AI internship tasks, GitHub, submission, support, or LinkedIn requirements.',
                },
              },
              clarity: {
                type: 'score',
                instructions:
                  'Rate how clear and specific `current_message` is as an internship FAQ question.',
                criteria: CLARITY_CRITERIA,
              },
            },
          }),
          12000,
          'Decisions evaluation',
        );
      } catch (decisionError: unknown) {
        console.error('Decisions API error:', decisionError);
        const status =
          typeof decisionError === 'object' &&
          decisionError !== null &&
          'status' in decisionError &&
          typeof (decisionError as { status?: unknown }).status === 'number'
            ? (decisionError as { status: number }).status
            : 502;
        return res.status(status >= 400 && status < 600 ? status : 502).json({
          error: 'Could not evaluate your question right now. Please try again.',
        });
      }

      if (!decisionResult.answers) {
        return res.status(400).json({
          error: 'Your message could not be evaluated due to content safety policies.',
        });
      }

      const inScopeAns = decisionResult.answers.in_scope;
      const topicAns = decisionResult.answers.topic;
      const clarityAns = decisionResult.answers.clarity;

      const inScopeProb = inScopeAns?.type === 'noul' ? inScopeAns.noul : 0.5;
      const topicChoice = topicAns?.type === 'choice' ? topicAns.choice : 'other';
      const clarityScore = clarityAns?.type === 'score' ? clarityAns.score : 1;
      const bestTfidfScore = topMatches[0]?.score ?? 0;

      const userMessage = await saveChatMessage({
        userId: dbUser.id,
        role: 'user',
        content: rawMessage,
      });

      const isOutOfScope =
        inScopeProb < 0.45 || (topicChoice === 'other' && bestTfidfScore < 0.2);

      if (isOutOfScope) {
        const suggestionList = topMatches.map((m) => ({
          question: m.faq.question,
          score: Number(m.score.toFixed(3)),
        }));

        await logUnansweredQuestion({
          userId: dbUser.id,
          question: rawMessage,
          topic: topicChoice,
          inScopeProb,
          bestScore: bestTfidfScore,
          topSuggestion: suggestionList[0]?.question ?? null,
        });

        const fallbackText =
          'I only answer questions about the CodeAlpha AI internship projects, tasks, submission process, and LinkedIn requirements. Try one of the suggested questions below or pick a topic from the sidebar.';

        const assistantMessage = await saveChatMessage({
          userId: dbUser.id,
          role: 'assistant',
          content: fallbackText,
          topic: 'other',
          inScopeProb,
          clarityScore,
          confidenceScore: bestTfidfScore,
          suggestions: suggestionList,
        });

        return res.json({ userMessage, assistantMessage });
      }

      const faqReferenceBlock = topMatches
        .map(
          (m, index) =>
            `${index + 1}. [${m.faq.category}] Q: ${m.faq.question}\n   Official Answer: ${m.faq.answer}`,
        )
        .join('\n\n');

      const systemInstruction = `You are the official CodeAlpha AI Internship FAQ Bot.
Answer ONLY about:
1. CodeAlpha AI internship projects & tasks (completing 2 or 3 of the 4 tasks: Language Translation Tool with APIs, FAQ Chatbot with NLTK or spaCy, Music Generation with music21 and LSTM, Object Detection and Tracking with OpenCV, YOLO, and SORT; GitHub repo naming CodeAlpha_ProjectName; uploading complete source code, README, and requirements; submission form in WhatsApp group; certificate, Letter of Recommendation, placement support, and official contacts www.codealpha.tech, services@codealpha.tech, +91 9336576683).
2. LinkedIn requirements (sharing internship status and tagging @CodeAlpha, posting a project explanation video with the GitHub link, captions, hashtags, making the GitHub repo public).

STRICT RULES:
- Use only facts from the matched FAQ reference below and prior conversation context.
- Never invent unprovided details (such as exact batch deadlines, exact video duration in minutes/seconds, or specific LOR grading criteria). Whenever a specific rule or timeline is not stated in the reference, explicitly say it is "shared in the WhatsApp group" or "shared by the CodeAlpha team".
- Keep replies concise (1 to 3 clear sentences), friendly, and practical.
- If the user asks a follow-up question, connect smoothly to the prior turn while staying strictly grounded in CodeAlpha policy.

TOP MATCHED FAQ REFERENCES:
${faqReferenceBlock}`;

      const model = fastMode ? 'gemini-3.1-flash-lite' : 'gemini-4-hydrogen';
      const geminiHistory = buildGeminiHistory(priorHistory);

      let replyText = '';
      try {
        const chat = ai.chats.create({
          model,
          history: geminiHistory,
          config: {
            systemInstruction,
            thinkingConfig: {
              thinkingLevel: fastMode ? ThinkingLevel.MINIMAL : ThinkingLevel.LOW,
            },
          },
        });
        const response = await withTimeout(
          chat.sendMessage({ message: rawMessage }),
          22000,
          'FAQ answer generation',
        );
        replyText = response.text?.trim() || '';
      } catch (geminiError: unknown) {
        console.error('Gemini Chat error:', geminiError);
        return res.status(502).json({
          error: 'Unable to generate an FAQ response right now. Please try again.',
        });
      }

      if (!replyText) {
        return res.status(502).json({
          error: 'Received an empty response from the assistant. Please try again.',
        });
      }

      const showSuggestions = bestTfidfScore < 0.22;
      const assistantMessage = await saveChatMessage({
        userId: dbUser.id,
        role: 'assistant',
        content: replyText,
        matchedQuestion: topMatches[0]?.faq.question ?? null,
        topic: topicChoice,
        inScopeProb,
        clarityScore,
        confidenceScore: bestTfidfScore,
        suggestions: showSuggestions
          ? topMatches.map((m) => ({
              question: m.faq.question,
              score: Number(m.score.toFixed(3)),
            }))
          : null,
      });

      return res.json({ userMessage, assistantMessage });
    } catch (error) {
      console.error('Unexpected error in POST /api/chat:', error);
      return res.status(500).json({ error: 'Unable to process your question right now.' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CodeAlpha FAQ Bot server listening on port ${PORT}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});

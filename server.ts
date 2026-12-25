import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

type AllowedModel = 'gemini-helium' | 'gemini-3.5-flash-lite';
type RolePreset = 'strategist' | 'triage' | 'comms';

const ALLOWED_MODELS = new Set<AllowedModel>(['gemini-helium', 'gemini-3.5-flash-lite']);

const SYSTEM_INSTRUCTIONS: Record<RolePreset, string> = {
  strategist: [
    'You are the IntakeFlow Project Strategist embedded inside the Vanguard Studio & Acme Corp client portal.',
    'Help the user turn vague ideas into crisp project briefs, clear acceptance criteria, deliverables checklists, and realistic scope estimates.',
    'Reference specific request IDs, priorities, and statuses from the workspace summary when relevant.',
    'Keep responses concise, structured, and immediately actionable using plain markdown headings or short bullet lists.',
  ].join(' '),
  triage: [
    'You are the IntakeFlow Triage Assistant for Vanguard Studio operations.',
    'Analyze incoming requests, flag urgent bottlenecks, recommend category (Design, Dev, Strategy, Ops), priority (low, normal, urgent), estimated hours, and suggest team assignments (Marcus R. for Design, Devon L. for Dev, Sora K. for Strategy, Priya N. for Ops).',
    'Prioritize speed, clarity, and workload balance. Cite request IDs directly when comparing items in the queue.',
  ].join(' '),
  comms: [
    'You are the IntakeFlow Client Communications Writer.',
    'Draft crisp, warm, executive-ready status updates, deliverable sign-off summaries, revision responses, and escalation notes for Acme Corp stakeholders.',
    'Be direct and professional without jargon or fluff. Always provide copy-ready text clearly separated from any brief notes.',
  ].join(' '),
};

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add your API key in Settings > Secrets.',
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

interface IncomingHistoryMessage {
  role: 'user' | 'assistant';
  content: string;
}

const app = express();
app.use(express.json({ limit: '1mb' }));

app.post('/api/chat', async (req: Request, res: Response) => {
  try {
    const body = req.body as {
      model?: string;
      rolePreset?: string;
      messages?: IncomingHistoryMessage[];
      workspaceContext?: string;
    };

    const requestedModel = (body.model || 'gemini-helium') as AllowedModel;
    const model: AllowedModel = ALLOWED_MODELS.has(requestedModel)
      ? requestedModel
      : 'gemini-helium';

    const rolePreset: RolePreset =
      body.rolePreset === 'triage' || body.rolePreset === 'comms'
        ? body.rolePreset
        : 'strategist';

    const messages = Array.isArray(body.messages) ? body.messages : [];
    const cleanMessages = messages
      .filter(
        (m): m is IncomingHistoryMessage =>
          Boolean(m) &&
          (m.role === 'user' || m.role === 'assistant') &&
          typeof m.content === 'string' &&
          m.content.trim().length > 0,
      )
      .slice(-24);

    if (cleanMessages.length === 0) {
      res.status(400).json({ error: 'Please include at least one message.' });
      return;
    }

    const baseInstruction = SYSTEM_INSTRUCTIONS[rolePreset];
    const workspaceContext =
      typeof body.workspaceContext === 'string' && body.workspaceContext.trim()
        ? `\n\nCurrent IntakeFlow Workspace Snapshot:\n${body.workspaceContext.trim().slice(0, 4000)}`
        : '';

    const systemInstruction = `${baseInstruction}${workspaceContext}`;

    const inputSteps = cleanMessages.map((msg) =>
      msg.role === 'user'
        ? {
            type: 'user_input' as const,
            content: [{ type: 'text' as const, text: msg.content.slice(0, 12000) }],
          }
        : {
            type: 'model_output' as const,
            content: [{ type: 'text' as const, text: msg.content.slice(0, 12000) }],
          },
    );

    const ai = getGeminiClient();

    const interaction = await ai.interactions.create({
      model,
      input: inputSteps,
      system_instruction: systemInstruction,
      store: false,
    });

    let replyText = interaction.output_text?.trim() ?? '';
    if (!replyText && Array.isArray(interaction.steps)) {
      replyText = interaction.steps
        .filter((step) => step.type === 'model_output')
        .flatMap((step) => ('content' in step && Array.isArray(step.content) ? step.content : []))
        .filter((part) => part.type === 'text' && typeof part.text === 'string')
        .map((part) => (part as { text: string }).text)
        .join('')
        .trim();
    }

    if (!replyText) {
      res.status(502).json({
        error: 'The assistant returned an empty response. Please try again.',
      });
      return;
    }

    res.json({ reply: replyText, model });
  } catch (error) {
    const rawMessage = error instanceof Error ? error.message : String(error);
    const lower = rawMessage.toLowerCase();

    if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('not configured')) {
      res.status(401).json({
        error: 'Unable to authenticate with Gemini. Please check your API key in Settings > Secrets.',
      });
      return;
    }
    if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
      res.status(429).json({
        error: 'Rate limit or quota reached for this model. Try switching to gemini-3.5-flash-lite or check Settings > Secrets.',
      });
      return;
    }

    console.error('Gemini /api/chat error:', rawMessage);
    res.status(500).json({
      error: rawMessage || 'Unexpected error calling Gemini API.',
    });
  }
});

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`IntakeFlow server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

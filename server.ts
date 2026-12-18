import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import {fileURLToPath} from 'url';
import {GoogleGenAI} from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;

interface CompactRouteInput {
  id: string;
  townName: string;
  stateName: string;
  routeTitle: string;
  origin: string;
  destinationLandmark: string;
  dropOffCue: string;
  fareSummary: string;
}

const app = express();
app.use(express.json({limit: '6mb'}));

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {'User-Agent': 'aistudio-build'},
    },
  });
}

app.post('/api/voice-assist', async (req, res) => {
  try {
    const {query, routes, preferredCity, audioBase64, audioMimeType} = req.body as {
      query?: string;
      routes?: CompactRouteInput[];
      preferredCity?: string;
      audioBase64?: string;
      audioMimeType?: string;
    };

    const cleanQuery = typeof query === 'string' ? query.trim() : '';
    const hasAudio =
      typeof audioBase64 === 'string' &&
      audioBase64.length > 0 &&
      typeof audioMimeType === 'string' &&
      audioMimeType.startsWith('audio/');

    if (!cleanQuery && !hasAudio) {
      res.status(400).json({error: 'Please speak a voice note or type a route question.'});
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Gemini API key is not configured on the server. Check Settings > Secrets or use Offline Route Match.',
      });
      return;
    }

    const routeCatalog = Array.isArray(routes) ? routes.slice(0, 12) : [];
    const catalogJson = JSON.stringify(routeCatalog);

    const systemInstruction = [
      'You are Antilost, a warm, concise local street navigation and fair transport fare assistant for Kwara and Oyo towns in Nigeria (Ilorin, Offa, Ibadan, Ogbomoso).',
      'Understand questions in English, Yoruba, and Nigerian Pidgin, and reply warmly in the same language or simple clear English in 1-2 short sentences.',
      'Always match the user question against the provided local routes catalog JSON when a relevant route exists.',
      'Return valid JSON matching the schema: transcript (what the user asked), reply (short friendly answer), matchedRouteId (exact id from catalog or empty string if no route matches), suggestedVehicle ("keke" | "okada" | "bus"), suggestedCondition ("normal" | "rush" | "nightRain"), expectedFareText (e.g. "₦200 – ₦250"), and dropOffCue (exact visual cue to watch for).',
    ].join(' ');

    const promptText = `Traveler city: ${preferredCity || 'Kwara/Oyo'}.\nLocal routes catalog:\n${catalogJson}\n\n${
      cleanQuery
        ? `Traveler question: "${cleanQuery}"`
        : 'Transcribe the traveler audio voice note and answer their local route or transport fare question using the catalog.'
    }`;

    const inputPayload = hasAudio
      ? [
          {
            type: 'audio' as const,
            mime_type: audioMimeType!,
            data: audioBase64!,
          },
          {
            type: 'text' as const,
            text: promptText,
          },
        ]
      : promptText;

    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      input: inputPayload,
      system_instruction: systemInstruction,
      generation_config: {
        thinking_level: 'low',
      },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            transcript: {type: 'string'},
            reply: {type: 'string'},
            matchedRouteId: {type: 'string'},
            suggestedVehicle: {type: 'string'},
            suggestedCondition: {type: 'string'},
            expectedFareText: {type: 'string'},
            dropOffCue: {type: 'string'},
          },
          required: [
            'transcript',
            'reply',
            'matchedRouteId',
            'suggestedVehicle',
            'suggestedCondition',
            'expectedFareText',
            'dropOffCue',
          ],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({error: 'Empty response from Gemini API.'});
      return;
    }

    const parsed = JSON.parse(rawText);
    res.json({
      source: 'gemini',
      ...parsed,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unable to reach Gemini Voice Assistant.';
    const status = message.includes('429') ? 429 : message.includes('403') ? 403 : 500;
    res.status(status).json({error: message});
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const httpServer = http.createServer(app);

  if (!isProd) {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        ws: {server: httpServer},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Antilost server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Antilost server:', err);
  process.exit(1);
});

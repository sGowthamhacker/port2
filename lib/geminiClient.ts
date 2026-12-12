import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import type { ChatMessageInput } from './askAiWorkflow.js';

const GEMINI_FALLBACK_MODELS: Array<{
  model: 'gemini-4-hydrogen' | 'gemini-3.5-flash-lite';
  thinkingLevelKey: 'LOW' | 'MINIMAL';
}> = [
  { model: 'gemini-4-hydrogen', thinkingLevelKey: 'LOW' },
  { model: 'gemini-3.5-flash-lite', thinkingLevelKey: 'MINIMAL' },
];

export function getGeminiApiKey(): string {
  const raw =
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_GENERATIVE_AI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    '';
  const key = raw.trim().replace(/^["']|["']$/g, '');
  if (!key || key === 'MY_GEMINI_API_KEY' || key === 'placeholder') return '';
  return key;
}

export function createGeminiServerClient(apiKey: string): GoogleGenAI {
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export async function streamGeminiFallback(params: {
  apiKey: string;
  systemPrompt: string;
  cleanMessages: ChatMessageInput[];
  signal?: AbortSignal;
  onStart?: (model: string) => void;
  onToken: (token: string) => void;
}): Promise<{ ok: boolean; model?: string; status?: number; errorMessage?: string }> {
  const { apiKey, systemPrompt, cleanMessages, signal, onStart, onToken } = params;
  const ai = createGeminiServerClient(apiKey);

  const contents = cleanMessages.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));

  let lastStatus = 503;
  let lastError = 'Gemini AI request failed.';

  for (const target of GEMINI_FALLBACK_MODELS) {
    if (signal?.aborted) {
      return { ok: false, status: 499, errorMessage: 'Request aborted.' };
    }

    const resolvedLevel = ThinkingLevel?.[target.thinkingLevelKey];
    const configVariants = resolvedLevel
      ? [
          {
            systemInstruction: systemPrompt,
            thinkingConfig: { thinkingLevel: resolvedLevel },
            abortSignal: signal,
          },
          {
            systemInstruction: systemPrompt,
            abortSignal: signal,
          },
        ]
      : [
          {
            systemInstruction: systemPrompt,
            abortSignal: signal,
          },
        ];

    for (let vIdx = 0; vIdx < configVariants.length; vIdx++) {
      if (signal?.aborted) {
        return { ok: false, status: 499, errorMessage: 'Request aborted.' };
      }

      try {
        const responseStream = await ai.models.generateContentStream({
          model: target.model,
          contents,
          config: configVariants[vIdx],
        });

        let emitted = false;
        for await (const chunk of responseStream) {
          if (signal?.aborted) break;
          const text = chunk.text;
          if (typeof text === 'string' && text.length > 0) {
            if (!emitted) {
              onStart?.(target.model);
            }
            onToken(text);
            emitted = true;
          }
        }

        if (emitted) {
          return { ok: true, model: target.model };
        }
        lastStatus = 502;
        lastError = `${target.model} returned an empty response.`;
        break;
      } catch (err: any) {
        if (err?.name === 'AbortError' || signal?.aborted) {
          return { ok: false, status: 504, errorMessage: 'Request timed out.' };
        }
        const status = Number(err?.status || err?.code);
        lastStatus = Number.isFinite(status) && status >= 400 ? status : 503;
        lastError = err?.message || `Gemini fallback failed (${target.model})`;
        if (lastStatus === 400 && vIdx === 0 && configVariants.length > 1) {
          continue;
        }
        if (lastStatus === 401 || lastStatus === 403) {
          return { ok: false, status: lastStatus, errorMessage: lastError };
        }
        break;
      }
    }
  }

  return { ok: false, status: lastStatus, errorMessage: lastError };
}


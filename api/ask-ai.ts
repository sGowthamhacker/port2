import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  sanitizePortfolioForWorkflow,
  buildSkillSystemPrompt,
  buildFollowUpSuggestions,
  selectModelFallbackChain,
  createThinkTagFilter,
  formatModelDisplayName,
  getOpenRouterApiKeys,
  type ChatMessageInput,
  type ResponseStyle,
} from '../lib/askAiWorkflow.js';
import { getGeminiApiKeys, streamGeminiFallback } from '../lib/geminiClient.js';

const modelCooldownUntil = new Map<string, number>();
const keyCooldownUntil = new Map<string, number>();
const rateBuckets = new Map<string, number[]>();
function isRateLimited(key: string, maxHits: number, windowMs: number): boolean {
  const now = Date.now();
  const hits = (rateBuckets.get(key) || []).filter((ts) => now - ts < windowMs);
  if (hits.length >= maxHits) {
    rateBuckets.set(key, hits);
    return true;
  }
  hits.push(now);
  rateBuckets.set(key, hits);
  return false;
}

async function loadPortfolioContext(fallbackSnapshot: unknown): Promise<Record<string, any> | null> {
  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const readKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || '').trim();

  if (supabaseUrl && readKey && !supabaseUrl.includes('placeholder') && readKey !== 'placeholder') {
    try {
      const response = await fetch(`${supabaseUrl}/rest/v1/portfolio?id=eq.1&select=content`, {
        headers: {
          apikey: readKey,
          Authorization: `Bearer ${readKey}`,
        },
      });
      if (response.ok) {
        const rows = await response.json();
        const sanitized = sanitizePortfolioForWorkflow(rows?.[0]?.content);
        if (sanitized) return sanitized;
      }
    } catch (err) {
      console.error('AskAI failed fetching Supabase portfolio:', err);
    }
  }

  return sanitizePortfolioForWorkflow(fallbackSnapshot);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const allowedOrigin = (process.env.APP_URL || '').trim();
    if (allowedOrigin && req.headers?.origin === allowedOrigin) {
      res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
      res.setHeader('Vary', 'Origin');
    }
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
      return res.status(200).end();
    }
    if (req.method !== 'POST') {
      return res.status(405).json({ error: 'Method Not Allowed' });
    }

    const clientIp =
      (typeof req.headers?.['x-forwarded-for'] === 'string'
        ? req.headers['x-forwarded-for'].split(',')[0].trim()
        : '') || 'unknown';
    if (isRateLimited(`askai:${clientIp}`, 25, 60 * 1000)) {
      return res.status(429).json({ error: 'Too many questions right now. Please wait a moment and try again.' });
    }

    const openRouterKeys = getOpenRouterApiKeys();
    const geminiKeys = getGeminiApiKeys();
    if (openRouterKeys.length === 0 && geminiKeys.length === 0) {
      return res.status(503).json({
        error: 'AskAI is not configured yet. Please add an AI API key in the server environment secrets.',
      });
    }

    const rawBody =
      typeof req.body === 'string'
        ? (() => {
            try {
              return JSON.parse(req.body);
            } catch {
              return {};
            }
          })()
        : req.body;
    const body = rawBody && typeof rawBody === 'object' ? rawBody : {};
    const rawMessages = Array.isArray(body.messages) ? body.messages : [];
    const cleanMessages: ChatMessageInput[] = rawMessages
      .filter(
        (m: any) =>
          m &&
          (m.role === 'user' || m.role === 'assistant') &&
          typeof m.content === 'string' &&
          m.content.trim().length > 0
      )
      .slice(-10)
      .map((m: any) => ({
        role: m.role,
        content: m.content.trim().slice(0, 2000),
      }));

    if (cleanMessages.length === 0 || cleanMessages[cleanMessages.length - 1].role !== 'user') {
      return res.status(400).json({ error: 'Please enter a valid question.' });
    }

    const rawExcluded = Array.isArray(body.excludedSuggestions) ? body.excludedSuggestions : [];
    const excludedSuggestions: string[] = rawExcluded
      .filter((s: unknown): s is string => typeof s === 'string' && s.trim().length > 0)
      .slice(-80)
      .map((s: string) => s.trim().slice(0, 200));

    const rawStyle = body.responseStyle;
    const responseStyle: ResponseStyle =
      rawStyle === 'recruiter' || rawStyle === 'technical' ? rawStyle : 'conversational';

    const portfolio = await loadPortfolioContext(body.portfolioSnapshot);
    const { systemPrompt, analysis } = buildSkillSystemPrompt(
      portfolio,
      cleanMessages,
      responseStyle
    );
    const suggestions = buildFollowUpSuggestions(
      portfolio,
      analysis,
      cleanMessages,
      excludedSuggestions
    );

    const configuredModel = (process.env.OPENROUTER_MODEL || '').trim();
    const hasImages = rawMessages.some(
      (m: any) =>
        Array.isArray(m?.content) &&
        m.content.some((part: any) => part?.type === 'image_url' || part?.type === 'image')
    );
    const hasStructuredFormat = Boolean(body?.structured) || body?.responseFormat === 'json';

    const { models: plannedModels } = selectModelFallbackChain({
      configuredModel,
      cleanMessages,
      analysis,
      responseStyle,
      hasImages,
      hasStructuredFormat,
    });

    const nowMs = Date.now();
    const healthyModels = plannedModels.filter(
      (m) => m === 'openrouter/free' || (modelCooldownUntil.get(m) || 0) <= nowMs
    );
    const cooledModels = plannedModels.filter(
      (m) => m !== 'openrouter/free' && (modelCooldownUntil.get(m) || 0) > nowMs
    );
    const candidateModels = openRouterKeys.length > 0 ? [...healthyModels, ...cooledModels] : [];

    const healthyKeys = openRouterKeys.filter((k) => (keyCooldownUntil.get(k) || 0) <= nowMs);
    const cooledKeys = openRouterKeys.filter((k) => (keyCooldownUntil.get(k) || 0) > nowMs);
    const orderedKeys = [...healthyKeys, ...cooledKeys];

    let clientDisconnected = false;
    let activeAttemptCtrl: AbortController | null = null;
    if (typeof (res as any).on === 'function') {
      (res as any).on('close', () => {
        if (!res.writableEnded) {
          clientDisconnected = true;
          activeAttemptCtrl?.abort();
        }
      });
    }

    let sseStarted = false;
    const ensureSseHeaders = () => {
      if (!sseStarted) {
        sseStarted = true;
        res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache, no-transform');
        res.setHeader('Connection', 'keep-alive');
      }
    };

    let lastErrorStatus = 500;
    let lastErrorMsg = 'OpenRouter request failed.';
    let lastOpenRouterStatus: number | null = null;
    let lastGeminiStatus: number | null = null;
    let completedStream = false;

    for (const activeOpenRouterKey of orderedKeys) {
      if (clientDisconnected || completedStream) break;

      for (const targetModel of candidateModels) {
        if (clientDisconnected) break;

        const maxAttemptsForModel = targetModel === 'openrouter/free' ? 2 : 1;
        for (let modelAttempt = 0; modelAttempt < maxAttemptsForModel; modelAttempt++) {
          if (clientDisconnected) break;
          if (modelAttempt > 0) {
            await new Promise((r) => setTimeout(r, 250));
          }

      const attemptCtrl = new AbortController();
      activeAttemptCtrl = attemptCtrl;
      const timeoutMs = targetModel === 'openrouter/free' ? 20000 : 12000;
      const attemptTimeout = setTimeout(() => attemptCtrl.abort(), timeoutMs);

      try {
        const attempt = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          signal: attemptCtrl.signal,
          headers: {
            Authorization: `Bearer ${activeOpenRouterKey}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': (process.env.APP_URL || 'https://gowthamsecs.vercel.app').trim(),
            'X-Title': 'Gowtham.sec Portfolio AskAI',
          },
          body: JSON.stringify({
            model: targetModel,
            stream: true,
            temperature: 0.55,
            max_tokens: 650,
            messages: [{ role: 'system', content: systemPrompt }, ...cleanMessages],
          }),
        });

        if (!attempt.ok || !attempt.body) {
          lastErrorStatus = attempt.status;
          const errJson = await attempt.json().catch(() => null);
          lastErrorMsg = errJson?.error?.message || `OpenRouter error (${attempt.status})`;

          if (attempt.status === 401 || attempt.status === 403) {
            keyCooldownUntil.set(activeOpenRouterKey, Date.now() + 10 * 60_000);
            modelAttempt = maxAttemptsForModel;
            break;
          }
          if (attempt.status === 429 && targetModel !== 'openrouter/free') {
            modelCooldownUntil.set(targetModel, Date.now() + 45_000);
          }
          continue;
        }

        keyCooldownUntil.delete(activeOpenRouterKey);
        modelCooldownUntil.delete(targetModel);

        const reader = attempt.body.getReader();
        const decoder = new TextDecoder();
        const filterThink = createThinkTagFilter();
        let buffer = '';
        let emittedAnyToken = false;
        let streamErroredBeforeTokens = false;
        let resolvedModelId = targetModel;

        while (true) {
          if (clientDisconnected) break;
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed || !trimmed.startsWith('data:')) continue;
            const payload = trimmed.slice(5).trim();
            if (payload === '[DONE]') continue;
            try {
              const parsed = JSON.parse(payload);
              if (typeof parsed?.model === 'string' && parsed.model.trim()) {
                resolvedModelId = parsed.model.trim();
              }
              if (parsed?.error) {
                lastErrorStatus = Number(parsed.error.code) || 429;
                lastErrorMsg = parsed.error.message || 'Upstream stream error';
                if (lastErrorStatus === 429 && targetModel !== 'openrouter/free') {
                  modelCooldownUntil.set(targetModel, Date.now() + 45_000);
                }
                if (!emittedAnyToken) {
                  streamErroredBeforeTokens = true;
                }
                break;
              }
              const rawDelta =
                parsed?.choices?.[0]?.delta?.content ??
                parsed?.choices?.[0]?.message?.content;
              const delta =
                typeof rawDelta === 'string'
                  ? rawDelta
                  : Array.isArray(rawDelta)
                    ? rawDelta
                        .map((part: any) => (typeof part?.text === 'string' ? part.text : ''))
                        .join('')
                    : '';
              if (delta.length > 0) {
                const cleanDelta = filterThink(delta, false);
                if (cleanDelta.length > 0) {
                  ensureSseHeaders();
                  if (!emittedAnyToken) {
                    clearTimeout(attemptTimeout);
                    res.write(
                      `data: ${JSON.stringify({ model: formatModelDisplayName(resolvedModelId) })}\n\n`
                    );
                  }
                  res.write(`data: ${JSON.stringify({ token: cleanDelta })}\n\n`);
                  emittedAnyToken = true;
                }
              }
            } catch {
              // Ignore partial SSE comment/keepalive lines
            }
          }

          if (streamErroredBeforeTokens) {
            await reader.cancel().catch(() => {});
            break;
          }
        }

        if (clientDisconnected) break;
        if (streamErroredBeforeTokens || !emittedAnyToken) {
          continue;
        }

        const trailing = filterThink('', true);
        if (trailing.length > 0) {
          ensureSseHeaders();
          res.write(`data: ${JSON.stringify({ token: trailing })}\n\n`);
        }

        const usedModelName = formatModelDisplayName(resolvedModelId);
        ensureSseHeaders();
        res.write(`data: ${JSON.stringify({ done: true, model: usedModelName, suggestions })}\n\n`);
        completedStream = true;
        return res.end();
      } catch (fetchErr: any) {
        lastErrorStatus = fetchErr?.name === 'AbortError' ? 504 : 502;
        lastErrorMsg = fetchErr?.message || 'Upstream fetch error';
        if (clientDisconnected) break;
        continue;
      } finally {
        clearTimeout(attemptTimeout);
        if (activeAttemptCtrl === attemptCtrl) {
          activeAttemptCtrl = null;
        }
      }
        }
        if (lastErrorStatus === 401 || lastErrorStatus === 403) {
          break;
        }
      }
    }

    if (clientDisconnected) {
      return res.end();
    }

    if (openRouterKeys.length > 0 && !completedStream) {
      lastOpenRouterStatus = lastErrorStatus;
    }

    if (!completedStream && geminiKeys.length > 0 && !clientDisconnected) {
      for (const activeGeminiKey of geminiKeys) {
        if (clientDisconnected || completedStream) break;
        const geminiCtrl = new AbortController();
        activeAttemptCtrl = geminiCtrl;
        const geminiTimeout = setTimeout(() => geminiCtrl.abort(), 20000);
        try {
          const geminiResult = await streamGeminiFallback({
            apiKey: activeGeminiKey,
            systemPrompt,
            cleanMessages,
            signal: geminiCtrl.signal,
            onStart: (geminiModel) => {
              ensureSseHeaders();
              res.write(
                `data: ${JSON.stringify({ model: formatModelDisplayName(geminiModel) })}\n\n`
              );
            },
            onToken: (token) => {
              ensureSseHeaders();
              res.write(`data: ${JSON.stringify({ token })}\n\n`);
            },
          });
          if (geminiResult.ok && !clientDisconnected) {
            const usedModelName = formatModelDisplayName(geminiResult.model);
            ensureSseHeaders();
            res.write(
              `data: ${JSON.stringify({ done: true, model: usedModelName, suggestions })}\n\n`
            );
            completedStream = true;
            return res.end();
          }
          if (geminiResult.status) {
            lastGeminiStatus = geminiResult.status;
            lastErrorStatus = geminiResult.status;
          }
          if (geminiResult.errorMessage) lastErrorMsg = geminiResult.errorMessage;
        } finally {
          clearTimeout(geminiTimeout);
          if (activeAttemptCtrl === geminiCtrl) {
            activeAttemptCtrl = null;
          }
        }
      }
    }

    if (clientDisconnected) {
      return res.end();
    }

    if (!completedStream) {
      const diagnostics = {
        openRouterKeys: openRouterKeys.length,
        geminiKeys: geminiKeys.length,
        openRouterStatus: lastOpenRouterStatus,
        geminiStatus: lastGeminiStatus,
      };
      console.error('AskAI all fallback models failed:', diagnostics, lastErrorMsg);
      if (lastErrorStatus === 401 || lastErrorStatus === 403) {
        return res.status(503).json({
          error: 'AskAI service credentials need attention. Please contact the site owner.',
          diagnostics,
        });
      }
      if (lastErrorStatus === 429) {
        return res.status(429).json({
          error: 'All AI models are currently rate-limited. Please try again in a few moments.',
          diagnostics,
        });
      }
      return res.status(503).json({
        error: 'All AI models are temporarily busy right now. Please try again shortly.',
        diagnostics,
      });
    }
  } catch (err: any) {
    console.error('AskAI Error:', err);
    if (!res.headersSent) {
      return res.status(500).json({ error: 'Unable to get a response right now. Please try again.' });
    }
    res.write(`data: ${JSON.stringify({ error: 'Stream interrupted. Please try again.' })}\n\n`);
    return res.end();
  }
}

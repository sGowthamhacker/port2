import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import {
  Bot,
  Send,
  Square,
  RotateCcw,
  Copy,
  Check,
  User,
  AlertTriangle,
  Volume2,
  VolumeX,
  CornerDownRight,
  ExternalLink,
  Mail,
  ArrowUpRight,
  ShieldAlert,
  FolderGit2,
  Cpu,
  Briefcase,
  BookOpen,
  Lock,
  Unlock,
  LayoutGrid,
  X,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { TabId } from '../types';
import { buildClientPortfolioSnapshot } from '../utils/portfolioContext';
import { playCyberClick, playCyberSuccessSound } from '../utils/cyberAudio';
import { getSafeMediaUrl } from '../utils/url';
import type { ResponseStyle } from '../../lib/askAiWorkflow';

interface ChatEntry {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  error?: boolean;
  suggestions?: string[];
  startedAt?: number;
  elapsedSeconds?: number;
  modelUsed?: string;
}

type ExplorerTab = 'findings' | 'projects' | 'skills' | 'experience' | 'blog';

const STARTER_PROMPTS = [
  {
    title: 'Security Findings & Bounties',
    prompt: 'Tell me about his top security findings and CVSS scores',
  },
  {
    title: 'Engineering Projects & Stack',
    prompt: 'What projects and tech stack has he built?',
  },
  {
    title: 'Education, Certs & Internships',
    prompt: 'Share his education, certifications, and internships',
  },
  {
    title: 'Contact & Hiring Availability',
    prompt: 'How can I contact or hire Gowtham?',
  },
];

const STYLE_OPTIONS: Array<{ id: ResponseStyle; label: string; hint: string }> = [
  { id: 'conversational', label: 'Natural', hint: 'Balanced conversational replies' },
  { id: 'recruiter', label: 'Recruiter', hint: 'Focused on hiring impact & readiness' },
  { id: 'technical', label: 'Technical', hint: 'Focused on tools, CVSS & architecture' },
];

function formatTextForSpeech(raw: string): string {
  return raw
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[#*_~>-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function smartTruncateClient(text: string, maxLen: number): string {
  const clean = text.trim();
  if (clean.length <= maxLen) return clean;
  const sliced = clean.slice(0, maxLen + 1);
  const lastSpace = sliced.lastIndexOf(' ');
  if (lastSpace > Math.floor(maxLen * 0.55)) {
    return sliced.slice(0, lastSpace).replace(/[-–—,:;]+$/, '').trim();
  }
  return clean.slice(0, maxLen).trim();
}

function sanitizeChatHref(href?: string): string | null {
  if (!href || typeof href !== 'string') return null;
  const trimmed = href.trim();
  if (!trimmed) return null;
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('mailto:') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('#')
  ) {
    return trimmed;
  }
  if (/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(\/[^\s]*)?$/.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return null;
}

function sanitizeVisitorError(raw?: string): string {
  if (!raw || typeof raw !== 'string') {
    return 'AskAI is momentarily busy. Please try again in a moment.';
  }
  const lower = raw.toLowerCase();
  if (
    lower.includes('openrouter') ||
    lower.includes('free-models-per-day') ||
    lower.includes('add 10 credits') ||
    lower.includes('rate limit') ||
    lower.includes('429') ||
    lower.includes('credits')
  ) {
    return 'AskAI is momentarily busy. Please try again in a moment.';
  }
  return raw.replace(/https?:\/\/[^\s]*openrouter\.ai[^\s]*/gi, '').trim() ||
    'AskAI is momentarily busy. Please try again in a moment.';
}

function formatResponseLinksMarkdown(raw: string): string {
  if (!raw) return '';
  const segments = raw.split(/(```[\s\S]*?```|`[^`]*`|\[[^\]]+\]\([^)]+\))/g);
  return segments
    .map((seg, idx) => {
      if (idx % 2 === 1) return seg;
      let updated = seg.replace(
        /(https?:\/\/[^\s<>()]+?)([.,!?;:]*)(?=\s|$|\)|\]|>)/g,
        (_, url, trailing) => {
          const cleanLabel = url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/+$/, '');
          return `[${cleanLabel}](${url})${trailing}`;
        }
      );
      updated = updated.replace(
        /\b([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})\b/g,
        (email) => `[${email}](mailto:${email})`
      );
      return updated;
    })
    .join('');
}

function normalizeSuggestionKey(text: string): string {
  return text
    .toLowerCase()
    .replace(/['’]s\b/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildFallbackSuggestions(
  snapshot: any,
  excludedItems: string[],
  ownerFirstName: string
): string[] {
  const excludedKeys = new Set(excludedItems.map(normalizeSuggestionKey).filter(Boolean));
  const projects: any[] = Array.isArray(snapshot?.projects) ? snapshot.projects : [];
  const findings: any[] = Array.isArray(snapshot?.findings) ? snapshot.findings : [];
  const posts: any[] = Array.isArray(snapshot?.posts) ? snapshot.posts : [];
  const certs: any[] = Array.isArray(snapshot?.certs) ? snapshot.certs : [];
  const experiences: any[] = Array.isArray(snapshot?.experiences) ? snapshot.experiences : [];

  const pool: string[] = [
    ...findings
      .filter((f) => f?.title)
      .map((f) => `What is the impact of "${smartTruncateClient(String(f.title), 54)}"?`),
    ...projects
      .filter((p) => p?.name)
      .map((p) => `How does the ${smartTruncateClient(String(p.name).split('|')[0].trim(), 56)} project work?`),
    ...posts
      .filter((post) => post?.title)
      .map((post) => `Summarize the "${smartTruncateClient(String(post.title), 54)}" article`),
    ...experiences
      .filter((e) => e?.company || e?.role)
      .map((e) =>
        e.company
          ? `What did ${ownerFirstName} accomplish at ${smartTruncateClient(String(e.company), 44)}?`
          : `Tell me about his ${smartTruncateClient(String(e.role), 46)} role`
      ),
    ...certs
      .filter((c) => c?.name)
      .map((c) => `Tell me about his ${smartTruncateClient(String(c.name), 52)} certification`),
    `What security tools does ${ownerFirstName} rely on most?`,
    `Which bug bounty platforms and severities has he covered?`,
    `Share ${ownerFirstName}'s GitHub, LinkedIn, and direct contact links`,
    `What makes ${ownerFirstName}'s cybersecurity research stand out?`,
  ];

  const picked: string[] = [];
  for (const item of pool) {
    const key = normalizeSuggestionKey(item);
    if (!key || excludedKeys.has(key)) continue;
    if (picked.some((p) => normalizeSuggestionKey(p) === key)) continue;
    picked.push(item);
    if (picked.length >= 3) break;
  }
  return picked;
}

export function AskAI({ setActiveTab }: { setActiveTab?: (tab: TabId) => void }) {
  const { data } = useData();
  const portfolioSnapshot = useMemo(() => buildClientPortfolioSnapshot(data), [data]);

  const dash = (data?.dashboardInfo || {}) as Record<string, any>;
  const about = (data?.aboutInfo || {}) as Record<string, any>;
  const ownerName = dash.name || 'Gowtham S';
  const ownerRole = dash.role || 'Cybersecurity Researcher & Full-Stack Developer';
  const avatarSrc = getSafeMediaUrl(dash.avatarUrl);

  const [messages, setMessages] = useState<ChatEntry[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: `Hey! I'm **${ownerName}'s portfolio assistant**. Ask me anything about his security findings, engineering builds, skills, certifications, or how to get in touch.`,
    },
  ]);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [transcriptCopied, setTranscriptCopied] = useState(false);
  const [voiceSpeakEnabled, setVoiceSpeakEnabled] = useState<boolean>(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [responseStyle, setResponseStyle] = useState<ResponseStyle>('conversational');
  const [explorerTab, setExplorerTab] = useState<ExplorerTab>('findings');
  const [showMobileExplorer, setShowMobileExplorer] = useState(false);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const voiceEnabledRef = useRef(voiceSpeakEnabled);
  voiceEnabledRef.current = voiceSpeakEnabled;
  const spokenCursorRef = useRef(0);
  const preferredVoiceRef = useRef<SpeechSynthesisVoice | null>(null);

  const speechSupported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined';

  useEffect(() => {
    if (!speechSupported) return;
    const pickVoice = () => {
      const voices = window.speechSynthesis.getVoices();
      if (!voices.length) return;
      preferredVoiceRef.current =
        voices.find(
          (v) =>
            /en[-_](US|GB|IN)/i.test(v.lang) &&
            /natural|google|aria|jenny|daniel|samantha/i.test(v.name)
        ) ||
        voices.find((v) => v.lang.startsWith('en')) ||
        voices[0];
    };
    pickVoice();
    window.speechSynthesis.addEventListener?.('voiceschanged', pickVoice);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', pickVoice);
    };
  }, [speechSupported]);

  const stopSpeech = useCallback(() => {
    if (speechSupported) {
      window.speechSynthesis.cancel();
    }
    setSpeakingId(null);
  }, [speechSupported]);

  const queueSpeechSegment = useCallback(
    (rawText: string, msgId: string, isFinal = false) => {
      if (!speechSupported) return;
      const clean = formatTextForSpeech(rawText);
      if (!clean) {
        if (isFinal && !window.speechSynthesis.speaking) setSpeakingId(null);
        return;
      }
      const utter = new SpeechSynthesisUtterance(clean);
      if (preferredVoiceRef.current) utter.voice = preferredVoiceRef.current;
      utter.rate = 1.04;
      utter.pitch = 1.0;
      utter.onstart = () => setSpeakingId(msgId);
      utter.onend = () => {
        if (!window.speechSynthesis.pending && !window.speechSynthesis.speaking) {
          setSpeakingId((prev) => (prev === msgId ? null : prev));
        }
      };
      utter.onerror = () => {
        setSpeakingId((prev) => (prev === msgId ? null : prev));
      };
      window.speechSynthesis.speak(utter);
    },
    [speechSupported]
  );

  useEffect(() => {
    const ta = inputRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    const nextHeight = Math.min(96, Math.max(36, ta.scrollHeight));
    ta.style.height = `${nextHeight}px`;
  }, [input]);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    if (isStreaming) {
      el.scrollTop = el.scrollHeight;
      return;
    }
    const raf = requestAnimationFrame(() => {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    });
    return () => cancelAnimationFrame(raf);
  }, [messages, isStreaming]);

  useEffect(() => {
    if (!isStreaming) return;
    setNowMs(Date.now());
    const timerId = window.setInterval(() => {
      setNowMs(Date.now());
    }, 200);
    return () => window.clearInterval(timerId);
  }, [isStreaming]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleToggleVoiceMode = () => {
    playCyberClick();
    const next = !voiceSpeakEnabled;
    setVoiceSpeakEnabled(next);
    if (!next) {
      stopSpeech();
    }
  };

  const handleListenMessage = (msg: ChatEntry) => {
    if (!speechSupported || !msg.content) return;
    playCyberClick();
    if (speakingId === msg.id) {
      stopSpeech();
      return;
    }
    window.speechSynthesis.cancel();
    queueSpeechSegment(msg.content, msg.id, true);
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      playCyberClick();
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const handleCopyTranscript = async () => {
    const body = messages
      .filter((m) => m.content.trim().length > 0 && !m.error)
      .map((m) => `${m.role === 'user' ? 'Visitor' : ownerName + ' AI'}:\n${m.content.trim()}`)
      .join('\n\n---\n\n');
    if (!body) return;
    try {
      await navigator.clipboard.writeText(body);
      setTranscriptCopied(true);
      playCyberClick();
      setTimeout(() => setTranscriptCopied(false), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const handleStop = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    stopSpeech();
    setIsStreaming(false);
  };

  const handleReset = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    stopSpeech();
    setIsStreaming(false);
    playCyberClick();
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        role: 'assistant',
        content: `Session cleared. Ask me anything about **${ownerName}'s** portfolio, projects, security research, or how to reach out.`,
      },
    ]);
  };

  const sendPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || isStreaming) return;

    playCyberClick();
    stopSpeech();
    spokenCursorRef.current = 0;

    const requestStartedAt = Date.now();
    const userMsg: ChatEntry = {
      id: `u-${requestStartedAt}`,
      role: 'user',
      content: trimmed,
    };
    const assistantId = `a-${requestStartedAt + 1}`;
    const placeholderAssistant: ChatEntry = {
      id: assistantId,
      role: 'assistant',
      content: '',
      startedAt: requestStartedAt,
    };

    const historyForApi = [...messages, userMsg]
      .filter(
        (m) =>
          m.id !== 'welcome' &&
          !m.id.startsWith('welcome-') &&
          !m.error &&
          m.content.trim().length > 0
      )
      .slice(-10)
      .map((m) => ({ role: m.role, content: m.content }));

    const sessionExcludedPrompts = Array.from(
      new Set(
        [
          ...messages.filter((m) => m.role === 'user').map((m) => m.content.trim()),
          ...messages.flatMap((m) => m.suggestions || []),
          trimmed,
        ].filter(Boolean)
      )
    );

    setMessages((prev) => [...prev, userMsg, placeholderAssistant]);
    setInput('');
    setNowMs(requestStartedAt);
    setIsStreaming(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const response = await fetch('/api/ask-ai', {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: historyForApi,
          portfolioSnapshot,
          excludedSuggestions: sessionExcludedPrompts,
          responseStyle,
        }),
      });

      const contentType = response.headers.get('content-type') || '';

      if (!response.ok) {
        const errData = await response.json().catch(() => null);
        throw new Error(errData?.error || `Request failed (${response.status})`);
      }

      if (contentType.includes('text/event-stream') && response.body) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let resolvedSuggestions: string[] = [];
        let resolvedModel = '';
        let buffer = '';
        let accumulated = '';

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            const cleanLine = line.trim();
            if (!cleanLine.startsWith('data:')) continue;
            const rawPayload = cleanLine.slice(5).trim();
            if (!rawPayload || rawPayload === '[DONE]') continue;

            try {
              const evt = JSON.parse(rawPayload);
              if (evt.error) {
                throw new Error(evt.error);
              }
              if (typeof evt.model === 'string' && evt.model.trim()) {
                resolvedModel = evt.model.trim();
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantId ? { ...m, modelUsed: resolvedModel } : m
                  )
                );
              }
              if (typeof evt.token === 'string' && evt.token.length > 0) {
                accumulated += evt.token;
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantId
                      ? {
                          ...m,
                          content: accumulated,
                          ...(resolvedModel ? { modelUsed: resolvedModel } : {}),
                        }
                      : m
                  )
                );

                if (voiceEnabledRef.current) {
                  const unspoken = accumulated.slice(spokenCursorRef.current);
                  const sentenceMatch = unspoken.match(/^([\s\S]*?[.!?](?:\s|$)|\n+)/);
                  if (sentenceMatch && sentenceMatch[1].trim().length >= 8) {
                    spokenCursorRef.current += sentenceMatch[1].length;
                    queueSpeechSegment(sentenceMatch[1], assistantId, false);
                  }
                }
              }
              if (evt.done && Array.isArray(evt.suggestions)) {
                resolvedSuggestions = evt.suggestions
                  .filter((s: unknown): s is string => typeof s === 'string' && s.trim().length > 0)
                  .slice(0, 3);
              }
            } catch (parseErr: any) {
              if (parseErr?.message && parseErr.message !== 'Unexpected end of JSON input') {
                if (rawPayload.includes('"error"')) throw parseErr;
              }
            }
          }
        }

        if (!accumulated.trim()) {
          throw new Error('No response received right now. Please try again.');
        }

        if (voiceEnabledRef.current) {
          const remaining = accumulated.slice(spokenCursorRef.current);
          if (remaining.trim()) {
            spokenCursorRef.current = accumulated.length;
            queueSpeechSegment(remaining, assistantId, true);
          }
        }

        const ownerFirstName = String(ownerName).split(/\s+/)[0] || 'Gowtham';
        const excludedKeySet = new Set(sessionExcludedPrompts.map(normalizeSuggestionKey));
        const filteredServerSuggestions = resolvedSuggestions.filter(
          (s) => !excludedKeySet.has(normalizeSuggestionKey(s))
        );
        const finalSuggestions =
          filteredServerSuggestions.length > 0
            ? filteredServerSuggestions.slice(0, 3)
            : buildFallbackSuggestions(portfolioSnapshot, sessionExcludedPrompts, ownerFirstName);
        const finalElapsedSeconds = Number(
          Math.max(0.1, (Date.now() - requestStartedAt) / 1000).toFixed(1)
        );

        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  content: accumulated,
                  suggestions: finalSuggestions,
                  elapsedSeconds: finalElapsedSeconds,
                  modelUsed: resolvedModel || m.modelUsed,
                }
              : m
          )
        );
        playCyberSuccessSound();
      } else {
        const json = await response.json();
        const reply =
          json?.reply || json?.choices?.[0]?.message?.content || 'No response received.';
        const responseModel =
          typeof json?.model === 'string' && json.model.trim() ? json.model.trim() : undefined;
        const ownerFirstName = String(ownerName).split(/\s+/)[0] || 'Gowtham';
        const excludedKeySet = new Set(sessionExcludedPrompts.map(normalizeSuggestionKey));
        const serverList = Array.isArray(json?.suggestions)
          ? json.suggestions.filter(
              (s: unknown): s is string =>
                typeof s === 'string' && !excludedKeySet.has(normalizeSuggestionKey(s))
            )
          : [];
        const finalSuggestions =
          serverList.length > 0
            ? serverList.slice(0, 3)
            : buildFallbackSuggestions(portfolioSnapshot, sessionExcludedPrompts, ownerFirstName);
        const finalElapsedSeconds = Number(
          Math.max(0.1, (Date.now() - requestStartedAt) / 1000).toFixed(1)
        );
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  content: reply,
                  suggestions: finalSuggestions,
                  elapsedSeconds: finalElapsedSeconds,
                  modelUsed: responseModel || m.modelUsed,
                }
              : m
          )
        );
        if (voiceEnabledRef.current) {
          queueSpeechSegment(reply, assistantId, true);
        }
        playCyberSuccessSound();
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        const stoppedElapsedSeconds = Number(
          Math.max(0.1, (Date.now() - requestStartedAt) / 1000).toFixed(1)
        );
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  content: m.content.trim() ? m.content : '_Generation stopped._',
                  elapsedSeconds: stoppedElapsedSeconds,
                }
              : m
          )
        );
      } else {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  error: true,
                  content: sanitizeVisitorError(err?.message),
                }
              : m
          )
        );
      }
    } finally {
      abortControllerRef.current = null;
      setIsStreaming(false);
    }
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    sendPrompt(input);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendPrompt(input);
    }
  };

  const hasConversation = messages.length > 1;
  const activeStyleMeta = STYLE_OPTIONS.find((s) => s.id === responseStyle) || STYLE_OPTIONS[0];

  // Build real portfolio explorer items for desktop context rail
  const explorerCounts = useMemo(
    () => ({
      findings: (data?.findings || []).length,
      projects: (data?.projects || []).length,
      skills: (data?.skills || []).length + (data?.techStack || []).length,
      experience: (data?.experiences || []).length + (data?.certs || []).length,
      blog: (data?.posts || []).length,
    }),
    [data]
  );

  const explorerItems = useMemo(() => {
    if (explorerTab === 'findings') {
      return (data?.findings || []).map((f: any, idx: number) => {
        const title = f?.title || f?.label || `Finding ${idx + 1}`;
        const locked = f?.locked !== false;
        const meta = [
          f?.severity || f?.sev,
          f?.cvss !== undefined && f?.cvss !== '' ? `CVSS ${f.cvss}` : '',
          locked ? 'Locked Summary' : 'Public',
        ]
          .filter(Boolean)
          .join(' · ');
        return {
          id: `finding-${idx}`,
          title,
          meta,
          locked,
          prompt: `Tell me about the "${title}" security finding`,
        };
      });
    }
    if (explorerTab === 'projects') {
      return (data?.projects || []).map((p: any, idx: number) => {
        const name = p?.name || `Project ${idx + 1}`;
        const shortName = String(name).split('|')[0].trim();
        return {
          id: `project-${idx}`,
          title: shortName,
          meta: p?.tag || 'Engineering Build',
          prompt: `Walk me through how the ${shortName} project works`,
        };
      });
    }
    if (explorerTab === 'skills') {
      const skillEntries = (data?.skills || []).map((s: any, idx: number) => ({
        id: `skill-${idx}`,
        title: s?.name || `Skill Group ${idx + 1}`,
        meta: Array.isArray(s?.items) ? `${s.items.length} tools` : 'Capability',
        prompt: `What tools does Gowtham use for ${s?.name || 'security'}?`,
      }));
      const techEntries = (data?.techStack || []).slice(0, 6).map((t: any, idx: number) => ({
        id: `tech-${idx}`,
        title: t?.name || `Tool ${idx + 1}`,
        meta: t?.exp || 'Tech Stack',
        prompt: `How does Gowtham apply ${t?.name} in his projects and research?`,
      }));
      return [...skillEntries, ...techEntries];
    }
    if (explorerTab === 'experience') {
      const exps = (data?.experiences || []).map((e: any, idx: number) => ({
        id: `exp-${idx}`,
        title: e?.role || e?.company || `Experience ${idx + 1}`,
        meta: [e?.company, e?.period].filter(Boolean).join(' · '),
        prompt: e?.company
          ? `What did Gowtham work on at ${e.company}?`
          : `Tell me about his ${e?.role} experience`,
      }));
      const certs = (data?.certs || []).map((c: any, idx: number) => ({
        id: `cert-${idx}`,
        title: c?.name || `Certification ${idx + 1}`,
        meta: [c?.issuer, c?.year].filter(Boolean).join(' · '),
        prompt: `Tell me about Gowtham's ${c?.name} certification`,
      }));
      return [...exps, ...certs];
    }
    return (data?.posts || []).map((post: any, idx: number) => ({
      id: `post-${idx}`,
      title: post?.name || `Article ${idx + 1}`,
      meta: [post?.category, post?.meta].filter(Boolean).join(' · '),
      prompt: `Summarize the "${post?.name}" article`,
    }));
  }, [data, explorerTab]);

  const userAskedConcat = useMemo(
    () =>
      messages
        .filter((m) => m.role === 'user')
        .map((m) => m.content.toLowerCase())
        .join(' '),
    [messages]
  );

  const explorerTabsConfig: Array<{
    id: ExplorerTab;
    label: string;
    icon: React.ReactNode;
    count: number;
  }> = [
    { id: 'findings', label: 'Findings', icon: <ShieldAlert className="w-3.5 h-3.5" />, count: explorerCounts.findings },
    { id: 'projects', label: 'Projects', icon: <FolderGit2 className="w-3.5 h-3.5" />, count: explorerCounts.projects },
    { id: 'skills', label: 'Skills', icon: <Cpu className="w-3.5 h-3.5" />, count: explorerCounts.skills },
    { id: 'experience', label: 'Exp', icon: <Briefcase className="w-3.5 h-3.5" />, count: explorerCounts.experience },
    { id: 'blog', label: 'Blog', icon: <BookOpen className="w-3.5 h-3.5" />, count: explorerCounts.blog },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="no-global-scroll p-2 sm:p-4 lg:px-8 lg:py-4 w-full h-[calc(100dvh-96px)] sm:h-[calc(100dvh-84px)] lg:h-[calc(100dvh-82px)] overflow-hidden flex flex-col gap-2 sm:gap-3"
    >
      {/* Top Header Strip */}
      <div className="shrink-0 flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between border-b border-zinc-800/80 pb-2 sm:pb-3">
        <div className="min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[15px] sm:text-xl font-sans font-bold text-zinc-100 tracking-tight text-balance truncate">
              AskAI Chat
            </h2>

            {/* Mobile-only direct action controls (zero horizontal scroll, Reset always reachable) */}
            <div className="flex lg:hidden items-center gap-1 shrink-0">
              {speechSupported && (
                <button
                  type="button"
                  onClick={handleToggleVoiceMode}
                  className={`h-7 px-2 rounded-md border font-mono text-[10px] flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    voiceSpeakEnabled
                      ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                      : 'border-zinc-800 hover:border-zinc-600 bg-[#050505] text-zinc-300'
                  }`}
                  title={voiceSpeakEnabled ? 'Turn voice off' : 'Turn voice on'}
                >
                  {voiceSpeakEnabled ? (
                    <Volume2 className="w-3 h-3" />
                  ) : (
                    <VolumeX className="w-3 h-3" />
                  )}
                  <span className="hidden min-[380px]:inline">{voiceSpeakEnabled ? 'On' : 'Voice'}</span>
                </button>
              )}

              {hasConversation && (
                <>
                  <button
                    type="button"
                    onClick={handleCopyTranscript}
                    className="h-7 w-7 rounded-md border border-zinc-800 hover:border-zinc-600 bg-[#050505] text-zinc-300 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                    title="Copy conversation"
                    aria-label="Copy conversation"
                  >
                    {transcriptCopied ? (
                      <Check className="w-3 h-3 text-emerald-400" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleReset}
                    className="h-7 px-2 rounded-md border border-zinc-800 hover:border-orange-500/50 bg-[#050505] text-zinc-200 hover:text-orange-400 font-mono text-[10px] flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    title="Reset conversation"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset</span>
                  </button>
                </>
              )}
            </div>
          </div>

          <p className="hidden sm:block font-body text-[11px] sm:text-xs text-zinc-400 mt-0.5 max-w-2xl">
            Ask anything about Gowtham&apos;s security findings, engineering builds, skills, experience, or availability.
          </p>
        </div>

        {/* Mobile Row 2: Compact Mode Switcher + Quick Section Links (no horizontal scrollbar) */}
        <div className="flex lg:hidden items-center justify-between gap-2 flex-wrap">
          <div
            className="flex items-center p-0.5 rounded-md border border-zinc-800 bg-zinc-900/70 shrink-0"
            role="group"
            aria-label="Answer style"
          >
            {STYLE_OPTIONS.map((opt) => {
              const active = responseStyle === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    playCyberClick();
                    setResponseStyle(opt.id);
                  }}
                  title={opt.hint}
                  className={`px-2 py-0.5 rounded font-mono text-[10px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-orange-500/15 text-orange-300 border border-orange-500/40 font-semibold'
                      : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 shrink-0 font-mono text-[10.5px]">
            <button
              type="button"
              onClick={() => {
                playCyberClick();
                setShowMobileExplorer((prev) => !prev);
              }}
              className={`px-2 py-0.5 rounded border flex items-center gap-1 transition-colors cursor-pointer ${
                showMobileExplorer
                  ? 'border-orange-500/50 bg-orange-500/15 text-orange-300'
                  : 'border-zinc-800 bg-zinc-900/70 text-zinc-300 hover:border-zinc-600'
              }`}
              title="Browse portfolio topics"
            >
              {showMobileExplorer ? (
                <X className="w-2.5 h-2.5" />
              ) : (
                <LayoutGrid className="w-2.5 h-2.5 text-orange-400" />
              )}
              <span>Topics</span>
            </button>

            {setActiveTab && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    playCyberClick();
                    setActiveTab('proxy');
                  }}
                  className="text-zinc-400 hover:text-orange-400 transition-colors cursor-pointer"
                >
                  Findings
                </button>
                <span className="text-zinc-700">/</span>
                <button
                  type="button"
                  onClick={() => {
                    playCyberClick();
                    setActiveTab('contact');
                  }}
                  className="text-orange-400 hover:text-orange-300 transition-colors cursor-pointer"
                >
                  Contact
                </button>
              </>
            )}
          </div>
        </div>

        {/* Desktop Controls Strip */}
        <div className="hidden lg:flex items-center gap-2 flex-wrap shrink-0">
          <div
            className="flex items-center p-0.5 rounded-md border border-zinc-800 bg-zinc-900/70 shrink-0"
            role="group"
            aria-label="Answer style"
          >
            {STYLE_OPTIONS.map((opt) => {
              const active = responseStyle === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    playCyberClick();
                    setResponseStyle(opt.id);
                  }}
                  title={opt.hint}
                  className={`px-2.5 py-1 rounded font-mono text-[10.5px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-orange-500/15 text-orange-300 border border-orange-500/40 font-semibold'
                      : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {speechSupported && (
            <button
              type="button"
              onClick={handleToggleVoiceMode}
              className={`px-2.5 py-1 rounded-md border font-mono text-[10.5px] flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                voiceSpeakEnabled
                  ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                  : 'border-zinc-800 hover:border-zinc-600 bg-[#050505] text-zinc-400 hover:text-zinc-200'
              }`}
              title={
                voiceSpeakEnabled
                  ? 'Disable automatic voice playback'
                  : 'Enable real-time voice playback'
              }
            >
              {voiceSpeakEnabled ? (
                <Volume2 className="w-3 h-3" />
              ) : (
                <VolumeX className="w-3 h-3" />
              )}
              <span>{voiceSpeakEnabled ? 'Voice ON' : 'Voice OFF'}</span>
            </button>
          )}

          {hasConversation && (
            <>
              <button
                type="button"
                onClick={handleCopyTranscript}
                className="px-2.5 py-1 rounded-md border border-zinc-800 hover:border-zinc-600 bg-[#050505] text-zinc-300 hover:text-zinc-100 font-mono text-[10.5px] flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                title="Copy conversation"
              >
                {transcriptCopied ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-400" />
                    <span className="text-emerald-400">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Copy Chat</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="px-2.5 py-1 rounded-md border border-zinc-800 hover:border-orange-500/50 bg-[#050505] text-zinc-300 hover:text-orange-400 font-mono text-[10.5px] flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                title="Reset conversation"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Mobile & Tablet Collapsible Topics Explorer Drawer */}
      <AnimatePresence>
        {showMobileExplorer && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="lg:hidden shrink-0 border border-zinc-800 bg-[#050505] rounded-lg overflow-hidden"
          >
            <div className="p-2 border-b border-zinc-800/80 flex items-center gap-1 flex-wrap">
              {explorerTabsConfig.map((tab) => {
                const active = explorerTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      playCyberClick();
                      setExplorerTab(tab.id);
                    }}
                    className={`px-2 py-1 rounded font-mono text-[10px] flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                      active
                        ? 'bg-zinc-900 text-orange-400 border-zinc-700 font-semibold'
                        : 'bg-transparent text-zinc-400 hover:text-zinc-200 border-transparent'
                    }`}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                    <span className="text-[9.5px] text-zinc-500 tabular-nums">{tab.count}</span>
                  </button>
                );
              })}
            </div>
            <div className="max-h-36 overflow-y-auto custom-scrollbar divide-y divide-zinc-800/60">
              {explorerItems.slice(0, 8).map((item: any) => (
                <button
                  key={item.id}
                  type="button"
                  disabled={isStreaming}
                  onClick={() => {
                    setShowMobileExplorer(false);
                    sendPrompt(item.prompt);
                  }}
                  className="w-full text-left px-3 py-2 hover:bg-zinc-900/65 transition-colors flex items-center justify-between gap-2 disabled:opacity-50 cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-body text-[12px] text-zinc-200 truncate">{item.title}</div>
                    {item.meta && (
                      <div className="font-mono text-[9.5px] text-zinc-500 truncate">{item.meta}</div>
                    )}
                  </div>
                  <ArrowUpRight className="w-3 h-3 text-zinc-500 shrink-0" />
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main 2-Column Desktop Workspace / Full-Height Mobile Chat */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_310px] xl:grid-cols-[minmax(0,1fr)_340px] gap-3 sm:gap-4 items-stretch">
        {/* Left Primary Conversation Workspace */}
        <div className="border border-zinc-800 bg-[#050505] rounded-lg overflow-hidden flex flex-col h-full min-h-0 min-w-0">
          {/* Scrollable Chat History */}
          <div
            ref={scrollContainerRef}
            className="flex-1 min-h-0 overflow-y-auto custom-scrollbar p-2.5 sm:p-4 flex flex-col gap-2.5 sm:gap-3"
          >
            {messages.map((msg, idx) => {
              const isUser = msg.role === 'user';
              const isLastMessage = idx === messages.length - 1;
              const isCurrentlyStreamingMsg =
                isStreaming && msg.role === 'assistant' && isLastMessage;
              const showFollowUpSuggestions =
                hasConversation &&
                !isUser &&
                !msg.error &&
                isLastMessage &&
                !isStreaming &&
                Boolean(msg.content.trim()) &&
                Array.isArray(msg.suggestions) &&
                msg.suggestions.length > 0;

              return (
                <div key={msg.id} className="flex flex-col gap-2">
                  <div
                    className={`flex items-start gap-2 sm:gap-2.5 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
                  >
                    <div
                      className={`w-6 h-6 sm:w-7 sm:h-7 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${
                        isUser
                          ? 'bg-orange-500/15 border-orange-500/40 text-orange-400'
                          : msg.error
                            ? 'bg-red-500/15 border-red-500/40 text-red-400'
                            : 'bg-emerald-500/10 border-emerald-500/35 text-emerald-400'
                      }`}
                    >
                      {isUser ? (
                        <User className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                      ) : msg.error ? (
                        <AlertTriangle className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                      ) : (
                        <Bot className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                      )}
                    </div>

                    <div
                      className={`group relative max-w-[90%] sm:max-w-[85%] rounded-lg px-3 py-2 sm:px-3.5 sm:py-2.5 border min-w-0 ${
                        isUser
                          ? 'bg-zinc-900/90 border-orange-500/30 text-zinc-100'
                          : msg.error
                            ? 'bg-red-950/20 border-red-500/40 text-red-200'
                            : 'bg-zinc-950/90 border-zinc-800/90 text-zinc-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3 mb-1 font-mono text-[9.5px] uppercase tracking-wider">
                        <span
                          className={
                            isUser
                              ? 'text-orange-400 font-semibold'
                              : msg.error
                                ? 'text-red-400'
                                : 'text-emerald-400 font-semibold'
                          }
                        >
                          {isUser ? 'You' : msg.error ? 'Notice' : `${ownerName} AI`}
                        </span>

                        {!isUser && !msg.error && msg.content && !isCurrentlyStreamingMsg && (
                          <div className="flex items-center gap-2">
                            {speechSupported && (
                              <button
                                type="button"
                                onClick={() => handleListenMessage(msg)}
                                className={`transition-opacity flex items-center gap-1 cursor-pointer ${
                                  speakingId === msg.id
                                    ? 'opacity-100 text-emerald-400'
                                    : 'opacity-70 hover:opacity-100 text-zinc-400 hover:text-zinc-100'
                                }`}
                                title={speakingId === msg.id ? 'Stop speaking' : 'Listen'}
                              >
                                {speakingId === msg.id ? (
                                  <>
                                    <VolumeX className="w-2.5 h-2.5" />
                                    <span className="hidden sm:inline">Stop</span>
                                  </>
                                ) : (
                                  <>
                                    <Volume2 className="w-2.5 h-2.5" />
                                    <span className="hidden sm:inline">Speak</span>
                                  </>
                                )}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleCopy(msg.id, msg.content)}
                              className="opacity-70 hover:opacity-100 text-zinc-400 hover:text-zinc-100 transition-opacity flex items-center gap-1 cursor-pointer"
                              title="Copy answer"
                            >
                              {copiedId === msg.id ? (
                                <>
                                  <Check className="w-2.5 h-2.5 text-emerald-400" />
                                  <span className="text-emerald-400">Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-2.5 h-2.5" />
                                  <span className="hidden sm:inline">Copy</span>
                                </>
                              )}
                            </button>
                          </div>
                        )}
                      </div>

                      {msg.error ? (
                        <div className="text-[12px] sm:text-[12.5px] leading-relaxed font-body text-red-200 break-words">
                          {sanitizeVisitorError(msg.content)}
                        </div>
                      ) : msg.content ? (
                        <div className="text-[12.5px] sm:text-[13px] leading-[1.6] font-body max-w-none break-words [overflow-wrap:anywhere]">
                          <ReactMarkdown
                            components={{
                              p: ({ children }) => (
                                <p className="my-1.5 first:mt-0 last:mb-0 leading-[1.6] text-zinc-200">
                                  {children}
                                </p>
                              ),
                              ul: ({ children }) => (
                                <ul className="my-2 first:mt-0 last:mb-0 pl-4 list-disc marker:text-orange-400 space-y-1.5">
                                  {children}
                                </ul>
                              ),
                              ol: ({ children }) => (
                                <ol className="my-2 first:mt-0 last:mb-0 pl-4 list-decimal marker:text-orange-400 space-y-1.5">
                                  {children}
                                </ol>
                              ),
                              li: ({ children }) => (
                                <li className="leading-[1.55] text-zinc-200 pl-0.5">{children}</li>
                              ),
                              strong: ({ children }) => (
                                <strong className="font-semibold text-orange-300">{children}</strong>
                              ),
                              em: ({ children }) => (
                                <em className="italic text-zinc-300">{children}</em>
                              ),
                              h1: ({ children }) => (
                                <h3 className="font-sans font-bold text-[13.5px] sm:text-sm text-zinc-100 mt-2.5 mb-1 first:mt-0">
                                  {children}
                                </h3>
                              ),
                              h2: ({ children }) => (
                                <h3 className="font-sans font-bold text-[13px] sm:text-[13.5px] text-zinc-100 mt-2.5 mb-1 first:mt-0">
                                  {children}
                                </h3>
                              ),
                              h3: ({ children }) => (
                                <h4 className="font-mono font-semibold text-[11.5px] uppercase tracking-wider text-orange-400 mt-2 mb-1 first:mt-0">
                                  {children}
                                </h4>
                              ),
                              blockquote: ({ children }) => (
                                <blockquote className="my-2 pl-3 border-l-2 border-orange-500/60 text-zinc-300 italic">
                                  {children}
                                </blockquote>
                              ),
                              code: ({ className, children }) => {
                                const isBlock = Boolean(className);
                                if (isBlock) {
                                  return (
                                    <code className="block font-mono text-[11px] leading-relaxed text-emerald-300 whitespace-pre-wrap break-words">
                                      {children}
                                    </code>
                                  );
                                }
                                return (
                                  <code className="font-mono text-[11.5px] text-emerald-300 bg-zinc-900 border border-zinc-800/90 px-1.5 py-0.5 rounded">
                                    {children}
                                  </code>
                                );
                              },
                              pre: ({ children }) => (
                                <pre className="my-2 p-2.5 rounded-md bg-zinc-900/90 border border-zinc-800 overflow-x-auto custom-scrollbar">
                                  {children}
                                </pre>
                              ),
                              hr: () => <hr className="my-2.5 border-zinc-800/80" />,
                              a: ({ href, children }) => {
                                const safeHref = sanitizeChatHref(href);
                                if (!safeHref) {
                                  return (
                                    <span className="text-zinc-300 underline decoration-zinc-600">
                                      {children}
                                    </span>
                                  );
                                }
                                const isMailto = safeHref.startsWith('mailto:');
                                return (
                                  <a
                                    href={safeHref}
                                    target={isMailto ? undefined : '_blank'}
                                    rel={isMailto ? undefined : 'noopener noreferrer'}
                                    onClick={() => playCyberClick()}
                                    title={safeHref}
                                    className="inline-flex items-center gap-1 max-w-full min-w-0 px-1.5 py-0.5 mx-0.5 my-0.5 rounded border border-orange-400/45 bg-orange-500/12 hover:bg-orange-500/22 hover:border-orange-300 text-orange-300 hover:text-orange-100 font-mono text-[11px] font-medium no-underline transition-all duration-150 cursor-pointer align-baseline"
                                  >
                                    {isMailto ? (
                                      <Mail className="w-2.5 h-2.5 text-orange-400 shrink-0" />
                                    ) : (
                                      <ExternalLink className="w-2.5 h-2.5 text-orange-400 shrink-0" />
                                    )}
                                    <span className="underline decoration-orange-400/75 underline-offset-2 break-words [overflow-wrap:anywhere] min-w-0">
                                      {children}
                                    </span>
                                  </a>
                                );
                              },
                            }}
                          >
                            {formatResponseLinksMarkdown(msg.content)}
                          </ReactMarkdown>
                          {isCurrentlyStreamingMsg && (
                            <span className="inline-block w-1.5 h-3.5 ml-1 align-middle bg-emerald-400 animate-pulse" />
                          )}
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 font-mono text-[11px] text-zinc-400 py-0.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-orange-400 animate-bounce" />
                          <span className="w-1.5 h-1.5 rounded-full bg-orange-400 animate-bounce [animation-delay:120ms]" />
                          <span className="w-1.5 h-1.5 rounded-full bg-orange-400 animate-bounce [animation-delay:240ms]" />
                          <span className="ml-1 text-[10.5px]">Thinking...</span>
                        </div>
                      )}

                      {!isUser &&
                        !msg.error &&
                        (isCurrentlyStreamingMsg ||
                          msg.elapsedSeconds !== undefined ||
                          Boolean(msg.modelUsed)) && (
                          <div className="mt-2 pt-1.5 border-t border-zinc-800/60 flex items-center justify-end gap-1.5 font-mono text-[9.5px] text-zinc-500">
                            {(isCurrentlyStreamingMsg || msg.elapsedSeconds !== undefined) && (
                              <span
                                className={`inline-flex items-center gap-1 tabular-nums ${
                                  isCurrentlyStreamingMsg ? 'text-orange-300' : 'text-zinc-400'
                                }`}
                                title="Response time"
                              >
                                {isCurrentlyStreamingMsg && (
                                  <span className="w-1.5 h-1.5 rounded-full bg-orange-400 animate-pulse" />
                                )}
                                <span>
                                  {isCurrentlyStreamingMsg && msg.startedAt
                                    ? `${Math.floor(Math.max(0, nowMs - msg.startedAt) / 1000) + 1}s`
                                    : `${msg.elapsedSeconds}s`}
                                </span>
                              </span>
                            )}

                            {msg.modelUsed && (
                              <>
                                {(isCurrentlyStreamingMsg || msg.elapsedSeconds !== undefined) && (
                                  <span className="text-zinc-700">·</span>
                                )}
                                <span
                                  className="text-emerald-400/90 truncate max-w-[180px] sm:max-w-[240px]"
                                  title={`Generated by ${msg.modelUsed}`}
                                >
                                  {msg.modelUsed}
                                </span>
                              </>
                            )}
                          </div>
                        )}
                    </div>
                  </div>

                  {/* Smoothly revealed contextual follow-up prompts */}
                  <AnimatePresence>
                    {showFollowUpSuggestions && (
                      <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 4 }}
                        transition={{ duration: 0.22, ease: 'easeOut' }}
                        className="pl-0 sm:pl-9 flex flex-col gap-1.5"
                      >
                        <div className="font-mono text-[9.5px] uppercase tracking-widest text-zinc-500 flex items-center gap-1">
                          <CornerDownRight className="w-2.5 h-2.5 text-orange-400/80" />
                          <span>Suggested follow-ups</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {msg.suggestions!.map((suggestion, sIdx) => (
                            <motion.button
                              key={suggestion}
                              type="button"
                              initial={{ opacity: 0, y: 6 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{
                                duration: 0.2,
                                delay: 0.04 + sIdx * 0.05,
                                ease: 'easeOut',
                              }}
                              onClick={() => sendPrompt(suggestion)}
                              className="text-left max-w-full whitespace-normal break-words px-2.5 py-1 rounded-md border border-zinc-800/90 hover:border-orange-500/50 bg-zinc-900/55 hover:bg-orange-500/10 text-zinc-300 hover:text-orange-300 font-mono text-[10.5px] transition-all duration-150 cursor-pointer active:scale-[0.98]"
                            >
                              {suggestion}
                            </motion.button>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}

            {/* Starter Quick Prompts Grid */}
            {!hasConversation && (
              <div className="mt-auto pt-2.5 sm:pt-3 border-t border-zinc-900">
                <div className="font-mono text-[9.5px] uppercase tracking-widest text-zinc-500 mb-1.5 sm:mb-2">
                  Starter Questions
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 sm:gap-2">
                  {STARTER_PROMPTS.map((item) => (
                    <button
                      key={item.title}
                      type="button"
                      onClick={() => sendPrompt(item.prompt)}
                      className="group text-left px-2.5 py-2 sm:p-2.5 rounded-md border border-zinc-800/90 hover:border-orange-500/50 bg-zinc-900/40 hover:bg-orange-500/8 transition-all duration-150 cursor-pointer flex items-start justify-between gap-2 active:scale-[0.99]"
                    >
                      <div className="min-w-0">
                        <div className="font-mono text-[11px] font-semibold text-zinc-200 group-hover:text-orange-300 transition-colors">
                          {item.title}
                        </div>
                        <div className="font-body text-[11px] text-zinc-400 mt-0.5 line-clamp-1">
                          {item.prompt}
                        </div>
                      </div>
                      <ArrowUpRight className="w-3 h-3 text-zinc-500 group-hover:text-orange-400 shrink-0 mt-0.5 transition-colors" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Input Dock */}
          <form
            onSubmit={handleSubmit}
            className="w-full shrink-0 border-t border-zinc-800 bg-zinc-950/95 px-2.5 py-2 sm:px-3.5 sm:py-2.5 flex flex-col gap-1.5"
          >
            <div className="flex items-end gap-2 w-full min-w-0">
              <textarea
                ref={inputRef}
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask about findings, projects, skills..."
                disabled={isStreaming}
                maxLength={1500}
                className="min-w-0 flex-1 w-full min-h-[36px] max-h-24 bg-zinc-900/90 border border-zinc-700/80 focus:border-orange-500/80 rounded-md px-2.5 py-1.5 sm:px-3 text-zinc-100 placeholder:text-zinc-400 font-body text-[13px] leading-[1.4] outline-none resize-none overflow-y-auto transition-colors disabled:opacity-60"
              />

              {isStreaming ? (
                <button
                  type="button"
                  onClick={handleStop}
                  className="min-h-[36px] h-[36px] px-3 sm:px-4 rounded-md border border-red-500/50 bg-red-500/15 hover:bg-red-500/25 text-red-300 font-mono text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors shrink-0 cursor-pointer whitespace-nowrap"
                  title="Stop response"
                >
                  <Square className="w-3 h-3 fill-current" />
                  <span>Stop</span>
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!input.trim()}
                  className="min-h-[36px] h-[36px] px-3 sm:px-4 rounded-md border border-orange-500 bg-orange-500 hover:bg-orange-400 disabled:bg-zinc-800 disabled:border-zinc-700 disabled:text-zinc-500 text-zinc-950 font-mono text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors shrink-0 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                >
                  <span>Ask</span>
                  <Send className="w-3 h-3" />
                </button>
              )}
            </div>

            <div className="hidden sm:flex items-center justify-between text-[10px] font-mono text-zinc-500 px-0.5">
              <span>Enter to send · Shift+Enter for new line</span>
              <span>
                {activeStyleMeta.label} mode · {activeStyleMeta.hint}
              </span>
            </div>
          </form>
        </div>

        {/* Right Desktop Column: Interactive Portfolio Explorer & Quick Actions */}
        <aside className="hidden lg:flex flex-col border border-zinc-800 bg-[#050505] rounded-lg overflow-hidden h-full min-h-0">
          {/* Profile Summary Strip */}
          <div className="p-3 border-b border-zinc-800/80 flex flex-col gap-2">
            <div className="flex items-center gap-2.5">
              {avatarSrc && (
                <img
                  src={avatarSrc}
                  alt={ownerName}
                  referrerPolicy="no-referrer"
                  className="w-9 h-9 rounded-md object-cover border border-zinc-800 shrink-0"
                />
              )}
              <div className="min-w-0">
                <div className="font-sans font-bold text-xs text-zinc-100 truncate">
                  {ownerName}
                </div>
                <div className="font-mono text-[10.5px] text-orange-400 truncate mt-0.5">
                  {ownerRole}
                </div>
              </div>
            </div>

            {(about.location || about.availability || about.status) && (
              <div className="text-[11px] font-body text-zinc-400 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                {about.location && <span>{about.location}</span>}
                {about.location && (about.availability || about.status) && (
                  <span aria-hidden="true">·</span>
                )}
                {(about.availability || about.status) && (
                  <span className="text-zinc-300">{about.availability || about.status}</span>
                )}
              </div>
            )}

            <div className="flex items-center gap-1.5 pt-0.5">
              {setActiveTab && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      playCyberClick();
                      setActiveTab('proxy');
                    }}
                    className="flex-1 py-1 px-2.5 rounded-md border border-zinc-800 hover:border-orange-500/50 bg-zinc-900/50 hover:bg-orange-500/10 text-zinc-300 hover:text-orange-300 font-mono text-[10.5px] transition-colors flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer"
                  >
                    <span>Findings</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playCyberClick();
                      setActiveTab('contact');
                    }}
                    className="flex-1 py-1 px-2.5 rounded-md border border-orange-500/40 bg-orange-500/12 hover:bg-orange-500/20 text-orange-300 font-mono text-[10.5px] font-semibold transition-colors flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer"
                  >
                    <span>Hire / Contact</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Interactive Click-to-Ask Portfolio Index */}
          <div className="flex-1 min-h-0 flex flex-col">
            <div className="px-3 pt-2.5 pb-2 border-b border-zinc-800/70 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-200">
                  Explore &amp; Ask
                </span>
                <span className="font-mono text-[10px] text-zinc-500 tabular-nums">
                  {explorerItems.length} items
                </span>
              </div>

              <div className="flex items-center gap-1 overflow-x-auto scrollbar-hide">
                {explorerTabsConfig.map((tab) => {
                  const active = explorerTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        playCyberClick();
                        setExplorerTab(tab.id);
                      }}
                      className={`px-2 py-1 rounded font-mono text-[10px] flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                        active
                          ? 'bg-zinc-900 text-orange-400 border-zinc-700 font-semibold'
                          : 'bg-transparent text-zinc-400 hover:text-zinc-200 border-transparent hover:bg-zinc-900/50'
                      }`}
                    >
                      {tab.icon}
                      <span>{tab.label}</span>
                      <span className="text-[9.5px] text-zinc-500 tabular-nums">{tab.count}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar divide-y divide-zinc-800/60">
              {explorerItems.length === 0 ? (
                <div className="p-5 text-center font-mono text-[11px] text-zinc-500">
                  No items added in this section yet.
                </div>
              ) : (
                explorerItems.map((item: any) => {
                  const alreadyExplored =
                    userAskedConcat.length > 0 &&
                    userAskedConcat.includes(String(item.title).toLowerCase().slice(0, 14));
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={isStreaming}
                      onClick={() => sendPrompt(item.prompt)}
                      className="w-full text-left px-3 py-2 hover:bg-zinc-900/65 transition-colors flex items-start justify-between gap-2 group disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="font-body text-[12px] font-medium text-zinc-200 group-hover:text-orange-300 transition-colors line-clamp-1 flex items-center gap-1.5">
                          {typeof item.locked === 'boolean' &&
                            (item.locked ? (
                              <Lock className="w-2.5 h-2.5 text-zinc-500 shrink-0" />
                            ) : (
                              <Unlock className="w-2.5 h-2.5 text-emerald-400 shrink-0" />
                            ))}
                          <span className="truncate">{item.title}</span>
                        </div>
                        {item.meta && (
                          <div className="font-mono text-[10px] text-zinc-500 mt-0.5 truncate tabular-nums">
                            {item.meta}
                          </div>
                        )}
                      </div>
                      <span
                        className={`font-mono text-[9.5px] shrink-0 mt-0.5 flex items-center gap-0.5 transition-colors ${
                          alreadyExplored
                            ? 'text-emerald-400'
                            : 'text-zinc-500 group-hover:text-orange-400'
                        }`}
                      >
                        {alreadyExplored ? 'Asked' : 'Ask'}
                        <ArrowUpRight className="w-2.5 h-2.5" />
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </aside>
      </div>
    </motion.div>
  );
}

import crypto from 'crypto';

const CAPTCHA_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CAPTCHA_LENGTH = 5;
const CAPTCHA_TTL_MS = 5 * 60 * 1000; // 5 minutes
const MAX_TRACKED_CHALLENGES = 1000;

// In-memory single-use tracking to prevent CAPTCHA token replay
const consumedChallengeExps = new Map<string, number>();

function pruneConsumedChallenges(now = Date.now()) {
  if (consumedChallengeExps.size <= MAX_TRACKED_CHALLENGES) return;
  for (const [cid, exp] of consumedChallengeExps.entries()) {
    if (exp <= now) {
      consumedChallengeExps.delete(cid);
    }
  }
}

function generateCaptchaCode(): string {
  let code = '';
  for (let i = 0; i < CAPTCHA_LENGTH; i++) {
    code += CAPTCHA_ALPHABET[crypto.randomInt(0, CAPTCHA_ALPHABET.length)];
  }
  return code;
}

function buildCaptchaSvgBase64(code: string): string {
  const width = 180;
  const height = 48;

  const noiseLines: string[] = [];
  for (let i = 0; i < 6; i++) {
    const x1 = crypto.randomInt(0, width);
    const y1 = crypto.randomInt(0, height);
    const x2 = crypto.randomInt(0, width);
    const y2 = crypto.randomInt(0, height);
    const stroke = i % 2 === 0 ? '#f97316' : '#52525b';
    const opacity = i % 2 === 0 ? '0.28' : '0.35';
    noiseLines.push(
      `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="1.2" opacity="${opacity}" />`
    );
  }

  const noiseDots: string[] = [];
  for (let i = 0; i < 18; i++) {
    const cx = crypto.randomInt(4, width - 4);
    const cy = crypto.randomInt(4, height - 4);
    const r = crypto.randomInt(1, 3) * 0.6;
    const fill = i % 3 === 0 ? '#fb923c' : '#71717a';
    noiseDots.push(`<circle cx="${cx}" cy="${cy}" r="${r.toFixed(1)}" fill="${fill}" opacity="0.45" />`);
  }

  const glyphs = code
    .split('')
    .map((ch, idx) => {
      const x = 24 + idx * 31 + crypto.randomInt(-2, 3);
      const y = 31 + crypto.randomInt(-4, 5);
      const rotate = crypto.randomInt(-16, 17);
      const fill = idx % 2 === 0 ? '#f4f4f5' : '#fdba74';
      return `<text x="${x}" y="${y}" fill="${fill}" font-family="'Courier New', monospace" font-size="23" font-weight="700" transform="rotate(${rotate} ${x} ${y})">${ch}</text>`;
    })
    .join('');

  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
    `<rect width="${width}" height="${height}" fill="#09090b" rx="4" />`,
    `<path d="M0 16 H${width} M0 32 H${width} M45 0 V${height} M90 0 V${height} M135 0 V${height}" stroke="#27272a" stroke-width="0.7" opacity="0.6" />`,
    ...noiseLines,
    ...noiseDots,
    glyphs,
    `</svg>`,
  ].join('');

  return Buffer.from(svg, 'utf8').toString('base64');
}

export function createCaptchaChallenge(secret: string): {
  challengeToken: string;
  imageBase64: string;
  expiresInMs: number;
} {
  const now = Date.now();
  const cid = crypto.randomUUID();
  const code = generateCaptchaCode();
  const exp = now + CAPTCHA_TTL_MS;

  const answerHash = crypto
    .createHmac('sha256', secret)
    .update(`${cid}:${code}`)
    .digest('hex');

  const payloadB64 = Buffer.from(
    JSON.stringify({ cid, answerHash, iat: now, exp }),
    'utf8'
  ).toString('base64url');

  const sigB64 = crypto
    .createHmac('sha256', secret)
    .update(payloadB64)
    .digest('base64url');

  return {
    challengeToken: `${payloadB64}.${sigB64}`,
    imageBase64: buildCaptchaSvgBase64(code),
    expiresInMs: CAPTCHA_TTL_MS,
  };
}

export function verifyCaptchaChallenge(params: {
  secret: string;
  challengeToken: unknown;
  answer: unknown;
}): { ok: boolean; error?: string } {
  const { secret, challengeToken, answer } = params;

  if (typeof challengeToken !== 'string' || typeof answer !== 'string') {
    return { ok: false, error: 'Please complete CAPTCHA verification.' };
  }

  const trimmedAnswer = answer.trim().toUpperCase();
  if (!trimmedAnswer || trimmedAnswer.length > 16 || !/^[A-Z0-9]+$/.test(trimmedAnswer)) {
    return { ok: false, error: 'Invalid CAPTCHA code. Please try again.' };
  }

  const match = challengeToken.match(/^([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)$/);
  if (!match) {
    return { ok: false, error: 'Invalid CAPTCHA challenge. Please refresh and try again.' };
  }

  const [, payloadB64, sigB64] = match;
  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(payloadB64)
    .digest('base64url');

  const sigBuf = Buffer.from(sigB64, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { ok: false, error: 'Invalid CAPTCHA signature. Please refresh and try again.' };
  }

  let parsed: { cid?: string; answerHash?: string; exp?: number };
  try {
    parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
  } catch {
    return { ok: false, error: 'Malformed CAPTCHA challenge. Please refresh.' };
  }

  const now = Date.now();
  if (
    !parsed ||
    typeof parsed.cid !== 'string' ||
    typeof parsed.answerHash !== 'string' ||
    typeof parsed.exp !== 'number'
  ) {
    return { ok: false, error: 'Invalid CAPTCHA challenge data.' };
  }

  if (parsed.exp <= now) {
    return { ok: false, error: 'CAPTCHA expired. Please enter the new code.' };
  }

  if (consumedChallengeExps.has(parsed.cid)) {
    return { ok: false, error: 'CAPTCHA already used. Please enter the new code.' };
  }

  // Consume challenge ID on attempt so failed guesses also require a fresh CAPTCHA
  pruneConsumedChallenges(now);
  consumedChallengeExps.set(parsed.cid, parsed.exp);

  const submittedHash = crypto
    .createHmac('sha256', secret)
    .update(`${parsed.cid}:${trimmedAnswer}`)
    .digest('hex');

  const aBuf = Buffer.from(submittedHash, 'hex');
  const bBuf = Buffer.from(parsed.answerHash, 'hex');
  if (aBuf.length !== bBuf.length || !crypto.timingSafeEqual(aBuf, bBuf)) {
    return { ok: false, error: 'Incorrect CAPTCHA code. Please try again.' };
  }

  return { ok: true };
}

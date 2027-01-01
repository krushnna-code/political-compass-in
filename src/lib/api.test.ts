import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { GET as getQuestions, OPTIONS as optionsQuestions } from '../../api/v1/questions';
import { POST as postScore, OPTIONS as optionsScore } from '../../api/v1/score';
import { QUICK_STATEMENTS, STATEMENTS } from '../../lib/compass-engine';

describe('Vercel v1 API endpoints & security', () => {
  const originalKey = process.env.COMPASS_API_KEY;

  beforeEach(() => {
    process.env.COMPASS_API_KEY = 'test-secret-key';
  });

  afterEach(() => {
    if (originalKey === undefined) {
      delete process.env.COMPASS_API_KEY;
    } else {
      process.env.COMPASS_API_KEY = originalKey;
    }
  });

  it('handles OPTIONS preflight with strict origin allowlist', () => {
    const allowedReq = new Request('https://polcompassindia.vercel.app/api/v1/questions', {
      method: 'OPTIONS',
      headers: { origin: 'https://raajneeti.in' },
    });
    const allowedRes = optionsQuestions(allowedReq);
    expect(allowedRes.status).toBe(204);
    expect(allowedRes.headers.get('Access-Control-Allow-Origin')).toBe('https://raajneeti.in');
    expect(allowedRes.headers.get('Vary')).toBe('Origin');

    const disallowedReq = new Request('https://polcompassindia.vercel.app/api/v1/score', {
      method: 'OPTIONS',
      headers: { origin: 'https://evil.example.com' },
    });
    const disallowedRes = optionsScore(disallowedReq);
    expect(disallowedRes.status).toBe(204);
    expect(disallowedRes.headers.get('Access-Control-Allow-Origin')).toBeNull();
  });

  it('returns 401 when x-api-key is missing or invalid', async () => {
    const unauthGet = getQuestions(
      new Request('https://polcompassindia.vercel.app/api/v1/questions')
    );
    expect(unauthGet.status).toBe(401);

    const unauthPost = await postScore(
      new Request('https://polcompassindia.vercel.app/api/v1/score', {
        method: 'POST',
        headers: { 'x-api-key': 'wrong-key', 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers: {} }),
      })
    );
    expect(unauthPost.status).toBe(401);
  });

  it('GET /api/v1/questions returns statements, scale, and Cache-Control header', async () => {
    const req = new Request('https://polcompassindia.vercel.app/api/v1/questions?mode=quick', {
      headers: {
        'x-api-key': 'test-secret-key',
        origin: 'http://localhost:3000',
      },
    });
    const res = getQuestions(req);
    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toBe('public, max-age=86400');
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('http://localhost:3000');

    const json = await res.json();
    expect(json.mode).toBe('quick');
    expect(json.count).toBe(QUICK_STATEMENTS.length);
    expect(json.answerScale.strongly_agree).toBe(1);
    expect(json.statements).toHaveLength(24);
  });

  it('POST /api/v1/score validates bounds and missing IDs with 400, and scores valid payloads with 200', async () => {
    const missingRes = await postScore(
      new Request('https://polcompassindia.vercel.app/api/v1/score', {
        method: 'POST',
        headers: { 'x-api-key': 'test-secret-key', 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'quick', answers: { q01: 1 } }),
      })
    );
    expect(missingRes.status).toBe(400);

    const outOfBoundsAnswers: Record<string, number> = {};
    for (const s of QUICK_STATEMENTS) outOfBoundsAnswers[s.id] = 0;
    outOfBoundsAnswers.q01 = 2;

    const boundsRes = await postScore(
      new Request('https://polcompassindia.vercel.app/api/v1/score', {
        method: 'POST',
        headers: { 'x-api-key': 'test-secret-key', 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'quick', answers: outOfBoundsAnswers }),
      })
    );
    expect(boundsRes.status).toBe(400);

    const validAnswers: Record<string, number> = {};
    for (const s of STATEMENTS) {
      validAnswers[s.id] = s.direction === 1 ? 1 : -1;
    }

    const okRes = await postScore(
      new Request('https://polcompassindia.vercel.app/api/v1/score', {
        method: 'POST',
        headers: {
          'x-api-key': 'test-secret-key',
          origin: 'https://www.raajneeti.in',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ answers: validAnswers }),
      })
    );
    expect(okRes.status).toBe(200);
    expect(okRes.headers.get('Access-Control-Allow-Origin')).toBe('https://www.raajneeti.in');

    const data = await okRes.json();
    expect(data.isMixed).toBe(false);
    expect(data.matchedThinker).not.toBeNull();
    expect(data.blend).toHaveLength(5);
  });
});

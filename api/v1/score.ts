import {
  computeResultsFromNumeric,
  TestMode,
  validateNumericAnswers,
} from '../../lib/compass-engine';
import {
  handlePreflight,
  jsonResponse,
  verifyApiKey,
} from '../../lib/api-security';

export function OPTIONS(request: Request): Response {
  return handlePreflight(request);
}

export async function POST(request: Request): Promise<Response> {
  if (!verifyApiKey(request)) {
    return jsonResponse(
      { error: 'Unauthorized: missing or invalid x-api-key.' },
      401,
      request
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse(
      { error: 'Invalid JSON request body.' },
      400,
      request
    );
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return jsonResponse(
      { error: 'Request body must be a JSON object.' },
      400,
      request
    );
  }

  const payload = body as { answers?: unknown; mode?: unknown };
  const mode: TestMode = payload.mode === 'quick' ? 'quick' : 'deep';

  if (
    payload.mode !== undefined &&
    payload.mode !== 'quick' &&
    payload.mode !== 'deep'
  ) {
    return jsonResponse(
      { error: 'Invalid `mode`: expected "quick" or "deep".' },
      400,
      request
    );
  }

  const validation = validateNumericAnswers(payload.answers, mode);
  if (!validation.valid) {
    return jsonResponse({ error: validation.error }, 400, request);
  }

  const result = computeResultsFromNumeric(
    payload.answers as Record<string, number>,
    mode
  );

  return jsonResponse(
    {
      mode,
      axisScores: result.axisScores,
      isMixed: result.isMixed,
      matchedThinker: result.nearestFigure,
      counterpartFigure: result.counterpartFigure,
      blend: result.ideologyMix,
      tension: result.tension,
    },
    200,
    request
  );
}

import {
  ANSWER_SCALE,
  AXES,
  getStatementsForMode,
  TestMode,
} from '../../lib/compass-engine';
import {
  handlePreflight,
  jsonResponse,
  verifyApiKey,
} from '../../lib/api-security';

export function OPTIONS(request: Request): Response {
  return handlePreflight(request);
}

export function GET(request: Request): Response {
  if (!verifyApiKey(request)) {
    return jsonResponse(
      { error: 'Unauthorized: missing or invalid x-api-key.' },
      401,
      request
    );
  }

  const url = new URL(request.url);
  const modeParam = url.searchParams.get('mode');
  const mode: TestMode = modeParam === 'quick' ? 'quick' : 'deep';
  const statements = getStatementsForMode(mode);

  return jsonResponse(
    {
      mode,
      count: statements.length,
      answerScale: ANSWER_SCALE,
      axes: AXES,
      statements,
    },
    200,
    request,
    {
      'Cache-Control': 'public, max-age=86400',
    }
  );
}

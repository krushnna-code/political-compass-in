const ALLOWED_ORIGINS = new Set<string>([
  'https://raajneeti.in',
  'https://www.raajneeti.in',
  'http://localhost:3000',
]);

export function buildCorsHeaders(request: Request): Record<string, string> {
  const origin = request.headers.get('origin');
  const headers: Record<string, string> = {
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, x-api-key',
    Vary: 'Origin',
  };

  if (origin && ALLOWED_ORIGINS.has(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
  }

  return headers;
}

export function handlePreflight(request: Request): Response {
  return new Response(null, {
    status: 204,
    headers: buildCorsHeaders(request),
  });
}

export function verifyApiKey(request: Request): boolean {
  const expected = process.env.COMPASS_API_KEY;
  if (!expected) return false;
  const provided = request.headers.get('x-api-key');
  return typeof provided === 'string' && provided === expected;
}

export function jsonResponse(
  body: unknown,
  status: number,
  request: Request,
  extraHeaders: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...buildCorsHeaders(request),
      ...extraHeaders,
    },
  });
}

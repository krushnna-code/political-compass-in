# Political Compass India — Partner API (`v1`)

Base URL: `https://polcompassindia.vercel.app`

## Authentication & Security

- **API Key:** Every `GET` and `POST` request must include the `x-api-key` header matching `COMPASS_API_KEY`. Missing or invalid keys return `401 Unauthorized`.
- **CORS Allowlist:** Only requests from these origins receive `Access-Control-Allow-Origin`:
  - `https://raajneeti.in`
  - `https://www.raajneeti.in`
  - `http://localhost:3000`
- **Headers Returned:** `Access-Control-Allow-Methods: GET, POST, OPTIONS`, `Access-Control-Allow-Headers: Content-Type, x-api-key`, `Vary: Origin`.
- **Preflight:** `OPTIONS` requests return `204 No Content` with the CORS headers above.

---

## `GET /api/v1/questions`

Returns the statements, axis metadata, and numeric answer scale. Cached with `Cache-Control: public, max-age=86400`.

### Query Parameters
- `mode` *(optional)*: `"deep"` (default, 48 statements — 4 per axis) or `"quick"` (24 statements — 2 per axis).

### Example Response (`200 OK`)
```json
{
  "mode": "deep",
  "count": 48,
  "answerScale": {
    "strongly_agree": 1,
    "agree": 0.5,
    "depends": 0,
    "disagree": -0.5,
    "strongly_disagree": -1
  },
  "axes": [
    { "id": "nationhood", "name": "Nationhood", "left": "Civic", "right": "Cultural" }
  ],
  "statements": [
    {
      "id": "q01",
      "axis": "nationhood",
      "direction": -1,
      "quick": true,
      "text": "Equal citizenship under a shared constitution matters more to a country's unity than a common heritage."
    }
  ]
}
```

---

## `POST /api/v1/score`

Scores a completed questionnaire and returns the 12-axis scores, closest matched thinker, opposite-era counterpart, and ideology blend.

### Request Body
```json
{
  "mode": "deep",
  "answers": {
    "q01": 1,
    "q02": -1,
    "q03": 0.5
  }
}
```
- `mode` *(optional)*: `"deep"` (default, requires all 48 IDs `q01`–`q48`) or `"quick"` (requires the 24 `quick: true` IDs).
- `answers` *(required)*: Object mapping every required question ID to a finite number in `[-1, 1]` (standard scale: `-1`, `-0.5`, `0`, `0.5`, `1`).

### Example Response (`200 OK`)
```json
{
  "mode": "deep",
  "axisScores": {
    "nationhood": -1,
    "loyalty": 0.5,
    "state": 1,
    "economy": -1,
    "caste": 0,
    "public_life": 1,
    "method": -1,
    "liberty": -1,
    "social_change": 0,
    "minority_rights": 0,
    "language": 0,
    "development": -1
  },
  "isMixed": false,
  "matchedThinker": {
    "id": "b_r_shenoy",
    "name": "B. R. Shenoy",
    "category": "historical",
    "summary": "Classical liberal economist who dissented against the Second Five-Year Plan, defending free markets, price signals, and limited government.",
    "portrait": "/portraits/b_r_shenoy.jpg",
    "distance": 0.34,
    "avgGap": 0.25,
    "comparedAxes": 10,
    "agreements": [],
    "disagreements": []
  },
  "counterpartFigure": {
    "id": "arun_shourie",
    "name": "Arun Shourie",
    "category": "contemporary"
  },
  "blend": [
    { "id": "liberal", "name": "Liberal", "percentage": 58.4, "rawSimilarity": 0.61 },
    { "id": "conservative", "name": "Conservative", "percentage": 16.2, "rawSimilarity": 0.17 }
  ],
  "tension": "Your positions balance competing traditions without committing fully to any single orthodoxy."
}
```

### Error Responses
- `401 Unauthorized`: `{ "error": "Unauthorized: missing or invalid x-api-key." }`
- `400 Bad Request`: `{ "error": "Invalid value for question \"q01\": expected a finite number between -1 and 1." }` (or missing question IDs / invalid JSON)

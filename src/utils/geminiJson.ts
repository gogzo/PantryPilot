/**
 * Safely strips accidental markdown code fences (```json or ```) from a Gemini
 * response string before parsing it as JSON.
 */
export function stripMarkdownCodeFences(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) {
    return '';
  }

  const fencedMatch = trimmed.match(/^```(?:json)?\s*\r?\n?([\s\S]*?)\r?\n?```\s*$/i);
  if (fencedMatch) {
    return fencedMatch[1].trim();
  }

  return trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```\s*$/i, '')
    .trim();
}

export function parseGeminiJson<T>(rawText: string | undefined): T {
  const cleaned = stripMarkdownCodeFences(rawText ?? '');
  if (!cleaned) {
    throw new Error('Gemini returned an empty response.');
  }
  return JSON.parse(cleaned) as T;
}

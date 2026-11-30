import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { parseGeminiJson, stripMarkdownCodeFences } from './geminiJson.ts';

describe('geminiJson', () => {
  it('strips ```json fences and parses valid JSON', () => {
    const raw = '```json\n{"summaryNote":"Saved $12","days":[]}\n```';
    assert.equal(stripMarkdownCodeFences(raw), '{"summaryNote":"Saved $12","days":[]}');
    const parsed = parseGeminiJson<{ summaryNote: string; days: unknown[] }>(raw);
    assert.equal(parsed.summaryNote, 'Saved $12');
    assert.deepEqual(parsed.days, []);
  });

  it('strips plain ``` fences without language tag', () => {
    const raw = '```\n{"name":"Pasta Primavera"}\n```';
    const parsed = parseGeminiJson<{ name: string }>(raw);
    assert.equal(parsed.name, 'Pasta Primavera');
  });

  it('parses clean JSON without fences', () => {
    const raw = '  {"items":[{"name":"Eggs","quantity":6}]}  ';
    const parsed = parseGeminiJson<{ items: Array<{ name: string; quantity: number }> }>(raw);
    assert.equal(parsed.items.length, 1);
    assert.equal(parsed.items[0].name, 'Eggs');
  });

  it('throws on empty or invalid JSON', () => {
    assert.throws(() => parseGeminiJson('   '), /empty response/i);
    assert.throws(() => parseGeminiJson('```json\n<html>bad</html>\n```'));
  });
});

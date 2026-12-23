import { computeTextMetrics } from './textMetrics';

test('returns zero metrics for empty or whitespace-only text', () => {
  expect(computeTextMetrics('')).toEqual({
    words: 0,
    charsNoSpaces: 0,
    lexicalDiversity: 0,
  });
  expect(computeTextMetrics('   \n\t  ')).toEqual({
    words: 0,
    charsNoSpaces: 0,
    lexicalDiversity: 0,
  });
});

test('computes case-insensitive lexical diversity across punctuation', () => {
  expect(computeTextMetrics('Alpha beta alpha.')).toEqual({
    words: 3,
    charsNoSpaces: 15,
    lexicalDiversity: 67,
  });
});

test('handles Unicode Cyrillic words accurately', () => {
  expect(computeTextMetrics('Привет мир привет')).toEqual({
    words: 3,
    charsNoSpaces: 15,
    lexicalDiversity: 67,
  });
});

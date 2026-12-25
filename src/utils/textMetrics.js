export const computeTextMetrics = (text = '') => {
  const source = String(text);
  const words = source.trim().split(/\s+/).filter(Boolean);
  const uniqueWords = new Set(
    words
      .map((word) => word.toLowerCase().replace(/[^a-zа-яё0-9]/gi, ''))
      .filter(Boolean)
  );

  return {
    words: words.length,
    charsNoSpaces: source.replace(/\s+/g, '').length,
    lexicalDiversity: words.length
      ? Math.round((uniqueWords.size / words.length) * 100)
      : 0,
  };
};

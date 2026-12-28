import { describe, expect, it } from 'vitest';
import { buildIntegrityReport } from './documentAnalysis';

describe('buildIntegrityReport AI coverage', () => {
  it('does not report 100% when analyzed character count is absent', () => {
    const report = buildIntegrityReport({
      extractedText: '',
      totalChars: 0,
      analyzedChars: 0,
      aiAnalyzed: true,
    });

    expect(report.coveragePct).toBe(0);
    expect(report.coverageLabel).toContain('unavailable');
    expect(report.isPartialCoverage).toBe(true);
  });

  it('keeps near-complete coverage below 100%', () => {
    const report = buildIntegrityReport({
      extractedText: 'x'.repeat(20_000),
      totalChars: 20_000,
      analyzedChars: 19_999,
      aiAnalyzed: true,
    });

    expect(report.coveragePct).toBe(99);
    expect(report.isPartialCoverage).toBe(true);
  });
});

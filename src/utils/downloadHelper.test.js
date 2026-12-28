import { vi } from 'vitest';
import { downloadMarkdownReport } from './downloadHelper';

const readBlobText = (blob) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error || new Error('Blob read failed'));
    reader.readAsText(blob);
  });

describe('downloadMarkdownReport', () => {
  const originalCreateObjectURL = URL.createObjectURL;
  const originalRevokeObjectURL = URL.revokeObjectURL;
  let clickSpy;

  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => 'blob:mock-md');
    URL.revokeObjectURL = vi.fn();
    clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  });

  afterEach(() => {
    clickSpy.mockRestore();
    if (originalCreateObjectURL === undefined) {
      delete URL.createObjectURL;
    } else {
      URL.createObjectURL = originalCreateObjectURL;
    }
    if (originalRevokeObjectURL === undefined) {
      delete URL.revokeObjectURL;
    } else {
      URL.revokeObjectURL = originalRevokeObjectURL;
    }
  });

  test('does nothing when doc is missing', () => {
    downloadMarkdownReport(null);
    expect(URL.createObjectURL).not.toHaveBeenCalled();
    expect(clickSpy).not.toHaveBeenCalled();
  });

  test('builds Markdown blob and triggers download lifecycle', async () => {
    downloadMarkdownReport({
      fileName: 'contract.txt',
      category: 'Legal / Contract',
      wordCount: 42,
      summary: 'Synthetic summary text.',
      keywords: ['alpha', 'beta'],
    });

    expect(URL.createObjectURL).toHaveBeenCalledTimes(1);
    const blob = URL.createObjectURL.mock.calls[0][0];
    expect(blob).toBeInstanceOf(Blob);

    const text = await readBlobText(blob);
    expect(text).toContain('# contract.txt');
    expect(text).toContain('- Category: Legal / Contract');
    expect(text).toContain('- Words: 42');
    expect(text).toContain('Synthetic summary text.');
    expect(text).toContain('alpha, beta');

    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:mock-md');
  });
});

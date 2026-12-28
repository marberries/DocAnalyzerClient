export const downloadMarkdownReport = (doc) => {
  if (!doc) return;

  const lines = [
    `# ${doc.fileName || 'Document'}`,
    '',
    `- Category: ${doc.category || 'General Document'}`,
    `- Words: ${doc.wordCount || 0}`,
    '',
    '## Summary',
    doc.summary || '',
    '',
    '## Keywords',
    (doc.keywords || []).join(', '),
  ];

  const markdown = lines.join('\n');
  const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${doc.fileName || 'report'}.md`;
  link.click();
  URL.revokeObjectURL(url);
};

import { render, screen, fireEvent } from '@testing-library/react';
import App from './App';
import * as api from './data/api';

jest.mock('./data/api', () => ({
  getSingleFiles: jest.fn(),
  getSingleFileById: jest.fn(),
  getMultipleFiles: jest.fn(),
  singleFileUpload: jest.fn(),
  multipleFilesUpload: jest.fn(),
  deleteSingleFile: jest.fn(),
  deleteMultipleFile: jest.fn(),
  reanalyzeSingleFile: jest.fn(),
  getHealth: jest.fn(),
}));

beforeEach(() => {
  api.getHealth.mockResolvedValue({
    database: 'connected',
    aiConfigured: true,
    aiKeyValid: true,
  });
  api.getSingleFiles.mockResolvedValue([
    {
      _id: 'doc-1',
      fileName: 'contract_sample.txt',
      category: 'Legal / Contract',
      wordCount: 120,
      fileSize: '2.4 KB',
      summary: 'Service agreement terms.',
      keywords: ['contract', 'agreement'],
      aiAnalyzed: true,
    },
    {
      _id: 'doc-2',
      fileName: 'invoice.txt',
      category: 'Financial Report',
      wordCount: 85,
      fileSize: '1.8 KB',
      summary: 'Monthly cloud invoice.',
      keywords: ['invoice', 'billing'],
      aiAnalyzed: false,
    },
  ]);
  api.getSingleFileById.mockResolvedValue({
    _id: 'doc-1',
    fileName: 'contract_sample.txt',
    category: 'Legal / Contract',
    wordCount: 120,
    fileSize: '2.4 KB',
    summary: 'Service agreement terms.',
    keywords: ['contract', 'agreement'],
    extractedText: 'Full legal service agreement clauses.',
    aiAnalyzed: true,
  });
  api.getMultipleFiles.mockResolvedValue([
    {
      _id: 'batch-1',
      title: 'Lab Reports',
      batchSummary: 'Combined summary of two lab reports.',
      files: [
        {
          fileName: 'report1.pdf',
          category: 'Academic / Research',
          wordCount: 310,
          fileSize: '44 KB',
        },
      ],
    },
  ]);
});

test('lazy-loads full document text and filters archive by search query', async () => {
  render(<App />);

  expect(await screen.findByText('Upload & Analyze')).toBeInTheDocument();
  expect(await screen.findByText('Full legal service agreement clauses.')).toBeInTheDocument();
  expect(api.getSingleFileById).toHaveBeenCalledWith('doc-1');
  expect(screen.getByText('Copy Text')).toBeEnabled();

  fireEvent.change(screen.getByPlaceholderText('Search archive... (press /)'), {
    target: { value: 'invoice' },
  });

  expect(screen.getAllByText('contract_sample.txt')).toHaveLength(1);
  expect(screen.getByText('invoice.txt')).toBeInTheDocument();
});

test('switches to batch collections and renders batch summary and delete action', async () => {
  render(<App />);

  const batchTab = await screen.findByText(/Batch Collections/);
  fireEvent.click(batchTab);

  expect(await screen.findByText('Lab Reports')).toBeInTheDocument();
  expect(screen.getByText('Combined summary of two lab reports.')).toBeInTheDocument();
  expect(screen.getByText('Delete Batch')).toBeInTheDocument();
});

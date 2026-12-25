import { vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import App from './App';
import * as api from './data/api';

vi.mock('./data/api', () => ({
  getSingleFiles: vi.fn(),
  getSingleFileById: vi.fn(),
  getMultipleFiles: vi.fn(),
  singleFileUpload: vi.fn(),
  multipleFilesUpload: vi.fn(),
  deleteSingleFile: vi.fn(),
  deleteMultipleFile: vi.fn(),
  reanalyzeSingleFile: vi.fn(),
  exportSingleFile: vi.fn(),
  exportMultipleFile: vi.fn(),
  getHealth: vi.fn(),
  clearAllDocuments: vi.fn(),
}));

beforeEach(() => {
    api.clearAllDocuments.mockResolvedValue({ message: 'Documents cleared' });
  vi.clearAllMocks();
  api.exportSingleFile.mockResolvedValue('contract_sample.docx');
  api.exportMultipleFile.mockResolvedValue('Lab Reports-batch.xlsx');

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
    totalChars: 38,
    analyzedChars: 38,
    anomalies: [],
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

test('lazy-loads full document text, displays integrity audit, and filters archive', async () => {
  render(<App/>);

  expect(await screen.findByText('Upload Document')).toBeInTheDocument();
  const textMatches = await screen.findAllByText('Full legal service agreement clauses.');
  expect(textMatches.length).toBeGreaterThanOrEqual(1);
  expect(screen.getByText('Document Text')).toBeInTheDocument();
  expect(api.getSingleFileById).toHaveBeenCalledWith('doc-1');
  expect(screen.getByText('Native Text Layer')).toBeInTheDocument();
  expect(screen.getByText('Clean UTF-8')).toBeInTheDocument();

  fireEvent.change(screen.getByPlaceholderText('Search documents... (/)'), {
    target: { value: 'invoice' },
  });

  expect(screen.getAllByText('contract_sample.txt')).toHaveLength(1);
  expect(screen.getAllByText('invoice.txt').length).toBeGreaterThanOrEqual(1);
});

test('opens Convert / Export menu and triggers DOCX and XLSX exports', async () => {
  render(<App/>);

  const textMatches = await screen.findAllByText('Full legal service agreement clauses.');
  expect(textMatches.length).toBeGreaterThanOrEqual(1);

  const exportTrigger = await screen.findByRole('button', { name: /Convert \/ Export|Exporting/i });
  fireEvent.click(exportTrigger);
  fireEvent.click(screen.getByRole('menuitem', { name: /Word Document \(\.docx\)/i }));

  await waitFor(() => {
    expect(api.exportSingleFile).toHaveBeenCalledWith(
      'doc-1',
      'docx',
      'document',
      'contract_sample.txt'
    );
  });

  await waitFor(() => {
    expect(screen.getByRole('button', { name: /Convert \/ Export/i })).not.toBeDisabled();
  });

  fireEvent.click(screen.getByRole('button', { name: /Convert \/ Export/i }));
  fireEvent.click(screen.getByRole('menuitem', { name: /Excel Workbook \(\.xlsx\)/i }));

  await waitFor(() => {
    expect(api.exportSingleFile).toHaveBeenCalledWith(
      'doc-1',
      'xlsx',
      'report',
      'contract_sample.txt'
    );
  });
});

test('switches to batch collections and exports batch as XLSX', async () => {
  render(<App/>);

  const batchTab = await screen.findByText(/Batches/);
  fireEvent.click(batchTab);

  expect(await screen.findByText('Lab Reports')).toBeInTheDocument();
  expect(screen.getByText('Combined summary of two lab reports.')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Excel (.xlsx)' }));
  await waitFor(() => {
    expect(api.exportMultipleFile).toHaveBeenCalledWith('batch-1', 'xlsx', 'Lab Reports');
  });
});

test("renders multi-chunk coverage summaries for document text", async () => {
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: "Deep" }));
  const heading = await screen.findByText(/Multi-Chunk Coverage/i);
  expect(heading).toBeInTheDocument();
});

test("renders contextual metrics cards for selected document", async () => {
  api.getSingleFiles.mockResolvedValue([
    {
      _id: "doc-travel-1",
      fileName: "sbb-ticket.pdf",
      category: "General Document",
      documentContext: "travel",
      contextualMetrics: [
        { label: "Ticket Fare", value: "CHF 124.00", unit: "fare", kind: "travel" },
        { label: "Travel Date", value: "11.09.2006", unit: "date", kind: "travel" },
      ],
      summary: "Swiss rail pass summary.",
      keywords: ["sbb", "ticket"],
      wordCount: 120,
      aiAnalyzed: true,
    },
  ]);

  render(<App />);
  expect(await screen.findByText(/Ticket Fare/i)).toBeInTheDocument();
  expect(await screen.findByText(/CHF 124\.00/i)).toBeInTheDocument();
});

test("renders candidate profile metrics for resume document", async () => {
  api.getSingleFiles.mockResolvedValue([
    {
      _id: "doc-resume-1",
      fileName: "Bauyrzhan Marat.docx",
      category: "Technical Documentation",
      documentContext: "resume",
      contextualMetrics: [
        { label: "Profile Volume", value: "310", unit: "words", kind: "resume" },
        { label: "Contact Phone", value: "312.555.0110", unit: "contact", kind: "resume" },
      ],
      summary: "Candidate profile and work history summary.",
      keywords: ["resume", "profile"],
      wordCount: 310,
      aiAnalyzed: true,
    },
  ]);

  render(<App />);
  const badges = await screen.findAllByText(/^Candidate Profile$/i);
  expect(badges.length).toBeGreaterThan(0);
  expect(await screen.findByText(/312.555.0110/i)).toBeInTheDocument();
});

test("filters out fraternity label from contextual metrics cards", async () => {
  api.getSingleFiles.mockResolvedValue([
    {
      _id: "doc-filter-1",
      fileName: "profile-clean.pdf",
      category: "General Document",
      documentContext: "resume",
      contextualMetrics: [
        { label: "Fraternity / Campus", value: "Sigma Phi", unit: "org", kind: "resume" },
        { label: "Profile Volume", value: "290", unit: "words", kind: "resume" },
      ],
      summary: "Resume metrics filtering test.",
      keywords: ["resume"],
      wordCount: 290,
      aiAnalyzed: true,
    },
  ]);

  render(<App />);
  expect(await screen.findByText(/Profile Volume/i)).toBeInTheDocument();
  expect(screen.queryByText(/Fraternity \/ Campus/i)).not.toBeInTheDocument();
});

test("switches description depth between Minimal, Medium, and Deep", async () => {
  api.getSingleFileById.mockResolvedValue({
    _id: "doc-1",
    fileName: "contract_sample.txt",
    category: "Legal / Contract",
    wordCount: 120,
    fileSize: "2.4 KB",
    totalChars: 240,
    analyzedChars: 240,
    anomalies: [],
    summary: "Service agreement terms.",
    keyFindings: ["30-day notice clause"],
    keywords: ["contract", "agreement"],
    extractedText: "First paragraph.\n\nSecond paragraph with extra details.",
    aiAnalyzed: true,
  });

  render(<App />);
  expect(await screen.findByText("30-day notice clause")).toBeInTheDocument();
  expect(screen.queryByText(/Multi-Chunk Coverage/i)).not.toBeInTheDocument();
  expect(screen.getByText("30-day notice clause")).toBeInTheDocument();
  expect(screen.queryByText(/Multi-Chunk Coverage/i)).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Minimal" }));
  expect(screen.queryByText("30-day notice clause")).not.toBeInTheDocument();
  expect(screen.queryByText(/Multi-Chunk Coverage/i)).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Deep" }));
  expect(await screen.findByText(/Multi-Chunk Coverage/i)).toBeInTheDocument();
});

test("renders AI coverage meter and resets search filter via Clear Filters", async () => {
  render(<App />);
  expect(await screen.findByLabelText("AI text coverage progress")).toBeInTheDocument();

  const input = screen.getByPlaceholderText("Search documents... (/)");
  fireEvent.change(input, { target: { value: "nonexistent-xyz-query" } });

  const clearBtn = await screen.findByRole("button", { name: "Clear Filters" });
  fireEvent.click(clearBtn);

  expect(input.value).toBe("");
  expect((await screen.findAllByText("contract_sample.txt")).length).toBeGreaterThan(0);
});

test("renders document context pill and interactive archive selection", async () => {
  render(<App />);
  expect(await screen.findByText("Legal / Contract")).toBeInTheDocument();
  const matches = await screen.findAllByText("invoice.txt");
  fireEvent.click(matches[matches.length - 1]);
  await waitFor(() => {
    expect(api.getSingleFileById).toHaveBeenCalledWith("doc-2");
  });
});

test("triggers quick copy actions for summary and document text", async () => {
  const writeText = vi.fn().mockResolvedValue();
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText },
    configurable: true,
  });

  render(<App />);
  const copySummaryBtn = await screen.findByRole("button", { name: "Copy Summary" });
  fireEvent.click(copySummaryBtn);
  expect(writeText).toHaveBeenCalledWith("Service agreement terms.");

  const copyTextButtons = screen.getAllByRole("button", { name: "Copy Text" });
  const copyTextBtn = copyTextButtons[copyTextButtons.length - 1];
  fireEvent.click(copyTextBtn);
  await waitFor(() => {
    expect(writeText).toHaveBeenCalledWith("Full legal service agreement clauses.");
  });
});

test("renders document summary metrics strip for selected document", async () => {
  render(<App />);
  const strip = await screen.findByLabelText("Document summary metrics");
  expect(strip).toBeInTheDocument();
  expect(strip).toHaveTextContent("120");
  expect(strip).toHaveTextContent("2.4 KB");
  expect(strip).toHaveTextContent("Analyzed");
});

test("deletes document from archive and updates active spotlight", async () => {
  if (vi.isMockFunction(api.deleteSingleFile)) {
    api.deleteSingleFile.mockResolvedValue({ message: "Deleted" });
  }
  render(<App />);
  expect(await screen.findByText("Upload Document")).toBeInTheDocument();
  const deleteBtns = await screen.findAllByRole("button", { name: "Delete" });
  fireEvent.click(deleteBtns[0]);
  expect(await screen.findByText("Document deleted")).toBeInTheDocument();
  expect(screen.queryByText("contract_sample.txt")).not.toBeInTheDocument();
});

test("renders clear onboarding guide when archive is empty", async () => {
  api.getSingleFiles.mockResolvedValueOnce([]);
  render(<App />);
  expect(await screen.findByText("Ready to Analyze")).toBeInTheDocument();
  expect(screen.getByText(/Step 1 · Upload/i)).toBeInTheDocument();
});

test("highlights text matches and clears archive", async () => {
  render(<App />);
  await screen.findAllByText(/Full legal service agreement clauses/i);
  fireEvent.change(screen.getByLabelText("Find in document text"), {
    target: { value: "agreement" },
  });
  const matches = screen.getAllByText(/agreement/i, {
    selector: "mark.text-highlight",
  });
  expect(matches[0]).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Clear All" }));
  fireEvent.click(screen.getByRole("button", { name: "Confirm Clear?" }));
  expect(
    await screen.findByText(/Ready to Analyze|Select a document/i)
  ).toBeInTheDocument();
});

test("renders Export .MD button and Lexical % KPI", async () => {
  render(<App />);
  expect(await screen.findByText("Export .MD")).toBeInTheDocument();
  expect(screen.getByText("Lexical %")).toBeInTheDocument();
});

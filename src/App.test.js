import { render, screen } from '@testing-library/react';
import App from './App';

jest.mock('./data/api', () => ({
  getSingleFiles: jest.fn().mockResolvedValue([]),
  getMultipleFiles: jest.fn().mockResolvedValue([]),
  singleFileUpload: jest.fn(),
  multipleFilesUpload: jest.fn(),
  deleteSingleFile: jest.fn(),
  reanalyzeSingleFile: jest.fn(),
  getHealth: jest.fn().mockResolvedValue({
    database: 'connected',
    aiConfigured: true,
    aiKeyValid: true,
  }),
}));

test('renders the upload panel and both archive tabs', async () => {
  render(<App />);

  expect(await screen.findByText('Upload & Analyze')).toBeInTheDocument();
  expect(screen.getByText(/Single Documents/)).toBeInTheDocument();
  expect(screen.getByText(/Batch Collections/)).toBeInTheDocument();
});

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import QuoteBuilder from '../QuoteBuilder';
import { QUOTE_LIMITS } from '../../components/quote/quoteFormSchema';

vi.mock('@/lib/quote/export-pdf', () => ({
  exportQuoteToPdf: vi.fn().mockResolvedValue(undefined),
}));

const STORAGE_KEY = 'easypiva.quote-draft';
const localStorageDescriptor = Object.getOwnPropertyDescriptor(window, 'localStorage');

beforeEach(() => {
  if (localStorageDescriptor) {
    Object.defineProperty(window, 'localStorage', localStorageDescriptor);
    Object.defineProperty(globalThis, 'localStorage', localStorageDescriptor);
  }
  localStorage.clear();
});

describe('QuoteBuilder draft persistence', () => {
  test('restores saved draft from localStorage on load', () => {
    const savedDraft = {
      providerName: 'Acme Srl',
      providerAddress: 'Via Roma 1',
      providerCity: 'Roma',
      providerVatNumber: 'IT111',
      providerEmail: 'info@acme.it',
      clientName: 'Cliente Test',
      clientAddress: 'Via Milano 2',
      clientEmail: 'cliente@test.it',
      quoteNumber: 'PREV-001',
      issueDate: '2026-01-15',
      title: 'Preventivo test',
      lineItems: [{ id: '1', description: 'Voce salvata', quantity: 2, unitPrice: 100 }],
      discount: 0,
      vatMode: 'none',
      logoDataUrl: '',
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(savedDraft));

    render(<QuoteBuilder />);

    expect(screen.getByLabelText(/Ragione Sociale/i)).toHaveValue('Acme Srl');
    expect(screen.getByLabelText(/Nome Cliente/i)).toHaveValue('Cliente Test');
    expect(screen.getByLabelText(/Numero Preventivo/i)).toHaveValue('PREV-001');
    expect(screen.getByLabelText(/Oggetto/i)).toHaveValue('Preventivo test');
  });

  test('recovers a persisted draft with oversized text instead of crashing', () => {
    const oversizedDraft = {
      providerName: 'Acme Srl',
      providerAddress: 'Via Roma 1',
      providerCity: 'Roma',
      providerVatNumber: 'IT111',
      providerEmail: 'info@acme.it',
      clientName: 'Cliente Test',
      clientAddress: 'Via Milano 2',
      clientEmail: 'cliente@test.it',
      quoteNumber: 'PREV-001',
      issueDate: '2026-01-15',
      title: 'X'.repeat(5000),
      notes: 'N'.repeat(9000),
      lineItems: [{ id: '1', description: 'Voce salvata', quantity: 2, unitPrice: 100 }],
      discount: 0,
      vatMode: 'none',
      logoDataUrl: '',
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(oversizedDraft));

    render(<QuoteBuilder />);

    expect(screen.getByLabelText(/Oggetto/i)).toHaveValue('X'.repeat(QUOTE_LIMITS.title));
    expect(screen.getByTestId('quote-preview-root')).toBeInTheDocument();
  });

  test('does not inject demo data into the preview when the form is empty', () => {
    render(<QuoteBuilder />);

    expect(screen.getByLabelText(/Ragione Sociale/i)).toHaveValue('');

    const previewRoot = screen.getByTestId('quote-preview-root');
    expect(previewRoot).not.toHaveTextContent('EasyPIVA Studio Creativo');
    expect(previewRoot).not.toHaveTextContent('IT10987654321');
    expect(previewRoot).not.toHaveTextContent('RSSMRA90A01F205X');
    expect(previewRoot).not.toHaveTextContent('00186 Roma RM');
  });

  test('persists draft to localStorage on form change', async () => {
    const user = userEvent.setup();
    render(<QuoteBuilder />);

    const nameInput = screen.getByLabelText(/Ragione Sociale/i);
    await user.type(nameInput, 'Nuovo Fornitore');

    await waitFor(() => {
      const stored = localStorage.getItem(STORAGE_KEY);
      expect(stored).toBeTruthy();
      const parsed = JSON.parse(stored!);
      expect(parsed.providerName).toBe('Nuovo Fornitore');
    });
  });

  test('includes logoDataUrl in persisted state', async () => {
    const draftWithLogo = {
      providerName: 'Logo Co',
      providerAddress: 'Via Logo 1',
      providerCity: 'Milano',
      providerVatNumber: 'IT222',
      providerEmail: 'logo@co.it',
      clientName: 'Cli',
      clientAddress: 'Via Cli 1',
      clientEmail: 'cli@co.it',
      quoteNumber: 'L-001',
      issueDate: '2026-03-01',
      title: 'Logo test',
      lineItems: [{ id: '1', description: 'Desc', quantity: 1, unitPrice: 50 }],
      discount: 0,
      vatMode: 'none',
      logoDataUrl: 'data:image/png;base64,abc123',
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(draftWithLogo));
    render(<QuoteBuilder />);

    // The preview should render without error and the persisted logo should be in storage
    await waitFor(() => {
      const stored = localStorage.getItem(STORAGE_KEY);
      expect(stored).toBeTruthy();
      const parsed = JSON.parse(stored!);
      expect(parsed.logoDataUrl).toBe('data:image/png;base64,abc123');
    });
  });

  test('discards unsafe logo data restored from storage', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ logoDataUrl: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=' }),
    );

    render(<QuoteBuilder />);

    expect(screen.queryByAltText('Logo aziendale')).not.toBeInTheDocument();
  });
});

describe('QuoteBuilder heading structure', () => {
  test('keeps one H1 and demotes quote preview and export headings to H2', () => {
    render(<QuoteBuilder />);

    const pageHeadings = screen.getAllByRole('heading', { level: 1 });
    expect(pageHeadings).toHaveLength(1);
    expect(pageHeadings[0]).toHaveTextContent('Crea Preventivo');

    const previewRoot = screen.getByTestId('quote-preview-root');
    expect(previewRoot.querySelectorAll('h1')).toHaveLength(0);
    expect(previewRoot.querySelectorAll('h2').length).toBeGreaterThan(0);

    const exportRoot = document.getElementById('quote-export-root')!;
    expect(exportRoot).toHaveAttribute('aria-hidden', 'true');
    expect(exportRoot.querySelectorAll('h1')).toHaveLength(0);
    expect(exportRoot.querySelectorAll('h2').length).toBeGreaterThan(0);
  });
});

describe('QuoteBuilder responsive layout', () => {
  test('renders mobile actions bar that is always visible', () => {
    render(<QuoteBuilder />);

    // Mobile actions should be visible regardless of viewport - they are in a sticky/fixed bar
    const mobileActions = screen.getByTestId('mobile-actions');
    expect(mobileActions).toBeInTheDocument();
  });

  test('renders form and preview in a two-column layout on desktop', () => {
    render(<QuoteBuilder />);

    const container = screen.getByTestId('quote-builder-grid');
    expect(container).toHaveClass('lg:grid-cols-2');
  });
});

describe('QuoteBuilder safe defaults', () => {
  test('preview renders without errors with empty optional sections', () => {
    const minimalDraft = {
      providerName: '',
      providerAddress: '',
      providerCity: '',
      providerVatNumber: '',
      providerEmail: '',
      clientName: '',
      clientAddress: '',
      clientEmail: '',
      quoteNumber: '',
      issueDate: '',
      title: '',
      lineItems: [{ id: '1', description: '', quantity: undefined, unitPrice: 0 }],
      discount: 0,
      vatMode: 'none',
      logoDataUrl: '',
      notes: '',
      offerValidity: '',
      deliveryTiming: '',
      paymentBeneficiary: '',
      paymentIban: '',
      paymentBankName: '',
      paymentInstructions: '',
      causale: '',
      vatExemptionReason: '',
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(minimalDraft));
    render(<QuoteBuilder />);

    // Preview root should exist without crashing
    expect(screen.getByTestId('quote-preview-root')).toBeInTheDocument();
  });

  test('numeric fields remain safe after localStorage stores NaN', () => {
    const brokenDraft = {
      providerName: 'Test',
      providerAddress: 'Addr',
      providerCity: 'City',
      providerVatNumber: 'IT',
      providerEmail: 'test@test.it',
      clientName: 'Client',
      clientAddress: 'Client Addr',
      clientEmail: 'client@test.it',
      quoteNumber: 'Q-1',
      issueDate: '2026-01-01',
      title: 'Broken',
      lineItems: [{ id: '1', description: 'Item', quantity: 'not-a-number', unitPrice: 'bad' }],
      discount: 'invalid',
      vatMode: 'none',
      logoDataUrl: '',
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(brokenDraft));
    render(<QuoteBuilder />);

    // Should not crash, preview should still render
    expect(screen.getByTestId('quote-preview-root')).toBeInTheDocument();
  });

  test('falls back to defaults when localStorage access throws during load', () => {
    const failingStorage = {
      getItem: vi.fn(() => {
        throw new DOMException('Blocked', 'SecurityError');
      }),
      setItem: vi.fn(() => {
        throw new DOMException('Blocked', 'SecurityError');
      }),
      removeItem: vi.fn(() => {
        throw new DOMException('Blocked', 'SecurityError');
      }),
      clear: vi.fn(),
      key: vi.fn(() => null),
      length: 0,
    } satisfies Storage;

    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      value: failingStorage,
    });
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: failingStorage,
    });

    render(<QuoteBuilder />);

    expect(screen.getByLabelText(/Ragione Sociale/i)).toHaveValue('');
    expect(screen.getByTestId('quote-preview-root')).toBeInTheDocument();
  });

  test('renders the export container off-screen but not hidden', () => {
    render(<QuoteBuilder />);

    const exportRoot = document.getElementById('quote-export-root');
    expect(exportRoot).toBeInTheDocument();
    expect(exportRoot).toHaveStyle({ position: 'absolute', left: '-10000px', opacity: '1' });
    expect(exportRoot).toHaveAttribute('aria-hidden', 'true');
  });

  test('does not export pdf from the form button when required fields are missing', async () => {
    const user = userEvent.setup();
    render(<QuoteBuilder />);

    await user.click(screen.getByTestId('quote-export-button'));

    const { exportQuoteToPdf } = await import('@/lib/quote/export-pdf');
    expect(exportQuoteToPdf).not.toHaveBeenCalled();
  });

  test('shows validation errors when export is blocked by invalid fields', async () => {
    const user = userEvent.setup();
    render(<QuoteBuilder />);

    await user.click(screen.getByTestId('quote-export-button'));

    expect(await screen.findByText(/ragione sociale obbligatoria/i)).toBeInTheDocument();
    expect(screen.getByText(/email obbligatoria/i)).toBeInTheDocument();
    expect(screen.getByText(/nome cliente obbligatorio/i)).toBeInTheDocument();
  });

  test('shows an accessible message when PDF export fails', async () => {
    const { exportQuoteToPdf } = await import('@/lib/quote/export-pdf');
    vi.mocked(exportQuoteToPdf).mockRejectedValueOnce(new Error('render failed'));
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        providerName: 'Studio Test',
        providerAddress: 'Via Roma 1',
        providerCity: 'Roma',
        providerVatNumber: 'IT12345678901',
        providerEmail: 'studio@example.com',
        clientName: 'Cliente Test',
        clientAddress: 'Via Milano 2',
        clientEmail: 'cliente@example.com',
        quoteNumber: 'TEST-001',
        issueDate: '2026-08-08',
        title: 'Preventivo test',
        lineItems: [{ id: '1', description: 'Servizio', quantity: 1, unitPrice: 100 }],
        discount: 0,
        vatMode: 'none',
        logoDataUrl: '',
      }),
    );

    const user = userEvent.setup();
    render(<QuoteBuilder />);
    await user.click(screen.getByTestId('quote-export-button'));

    expect(await screen.findByRole('alert')).toHaveTextContent(/non è stato possibile generare/i);
  });

  test('shows a persistence warning when autosave fails', async () => {
    const user = userEvent.setup();
    const setItem = vi.fn(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    });
    const failingStorage = {
      getItem: vi.fn(() => null),
      setItem,
      removeItem: vi.fn(),
      clear: vi.fn(),
      key: vi.fn(() => null),
      length: 0,
    } satisfies Storage;

    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      value: failingStorage,
    });
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: failingStorage,
    });

    render(<QuoteBuilder />);

    await user.type(screen.getByLabelText(/Ragione Sociale/i), 'Studio Test');

    await waitFor(() => {
      expect(setItem).toHaveBeenCalled();
      expect(screen.getByText(/bozza non salvata/i)).toBeInTheDocument();
    });
  });
});

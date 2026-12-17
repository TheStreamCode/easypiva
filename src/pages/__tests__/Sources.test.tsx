import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

import Sources from '../Sources';

describe('Sources page', () => {
  test('links the primary sources in force for 2026', () => {
    render(<Sources />);

    // The page repeats the official sources in the trust block at the bottom.
    const tuirLinks = screen.getAllByRole('link', { name: /TUIR 2026/i });
    expect(tuirLinks.length).toBeGreaterThan(0);
    expect(tuirLinks[0]).toHaveAttribute(
      'href',
      'https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2026;117',
    );

    const tuivaLinks = screen.getAllByRole('link', { name: /TU-IVA 2026/i });
    expect(tuivaLinks.length).toBeGreaterThan(0);
    expect(tuivaLinks[0]).toHaveAttribute(
      'href',
      'https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2026;10',
    );

    expect(
      screen.getAllByRole('link', { name: /Circolare INPS 14\/2026/i }).length,
    ).toBeGreaterThan(0);
    expect(screen.getAllByRole('link', { name: /Circolare INPS 8\/2026/i }).length).toBeGreaterThan(
      0,
    );
  });

  test('no longer links the repealed L. 190/2014', () => {
    render(<Sources />);

    expect(screen.queryByRole('link', { name: /190\/2014/i })).not.toBeInTheDocument();
  });

  test('shows the assumption set version', () => {
    render(<Sources />);

    expect(screen.getByTestId('fiscal-profile-note')).toHaveTextContent(
      /assunzioni fiscali 2026, versione 2026\.1/i,
    );
    expect(screen.getByTestId('fiscal-profile-json-link')).toHaveAttribute(
      'href',
      '/fiscal-profile.json',
    );
  });

  test('shows the assumption history and the available profiles', () => {
    render(<Sources />);

    expect(screen.getByTestId('assumption-changes')).toHaveTextContent(/30\.000 €/);
    expect(screen.getByTestId('assumption-changes')).toHaveTextContent(/D\.Lgs\. 117\/2026/);
    expect(screen.getByTestId('fiscal-profiles')).toHaveTextContent(/versione 2026\.1/);
    expect(screen.getByTestId('fiscal-profiles')).toHaveTextContent(/corrente/);
  });
});

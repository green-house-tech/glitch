import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { BugReportScreen } from './bug-report-screen';

vi.mock('@/features/insects/insect-background', () => ({
  InsectBackground: () => null,
}));
vi.mock('next/image', () => ({ default: () => null }));
vi.mock('@/app/icon.svg', () => ({ default: '' }));

afterEach(cleanup);

describe('BugReportScreen', () => {
  it('prefills the app and switches language keeping values', async () => {
    const user = userEvent.setup();
    render(<BugReportScreen initialLocale="en" initialApp="pocket" />);

    expect(screen.getByLabelText('App')).toHaveProperty('value', 'pocket');
    await user.type(screen.getByLabelText('Email'), 'person@example.com');
    await user.click(screen.getByRole('button', { name: 'Português' }));

    expect(screen.getByLabelText('E-mail')).toHaveProperty(
      'value',
      'person@example.com',
    );
    expect(document.documentElement.lang).toBe('pt-BR');
  });

  it('relaxes the description minimum once a file is attached', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    render(<BugReportScreen initialLocale="en" initialApp="belt" />);

    await user.type(screen.getByLabelText('Email'), 'person@example.com');
    await user.type(screen.getByLabelText('Description'), 'ten chars!');
    await user.click(screen.getByRole('button', { name: 'Send report' }));
    expect(
      await screen.findByText(/Write at least 50 characters/),
    ).toBeTruthy();

    await user.upload(
      screen.getByLabelText('Add files'),
      new File(['x'], 'shot.png', { type: 'image/png' }),
    );
    await user.click(screen.getByRole('button', { name: 'Send report' }));

    expect(await screen.findByText(/it was not sent/)).toBeTruthy();
    expect(screen.queryByText(/Write at least 50 characters/)).toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

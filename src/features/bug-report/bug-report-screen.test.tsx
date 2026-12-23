import { ChakraProvider } from '@chakra-ui/react';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { system } from '@/theme';

import { BugReportScreen } from './bug-report-screen';

vi.mock('@/features/insects/insect-background', () => ({
  InsectBackground: () => null,
}));
vi.mock('next/image', () => ({ default: () => null }));
vi.mock('@/app/icon.svg', () => ({ default: '' }));

afterEach(cleanup);

function renderScreen(
  props: Partial<Parameters<typeof BugReportScreen>[0]> = {},
) {
  return render(
    <ChakraProvider value={system}>
      <BugReportScreen
        initialLocale={props.initialLocale ?? 'en'}
        initialApp={props.initialApp ?? null}
      />
    </ChakraProvider>,
  );
}

describe('BugReportScreen', () => {
  it('prefills the app from the initial locale and app', () => {
    renderScreen({ initialLocale: 'en', initialApp: 'pocket' });

    expect(screen.getByLabelText(/^App/)).toHaveProperty('value', 'pocket');
    expect(screen.queryByRole('button', { name: 'Português' })).toBeNull();
    expect(screen.getByText('0 of 2,000')).toBeTruthy();
    expect(screen.getByText('Attachments (optional)')).toBeTruthy();
    expect(screen.getByLabelText(/^Email/).getAttribute('aria-required')).toBe(
      'true',
    );
    expect(screen.queryByText('Required')).toBeNull();
    expect(screen.queryByText('Obrigatório')).toBeNull();
    expect(
      screen.queryByText('All fields are required, except attachments.'),
    ).toBeNull();
  });

  it('relaxes the description minimum once a file is attached', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    renderScreen({ initialLocale: 'en', initialApp: 'belt' });

    await user.type(screen.getByLabelText(/^Email/), 'person@example.com');
    await user.type(screen.getByLabelText(/^Description/), 'ten chars!');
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

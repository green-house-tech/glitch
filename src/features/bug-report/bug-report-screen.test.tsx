import { ChakraProvider } from '@chakra-ui/react';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { system } from '@/theme';

import { BugReportScreen } from './bug-report-screen';

vi.mock('@/features/insects/insect-background', () => ({
  InsectBackground: () => null,
}));
vi.mock('next/image', () => ({ default: () => null }));
vi.mock('@/app/icon.png', () => ({ default: '' }));
vi.mock('@/fonts', () => ({
  kodeMono: { className: 'font-kode', style: { fontFamily: 'Kode Mono' } },
  kodeMonoFontFamily: 'Kode Mono',
}));

beforeEach(() => {
  Object.defineProperty(URL, 'createObjectURL', {
    configurable: true,
    writable: true,
    value: vi.fn(() => 'blob:preview'),
  });
  Object.defineProperty(URL, 'revokeObjectURL', {
    configurable: true,
    writable: true,
    value: vi.fn(),
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function mockSubmit(ok: boolean) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () =>
      Response.json(ok ? { ok: true } : { ok: false }, {
        status: ok ? 200 : 502,
      }),
    ),
  );
}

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
    expect(screen.getByText('Glitch').className).toContain('font-kode');
    expect(screen.getByRole('heading', { level: 1 }).className).toContain(
      'font-kode',
    );
    expect(
      screen.getByText('Found a bug or something odd? Tell us what happened.')
        .className,
    ).toContain('font-kode');
    expect(
      screen.getByRole('button', { name: 'Send report' }).className,
    ).toContain('font-kode');
    expect(screen.getByText('App').className).not.toContain('font-kode');
    expect(screen.getByText('Attachments (optional)').className).not.toContain(
      'font-kode',
    );
    expect(screen.getByText('Add files').className).not.toContain('font-kode');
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

    const appSelect = screen.getByLabelText(/^App/);
    expect(
      Array.from(appSelect.querySelectorAll('option')).map(
        (option) => option.textContent,
      ),
    ).toEqual([
      'Choose an app',
      'Portfólio',
      'Pocket',
      'Belt',
      'Pomodoo',
      'Finance App',
    ]);
    expect(screen.queryByText('My Dream Job')).toBeNull();
    expect(screen.queryByText('mydreamjob waitlist')).toBeNull();
    expect(screen.queryByText('finance-app')).toBeNull();
    expect(screen.queryByText('Pomodo')).toBeNull();
  });

  it('shows the same app names in Portuguese', () => {
    renderScreen({ initialLocale: 'pt' });

    const appSelect = screen.getByLabelText(/^App/);
    expect(
      Array.from(appSelect.querySelectorAll('option')).map(
        (option) => option.textContent,
      ),
    ).toEqual([
      'Escolha um app',
      'Portfólio',
      'Pocket',
      'Belt',
      'Pomodoo',
      'Finance App',
    ]);
    expect(screen.queryByText('Lista de espera do mydreamjob')).toBeNull();
  });

  it('relaxes the description minimum once a file is attached', async () => {
    const user = userEvent.setup();
    mockSubmit(true);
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
    expect(document.querySelector('img[src="blob:preview"]')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Send report' }));

    expect(
      await screen.findByRole('button', { name: 'sent' }, { timeout: 4000 }),
    ).toBeTruthy();
    expect(screen.queryByText(/Write at least 50 characters/)).toBeNull();
    expect(fetch).toHaveBeenCalledWith(
      '/api/reports',
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('asks the user to try again when submit fails', async () => {
    const user = userEvent.setup();
    mockSubmit(false);
    renderScreen({
      initialLocale: 'en',
      initialApp: 'belt',
    });

    await user.type(
      screen.getByLabelText(/^Description/),
      'The save button does nothing after I edit a pocket entry.',
    );
    await user.type(screen.getByLabelText(/^Email/), 'person@example.com');
    await user.click(screen.getByRole('button', { name: 'Send report' }));

    expect(
      await screen.findByText(
        'Could not send the report. Please try again.',
        undefined,
        { timeout: 4000 },
      ),
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Send report' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'sent' })).toBeNull();
  });

  it('shows the Portuguese success label after a valid submit', async () => {
    const user = userEvent.setup();
    mockSubmit(true);
    renderScreen({ initialLocale: 'pt', initialApp: 'pocket' });

    await user.type(
      screen.getByLabelText(/^Descrição/),
      'O botão de salvar não faz nada depois que eu edito um item.',
    );
    await user.type(screen.getByLabelText(/^E-mail/), 'pessoa@exemplo.com');
    await user.click(screen.getByRole('button', { name: 'Enviar relato' }));

    expect(
      await screen.findByRole('button', { name: 'enviado' }, { timeout: 4000 }),
    ).toBeTruthy();
  });

  it('shows a video icon instead of an image preview', async () => {
    const user = userEvent.setup();
    renderScreen({ initialLocale: 'en', initialApp: 'belt' });

    await user.upload(
      screen.getByLabelText('Add files'),
      new File(['x'], 'clip.webm', { type: 'video/webm' }),
    );

    expect(screen.getByText('clip.webm')).toBeTruthy();
    expect(document.querySelector('img')).toBeNull();
    expect(document.querySelector('svg.lucide-video')).toBeTruthy();
  });
});

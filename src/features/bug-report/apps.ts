export const APP_IDS = [
  'portfolio',
  'pocket',
  'belt',
  'pomodo',
  'finance-app',
] as const;

export type AppId = (typeof APP_IDS)[number];

export const APP_NAMES: Record<AppId, string> = {
  portfolio: 'Portfólio',
  pocket: 'Pocket',
  belt: 'Belt',
  pomodo: 'Pomodoo',
  'finance-app': 'Finance App',
};

export function isAppId(value: unknown): value is AppId {
  return (APP_IDS as readonly unknown[]).includes(value);
}

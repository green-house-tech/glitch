export const APP_IDS = [
  'portfolio',
  'pocket',
  'belt',
  'pomodo',
  'finance-app',
  'mydreamjob-waitlist',
] as const;

export type AppId = (typeof APP_IDS)[number];

export const APP_NAMES: Record<
  Exclude<AppId, 'mydreamjob-waitlist'>,
  string
> = {
  portfolio: 'Portfólio',
  pocket: 'Pocket',
  belt: 'Belt',
  pomodo: 'Pomodo',
  'finance-app': 'finance-app',
};

export function isAppId(value: unknown): value is AppId {
  return (APP_IDS as readonly unknown[]).includes(value);
}

import { FontPreviewScreen } from '@/features/font-preview/font-preview-screen';

import { ibmPlexMono, kodeMono, recursiveCasualMono } from './fonts';

export const metadata = {
  title: 'Glitch · Font preview',
};

export default function FontPreviewPage() {
  return (
    <FontPreviewScreen
      options={[
        {
          name: 'Recursive Casual Mono',
          className: recursiveCasualMono.className,
          fontVariationSettings: '"CASL" 1, "MONO" 1',
        },
        {
          name: 'Kode Mono',
          className: kodeMono.className,
        },
        {
          name: 'IBM Plex Mono',
          className: ibmPlexMono.className,
        },
      ]}
    />
  );
}

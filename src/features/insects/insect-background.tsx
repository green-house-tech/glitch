'use client';

import { memo } from 'react';

import { useInsectBackground } from './use-insect-background';

export const InsectBackground = memo(function InsectBackground() {
  const canvasRef = useInsectBackground();

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
});

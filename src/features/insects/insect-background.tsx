'use client';

import { memo } from 'react';

import { useInsectBackground } from './use-insect-background';

export const InsectBackground = memo(function InsectBackground() {
  const canvasRef = useInsectBackground();

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        pointerEvents: 'none',
        position: 'fixed',
        inset: 0,
        zIndex: 0,
        width: '100%',
        height: '100%',
      }}
    />
  );
});

'use client';

import { Box, Button, Text } from '@chakra-ui/react';
import { useRef } from 'react';

import { kodeMono, kodeMonoFontFamily } from '@/fonts';

import { type SubmitPhase, useSubmitSwarm } from '../use-submit-swarm';

interface SubmitButtonProps {
  label: string;
  sentLabel: string;
  errorMessage?: string;
  phase: SubmitPhase;
  outcome: 'success' | 'fail' | null;
  disabled: boolean;
  onSwarmComplete: () => void;
  onLeaveComplete: () => void;
}

export function SubmitButton({
  label,
  sentLabel,
  errorMessage,
  phase,
  outcome,
  disabled,
  onSwarmComplete,
  onLeaveComplete,
}: SubmitButtonProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const revealRef = useRef<HTMLDivElement>(null);
  const { canvasRef, buttonBg, buttonColor, hideLabel, revealing, showSent } =
    useSubmitSwarm({
      buttonRef,
      revealRef,
      phase,
      onSwarmComplete,
      onLeaveComplete,
    });
  const busy =
    phase === 'swarming' || phase === 'loading' || phase === 'leaving';
  const resultLabel = outcome === 'success' ? sentLabel : label;
  const visibleLabel = showSent ? sentLabel : revealing ? resultLabel : label;

  return (
    <Box>
      <Box position="relative">
        <Button
          ref={buttonRef}
          type="submit"
          className={kodeMono.className}
          fontFamily={kodeMonoFontFamily}
          disabled={disabled || busy || showSent}
          aria-busy={busy}
          aria-label={visibleLabel}
          w="full"
          size={{ base: 'xl', md: 'lg' }}
          rounded="full"
          bg={buttonBg}
          color={buttonColor}
          fontWeight="bold"
          overflow="hidden"
          position="relative"
          transition="none"
          opacity={phase === 'success' ? 1 : undefined}
          _disabled={
            phase === 'success' ? { opacity: 1, cursor: 'default' } : undefined
          }
          _hover={
            phase === 'idle' || phase === 'failed'
              ? { bg: 'bright.hover' }
              : { bg: buttonBg }
          }
        >
          {showSent ? (
            sentLabel
          ) : hideLabel ? null : revealing ? (
            <Box
              ref={revealRef}
              position="absolute"
              inset="0"
              display="flex"
              alignItems="center"
              justifyContent="center"
              pointerEvents="none"
              style={{ clipPath: 'inset(0 100% 0 0)' }}
            >
              {resultLabel}
            </Box>
          ) : (
            label
          )}
        </Button>
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          style={{
            pointerEvents: 'none',
            position: 'absolute',
            inset: 0,
            zIndex: 1,
            borderRadius: '9999px',
          }}
        />
      </Box>
      {errorMessage && (
        <Text
          id="submit-error"
          role="alert"
          mt="3"
          color="danger"
          fontWeight="bold"
        >
          {errorMessage}
        </Text>
      )}
    </Box>
  );
}

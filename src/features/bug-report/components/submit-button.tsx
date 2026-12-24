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
  disabled: boolean;
  onSwarmComplete: () => void;
  onLeaveComplete: () => void;
}

export function SubmitButton({
  label,
  sentLabel,
  errorMessage,
  phase,
  disabled,
  onSwarmComplete,
  onLeaveComplete,
}: SubmitButtonProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const { canvasRef, buttonBg, buttonColor, hideLabel, showSent } =
    useSubmitSwarm({
      buttonRef,
      phase,
      onSwarmComplete,
      onLeaveComplete,
    });
  const busy =
    phase === 'swarming' || phase === 'loading' || phase === 'leaving';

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
          aria-label={showSent ? sentLabel : label}
          w="full"
          size={{ base: 'xl', md: 'lg' }}
          rounded="full"
          bg={buttonBg}
          color={buttonColor}
          fontWeight="bold"
          overflow="hidden"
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
          {showSent ? sentLabel : hideLabel ? null : label}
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

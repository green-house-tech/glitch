import { Field as ChakraField } from '@chakra-ui/react';
import type { ReactNode } from 'react';

import { kodeMono, kodeMonoFontFamily } from '@/fonts';

export function describedBy(...ids: (string | false | undefined)[]) {
  return ids.filter(Boolean).join(' ') || undefined;
}

interface FieldErrorProps {
  id: string;
  message?: string;
}

export function FieldError({ id, message }: FieldErrorProps) {
  if (!message) return null;

  return (
    <ChakraField.ErrorText id={id} color="danger" fontWeight="bold">
      <ChakraField.ErrorIcon />
      {message}
    </ChakraField.ErrorText>
  );
}

interface FieldProps {
  id: string;
  label: ReactNode;
  error?: string;
  required?: boolean;
  children: ReactNode;
}

export function Field({ id, label, error, required, children }: FieldProps) {
  return (
    <ChakraField.Root
      invalid={Boolean(error)}
      required={required}
      gap={{ base: '2', md: '1' }}
    >
      <ChakraField.Label
        htmlFor={id}
        className={kodeMono.className}
        fontFamily={kodeMonoFontFamily}
        fontWeight="bold"
        color="fg.panel"
      >
        {label}
        {required && <ChakraField.RequiredIndicator color="danger" />}
      </ChakraField.Label>
      {children}
      <FieldError id={`${id}-error`} message={error} />
    </ChakraField.Root>
  );
}

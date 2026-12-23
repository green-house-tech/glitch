import { Field as ChakraField } from '@chakra-ui/react';
import type { ReactNode } from 'react';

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
  children: ReactNode;
}

export function Field({ id, label, error, children }: FieldProps) {
  return (
    <ChakraField.Root invalid={Boolean(error)} gap="2">
      <ChakraField.Label htmlFor={id} fontWeight="bold" color="fg">
        {label}
      </ChakraField.Label>
      {children}
      <FieldError id={`${id}-error`} message={error} />
    </ChakraField.Root>
  );
}

import { Field as ChakraField, Text } from '@chakra-ui/react';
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
  required?: boolean;
  requiredLabel?: string;
  children: ReactNode;
}

export function Field({
  id,
  label,
  error,
  required,
  requiredLabel,
  children,
}: FieldProps) {
  return (
    <ChakraField.Root invalid={Boolean(error)} required={required} gap="2">
      <ChakraField.Label htmlFor={id} fontWeight="bold" color="fg.panel">
        {label}
        {required && (
          <>
            <ChakraField.RequiredIndicator color="danger" />
            {requiredLabel && (
              <Text as="span" fontSize="sm" fontWeight="bold" color="danger">
                {requiredLabel}
              </Text>
            )}
          </>
        )}
      </ChakraField.Label>
      {children}
      <FieldError id={`${id}-error`} message={error} />
    </ChakraField.Root>
  );
}

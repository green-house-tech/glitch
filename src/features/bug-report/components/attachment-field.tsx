import {
  Box,
  Button,
  Flex,
  HStack,
  Icon,
  IconButton,
  Text,
} from '@chakra-ui/react';
import { Info } from 'lucide-react';
import { type ChangeEvent, memo, type Ref, useCallback } from 'react';

import { Tooltip } from '@/components/ui/tooltip';
import type { Dictionary } from '@/i18n/dictionaries';

import { ACCEPTED_EXTENSIONS, getFileError, getFileKey } from '../attachments';
import { describedBy, FieldError } from './field';

interface AttachmentItemProps {
  fileKey: string;
  file: File;
  dictionary: Dictionary;
  onRemove: (key: string) => void;
}

function AttachmentItem({
  fileKey,
  file,
  dictionary,
  onRemove,
}: AttachmentItemProps) {
  const error = getFileError(file);
  const handleRemove = useCallback(() => {
    document.getElementById('attachments')?.focus();
    onRemove(fileKey);
  }, [fileKey, onRemove]);

  return (
    <Flex
      as="li"
      align="center"
      justify="space-between"
      gap="3"
      rounded="xl"
      bg="input"
      px="4"
      py="3"
    >
      <Box minW="0">
        <Text truncate color="positive.bg">
          {file.name}
        </Text>
        {error && (
          <Text fontSize="sm" fontWeight="bold" color="danger">
            {dictionary.fileErrors[error]}
          </Text>
        )}
      </Box>
      <Button
        type="button"
        variant="ghost"
        bg="transparent"
        color="positive.bg"
        _hover={{ bg: 'forest' }}
        _focusVisible={{ bg: 'forest' }}
        onClick={handleRemove}
        aria-label={dictionary.removeFile.replace('{name}', file.name)}
      >
        {dictionary.remove}
      </Button>
    </Flex>
  );
}

interface AttachmentFieldProps {
  dictionary: Dictionary;
  files: File[];
  error?: string;
  inputRef: Ref<HTMLInputElement>;
  onAdd: (event: ChangeEvent<HTMLInputElement>) => void;
  onRemove: (key: string) => void;
}

export const AttachmentField = memo(function AttachmentField({
  dictionary,
  files,
  error,
  inputRef,
  onAdd,
  onRemove,
}: AttachmentFieldProps) {
  return (
    <Box>
      <HStack gap="2" mb={{ base: '3', md: '2' }}>
        <Text id="attachments-label" fontWeight="bold" color="positive.bg">
          {dictionary.attachmentsLabel}
        </Text>
        <Tooltip content={dictionary.attachmentsHint} showArrow>
          <IconButton
            type="button"
            aria-label={dictionary.attachmentsInfo}
            size="xs"
            rounded="full"
            variant="outline"
            bg="input"
            borderColor="input.border"
            color="positive.bg"
            _hover={{ bg: 'forest' }}
            _focusVisible={{ bg: 'forest' }}
          >
            <Icon asChild boxSize="3.5">
              <Info aria-hidden="true" />
            </Icon>
          </IconButton>
        </Tooltip>
      </HStack>
      <Box>
        <input
          ref={inputRef}
          id="attachments"
          type="file"
          multiple
          accept={ACCEPTED_EXTENSIONS}
          onChange={onAdd}
          aria-label={dictionary.chooseFiles}
          aria-required="false"
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy(
            'attachments-hint',
            error && 'attachments-error',
          )}
          style={{
            position: 'absolute',
            width: 1,
            height: 1,
            padding: 0,
            margin: -1,
            overflow: 'hidden',
            clip: 'rect(0, 0, 0, 0)',
            whiteSpace: 'nowrap',
            border: 0,
          }}
        />
        <Box as="span" id="attachments-hint" srOnly>
          {dictionary.attachmentsHint}
        </Box>
        <Button
          asChild
          variant="outline"
          borderColor="input.border"
          color="positive.bg"
          _hover={{ bg: 'forest' }}
          size={{ base: 'lg', md: 'md' }}
          rounded="full"
        >
          <label htmlFor="attachments">{dictionary.chooseFiles}</label>
        </Button>
      </Box>
      {files.length > 0 && (
        <Flex
          as="ul"
          aria-label={dictionary.selectedFiles}
          direction="column"
          gap="2"
          mt="3"
        >
          {files.map((file) => {
            const key = getFileKey(file);
            return (
              <AttachmentItem
                key={key}
                fileKey={key}
                file={file}
                dictionary={dictionary}
                onRemove={onRemove}
              />
            );
          })}
        </Flex>
      )}
      <Box role="alert" mt="2">
        <FieldError id="attachments-error" message={error} />
      </Box>
    </Box>
  );
});

'use client';

import {
  Box,
  Button,
  Flex,
  Heading,
  Input,
  NativeSelect,
  Text,
  Textarea,
} from '@chakra-ui/react';

import { InsectBackground } from '@/features/insects/insect-background';

import { APP_IDS, APP_NAMES } from './apps';
import { AttachmentField } from './components/attachment-field';
import { describedBy, Field } from './components/field';
import { Logo } from './components/logo';
import {
  type BugReportScreenProps,
  useBugReportScreen,
} from './use-bug-report-screen';

const inputStyles = {
  size: 'lg' as const,
  bg: 'white',
  color: 'forest',
  borderColor: 'forest',
  _placeholder: { color: 'forest', opacity: 0.55 },
};

export function BugReportScreen(props: BugReportScreenProps) {
  const {
    dictionary,
    isHydrated,
    isReady,
    register,
    onSubmit,
    errorMessages,
    attachments,
    attachmentsRef,
    addFiles,
    removeFile,
    descriptionLength,
    maxDescriptionLength,
  } = useBugReportScreen(props);

  return (
    <>
      <InsectBackground />
      <Flex
        position="relative"
        zIndex="10"
        direction="column"
        gap="8"
        mx="auto"
        minH="dvh"
        w="full"
        maxW="3xl"
        px={{ base: '4', md: '8' }}
        py={{ base: '8', md: '12' }}
      >
        <Box as="header">
          <Logo />
        </Box>
        <Box
          as="main"
          rounded="3xl"
          bg="white"
          color="forest"
          p={{ base: '6', md: '10' }}
          boxShadow="0 18px 50px rgb(0 0 0 / 0.35)"
        >
          <Heading as="h1" size="3xl" fontWeight="black" letterSpacing="tight">
            {dictionary.title}
          </Heading>
          <Text mt="3" fontSize="lg">
            {dictionary.intro}
          </Text>
          <Text mt="2" fontSize="sm" color="positive">
            {dictionary.requiredNote}
          </Text>

          <form noValidate onSubmit={onSubmit}>
            <Flex direction="column" gap="6" mt="8">
              <Field
                id="app"
                label={dictionary.appLabel}
                error={errorMessages.app}
                required
              >
                <NativeSelect.Root
                  size="lg"
                  invalid={Boolean(errorMessages.app)}
                >
                  <NativeSelect.Field
                    id="app"
                    defaultValue={props.initialApp ?? ''}
                    aria-required="true"
                    aria-invalid={Boolean(errorMessages.app)}
                    aria-describedby={describedBy(
                      errorMessages.app && 'app-error',
                    )}
                    bg="white"
                    color="forest"
                    borderColor="forest"
                    {...register('app')}
                  >
                    <option value="" disabled>
                      {dictionary.appPlaceholder}
                    </option>
                    {APP_IDS.map((id) => (
                      <option key={id} value={id}>
                        {id === 'mydreamjob-waitlist'
                          ? dictionary.waitlistName
                          : APP_NAMES[id]}
                      </option>
                    ))}
                  </NativeSelect.Field>
                  <NativeSelect.Indicator />
                </NativeSelect.Root>
              </Field>

              <Field
                id="description"
                label={dictionary.descriptionLabel}
                error={errorMessages.description}
                required
              >
                <Textarea
                  id="description"
                  rows={7}
                  maxLength={maxDescriptionLength}
                  placeholder={dictionary.descriptionPlaceholder}
                  aria-required="true"
                  aria-invalid={Boolean(errorMessages.description)}
                  aria-describedby={describedBy(
                    'description-count',
                    errorMessages.description && 'description-error',
                  )}
                  resize="vertical"
                  {...inputStyles}
                  {...register('description')}
                />
                <Text
                  id="description-count"
                  textAlign="right"
                  fontSize="sm"
                  color="forest"
                >
                  {dictionary.characterCount.replace(
                    '{count}',
                    String(descriptionLength),
                  )}
                </Text>
              </Field>

              <Field
                id="email"
                label={dictionary.emailLabel}
                error={errorMessages.email}
                required
                requiredLabel={dictionary.requiredMark}
              >
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder={dictionary.emailPlaceholder}
                  aria-required="true"
                  aria-invalid={Boolean(errorMessages.email)}
                  aria-describedby={describedBy(
                    errorMessages.email && 'email-error',
                  )}
                  {...inputStyles}
                  {...register('email')}
                />
              </Field>

              <AttachmentField
                dictionary={dictionary}
                files={attachments}
                error={errorMessages.attachments}
                inputRef={attachmentsRef}
                onAdd={addFiles}
                onRemove={removeFile}
              />

              <Box aria-hidden="true" position="absolute" left="-9999px">
                <label htmlFor="website">{dictionary.honeypotLabel}</label>
                <input
                  id="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  {...register('website')}
                />
              </Box>

              <Button
                type="submit"
                disabled={!isHydrated}
                w="full"
                size="xl"
                rounded="full"
                bg="bright"
                color="forest"
                fontWeight="bold"
                _hover={{ bg: 'bright.hover' }}
              >
                {dictionary.submit}
              </Button>

              <Box role="status">
                {isReady && (
                  <Box rounded="xl" bg="positive.bg" p="4" color="positive">
                    <Text fontWeight="bold">{dictionary.notSentTitle}</Text>
                    <Text>{dictionary.notSentBody}</Text>
                  </Box>
                )}
              </Box>
            </Flex>
          </form>
        </Box>
      </Flex>
    </>
  );
}

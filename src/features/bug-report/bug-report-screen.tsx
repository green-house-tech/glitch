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
import { kodeMono, kodeMonoFontFamily } from '@/fonts';

import { APP_IDS, APP_NAMES } from './apps';
import { AttachmentField } from './components/attachment-field';
import { describedBy, Field } from './components/field';
import { Logo } from './components/logo';
import {
  type BugReportScreenProps,
  useBugReportScreen,
} from './use-bug-report-screen';

const inputStyles = {
  size: { base: 'lg', md: 'md' } as const,
  bg: 'input',
  color: 'positive.bg',
  borderColor: 'input.border',
  _placeholder: { color: 'positive.bg', opacity: 0.7 },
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
        gap={{ base: '10', md: '8' }}
        mx="auto"
        minH="dvh"
        h={{ md: '100dvh' }}
        overflow={{ md: 'hidden' }}
        w="full"
        maxW="3xl"
        px={{ base: '4', md: '6' }}
        py={{ base: '6', md: '4' }}
      >
        <Flex as="header" flexShrink="0" justify="center">
          <Logo />
        </Flex>
        <Box
          as="main"
          rounded="3xl"
          bg="panel"
          color="positive.bg"
          borderWidth="1px"
          borderColor="panel.border"
          p={{ base: '6', md: '5' }}
          boxShadow="0 18px 50px rgb(0 0 0 / 0.35)"
          flexShrink="0"
        >
          <Heading
            as="h1"
            className={kodeMono.className}
            fontFamily={kodeMonoFontFamily}
            size={{ base: '3xl', md: '2xl' }}
            fontWeight="black"
            letterSpacing="tight"
          >
            {dictionary.title}
          </Heading>
          <Text
            className={kodeMono.className}
            fontFamily={kodeMonoFontFamily}
            mt={{ base: '3', md: '1' }}
            fontSize={{ base: 'lg', md: 'md' }}
          >
            {dictionary.intro}
          </Text>

          <form noValidate onSubmit={onSubmit}>
            <Flex
              direction="column"
              gap={{ base: '6', md: '3' }}
              mt={{ base: '8', md: '3' }}
            >
              <Flex direction="column" gap={{ base: '3', md: '1' }}>
                <Field
                  id="app"
                  label={dictionary.appLabel}
                  error={errorMessages.app}
                  required
                >
                  <NativeSelect.Root
                    size={{ base: 'lg', md: 'md' }}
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
                      bg="input"
                      color="positive.bg"
                      borderColor="input.border"
                      {...register('app')}
                    >
                      <option value="" disabled>
                        {dictionary.appPlaceholder}
                      </option>
                      {APP_IDS.map((id) => (
                        <option key={id} value={id}>
                          {APP_NAMES[id]}
                        </option>
                      ))}
                    </NativeSelect.Field>
                    <NativeSelect.Indicator color="positive.bg" />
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
                    rows={4}
                    maxLength={maxDescriptionLength}
                    placeholder={dictionary.descriptionPlaceholder}
                    aria-required="true"
                    aria-invalid={Boolean(errorMessages.description)}
                    aria-describedby={describedBy(
                      'description-count',
                      errorMessages.description && 'description-error',
                    )}
                    resize="none"
                    {...inputStyles}
                    _placeholder={{
                      color: 'positive.bg',
                      opacity: 0.7,
                      fontFamily: kodeMonoFontFamily,
                    }}
                    {...register('description')}
                  />
                  <Text
                    id="description-count"
                    className={kodeMono.className}
                    fontFamily={kodeMonoFontFamily}
                    textAlign="right"
                    fontSize="sm"
                    color="positive.bg"
                  >
                    {dictionary.characterCount.replace(
                      '{count}',
                      String(descriptionLength),
                    )}
                  </Text>
                </Field>
              </Flex>

              <Field
                id="email"
                label={dictionary.emailLabel}
                error={errorMessages.email}
                required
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
                size={{ base: 'xl', md: 'lg' }}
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
                  <Box rounded="xl" bg="input" p="4" color="positive.bg">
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

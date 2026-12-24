'use client';

import { Box, Heading, SimpleGrid, Text } from '@chakra-ui/react';

import {
  type FontPreviewOption,
  useFontPreviewScreen,
} from './use-font-preview-screen';

interface FontPreviewCardProps {
  option: FontPreviewOption;
}

function FontPreviewCard({ option }: FontPreviewCardProps) {
  const { copy } = useFontPreviewScreen();

  return (
    <Box
      as="article"
      className={option.className}
      rounded="3xl"
      bg="panel"
      color="positive.bg"
      borderWidth="1px"
      borderColor="panel.border"
      p="5"
      style={
        option.fontVariationSettings
          ? { fontVariationSettings: option.fontVariationSettings }
          : undefined
      }
    >
      <Text fontFamily="inherit" fontSize="sm" fontWeight="bold" mb="4">
        {option.name}
      </Text>
      <Text
        fontFamily="inherit"
        fontSize="xl"
        fontWeight="bold"
        letterSpacing="tight"
      >
        {copy.appTitle}
      </Text>
      <Heading
        as="h1"
        fontFamily="inherit"
        size="2xl"
        fontWeight="black"
        mt="4"
      >
        {copy.heading}
      </Heading>
      <Text
        as="label"
        fontFamily="inherit"
        display="block"
        fontWeight="bold"
        mt="5"
      >
        {copy.label}
      </Text>
      <Text fontFamily="inherit" mt="2" fontSize="md">
        {copy.helper}
      </Text>
    </Box>
  );
}

interface FontPreviewScreenProps {
  options: FontPreviewOption[];
}

export function FontPreviewScreen({ options }: FontPreviewScreenProps) {
  const cards = options.map((option) => (
    <FontPreviewCard key={option.name} option={option} />
  ));

  return (
    <Box
      data-font-preview=""
      minH="dvh"
      px={{ base: '4', md: '6' }}
      py={{ base: '6', md: '8' }}
    >
      <Heading as="h2" size="lg" textAlign="center" mb="6">
        Font preview
      </Heading>
      <SimpleGrid columns={{ base: 1, md: 3 }} gap="4" maxW="7xl" mx="auto">
        {cards}
      </SimpleGrid>
    </Box>
  );
}

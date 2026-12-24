import { HStack, Text } from '@chakra-ui/react';
import Image from 'next/image';

import icon from '@/app/icon.png';
import { kodeMono, kodeMonoFontFamily } from '@/fonts';

export function Logo() {
  return (
    <HStack gap="2" w="fit-content">
      <Image
        src={icon}
        alt=""
        width={40}
        height={40}
        unoptimized
        style={{ imageRendering: 'pixelated' }}
      />
      <Text
        className={kodeMono.className}
        fontFamily={kodeMonoFontFamily}
        fontSize={{ base: '2xl', md: 'xl' }}
        fontWeight="black"
        letterSpacing="tight"
      >
        Glitch
      </Text>
    </HStack>
  );
}

import { HStack, Text } from '@chakra-ui/react';
import Image from 'next/image';

import icon from '@/app/icon.svg';
import { kodeMono, kodeMonoFontFamily } from '@/fonts';

export function Logo() {
  return (
    <HStack gap="2" w="fit-content">
      <Image src={icon} alt="" width={32} height={32} />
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

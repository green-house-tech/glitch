import { HStack, Text } from '@chakra-ui/react';
import Image from 'next/image';

import icon from '@/app/icon.svg';

export function Logo() {
  return (
    <HStack gap="2">
      <Image src={icon} alt="" width={36} height={36} />
      <Text fontSize="2xl" fontWeight="black" letterSpacing="tight">
        Glitch
      </Text>
    </HStack>
  );
}

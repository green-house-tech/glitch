import Image from 'next/image';

import icon from '@/app/icon.svg';

export function Logo() {
  return (
    <p className="flex items-center gap-2 rounded-full bg-white pr-3 text-2xl font-black tracking-tight">
      <Image src={icon} alt="" width={36} height={36} />
      Glitch
    </p>
  );
}

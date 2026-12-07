"use client";

import Image from "next/image";
import { useState } from "react";

export function PortraitImage({ alt, src }: { alt: string; src: string }) {
  const [failed, setFailed] = useState(false);

  if (failed) return null;

  return (
    <Image
      src={src}
      alt={alt}
      fill
      preload
      unoptimized={src.startsWith("https://")}
      sizes="(max-width: 760px) 92vw, (max-width: 1200px) 41vw, 440px"
      onError={() => setFailed(true)}
    />
  );
}

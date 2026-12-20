'use client';

import React, { useState, useEffect } from 'react';
import Image, { ImageProps } from 'next/image';
import { getTmdbImageFallbackUrls } from '../../lib/utils';

interface FallbackImageProps extends Omit<ImageProps, 'src'> {
  path: string | null | undefined;
  tmdbSize?: 'w500' | 'original';
}

export function FallbackImage({ path, tmdbSize = 'w500', alt, ...props }: FallbackImageProps) {
  const candidates = getTmdbImageFallbackUrls(path, tmdbSize);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    setIndex(0);
  }, [path, tmdbSize]);

  const src = candidates[Math.min(index, candidates.length - 1)];

  return (
    <Image
      {...props}
      src={src}
      alt={alt}
      onError={() => {
        setIndex((prev) => (prev < candidates.length - 1 ? prev + 1 : prev));
      }}
    />
  );
}

"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";

interface SmartImageProps extends Omit<ImageProps, "src" | "alt"> {
  src: string;
  alt: string;
  fallbackSrc?: string;
}

const DEFAULT_FALLBACK = "/logo-pio-pio.png";

/**
 * Wrapper seguro sobre next/image que optimiza rutas locales y dominios permitidos
 * (Cloudinary, Unsplash) y desactiva la optimización automáticamente para URLs
 * dinámicas externas, data URIs (QR) o blobs locales sin romper la UI.
 */
export function SmartImage({
  src,
  alt,
  fallbackSrc = DEFAULT_FALLBACK,
  unoptimized,
  onError,
  ...rest
}: SmartImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const effectiveSrc = !src || failedSrc === src ? fallbackSrc : src;

  const isLocalPath = effectiveSrc.startsWith("/");
  const isAllowedRemote =
    effectiveSrc.startsWith("https://res.cloudinary.com/") ||
    effectiveSrc.startsWith("https://images.unsplash.com/");

  const shouldDisableOptimization =
    unoptimized ?? (!isLocalPath && !isAllowedRemote);

  return (
    <Image
      src={effectiveSrc}
      alt={alt}
      unoptimized={shouldDisableOptimization}
      onError={(event) => {
        if (effectiveSrc !== fallbackSrc) {
          setFailedSrc(src);
        }
        onError?.(event);
      }}
      {...rest}
    />
  );
}

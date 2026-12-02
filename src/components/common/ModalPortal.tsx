"use client";

import { useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

const emptySubscribe = () => () => {};

/**
 * Renderiza modales y overlays directamente en `document.body` (SSR-safe)
 * para evitar que ancestros con transform/animation/overflow atrapen `position: fixed`.
 */
export function ModalPortal({ children }: { children: React.ReactNode }) {
  const hasMounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  if (!hasMounted) {
    return null;
  }

  return createPortal(children, document.body);
}

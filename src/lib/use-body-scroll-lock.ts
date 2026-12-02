/**
 * Hook universal para bloquear el desplazamiento del body (fondo)
 * cuando cualquier modal o panel emergente se encuentra abierto.
 * Pío Pío Asadero & Restaurante
 */

import { useEffect } from "react";

let activeLocks = 0;
let savedOverflow = "";
let savedPaddingRight = "";

export function useBodyScrollLock(isLocked: boolean) {
  useEffect(() => {
    if (!isLocked || typeof document === "undefined") return;

    if (activeLocks === 0) {
      savedOverflow = document.body.style.overflow;
      savedPaddingRight = document.body.style.paddingRight;

      // Calcular ancho de la barra de scroll para evitar salto visual en escritorio
      const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
      if (scrollbarWidth > 0) {
        document.body.style.paddingRight = `${scrollbarWidth}px`;
      }

      document.body.style.overflow = "hidden";
    }

    activeLocks += 1;

    return () => {
      activeLocks = Math.max(0, activeLocks - 1);
      if (activeLocks === 0) {
        document.body.style.overflow = savedOverflow || "";
        document.body.style.paddingRight = savedPaddingRight || "";
      }
    };
  }, [isLocked]);
}

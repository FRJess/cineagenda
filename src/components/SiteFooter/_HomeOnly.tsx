"use client";

import { useSelectedLayoutSegment } from "next/navigation";
import type { ReactNode } from "react";

/**
 * Renders its children only on the home, the page right under the locale layout. A slot alone is
 * not enough: on client-side navigation Next keeps its last page when the new route has none.
 */
export function HomeOnly({ children }: { readonly children: ReactNode }) {
  return useSelectedLayoutSegment() === null ? children : null;
}

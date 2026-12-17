"use client";

import { useMounted } from "@/hooks/useMounted";

interface ClientOnlyProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

/**
 * Renders children only after the client has mounted. Always provide a stable
 * fallback so the server and first client render match without layout shift.
 */
export function ClientOnly({ children, fallback = null }: ClientOnlyProps) {
  const mounted = useMounted();

  if (!mounted) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}

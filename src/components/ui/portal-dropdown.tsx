'use client';

import React, { useEffect, useLayoutEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/utils';

interface PortalDropdownProps {
  open: boolean;
  anchorRef: React.RefObject<HTMLElement | null> | { current: HTMLElement | null };
  className?: string;
  maxHeight?: number;
  children: React.ReactNode;
}

/**
 * Renders a dropdown menu in a fixed-position body portal anchored to `anchorRef`.
 * Prevents parent overflow/scrollbars from shifting or clipping the page layout.
 */
export function PortalDropdown({
  open,
  anchorRef,
  className,
  maxHeight = 260,
  children,
}: PortalDropdownProps) {
  const [coords, setCoords] = useState<{
    top?: number;
    bottom?: number;
    left: number;
    width: number;
  } | null>(null);

  const updatePosition = () => {
    const el = anchorRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom - 8;
    const spaceAbove = rect.top - 8;
    const openUp = spaceBelow < Math.min(maxHeight, 200) && spaceAbove > spaceBelow;

    setCoords({
      left: rect.left,
      width: rect.width,
      ...(openUp
        ? { bottom: window.innerHeight - rect.top + 6 }
        : { top: rect.bottom + 6 }),
    });
  };

  useLayoutEffect(() => {
    if (!open) {
      setCoords(null);
      return;
    }
    updatePosition();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onScrollOrResize = () => updatePosition();
    window.addEventListener('scroll', onScrollOrResize, true);
    window.addEventListener('resize', onScrollOrResize);
    return () => {
      window.removeEventListener('scroll', onScrollOrResize, true);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [open]);

  if (!open || !coords || typeof document === 'undefined') return null;

  return createPortal(
    <div
      data-portal-dropdown="true"
      style={{
        position: 'fixed',
        left: coords.left,
        width: coords.width,
        top: coords.top,
        bottom: coords.bottom,
        maxHeight,
      }}
      className={cn(
        'z-[9999] font-inter bg-white rounded-xl border border-brand-primary/35 p-1 shadow-[0_10px_30px_-5px_rgba(15,23,42,0.12),0_4px_10px_-3px_rgba(15,23,42,0.05)] overflow-y-auto space-y-0.5',
        className
      )}
    >
      {children}
    </div>,
    document.body
  );
}

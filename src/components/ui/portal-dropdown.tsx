'use client';

import React, { useEffect, useLayoutEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/utils';

interface PortalDropdownProps {
  open: boolean;
  anchorRef: React.RefObject<HTMLElement | null> | { current: HTMLElement | null };
  className?: string;
  maxHeight?: number;
  minWidth?: number;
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
  minWidth,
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
    const width = Math.min(Math.max(rect.width, minWidth || 0), window.innerWidth - 16);
    let left = rect.left;
    if (left + width > window.innerWidth - 8) {
      left = Math.max(8, window.innerWidth - width - 8);
    }

    setCoords({
      left,
      width,
      ...(openUp
        ? { bottom: window.innerHeight - rect.top + 1 }
        : { top: rect.bottom + 1 }),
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
      onMouseDown={(e) => e.preventDefault()}
      style={{
        position: 'fixed',
        left: coords.left,
        width: coords.width,
        top: coords.top,
        bottom: coords.bottom,
        maxHeight,
      }}
      className={cn(
        'z-[9999] font-inter bg-white rounded-[4px] border border-slate-300 py-1 shadow-sm overflow-y-auto',
        className
      )}
    >
      {children}
    </div>,
    document.body
  );
}

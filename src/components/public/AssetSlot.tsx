'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { Maximize2, X } from 'lucide-react';
import { type AssetSlot } from '@/lib/assets';

interface AssetSlotProps {
  asset: AssetSlot;
  sizes?: string;
  priority?: boolean;
  className?: string;
  imgClassName?: string;
  fill?: boolean;
  darkSurface?: boolean;
  enableZoom?: boolean;
}

// Lightweight neutral teal SVG blur placeholder for next/image
const BLUR_DATA_URL =
  'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTYiIGhlaWdodD0iMTAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHJlY3Qgd2lkdGg9IjE2IiBoZWlnaHQ9IjEwIiBmaWxsPSIjMEE0RjRBIi8+PC9zdmc+';

export function AssetSlotView({
  asset,
  sizes = '(max-width: 768px) 100vw, 1200px',
  priority = false,
  className = '',
  imgClassName = 'object-cover',
  fill = false,
  darkSurface = true,
  enableZoom = true,
}: AssetSlotProps) {
  const isDev = process.env.NODE_ENV === 'development';
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  if (asset.src) {
    if (fill) {
      return (
        <div className={`relative overflow-hidden ${className}`}>
          <Image
            src={asset.src}
            alt={asset.alt}
            fill
            sizes={sizes}
            priority={priority}
            placeholder="blur"
            blurDataURL={BLUR_DATA_URL}
            className={imgClassName}
          />
        </div>
      );
    }

    return (
      <>
        <button
          type="button"
          onClick={() => enableZoom && setIsOpen(true)}
          aria-label={`View full size: ${asset.alt}`}
          className={`group relative block w-full overflow-hidden text-left ${
            enableZoom ? 'cursor-zoom-in' : ''
          } ${className}`}
        >
          <Image
            src={asset.src}
            alt={asset.alt}
            width={asset.width}
            height={asset.height}
            sizes={sizes}
            priority={priority}
            unoptimized
            className={`w-full h-auto transition-transform duration-300 ${
              enableZoom ? 'group-hover:scale-[1.01]' : ''
            } ${imgClassName}`}
          />
          {enableZoom && (
            <span className="pointer-events-none absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-[#06262A]/85 px-3.5 py-1.5 text-xs font-bold text-white shadow-md backdrop-blur-sm opacity-90 group-hover:opacity-100 transition-opacity">
              <Maximize2 className="w-3.5 h-3.5 text-[#2DD4BF]" aria-hidden="true" />
              Click to expand
            </span>
          )}
        </button>

        {isOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={asset.alt}
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#06262A]/88 p-4 sm:p-8 backdrop-blur-sm"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-5xl rounded-3xl bg-white p-3 sm:p-5 shadow-2xl border border-white/20"
            >
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close image preview"
                className="absolute -top-3 -right-3 sm:top-3 sm:right-3 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#06262A] text-white hover:bg-[#0F766E] shadow-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>

              <div className="overflow-hidden rounded-2xl bg-[#F3F7F7]">
                <Image
                  src={asset.src}
                  alt={asset.alt}
                  width={asset.width}
                  height={asset.height}
                  sizes="95vw"
                  unoptimized
                  className="max-h-[82vh] w-full h-auto object-contain"
                />
              </div>

              <p className="mt-3 px-1 text-sm font-semibold text-[#52666B]">
                {asset.alt}
              </p>
            </div>
          </div>
        )}
      </>
    );
  }

  // Branded teal gradient architectural placeholder when verified media hasn't been supplied yet
  return (
    <div
      role="img"
      aria-label={asset.alt}
      className={`relative overflow-hidden flex items-center justify-center ${
        darkSurface
          ? 'bg-gradient-to-br from-[#0F766E] via-[#0A4F4A] to-[#06262A] text-white'
          : 'bg-gradient-to-br from-[#E6F1F0] to-[#F3F7F7] text-[#06262A]'
      } ${asset.aspectClass} ${className}`}
    >
      {/* Subtle blueprint grid lines */}
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-20 pointer-events-none"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(45,212,191,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(45,212,191,0.22) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />

      {/* Dashed media slot card (explicit in development; understated architectural frame in production) */}
      <div
        className={`relative z-10 mx-4 max-w-md rounded-2xl border-2 border-dashed px-6 py-5 text-center backdrop-blur-sm ${
          darkSurface
            ? 'border-[#2DD4BF]/50 bg-[#06262A]/45 text-white'
            : 'border-[#0F766E]/40 bg-white/80 text-[#06262A]'
        }`}
      >
        <p className="text-sm font-bold tracking-wider uppercase text-[#2DD4BF]">
          {isDev ? 'Media Slot (Add in /lib/assets.ts)' : 'Trust Logistic Platform'}
        </p>
        <p className="mt-1.5 text-base font-semibold">
          {asset.label}
        </p>
        {isDev && (
          <p className="mt-1 text-sm opacity-80">
            Slot ID: <code>{asset.id}</code> · {asset.recommendedSize}
          </p>
        )}
      </div>
    </div>
  );
}

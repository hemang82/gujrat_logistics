'use client';

import React, { useState, useEffect, useRef } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import { Input } from './input';
import { PortalDropdown } from './portal-dropdown';
import { cn } from '@/lib/utils';
import { advanceToNextField, filterAndRankOptions } from '@/lib/form-nav';

interface Option {
  value: string;
  label: string;
}

interface ThemeSelectProps {
  name: string;
  value: string;
  onChange: (e: { target: { name: string; value: string } }) => void;
  options: Option[];
  placeholder?: string;
  className?: string;
  contentClassName?: string;
  disabled?: boolean;
  error?: boolean;
}

export function ThemeSelect({
  name,
  value,
  onChange,
  options,
  placeholder = 'Select an option',
  className = '',
  disabled = false,
  error = false
}: ThemeSelectProps) {
  const [search, setSearch] = useState(() => options.find(o => o.value === value)?.label || '');
  const [showDropdown, setShowDropdown] = useState(false);
  const [highlightIndex, setHighlightIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Sync initial value label to input
  useEffect(() => {
    if (value !== undefined) {
      const selectedOpt = options.find(o => o.value === value);
      if (selectedOpt && search !== selectedOpt.label) {
        if (search === '' && value === '') return;
        setSearch(selectedOpt.label);
      } else if (!selectedOpt && !value) {
        setSearch('');
      }
    } else {
      setSearch('');
    }
  }, [value, options]);

  // Click outside to close dropdown
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as HTMLElement | null;
      if (
        containerRef.current &&
        !containerRef.current.contains(target) &&
        !target?.closest?.('[data-portal-dropdown="true"]')
      ) {
        setShowDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const currentSelectedOpt = options.find(o => o.value === value);
  const isSearchMatchingSelected = currentSelectedOpt && search.trim().toLowerCase() === currentSelectedOpt.label.trim().toLowerCase();
  
  // If search matches the current selected value or is empty, show ALL options; otherwise rank startsWith first
  const filteredOptions = (!search.trim() || isSearchMatchingSelected)
    ? options
    : filterAndRankOptions(options, search);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setShowDropdown(true);
    if (!val.trim()) {
      setSearch('');
      setHighlightIndex(-1);
      return;
    }

    const matches = filterAndRankOptions(options, val);
    if (matches.length > 0) {
      setSearch(val);
      setHighlightIndex(0);
    } else if (val.length === search.length + 1 && val.startsWith(search)) {
      // If caret was placed at end without selecting text, test the newly typed trailing char alone
      const lastChar = val.slice(-1);
      const quickMatches = filterAndRankOptions(options, lastChar);
      if (quickMatches.length > 0) {
        setSearch(lastChar);
        setHighlightIndex(0);
      }
    }
  };

  const handleSelect = (val: string, lbl: string) => {
    onChange({ target: { name, value: val } });
    setSearch(lbl);
    setShowDropdown(false);
    setHighlightIndex(-1);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showDropdown && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setShowDropdown(true);
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (filteredOptions.length === 0) return;
      setHighlightIndex(prev => {
        if (prev < 0) {
          const selIdx = filteredOptions.findIndex(o => o.value === value);
          return selIdx >= 0 ? (selIdx + 1) % filteredOptions.length : 0;
        }
        return prev < filteredOptions.length - 1 ? prev + 1 : 0;
      });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (filteredOptions.length === 0) return;
      setHighlightIndex(prev => {
        if (prev < 0) {
          const selIdx = filteredOptions.findIndex(o => o.value === value);
          return selIdx >= 0 ? (selIdx - 1 + filteredOptions.length) % filteredOptions.length : filteredOptions.length - 1;
        }
        return prev > 0 ? prev - 1 : filteredOptions.length - 1;
      });
    } else if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      const targetEl = inputRef.current;
      if (showDropdown && filteredOptions.length > 0) {
        if (highlightIndex >= 0 && highlightIndex < filteredOptions.length) {
          const selected = filteredOptions[highlightIndex];
          handleSelect(selected.value, selected.label);
        } else if (!value || !isSearchMatchingSelected) {
          const selected = filteredOptions[0];
          handleSelect(selected.value, selected.label);
        } else {
          setShowDropdown(false);
          setHighlightIndex(-1);
        }
      } else {
        setShowDropdown(false);
        setHighlightIndex(-1);
      }
      setTimeout(() => advanceToNextField(targetEl), 0);
    } else if (e.key === 'Tab') {
      if (search && filteredOptions.length > 0 && filteredOptions[0].label.toLowerCase().startsWith(search.toLowerCase())) {
        const selected = filteredOptions[0];
        handleSelect(selected.value, selected.label);
      }
      setShowDropdown(false);
      setHighlightIndex(-1);
    } else if (e.key === 'Escape') {
      setShowDropdown(false);
      setHighlightIndex(-1);
    }
  };

  const handleBlur = () => {
    const currentSelectedOpt = options.find(o => o.value === value);
    if (search && (!value || (currentSelectedOpt && currentSelectedOpt.label !== search))) {
      if (filteredOptions.length > 0) {
        const selected = filteredOptions[0];
        handleSelect(selected.value, selected.label);
      } else if (currentSelectedOpt) {
        setSearch(currentSelectedOpt.label);
      } else {
        setSearch('');
        onChange({ target: { name, value: '' } });
      }
    } else if (!search) {
      if (currentSelectedOpt) {
        setSearch(currentSelectedOpt.label);
      }
    }
    setShowDropdown(false);
    setHighlightIndex(-1);
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <div ref={triggerRef} className="relative">
        <Input
          ref={inputRef}
          name={name}
          value={search}
          onChange={handleSearchChange}
          onFocus={() => {
            setShowDropdown(true);
            inputRef.current?.select();
          }}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          spellCheck={false}
          className={cn(
            "h-9 w-full rounded-[5px] border border-slate-300/85 font-medium text-slate-800 px-2.5 pr-8 text-xs sm:text-sm bg-white focus:outline-none focus-visible:outline-none transition-colors",
            error
              ? 'border-red-500 focus:border-2 focus:border-red-500 focus:ring-0'
              : 'border-slate-300/85 hover:border-slate-400/80 focus:bg-[#F0FDFA] focus:border-2 focus:border-brand-primary focus:shadow-[0_0_0_3px_rgba(15,118,110,0.14)] focus:ring-0 focus-visible:bg-[#F0FDFA] focus-visible:border-2 focus-visible:border-brand-primary focus-visible:shadow-[0_0_0_3px_rgba(15,118,110,0.14)] focus-visible:ring-0',
            showDropdown && !error && 'bg-[#F0FDFA] border-2 border-brand-primary shadow-[0_0_0_3px_rgba(15,118,110,0.14)]',
            disabled && 'bg-slate-100 border-slate-200 cursor-not-allowed opacity-70',
            className
          )}
          autoComplete="off"
          disabled={disabled}
        />

        {/* Dropdown Chevron */}
        <div
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer pointer-events-auto"
          onMouseDown={(e) => {
            e.preventDefault();
            if (!disabled) {
              const nextOpen = !showDropdown;
              setShowDropdown(nextOpen);
              if (nextOpen) {
                inputRef.current?.focus();
              }
            }
          }}
        >
          <ChevronDown className={cn("w-4 h-4 opacity-70 transition-transform duration-150", showDropdown && "rotate-180 text-brand-primary opacity-100")} />
        </div>
      </div>

      <PortalDropdown open={showDropdown && filteredOptions.length > 0} anchorRef={triggerRef} maxHeight={280}>
        {filteredOptions.map((opt, index) => {
          const isSelected = value === opt.value;
          const isHighlighted = index === highlightIndex;

          return (
            <div
              key={opt.value}
              onMouseDown={(e) => {
                e.preventDefault(); // Prevent input onBlur
                handleSelect(opt.value, opt.label);
              }}
              className={cn(
                "flex items-center justify-between gap-2 px-3 py-1.5 text-[13px] cursor-pointer transition-colors",
                isSelected
                  ? "bg-brand-primary/10 text-brand-primary font-semibold"
                  : isHighlighted
                  ? "bg-slate-100 text-slate-900 font-medium"
                  : "text-slate-800 font-normal hover:bg-slate-100 hover:text-slate-900"
              )}
            >
              <span className="truncate">{opt.label}</span>
              {isSelected && (
                <Check className="w-3.5 h-3.5 text-brand-primary shrink-0 stroke-[2.25]" />
              )}
            </div>
          );
        })}
      </PortalDropdown>
    </div>
  );
}

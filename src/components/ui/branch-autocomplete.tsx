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

interface BranchAutocompleteProps {
  name: string;
  value: string;
  onChange: (e: { target: { name: string; value: string } }) => void;
  options: Option[];
  placeholder?: string;
  error?: boolean;
  className?: string;
  disabled?: boolean;
}

export function BranchAutocomplete({
  name,
  value,
  onChange,
  options,
  placeholder = 'Select branch...',
  error = false,
  className = '',
  disabled = false
}: BranchAutocompleteProps) {
  const [search, setSearch] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [highlightIndex, setHighlightIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const prevValueRef = useRef<string>(value);
  const isUserTypingRef = useRef<boolean>(false);

  // Sync value label to search input without wiping active user search on parent re-renders
  useEffect(() => {
    const selectedOpt = value !== undefined ? options.find(o => o.value === value) : undefined;
    const valueChanged = prevValueRef.current !== value;
    prevValueRef.current = value;

    if (selectedOpt) {
      if (search !== selectedOpt.label) {
        setSearch(selectedOpt.label);
      }
    } else if (valueChanged && !value) {
      setSearch((prev) => (isUserTypingRef.current ? prev : ''));
    }
    isUserTypingRef.current = false;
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

  // If search matches the current selected value or is empty, show ALL branches; otherwise rank startsWith first
  const filteredOptions = (!search.trim() || isSearchMatchingSelected)
    ? options
    : filterAndRankOptions(options, search);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    isUserTypingRef.current = true;
    setSearch(val);
    if (!val) {
      onChange({ target: { name, value: '' } });
    } else if (value) {
      // If user types after selecting, clear the actual value so it forces re-selection
      onChange({ target: { name, value: '' } });
    }
    setShowDropdown(true);
    setHighlightIndex(val.trim() ? 0 : -1);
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
      const hasTypedFilter = search.trim() !== '' && !isSearchMatchingSelected;
      if (highlightIndex >= 0 && highlightIndex < filteredOptions.length) {
        const selected = filteredOptions[highlightIndex];
        handleSelect(selected.value, selected.label);
        setTimeout(() => advanceToNextField(targetEl), 0);
      } else if (hasTypedFilter && filteredOptions.length > 0) {
        const selected = filteredOptions[0];
        handleSelect(selected.value, selected.label);
        setTimeout(() => advanceToNextField(targetEl), 0);
      } else if (value && isSearchMatchingSelected) {
        setShowDropdown(false);
        setHighlightIndex(-1);
        setTimeout(() => advanceToNextField(targetEl), 0);
      } else {
        setShowDropdown(true);
      }
    } else if (e.key === 'Tab') {
      if (search && filteredOptions.length > 0 && filteredOptions[0].label.toLowerCase().startsWith(search.toLowerCase())) {
        const selected = filteredOptions[0];
        onChange({ target: { name, value: selected.value } });
        setSearch(selected.label);
      }
      setShowDropdown(false);
      setHighlightIndex(-1);
    } else if (e.key === 'Escape') {
      setShowDropdown(false);
      setHighlightIndex(-1);
    }
  };

  const handleSelect = (val: string, lbl: string) => {
    onChange({ target: { name, value: val } });
    setSearch(lbl);
    setShowDropdown(false);
    setHighlightIndex(-1);
  };

  const handleBlur = () => {
    // If we have a search term but haven't selected a valid option
    // we auto-select the best match, or clear it if no match.
    // We check if value is empty or if search doesn't match the selected value's label.
    const currentSelectedOpt = options.find(o => o.value === value);
    if (search && (!value || (currentSelectedOpt && currentSelectedOpt.label !== search))) {
      if (filteredOptions.length > 0) {
        const selected = filteredOptions[0];
        onChange({ target: { name, value: selected.value } });
        setSearch(selected.label);
      } else {
        setSearch('');
        onChange({ target: { name, value: '' } });
      }
    } else if (!search) {
      onChange({ target: { name, value: '' } });
    }
    setShowDropdown(false);
    setHighlightIndex(-1);
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <div
        ref={triggerRef}
        className={cn(
          "relative rounded-[5px] transition-colors",
          disabled ? "bg-slate-100" : showDropdown ? "bg-[#F0FDFA]" : "bg-white focus-within:bg-[#F0FDFA]"
        )}
      >
        <Input
          ref={inputRef}
          name={`${name}_search`}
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
            "h-9 w-full rounded-[5px] border border-slate-300/85 font-medium text-slate-800 px-2.5 pr-9 text-xs sm:text-sm bg-transparent focus:bg-transparent focus-visible:bg-transparent focus:outline-none focus-visible:outline-none transition-colors",
            error
              ? 'border-red-500 focus:border-2 focus:border-red-500 focus:ring-0'
              : 'border-slate-300/85 hover:border-slate-400/80 focus:border-2 focus:border-brand-primary focus:shadow-[0_0_0_3px_rgba(15,118,110,0.14)] focus:ring-0 focus-visible:border-2 focus-visible:border-brand-primary focus-visible:shadow-[0_0_0_3px_rgba(15,118,110,0.14)] focus-visible:ring-0',
            showDropdown && !error && 'border-2 border-brand-primary shadow-[0_0_0_3px_rgba(15,118,110,0.14)]',
            disabled && 'bg-slate-100 border-slate-200 cursor-not-allowed opacity-70',
            className
          )}
          autoComplete="off"
          disabled={disabled}
        />
        
        {/* Backdrop autocomplete text */}
        {search && filteredOptions.length > 0 && filteredOptions[0].label.toLowerCase().startsWith(search.toLowerCase()) && !value && (
          <div
            className={cn(
              "absolute left-[10px] top-1/2 -translate-y-1/2 pointer-events-none text-xs sm:text-sm text-slate-400 select-none font-semibold z-0 pl-[1px]",
              className?.includes('xl:text-[15px]') ? 'xl:text-[15px]' : className?.includes('text-[15px]') && 'text-[15px]'
            )}
          >
            <span className="opacity-0">{filteredOptions[0].label.slice(0, search.length)}</span>
            <span>{filteredOptions[0].label.slice(search.length)}</span>
          </div>
        )}

        {/* Dropdown Chevron */}
        <div 
          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer"
          onMouseDown={(e) => {
            e.preventDefault();
            if (!disabled) {
              const nextOpen = !showDropdown;
              setShowDropdown(nextOpen);
              if (nextOpen) inputRef.current?.focus();
            }
          }}
        >
          <ChevronDown className={cn("w-4 h-4 opacity-70 transition-transform duration-150", showDropdown && "rotate-180 text-brand-primary opacity-100")} />
        </div>
      </div>

      <PortalDropdown open={showDropdown && filteredOptions.length > 0} anchorRef={triggerRef} maxHeight={280}>
        {filteredOptions.map((suggestion, index) => {
          const isSelected = value === suggestion.value;
          const isHighlighted = index === highlightIndex;

          return (
            <div
              key={suggestion.value}
              onMouseDown={(e) => {
                e.preventDefault(); // Prevent input onBlur
                handleSelect(suggestion.value, suggestion.label);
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
              <span className="flex-1 truncate">{suggestion.label}</span>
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

'use client';

import React, { useState, useEffect, useRef } from 'react';
import { ChevronDown, MapPin, Check } from 'lucide-react';
import { Input } from './input';
import { PortalDropdown } from './portal-dropdown';
import { cn } from '@/lib/utils';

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

  // Sync initial value label to search input
  useEffect(() => {
    if (value !== undefined) {
      const selectedOpt = options.find(o => o.value === value);
      // Only sync if search doesn't already match and the user isn't actively clearing it to search
      if (selectedOpt && search !== selectedOpt.label) {
        // If the user just cleared the input, don't force it back to "All Destinations"
        if (search === '' && value === '') return;
        setSearch(selectedOpt.label);
      } else if (!selectedOpt) {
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

  // If search matches the current selected value or is empty, show ALL branches so the user sees the full list!
  const filteredOptions = (!search.trim() || isSearchMatchingSelected)
    ? options
    : options.filter(o => o.label.toLowerCase().includes(search.toLowerCase()));

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearch(val);
    if (!val) {
      onChange({ target: { name, value: '' } });
    } else if (value) {
      // If user types after selecting, clear the actual value so it forces re-selection
      onChange({ target: { name, value: '' } });
    }
    setShowDropdown(true);
    setHighlightIndex(-1);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showDropdown) setShowDropdown(true);

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightIndex(prev => 
        prev < filteredOptions.length - 1 ? prev + 1 : 0
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightIndex(prev => 
        prev > 0 ? prev - 1 : filteredOptions.length - 1
      );
    } else if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      if (showDropdown && filteredOptions.length > 0) {
        const targetIdx = highlightIndex >= 0 && highlightIndex < filteredOptions.length ? highlightIndex : 0;
        const selected = filteredOptions[targetIdx];
        onChange({ target: { name, value: selected.value } });
        setSearch(selected.label);
        setShowDropdown(false);
        setHighlightIndex(-1);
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
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <div ref={triggerRef} className="relative">
        <Input
          name={`${name}_search`}
          value={search}
          onChange={handleSearchChange}
          onFocus={() => setShowDropdown(true)}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className={cn(
            "h-9 w-full rounded-[8px] border border-[#64748b59] font-medium text-slate-800 px-3 pr-10 text-sm bg-white focus-visible:outline-none transition-all",
            error
              ? 'border-red-500 focus:border-red-500 focus:ring-2 focus:ring-red-500/15'
              : 'border-[#64748b59] focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/15',
            disabled && 'bg-gray-50 cursor-not-allowed opacity-70',
            className
          )}
          autoComplete="off"
          disabled={disabled}
        />
        
        {/* Backdrop autocomplete text */}
        {search && filteredOptions.length > 0 && filteredOptions[0].label.toLowerCase().startsWith(search.toLowerCase()) && !value && (
          <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-sm text-gray-400 select-none font-medium z-0 pl-[1px]">
            <span className="opacity-0">{filteredOptions[0].label.slice(0, search.length)}</span>
            <span>{filteredOptions[0].label.slice(search.length)}</span>
          </div>
        )}

        {/* Dropdown Chevron */}
        <div 
          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer"
          onClick={() => !disabled && setShowDropdown(!showDropdown)}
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
                "flex items-center gap-2.5 px-2.5 py-2 text-[13px] rounded-lg cursor-pointer transition-colors border",
                isSelected
                  ? "border-brand-primary/50 bg-brand-primary/10 text-brand-primary font-semibold"
                  : isHighlighted
                  ? "border-brand-primary/25 bg-brand-primary/[0.06] text-brand-primary font-medium"
                  : "border-transparent text-slate-700 font-medium hover:bg-slate-100/80 hover:text-slate-900"
              )}
            >
              {suggestion.value !== '' && (
                <MapPin className={cn("w-3.5 h-3.5 shrink-0", (isHighlighted || isSelected) ? "text-brand-primary" : "text-slate-400")} />
              )}
              <span className="flex-1 truncate">{suggestion.label}</span>
              {isSelected && (
                <Check className="w-3.5 h-3.5 text-brand-primary shrink-0 stroke-[2.5]" />
              )}
            </div>
          );
        })}
      </PortalDropdown>
    </div>
  );
}

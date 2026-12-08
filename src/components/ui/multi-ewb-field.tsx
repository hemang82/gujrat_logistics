'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Input } from './input';
import { Button } from './button';
import { Plus, X, FileCheck2 } from 'lucide-react';
import { advanceToNextField } from '@/lib/form-nav';
import { cn } from '@/lib/utils';

interface MultiEwbFieldProps {
  value: string;
  onChange: (commaSeparatedValue: string) => void;
  error?: string;
  onErrorChange?: (err: string | null) => void;
  showFetchButton?: boolean;
  isFetching?: boolean;
  onFetch?: (singleEwb: string) => void;
  inputId?: string;
  onEnterFetch?: () => void;
  className?: string;
}

/**
 * Multi E-Way Bill input supporting multiple 12-digit EWBs stored as a comma-separated string.
 * Enforces max 12 digits per entry, shows an error on blur if < 12 digits, and never calls Govt API
 * unless the user explicitly clicks Fetch (when `showFetchButton` is true).
 */
export function MultiEwbField({
  value,
  onChange,
  error,
  onErrorChange,
  showFetchButton = false,
  isFetching = false,
  onFetch,
  inputId,
  className,
}: MultiEwbFieldProps) {
  const parseList = (v: string) =>
    (v || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

  const [ewbList, setEwbList] = useState<string[]>(() => parseList(value));
  const [draft, setDraft] = useState<string>('');
  const [showAddInput, setShowAddInput] = useState<boolean>(false);
  const addMoreBtnRef = useRef<HTMLButtonElement>(null);

  // Sync external value changes (e.g., initial load in Edit mode or EWB API auto-fill)
  useEffect(() => {
    const parsed = parseList(value);
    const currentJoined = ewbList.join(', ');
    const incomingJoined = parsed.join(', ');
    if (incomingJoined !== currentJoined) {
      // If value is a partial draft being typed directly (1..11 digits) with no list yet, keep it in draft
      if (parsed.length === 1 && parsed[0].length < 12 && ewbList.length === 0) {
        setDraft(parsed[0]);
      } else {
        setEwbList(parsed);
        if (parsed.length > 0 && parsed.every((e) => /^\d{12}$/.test(e))) {
          setDraft('');
          setShowAddInput(false);
        }
      }
    }
  }, [value]);

  const commitDraftToList = (raw?: string) => {
    const candidate = (raw !== undefined ? raw : draft).trim();
    if (!candidate) return;
    if (!/^\d{12}$/.test(candidate)) {
      onErrorChange?.('E-Way Bill must be 12 digits');
      return;
    }
    if (ewbList.includes(candidate)) {
      onErrorChange?.('This E-Way Bill is already added');
      return;
    }
    const updated = [...ewbList, candidate];
    setEwbList(updated);
    setDraft('');
    setShowAddInput(false);
    onErrorChange?.(null);
    onChange(updated.join(', '));
    setTimeout(() => {
      addMoreBtnRef.current?.focus();
    }, 0);
  };

  const handleRemove = (ewbToRemove: string) => {
    const updated = ewbList.filter((e) => e !== ewbToRemove);
    setEwbList(updated);
    onErrorChange?.(null);
    onChange(updated.join(', '));
  };

  const handleDraftChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/\D/g, '').slice(0, 12);
    setDraft(val);
    if (error) {
      onErrorChange?.(null);
    }
    // If no tags yet, keep parent value synced with the typed digits so single-EWB submit works without clicking + Add
    if (ewbList.length === 0) {
      onChange(val);
    }
  };

  const handleDraftBlur = () => {
    const trimmed = draft.trim();
    if (trimmed.length > 0 && trimmed.length < 12) {
      onErrorChange?.('E-Way Bill must be 12 digits');
    } else if (trimmed.length === 12 && ewbList.length > 0) {
      // Auto-attach complete 12-digit EWB when adding additional ones
      commitDraftToList(trimmed);
    }
  };

  const showInputBox = ewbList.length === 0 || showAddInput;

  return (
    <div className="space-y-1">
      {ewbList.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {ewbList.map((ewbNo) => (
            <span
              key={ewbNo}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold"
            >
              <FileCheck2 className="w-3 h-3 text-emerald-600 shrink-0" />
              <span className="tabular-nums">{ewbNo}</span>
              <button
                type="button"
                tabIndex={-1}
                onClick={() => handleRemove(ewbNo)}
                className="w-3.5 h-3.5 rounded-full hover:bg-emerald-200/70 inline-flex items-center justify-center text-emerald-700 hover:text-red-600 cursor-pointer transition-colors"
                title="Remove E-Way Bill"
              >
                <X className="w-2.5 h-2.5" />
              </button>
            </span>
          ))}
          {!showAddInput && (
            <button
              ref={addMoreBtnRef}
              type="button"
              onClick={() => setShowAddInput(true)}
              className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md bg-brand-primary/10 hover:bg-brand-primary/20 text-brand-primary text-[11px] font-semibold border border-brand-primary/20 cursor-pointer transition-colors focus:outline-none focus:ring-2 focus:ring-brand-primary/30"
            >
              <Plus className="w-3 h-3" /> Add More
            </button>
          )}
        </div>
      )}

      {showInputBox && (
        <div className="relative flex items-center">
          <Input
            id={inputId}
            name="ewayBillNo"
            value={draft}
            onChange={handleDraftChange}
            onBlur={handleDraftBlur}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                e.stopPropagation();
                if (!draft.trim()) {
                  advanceToNextField(e.currentTarget);
                } else if (showFetchButton && onFetch && draft.length === 12 && ewbList.length === 0) {
                  onFetch(draft);
                } else {
                  commitDraftToList();
                }
              }
            }}
            maxLength={12}
            placeholder={ewbList.length > 0 ? 'Enter 12-digit EWB...' : ''}
            className={cn(
              'h-9 rounded-[5px] font-medium text-sm w-full text-slate-800',
              showFetchButton ? 'pr-28' : 'pr-16',
              error ? 'border-red-500 focus-visible:border-red-500 focus-visible:ring-0' : 'border-slate-300/85 hover:border-slate-400/80',
              className
            )}
            autoFocus={showAddInput}
          />
          <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
            {showAddInput && (
              <Button
                type="button"
                onClick={() => {
                  setShowAddInput(false);
                  setDraft('');
                  onErrorChange?.(null);
                }}
                size="sm"
                variant="ghost"
                className="h-7 px-2 text-xs text-slate-500 hover:text-slate-700"
              >
                Cancel
              </Button>
            )}
            <Button
              type="button"
              onClick={() => commitDraftToList()}
              size="sm"
              className="h-7 px-2 rounded-md bg-slate-100 hover:bg-brand-primary/15 text-brand-primary font-semibold text-xs border border-slate-200 hover:border-brand-primary/30 shadow-none transition-colors"
              title="Add 12-digit E-Way Bill"
            >
              + Add
            </Button>
            {showFetchButton && onFetch && (
              <Button
                type="button"
                onClick={() => onFetch(draft)}
                disabled={isFetching}
                size="sm"
                className="h-7 px-2.5 rounded-md bg-brand-primary hover:bg-brand-primary-dark text-white font-semibold text-xs shadow-none transition-colors"
              >
                {isFetching ? 'Fetching...' : 'Fetch'}
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

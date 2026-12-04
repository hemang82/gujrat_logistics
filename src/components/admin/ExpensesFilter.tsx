'use client';

import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { DatePicker } from '@/components/ui/date-picker';
import { useState, useEffect } from 'react';

export default function ExpensesFilter() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();

  const currentSearch = searchParams.get('search') || '';
  const currentStartDate = searchParams.get('startDate') || '';
  const currentEndDate = searchParams.get('endDate') || '';

  const [searchValue, setSearchValue] = useState(currentSearch);

  // Sync state if URL changes externally
  useEffect(() => {
    setSearchValue(currentSearch);
  }, [currentSearch]);

  const handleUpdate = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams);
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    params.delete('page'); // reset pagination on filter change
    router.push(`${pathname}?${params.toString()}`);
  };

  const handleClearSearch = () => {
    setSearchValue('');
    handleUpdate('search', '');
  };

  return (
    <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center w-full xl:w-auto">
      {/* Search Filter */}
      <div className="relative w-full sm:w-56">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 w-3.5 h-3.5" />
        <Input
          value={searchValue}
          onChange={(e) => setSearchValue(e.target.value)}
          placeholder="Search remarks..."
          className="pl-8 pr-8 h-8 bg-white rounded-[6px] border-slate-300/80 shadow-none focus-visible:outline-none focus-visible:border-brand-primary focus-visible:ring-1 focus-visible:ring-brand-primary text-xs"
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              handleUpdate('search', searchValue);
            }
          }}
          onBlur={() => {
            if (searchValue !== currentSearch) {
              handleUpdate('search', searchValue);
            }
          }}
        />
        {searchValue && (
          <button
            type="button"
            onClick={handleClearSearch}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-red-500 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Start Date Filter */}
      <div className="w-full sm:w-36 shrink-0">
        <DatePicker
          value={currentStartDate}
          onChange={(date) => handleUpdate('startDate', date)}
          placeholder="Start Date"
          className="h-8 text-xs rounded-[6px] border-slate-300/80 shadow-none"
        />
      </div>

      <span className="text-slate-300 hidden sm:inline text-xs">-</span>

      {/* End Date Filter */}
      <div className="w-full sm:w-36 shrink-0">
        <DatePicker
          value={currentEndDate}
          onChange={(date) => handleUpdate('endDate', date)}
          placeholder="End Date"
          className="h-8 text-xs rounded-[6px] border-slate-300/80 shadow-none"
        />
      </div>
    </div>
  );
}

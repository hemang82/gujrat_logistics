'use client';

import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ThemeSelect } from '@/components/ui/theme-select';
import { useState, useEffect } from 'react';

export default function BranchesFilter() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();

  const currentSearch = searchParams.get('search') || '';
  const currentState = searchParams.get('state') || '';
  const currentHasLogin = searchParams.get('hasLogin') || '';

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
    params.delete('page');
    router.push(`${pathname}?${params.toString()}`);
  };

  const handleClearSearch = () => {
    setSearchValue('');
    handleUpdate('search', '');
  };

  const states = [
    { value: '', label: 'All States' },
    { value: 'Gujarat', label: 'Gujarat' },
    { value: 'Maharashtra', label: 'Maharashtra' },
    { value: 'Rajasthan', label: 'Rajasthan' },
    { value: 'Madhya Pradesh', label: 'Madhya Pradesh' },
    { value: 'Delhi', label: 'Delhi' },
    { value: 'Haryana', label: 'Haryana' },
    { value: 'Uttar Pradesh', label: 'Uttar Pradesh' },
    { value: 'Karnataka', label: 'Karnataka' },
    { value: 'Tamil Nadu', label: 'Tamil Nadu' }
  ];

  const loginStatuses = [
    { value: '', label: 'All Logins' },
    { value: 'true', label: 'Login Created' },
    { value: 'false', label: 'No Login' }
  ];

  return (
    <div className="flex flex-col sm:flex-row gap-2 items-center w-full lg:w-auto">
      {/* Search Filter */}
      <div className="relative w-full sm:w-56">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 w-3.5 h-3.5" />
        <Input 
          value={searchValue}
          onChange={(e) => setSearchValue(e.target.value)}
          placeholder="Search by Code or Name..." 
          className="pl-8 pr-8 h-8 bg-white rounded-[6px] border-slate-300/80 shadow-none focus-visible:ring-1 focus-visible:ring-brand-primary text-xs"
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              handleUpdate('search', searchValue);
            }
          }}
        />
        {searchValue && (
          <button 
            onClick={handleClearSearch}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* State Filter */}
      <div className="w-full sm:w-40">
        <ThemeSelect
          name="state"
          value={currentState}
          onChange={(e) => handleUpdate('state', e.target.value)}
          options={states}
          className="flex h-8 w-full rounded-[6px] border border-slate-300/80 bg-white px-2.5 text-xs focus-visible:outline-none"
        />
      </div>

      {/* Login Filter */}
      <div className="w-full sm:w-36">
        <ThemeSelect
          name="hasLogin"
          value={currentHasLogin}
          onChange={(e) => handleUpdate('hasLogin', e.target.value)}
          options={loginStatuses}
          className="flex h-8 w-full rounded-[6px] border border-slate-300/80 bg-white px-2.5 text-xs focus-visible:outline-none"
        />
      </div>

      {(currentSearch || currentState || currentHasLogin) && (
        <Button 
          variant="ghost" 
          onClick={() => {
            setSearchValue('');
            router.push(pathname);
          }}
          className="h-8 px-2.5 text-xs text-slate-500 hover:text-slate-700"
        >
          Reset
        </Button>
      )}
    </div>
  );
}

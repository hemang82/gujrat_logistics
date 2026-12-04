'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { getStatusConfig, StatusBadge, STATUS_STYLE_MAP } from '@/components/admin/StatusBadge';

const BOOKING_STATUS_KEYS = ['pending', 'in_transit', 'out_for_delivery', 'delivered', 'cancelled'];

export default function BookingStatusDropdown({
  bookingId,
  currentStatus,
  disabled = false,
}: {
  bookingId: string;
  currentStatus: string;
  disabled?: boolean;
}) {
  const router = useRouter();
  const [status, setStatus] = useState(currentStatus || 'pending');
  const [isLoading, setIsLoading] = useState(false);

  if (disabled) {
    return <StatusBadge status={status} />;
  }

  const handleStatusChange = async (newStatus: string) => {
    setStatus(newStatus);
    setIsLoading(true);

    try {
      const res = await fetch(`/api/admin/bookings/${bookingId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });

      if (!res.ok) throw new Error('Failed to update status');
      
      toast.success('Status updated successfully');
      router.refresh(); // Refresh the page to reflect any server-side changes (like counts)
    } catch (err: any) {
      toast.error(err.message || 'Failed to update status');
      setStatus(currentStatus); // Revert on failure
    } finally {
      setIsLoading(false);
    }
  };

  const currentConfig = getStatusConfig(status);

  return (
    <Select
      value={status}
      onValueChange={(val: any) => {
        if (val && val !== status) {
          handleStatusChange(val);
        }
      }}
      disabled={isLoading}
    >
      <SelectTrigger
        size="sm"
        className={`!h-6 px-2.5 rounded-md text-[11px] font-medium tracking-tight border cursor-pointer shadow-none w-auto justify-between gap-1.5 hover:brightness-[0.97] transition-all ${
          currentConfig.badgeClass
        } ${isLoading ? 'opacity-50 pointer-events-none' : ''}`}
      >
        <div className="flex items-center gap-1.5 whitespace-nowrap">
          <span className={`w-1.5 h-1.5 rounded-full shrink-0 my-auto ${currentConfig.dotClass}`} />
          <span className="font-medium text-[11px] leading-none">{currentConfig.label}</span>
        </div>
      </SelectTrigger>
      <SelectContent className="min-w-[165px] p-1 bg-white border border-slate-200/90 shadow-lg rounded-lg z-[9999] space-y-0.5">
        {BOOKING_STATUS_KEYS.map((key) => {
          const config = STATUS_STYLE_MAP[key];
          return (
            <SelectItem
              key={key}
              value={key}
              className="flex items-center gap-2 pl-2.5 pr-8 py-1.5 text-xs font-medium rounded-md cursor-pointer hover:bg-slate-50 transition-colors"
            >
              <span className={`w-1.5 h-1.5 rounded-full shrink-0 my-auto ${config.dotClass}`} />
              <span className="text-slate-700 font-medium leading-none">{config.label}</span>
            </SelectItem>
          );
        })}
      </SelectContent>
    </Select>
  );
}

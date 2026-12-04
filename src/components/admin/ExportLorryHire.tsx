'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Download, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { exportToStyledExcel } from '@/lib/exportUtils';

export default function ExportLorryHire({ search = '', status = '', date = '' }: { search?: string, status?: string, date?: string }) {
  const [isExporting, setIsExporting] = useState(false);

  const fetchExportData = async () => {
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (status) params.set('status', status);
      if (date) params.set('date', date);
      
      params.set('limit', '1000');

      const res = await fetch(`/api/admin/lorry-hire?${params.toString()}`);
      if (!res.ok) throw new Error('Failed to fetch data');
      
      const data = await res.json();
      if (!data.lorryHires || data.lorryHires.length === 0) {
        toast.error('No lorry hires found for export');
        return null;
      }

      const headers = [
        'Date', 'Voucher No', 'Truck No', 'From Branch', 'To Branch', 
        'Lorry Hire Amt', 'Advance', 'Balance', 'Paid By', 'Status'
      ];
      
      const rows = data.lorryHires.map((v: any) => {
        let destinationName = '';
        if (v.challans && v.challans.length > 0) {
          const uniqueDestinations = [...new Set(v.challans.map((ch: any) => ch.memoDestinationBranch?.name).filter(Boolean))];
          if (uniqueDestinations.length > 0) {
            destinationName = uniqueDestinations.join(', ');
          }
        }
        if (!destinationName) {
          destinationName = v.toBranch?.name || '';
        }

        return [
          new Date(v.date).toLocaleDateString('en-IN'),
          v.voucherNo,
          v.truckNo?.vehicleNumber || '',
          v.fromBranch?.name || '',
          destinationName || '',
          v.hireAmount || 0,
          v.advanceAmount || 0,
          v.balanceAmount || 0,
          v.balancePaidBy?.name || '',
          v.status || 'pending'
        ];
      });

      return { headers, rows };
    } catch (error) {
      console.error(error);
      toast.error('Export failed');
      return null;
    }
  };

  const handleExportExcel = async () => {
    setIsExporting(true);
    const data = await fetchExportData();
    if (data) {
      await exportToStyledExcel('LorryHire_Export', data.headers, data.rows);
    }
    setIsExporting(false);
  };

  return (
    <Button
      onClick={handleExportExcel}
      disabled={isExporting}
      variant="outline"
      size="icon"
      title="Download Excel"
      aria-label="Download Excel"
      className="h-9 w-9 shrink-0 rounded-lg shadow-none border border-slate-200 text-brand-primary bg-white hover:bg-brand-primary/10 hover:border-brand-primary/30 hover:text-brand-primary transition-colors cursor-pointer"
    >
      {isExporting ? (
        <Loader2 className="w-4 h-4 animate-spin text-brand-primary" />
      ) : (
        <Download className="w-4 h-4 text-brand-primary" />
      )}
    </Button>
  );
}

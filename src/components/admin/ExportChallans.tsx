'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Download, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { exportToStyledExcel } from '@/lib/exportUtils';

export default function ExportChallans({ search = '', status = '', branch = '', date = '' }: { search?: string, status?: string, branch?: string, date?: string }) {
  const [isExporting, setIsExporting] = useState(false);

  const fetchExportData = async () => {
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (status) params.set('status', status);
      if (branch) params.set('branch', branch);
      if (date) params.set('date', date);
      
      // Fetch up to 1000 challans for export to ensure we get most data without paging
      params.set('limit', '1000');

      const res = await fetch(`/api/admin/challans?${params.toString()}`);
      if (!res.ok) throw new Error('Failed to fetch data');
      
      const data = await res.json();
      if (!data.challans || data.challans.length === 0) {
        toast.error('No challans found for export');
        return null;
      }

      const headers = [
        'Challan No', 'Date', 'From Branch', 'To Destination', 'Truck No', 
        'Driver Name', 'Total LRs', 'Total Pkgs', 'Total Weight', 'LR Total Amt',
        'Truck Freight', 'Advance', 'Commission', 'Balance Payable', 'Trip Profit', 'Remark', 'Status'
      ];
      
      const rows = data.challans.map((c: any) => {
        const totalLrs = c.bookings?.length || 0;
        const totalPkgs = c.bookings?.reduce((acc: number, b: any) => {
          return acc + (b.items?.reduce((sum: number, item: any) => sum + (Number(item.packages) || 0), 0) || 0);
        }, 0) || 0;
        const totalWeight = c.bookings?.reduce((acc: number, b: any) => {
          return acc + (b.items?.reduce((sum: number, item: any) => sum + (Number(item.weight) || 0), 0) || 0);
        }, 0) || 0;
        const lrTotalAmt = c.bookings?.reduce((acc: number, b: any) => {
          return acc + (b.charges?.totalAmount || b.charges?.freightAmount || 0);
        }, 0) || 0;

        const balancePayable = (c.truckFreight || 0) - (c.advanceAmount || 0) - (c.commission || 0);
        const tripProfit = lrTotalAmt - (c.truckFreight || 0);

        return [
          `${c.branch?.code || 'GL'}-${c.challanNumber}`,
          new Date(c.challanDate).toLocaleDateString('en-IN'),
          c.branch?.name || '',
          c.memoDestinationBranch?.name || 'All Branches',
          c.truckNo?.vehicleNumber || '',
          c.driverName?.name || '',
          totalLrs,
          totalPkgs,
          totalWeight,
          lrTotalAmt,
          c.truckFreight || 0,
          c.advanceAmount || 0,
          c.commission || 0,
          balancePayable,
          tripProfit,
          c.remark || '',
          c.status || 'pending'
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
      await exportToStyledExcel('Challans_Export', data.headers, data.rows);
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

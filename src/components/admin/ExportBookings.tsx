'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Download, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { exportToStyledExcel } from '@/lib/exportUtils';

export default function ExportBookings({ search = '', date = '', branch = '' }: { search?: string, date?: string, branch?: string }) {
  const [isExporting, setIsExporting] = useState(false);

  const fetchExportData = async () => {
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (date) params.set('date', date);
      if (branch) params.set('branch', branch);

      params.set('format', 'json');

      const res = await fetch(`/api/admin/bookings/export?${params.toString()}`);
      if (!res.ok) throw new Error('Failed to fetch data');
      
      const data = await res.json();
      if (!data.bookings || data.bookings.length === 0) {
        toast.error('No bookings found for export');
        return null;
      }

      const headers = [
        'LR Number', 'Date', 'Sender Name', 'Sender Phone', 
        'Receiver Name', 'Receiver Phone', 'Pickup', 'Delivery', 
        'Item', 'Qty', 'Weight', 'Freight', 'Hamali', 'SurChg', 'GST', 'Total', 'Payment', 'Status'
      ];
      
      const rows = data.bookings.map((b: any) => [
        b.lrNumber || '',
        new Date(b.bookingDate).toLocaleDateString('en-IN'),
        b.consignor?.name || '',
        b.consignor?.phone || '',
        b.consignee?.name || '',
        b.consignee?.phone || '',
        b.pickupLocation || '',
        b.deliveryLocation || '',
        b.material?.itemName || '',
        b.material?.quantity || 0,
        b.material?.weight || 0,
        b.charges?.freightAmount || 0,
        b.charges?.hamali || 0,
        b.charges?.surCharge || 0,
        b.charges?.gstAmount || 0,
        b.charges?.totalAmount || 0,
        b.paymentCondition || '',
        b.status || 'pending'
      ]);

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
      await exportToStyledExcel('Bookings_Export', data.headers, data.rows);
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

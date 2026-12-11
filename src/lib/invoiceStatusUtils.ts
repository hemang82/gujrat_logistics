export function getIstYearMonth(d: Date | string = new Date()) {
  const dt = typeof d === 'string' ? new Date(d) : d;
  const ist = new Date(dt.getTime() + 330 * 60 * 1000);
  return { year: ist.getUTCFullYear(), month: ist.getUTCMonth() };
}

export function getCurrentMonthStartIst(): Date {
  const { year, month } = getIstYearMonth(new Date());
  return new Date(Date.UTC(year, month, 1, 0, 0, 0) - 330 * 60 * 1000);
}

export function isInvoiceCurrentMonth(invoiceDate?: Date | string | null): boolean {
  if (!invoiceDate) return false;
  const dt = typeof invoiceDate === 'string' ? new Date(invoiceDate) : invoiceDate;
  if (isNaN(dt.getTime())) return false;
  const inv = getIstYearMonth(dt);
  const now = getIstYearMonth(new Date());
  return inv.year === now.year && inv.month === now.month;
}

export interface InvoiceDisplayState {
  isCurrentMonth: boolean;
  displayStatus: 'paid' | 'partial' | 'running' | 'unpaid';
  label: string;
  dueAmount: number;
  runningBalance: number;
  isOverdueOrDue: boolean;
}

/**
 * Resolves UI status & due amounts for TBB invoices.
 * While the current billing month is still open, invoices are shown as
 * "Running" (never "Unpaid" or "Due") until the month finishes.
 */
export function getInvoiceDisplayState(
  status?: string,
  invoiceDate?: Date | string | null,
  grandTotal?: number,
  amountPaid?: number
): InvoiceDisplayState {
  const total = Number(grandTotal) || 0;
  const paid = Number(amountPaid) || 0;
  const rawBalance = Math.max(0, total - paid);
  const currentMonth = isInvoiceCurrentMonth(invoiceDate);

  if (status === 'paid' || (rawBalance <= 0 && total > 0)) {
    return {
      isCurrentMonth: currentMonth,
      displayStatus: 'paid',
      label: 'Paid',
      dueAmount: 0,
      runningBalance: 0,
      isOverdueOrDue: false,
    };
  }

  if (currentMonth) {
    if (status === 'partial' || paid > 0) {
      return {
        isCurrentMonth: true,
        displayStatus: 'partial',
        label: 'Partial (Running)',
        dueAmount: 0,
        runningBalance: rawBalance,
        isOverdueOrDue: false,
      };
    }
    return {
      isCurrentMonth: true,
      displayStatus: 'running',
      label: 'Running',
      dueAmount: 0,
      runningBalance: rawBalance,
      isOverdueOrDue: false,
    };
  }

  if (status === 'partial' || paid > 0) {
    return {
      isCurrentMonth: false,
      displayStatus: 'partial',
      label: 'Partial',
      dueAmount: rawBalance,
      runningBalance: rawBalance,
      isOverdueOrDue: rawBalance > 0,
    };
  }

  return {
    isCurrentMonth: false,
    displayStatus: 'unpaid',
    label: 'Unpaid',
    dueAmount: rawBalance,
    runningBalance: rawBalance,
    isOverdueOrDue: rawBalance > 0,
  };
}

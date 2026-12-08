import { formatDate } from '@/lib/dateUtils';

export interface PrintFieldConfig {
  key: string;
  label: string;
  x: number; // % from left (0 - 100)
  y: number; // % from top of Part 1 (0 - 33.33)
  fontSize?: number; // px (e.g. 10, 11, 13)
  bold?: boolean;
  visible?: boolean;
}

export interface CompanyPrintSettings {
  enableCustomPrint: boolean;
  defaultMode: 'digital' | 'preprinted';
  stationeryImage: string;
  slip2OffsetY: number;
  slip3OffsetY: number;
  fields: PrintFieldConfig[];
}

/**
 * Default Part-1 field positions (% of A4 210x297mm) calibrated for standard 3-in-1 Triplicate Bilty.
 */
export const DEFAULT_PRINT_FIELDS: PrintFieldConfig[] = [
  { key: 'lrNumber', label: 'LR / C.N. No', x: 73, y: 4.5, fontSize: 13, bold: true, visible: true },
  { key: 'bookingDate', label: 'Date', x: 73, y: 7.4, fontSize: 10, bold: true, visible: true },
  { key: 'bookingTime', label: 'Time (HH:mm:ss)', x: 52, y: 27.5, fontSize: 9, bold: false, visible: false },
  { key: 'fromBranch', label: 'From Branch', x: 14, y: 9.8, fontSize: 10, bold: true, visible: true },
  { key: 'toBranch', label: 'To Branch', x: 58, y: 9.8, fontSize: 10, bold: true, visible: true },
  { key: 'consignorName', label: 'Consignor', x: 14, y: 12.1, fontSize: 10, bold: true, visible: true },
  { key: 'consigneeName', label: 'Consignee', x: 58, y: 12.1, fontSize: 10, bold: true, visible: true },
  { key: 'consignorGst', label: 'Consignor GST', x: 14, y: 14.3, fontSize: 9, bold: false, visible: true },
  { key: 'consigneeGst', label: 'Consignee GST', x: 58, y: 14.3, fontSize: 9, bold: false, visible: true },
  { key: 'totalPkgs', label: 'No. of Pkgs', x: 4.5, y: 18.8, fontSize: 11, bold: true, visible: true },
  { key: 'description', label: 'Description', x: 14, y: 18.8, fontSize: 10, bold: true, visible: true },
  { key: 'invoiceNo', label: 'Party Invoice No', x: 58, y: 18.2, fontSize: 9, bold: true, visible: true },
  { key: 'totalWeight', label: 'Weight (Kg)', x: 58, y: 20.6, fontSize: 9.5, bold: true, visible: true },
  { key: 'gstPayableBy', label: 'GST Payable By', x: 58, y: 22.8, fontSize: 9, bold: false, visible: true },
  { key: 'deliveryType', label: 'Delivery Type', x: 58, y: 25.0, fontSize: 9, bold: false, visible: true },
  { key: 'deliveryAt', label: 'Delivery At', x: 18, y: 27.3, fontSize: 10, bold: true, visible: true },
  { key: 'freightAmount', label: 'Freight', x: 78, y: 18.5, fontSize: 10, bold: true, visible: true },
  { key: 'otherCharges', label: 'Other Charges', x: 78, y: 21.0, fontSize: 9, bold: false, visible: true },
  { key: 'pf', label: 'PF Charges (Value)', x: 86, y: 18.0, fontSize: 9, bold: false, visible: false },
  { key: 'pfLabel', label: 'PF Charges (Key)', x: 74, y: 18.0, fontSize: 9, bold: false, visible: false },
  { key: 'hamali', label: 'Labour / Hamali (Value)', x: 86, y: 19.5, fontSize: 9, bold: false, visible: false },
  { key: 'hamaliLabel', label: 'Labour / Hamali (Key)', x: 74, y: 19.5, fontSize: 9, bold: false, visible: false },
  { key: 'ddCharge', label: 'DD Charge (Value)', x: 86, y: 21.0, fontSize: 9, bold: false, visible: false },
  { key: 'ddChargeLabel', label: 'DD Charge (Key)', x: 74, y: 21.0, fontSize: 9, bold: false, visible: false },
  { key: 'localCollection', label: 'Local Collection (Value)', x: 86, y: 22.5, fontSize: 9, bold: false, visible: false },
  { key: 'localCollectionLabel', label: 'Local Collection (Key)', x: 74, y: 22.5, fontSize: 9, bold: false, visible: false },
  { key: 'biltyCharge', label: 'Bilty Charge (Value)', x: 86, y: 24.0, fontSize: 9, bold: false, visible: false },
  { key: 'biltyChargeLabel', label: 'Bilty Charge (Key)', x: 74, y: 24.0, fontSize: 9, bold: false, visible: false },
  { key: 'freightLabel', label: 'Freight (Key)', x: 74, y: 16.5, fontSize: 9, bold: false, visible: false },
  { key: 'gstLabel', label: 'GST (Key)', x: 74, y: 25.5, fontSize: 9, bold: false, visible: false },
  { key: 'totalAmount', label: 'G. Total', x: 77, y: 27.1, fontSize: 13, bold: true, visible: true },
  { key: 'paymentCondition', label: 'Payment Mode', x: 86, y: 27.3, fontSize: 9, bold: true, visible: false },
  { key: 'ewayBillNo', label: 'E-Way Bill No', x: 14, y: 24.5, fontSize: 8.5, bold: false, visible: false },
  { key: 'pvtMarka', label: 'Pvt. Marka', x: 30, y: 24.5, fontSize: 8.5, bold: false, visible: false },
  { key: 'qrCode', label: 'Tracking QR Code', x: 88, y: 2.2, fontSize: 44, bold: false, visible: true },
];

export const DEFAULT_PRINT_SETTINGS: CompanyPrintSettings = {
  enableCustomPrint: false,
  defaultMode: 'digital',
  stationeryImage: '',
  slip2OffsetY: 33.33,
  slip3OffsetY: 66.66,
  fields: DEFAULT_PRINT_FIELDS,
};

export function normalizePrintSettings(raw?: any): CompanyPrintSettings {
  if (!raw) return { ...DEFAULT_PRINT_SETTINGS, fields: DEFAULT_PRINT_FIELDS.map((f) => ({ ...f })) };
  let fields: PrintFieldConfig[] =
    Array.isArray(raw.fields) && raw.fields.length > 0
      ? raw.fields.map((f: any) => ({
          key: String(f.key),
          label: String(f.label || f.key),
          x: Number(f.x) || 0,
          y: Number(f.y) || 0,
          fontSize: Number(f.fontSize) || 10,
          bold: f.bold !== false,
          visible: f.visible !== false,
        }))
      : DEFAULT_PRINT_FIELDS.map((f) => ({ ...f }));

  // Ensure any newly introduced default fields (like qrCode) are available in saved templates
  const existingKeys = new Set(fields.map((f) => f.key));
  for (const def of DEFAULT_PRINT_FIELDS) {
    if (!existingKeys.has(def.key)) {
      fields.push({ ...def, visible: false });
    }
  }

  return {
    enableCustomPrint: Boolean(raw.enableCustomPrint),
    defaultMode: raw.defaultMode === 'preprinted' ? 'preprinted' : 'digital',
    stationeryImage: typeof raw.stationeryImage === 'string' ? raw.stationeryImage : '',
    slip2OffsetY: typeof raw.slip2OffsetY === 'number' ? raw.slip2OffsetY : 33.33,
    slip3OffsetY: typeof raw.slip3OffsetY === 'number' ? raw.slip3OffsetY : 66.66,
    fields,
  };
}

export function getBookingFieldValueMap(booking: any): Record<string, string> {
  const totalPkgs =
    booking?.items?.length > 0
      ? booking.items.reduce((sum: number, item: any) => sum + (Number(item.packages) || 0), 0)
      : Number(booking?.material?.quantity) || 0;

  const totalWeight =
    booking?.items?.length > 0
      ? booking.items.reduce((sum: number, item: any) => sum + (Number(item.weight) || 0), 0)
      : Number(booking?.material?.weight) || 0;

  const description =
    booking?.items?.length > 0
      ? booking.items
          .slice(0, 2)
          .map((it: any) => `${it.packaging ? `${it.packaging} - ` : ''}${it.description || ''}`.trim())
          .filter(Boolean)
          .join(', ')
      : booking?.material?.itemName || '-';

  const formatDeliveryShort = (val?: string): string => {
    const raw = String(val || '').trim().toLowerCase();
    if (!raw || raw.includes('godown')) return 'GD';
    if (raw.includes('door')) return 'DD';
    if (raw.includes('cross')) return 'CD';
    return (
      raw
        .split(/\s+/)
        .filter(Boolean)
        .map((w) => w[0]?.toUpperCase())
        .join('') || 'GD'
    );
  };

  const otherCharges =
    (parseFloat(booking?.charges?.pf || 0) || 0) +
    (parseFloat(booking?.charges?.hamali || 0) || 0) +
    (parseFloat(booking?.charges?.ddCharge || 0) || 0) +
    (parseFloat(booking?.charges?.localCollection || 0) || 0) +
    (parseFloat(booking?.charges?.biltyCharge ?? 10) || 0);

  const gstPayableBy =
    Number(booking?.charges?.gstAmount) > 0
      ? booking?.paymentCondition === 'paid'
        ? 'Consignor'
        : 'Consignee'
      : 'N/A';

  const timeSource = booking?.createdAt || booking?.bookingDate;
  const bookingTime = timeSource
    ? new Date(timeSource).toLocaleTimeString('en-GB', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
        timeZone: 'Asia/Kolkata',
      })
    : '';

  return {
    lrNumber: `${booking?.lrNumber || ''}`,
    bookingDate: booking?.bookingDate ? formatDate(booking.bookingDate) : '',
    bookingTime,
    fromBranch: `${booking?.bookingBranch?.name || booking?.branch?.name || ''}`,
    toBranch: `${booking?.destinationBranch?.name || booking?.deliveryLocation || ''}`,
    consignorName: `${booking?.consignor?.name || ''}`,
    consigneeName: `${booking?.consignee?.name || ''}`,
    consignorGst: booking?.consignor?.gstNumber
      ? booking?.consignor?.phone
        ? `${booking.consignor.gstNumber} - ${booking.consignor.phone}`
        : `${booking.consignor.gstNumber}`
      : '',
    consigneeGst: booking?.consignee?.gstNumber
      ? booking?.consignee?.phone
        ? `${booking.consignee.gstNumber} - ${booking.consignee.phone}`
        : `${booking.consignee.gstNumber}`
      : '',
    totalPkgs: `${totalPkgs}`,
    description,
    invoiceNo: `${booking?.invoiceNo || ''}`,
    totalWeight: `${totalWeight} Kg`,
    gstPayableBy,
    deliveryType: formatDeliveryShort(booking?.deliveryType),
    deliveryAt: `${booking?.destinationBranch?.name || booking?.deliveryLocation || ''}`,
    freightAmount: `₹${parseFloat(booking?.charges?.freightAmount || 0).toFixed(2)}`,
    freightLabel: 'Freight',
    otherCharges: `₹${otherCharges.toFixed(2)}`,
    pf: `₹${(parseFloat(booking?.charges?.pf || 0) || 0).toFixed(2)}`,
    pfLabel: 'PF',
    hamali: `₹${(parseFloat(booking?.charges?.hamali || 0) || 0).toFixed(2)}`,
    hamaliLabel: 'Hamali',
    ddCharge: `₹${(parseFloat(booking?.charges?.ddCharge || 0) || 0).toFixed(2)}`,
    ddChargeLabel: 'DD Ch.',
    localCollection: `₹${(parseFloat(booking?.charges?.localCollection || 0) || 0).toFixed(2)}`,
    localCollectionLabel: 'Local Coll.',
    biltyCharge: `₹${(parseFloat(booking?.charges?.biltyCharge ?? 10) || 0).toFixed(2)}`,
    biltyChargeLabel: 'Bilty Ch.',
    gstAmount: `₹${parseFloat(booking?.charges?.gstAmount || 0).toFixed(2)}`,
    gstLabel: `GST (${booking?.charges?.gstRate || 0}%)`,
    totalAmount: `₹${parseFloat(booking?.charges?.totalAmount || 0).toFixed(2)}`,
    paymentCondition: `${(booking?.paymentCondition || '').replace('_', ' ').toUpperCase()}`,
    ewayBillNo: booking?.ewayBillNo ? `EWB: ${booking.ewayBillNo}` : '',
    pvtMarka: (booking?.pvtMarka || booking?.privateMarka) ? `Pvt. Marka: ${booking.pvtMarka || booking.privateMarka}` : '',
  };
}

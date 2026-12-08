import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import { authOptions } from '@/lib/auth';
import connectToDatabase from '@/lib/db';
import Booking from '@/models/Booking';
import Challan from '@/models/Challan';
import Vehicle from '@/models/Vehicle';
import Driver from '@/models/Driver';
import { Truck, Scissors, ArrowLeft } from 'lucide-react';
import PrintButton from '@/components/admin/PrintButton';
import QRCodeDisplay from '@/components/admin/QRCodeDisplay';
import Link from 'next/link';
import { formatDate } from '@/lib/dateUtils';
import { getWhatsAppShareLink } from '@/lib/whatsappShare';
import { normalizePrintSettings, getBookingFieldValueMap } from '@/lib/printTemplate';

type CopyTheme = {
  border: string;
  gridBorder: string;
  divideColor: string;
  tint: string;
  badge: string;
  accentText: string;
};

const COPY_THEMES: Record<'green' | 'pink' | 'blue', CopyTheme> = {
  green: {
    border: 'border-emerald-700/70',
    gridBorder: 'border-emerald-700/40',
    divideColor: 'divide-emerald-700/40',
    tint: 'bg-emerald-50/55',
    badge: 'bg-emerald-700 text-white',
    accentText: 'text-emerald-800',
  },
  pink: {
    border: 'border-rose-700/70',
    gridBorder: 'border-rose-700/40',
    divideColor: 'divide-rose-700/40',
    tint: 'bg-rose-50/55',
    badge: 'bg-rose-700 text-white',
    accentText: 'text-rose-800',
  },
  blue: {
    border: 'border-sky-700/70',
    gridBorder: 'border-sky-700/40',
    divideColor: 'divide-sky-700/40',
    tint: 'bg-sky-50/55',
    badge: 'bg-sky-700 text-white',
    accentText: 'text-sky-800',
  },
};

const LRCopy = ({
  booking,
  copyType,
  themeKey,
  trackingUrl,
  logisticName,
  companyLogo,
  companyPhone,
  companyAddress,
  companyPan,
  companyGst,
}: {
  booking: any;
  copyType: string;
  themeKey: 'green' | 'pink' | 'blue';
  trackingUrl: string;
  logisticName: string;
  companyLogo?: string;
  companyPhone?: string;
  companyAddress?: string;
  companyPan?: string;
  companyGst?: string;
}) => {
  const theme = COPY_THEMES[themeKey];
  const otherCharges =
    (parseFloat(booking.charges?.pf || 0) || 0) +
    (parseFloat(booking.charges?.hamali || 0) || 0) +
    (parseFloat(booking.charges?.ddCharge || 0) || 0) +
    (parseFloat(booking.charges?.localCollection || 0) || 0) +
    (parseFloat(booking.charges?.biltyCharge ?? 10) || 0);

  const totalPkgs = booking.items?.length > 0
    ? booking.items.reduce((sum: number, item: any) => sum + (Number(item.packages) || 0), 0)
    : (Number(booking.material?.quantity) || 0);

  const totalWeight = booking.items?.length > 0
    ? booking.items.reduce((sum: number, item: any) => sum + (Number(item.weight) || 0), 0)
    : (Number(booking.material?.weight) || 0);

  const gstPayableBy = Number(booking.charges?.gstAmount) > 0
    ? (booking.paymentCondition === 'paid' ? 'Consignor' : 'Consignee')
    : 'N/A';

  return (
    <div className={`w-full flex flex-col h-[9.2cm] border ${theme.border} bg-white relative overflow-hidden break-inside-avoid`}>
      {/* Band 1: Header (Logo + Company Name/Address/Phone + Copy Badge + LR No/Date + QR) */}
      <div className={`flex justify-between items-center border-b ${theme.border} ${theme.tint} px-2 py-1 gap-2`}>
        {/* Left: Logo & Company Info */}
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {companyLogo ? (
            <div className="w-9 h-9 rounded-md overflow-hidden shrink-0 border border-slate-300 flex items-center justify-center bg-white p-0.5">
              <img src={companyLogo} alt={logisticName} className="w-full h-full object-contain" />
            </div>
          ) : (
            <div className={`w-9 h-9 rounded-md flex items-center justify-center shrink-0 ${theme.badge}`}>
              <Truck className="w-5 h-5 text-white" />
            </div>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h1 className={`text-[16.5px] font-extrabold uppercase tracking-wide m-0 leading-none truncate ${theme.accentText}`}>
                {logisticName}
              </h1>
              <span className={`px-1.5 py-0.5 rounded text-[8.5px] font-bold uppercase tracking-wider leading-none shrink-0 ${theme.badge}`}>
                {copyType}
              </span>
            </div>
            {companyAddress && (
              <p className="text-[9.5px] text-slate-700 font-medium m-0 mt-0.5 leading-tight truncate">
                {companyAddress}
              </p>
            )}
            <p className="text-[9.5px] text-slate-700 font-semibold m-0 leading-tight truncate">
              {companyPhone ? `Mo.: ${companyPhone}` : 'Transport Contractors & Fleet Owners'}
              {booking.paymentCondition ? ` • ${booking.paymentCondition.replace('_', ' ').toUpperCase()}` : ''}
            </p>
          </div>
        </div>

        {/* Right: LR No / Date + QR Code */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className={`border ${theme.border} bg-white rounded px-2 py-0.5 min-w-[118px]`}>
            <div className="flex items-center justify-between gap-2 leading-tight">
              <span className="text-[9px] text-slate-500 font-semibold uppercase">LR No:</span>
              <span className={`text-[15px] font-black leading-none tabular-nums ${theme.accentText}`}>{booking.lrNumber}</span>
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-slate-200 pt-0.5 mt-0.5 leading-tight">
              <span className="text-[9px] text-slate-500 font-semibold uppercase">Date:</span>
              <span className="text-[10.5px] text-slate-800 font-bold tabular-nums">{formatDate(booking.bookingDate)}</span>
            </div>
          </div>
          <div className="flex flex-col items-center shrink-0">
            <QRCodeDisplay value={trackingUrl} size={46} />
          </div>
        </div>
      </div>

      {/* Band 2: 2-Column From/Consignor & To/Consignee (Phone then GST below Phone) */}
      <div className={`grid grid-cols-2 border-b ${theme.border} text-[10.5px] leading-tight`}>
        {/* Left: From + Consignor + Ph + GST */}
        <div className={`border-r ${theme.gridBorder} divide-y ${theme.divideColor} min-w-0`}>
          <div className={`px-1.5 py-0.5 ${theme.tint} truncate`}>
            <span className="font-bold text-slate-600 uppercase mr-1 text-[8.5px]">From :</span>
            <span className="font-bold text-slate-900">
              {booking.bookingBranch?.name || booking.branch?.name} ({booking.bookingBranch?.code || booking.branch?.code})
            </span>
          </div>
          <div className="px-1.5 py-0.5 truncate">
            <span className="font-bold text-slate-600 uppercase mr-1 text-[8.5px]">Consignor :</span>
            <span className="font-bold text-slate-900">{booking.consignor.name}</span>
          </div>
          <div className="px-1.5 py-0.5 flex items-center justify-between gap-2">
            <span className="text-slate-700 tabular-nums truncate">
              <b className="text-slate-600 text-[9.5px] uppercase">Ph:</b> {booking.consignor.phone || 'N/A'}
            </span>
            <span className="text-slate-700 truncate">
              <b className="text-slate-600 text-[9.5px] uppercase">GST No:</b> <span className="font-semibold">{booking.consignor.gstNumber ? (booking.consignor.phone ? `${booking.consignor.gstNumber} - ${booking.consignor.phone}` : booking.consignor.gstNumber) : 'N/A'}</span>
            </span>
          </div>
        </div>

        {/* Right: To + Consignee + Ph + GST */}
        <div className={`divide-y ${theme.divideColor} min-w-0`}>
          <div className={`px-1.5 py-0.5 ${theme.tint} truncate`}>
            <span className="font-bold text-slate-600 uppercase mr-1 text-[8.5px]">To :</span>
            <span className="font-bold text-slate-900">
              {booking.destinationBranch?.name} ({booking.destinationBranch?.code})
            </span>
          </div>
          <div className="px-1.5 py-0.5 truncate">
            <span className="font-bold text-slate-600 uppercase mr-1 text-[8.5px]">Consignee :</span>
            <span className="font-bold text-slate-900">{booking.consignee.name}</span>
          </div>
          <div className="px-1.5 py-0.5 flex items-center justify-between gap-2">
            <span className="text-slate-700 tabular-nums truncate">
              <b className="text-slate-600 text-[9.5px] uppercase">Ph:</b> {booking.consignee.phone || 'N/A'}
            </span>
            <span className="text-slate-700 truncate">
              <b className="text-slate-600 text-[9.5px] uppercase">GST No:</b> <span className="font-semibold">{booking.consignee.gstNumber ? (booking.consignee.phone ? `${booking.consignee.gstNumber} - ${booking.consignee.phone}` : booking.consignee.gstNumber) : 'N/A'}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Band 3: 4-Column Bilty Grid (Pkgs | Description + Watermark + Delivery At | Invoice/Wt/GST/Del | Charges + G.Total | OWNER'S RISK) */}
      <div className={`flex flex-1 min-h-0 border-b ${theme.border}`}>
        {/* Col 1 & 2: Pkgs + Description Table + EWB + Delivery At */}
        <div className={`flex-[2.2] border-r ${theme.gridBorder} flex flex-col min-h-0`}>
          <div className="flex-1 overflow-hidden relative min-h-0">
            {/* Subtle Center Watermark */}
            {companyLogo && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-[0.07]">
                <img src={companyLogo} alt="" className="w-16 h-16 object-contain grayscale" />
              </div>
            )}
            <table className="w-full text-left border-collapse relative z-10">
              <thead>
                <tr className={`${theme.tint} border-b ${theme.gridBorder} text-[9.5px] font-bold text-slate-700 uppercase`}>
                  <th className={`py-0.5 px-1 border-r ${theme.gridBorder} text-center w-10`}>Pkgs</th>
                  <th className={`py-0.5 px-1 border-r ${theme.gridBorder} text-center w-14`}>Pkg</th>
                  <th className={`py-0.5 px-1 border-r ${theme.gridBorder}`}>Description <span className="font-normal normal-case text-[8px]">(Said to Contain)</span></th>
                  <th className={`py-0.5 px-1 border-r ${theme.gridBorder} text-right w-12`}>Rate</th>
                  <th className="py-0.5 px-1 text-right w-16">Amount</th>
                </tr>
              </thead>
              <tbody className="text-[10.5px]">
                {booking.items?.length > 0 ? (
                  booking.items.slice(0, 4).map((item: any, i: number) => (
                    <tr key={i} className={`border-b ${theme.gridBorder} last:border-b-0 leading-tight`}>
                      <td className={`py-0.5 px-1 border-r ${theme.gridBorder} font-bold text-center tabular-nums`}>{item.packages || 0}</td>
                      <td className={`py-0.5 px-1 border-r ${theme.gridBorder} text-center truncate`}>{item.packaging || '-'}</td>
                      <td className={`py-0.5 px-1 border-r ${theme.gridBorder} uppercase font-semibold text-slate-900 truncate max-w-[145px]`}>{item.description || booking.material?.itemName || '-'}</td>
                      <td className={`py-0.5 px-1 border-r ${theme.gridBorder} text-right tabular-nums`}>₹{item.rate || 0}</td>
                      <td className="py-0.5 px-1 text-right font-semibold tabular-nums">₹{item.amount || 0}</td>
                    </tr>
                  ))
                ) : (
                  <tr className="leading-tight">
                    <td className={`py-0.5 px-1 border-r ${theme.gridBorder} font-bold text-center tabular-nums`}>{booking.material?.quantity || 0}</td>
                    <td className={`py-0.5 px-1 border-r ${theme.gridBorder} text-center`}>{booking.material?.packagingType || '-'}</td>
                    <td className={`py-0.5 px-1 border-r ${theme.gridBorder} uppercase font-semibold text-slate-900`}>{booking.material?.itemName || '-'}</td>
                    <td className={`py-0.5 px-1 border-r ${theme.gridBorder} text-right tabular-nums`}>₹0</td>
                    <td className="py-0.5 px-1 text-right font-semibold tabular-nums">₹0</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {(booking.ewayBillNo || (booking.logisticId?.printSettings?.showPvtMarka && (booking.pvtMarka || booking.privateMarka))) && (
            <div className={`px-1.5 py-0.5 border-t ${theme.gridBorder} bg-slate-50/70 text-[8.5px] text-slate-700 flex items-center justify-between gap-2 truncate`}>
              {booking.ewayBillNo && (
                <span className="truncate"><b className="text-slate-600 uppercase">EWB:</b> <span className="font-semibold tabular-nums">{booking.ewayBillNo}</span></span>
              )}
              {booking.logisticId?.printSettings?.showPvtMarka && (booking.pvtMarka || booking.privateMarka) && (
                <span className="truncate"><b className="text-slate-600 uppercase">Pvt. Marka:</b> <span className="font-semibold">{booking.pvtMarka || booking.privateMarka}</span></span>
              )}
            </div>
          )}
          <div className={`border-t ${theme.gridBorder} flex items-center text-[9px] ${theme.tint}`}>
            <span className={`px-1.5 py-0.5 font-bold text-slate-700 uppercase border-r ${theme.gridBorder} shrink-0`}>Delivery At</span>
            <span className="px-1.5 py-0.5 font-bold text-slate-900 bg-white flex-1 truncate">
              {booking.destinationBranch?.name || booking.deliveryLocation || 'N/A'}
            </span>
          </div>
        </div>

        {/* Col 3: Party Invoice No | Goods Value | Weight | GST Payable By | Delivery Type */}
        <div className={`flex-[1.1] border-r ${theme.gridBorder} flex flex-col divide-y ${theme.divideColor} text-[9.5px] leading-tight`}>
          <div className="flex items-center">
            <span className={`${theme.tint} px-1.5 py-0.5 font-bold text-slate-700 w-[74px] border-r ${theme.gridBorder} shrink-0 text-[9px] leading-none`}>Invoice No</span>
            <span className="px-1.5 py-0.5 font-bold text-slate-900 truncate">{booking.invoiceNo || 'N/A'}</span>
          </div>
          <div className="flex items-center">
            <span className={`${theme.tint} px-1.5 py-0.5 font-bold text-slate-700 w-[74px] border-r ${theme.gridBorder} shrink-0 text-[9px] leading-none`}>Goods Val</span>
            <span className="px-1.5 py-0.5 font-bold text-slate-900 tabular-nums truncate">₹{booking.value || '0.00'}</span>
          </div>
          <div className="flex items-center">
            <span className={`${theme.tint} px-1.5 py-0.5 font-bold text-slate-700 w-[74px] border-r ${theme.gridBorder} shrink-0 text-[9px] leading-none`}>Weight</span>
            <span className="px-1.5 py-0.5 font-bold text-slate-900 tabular-nums truncate">{totalWeight} Kg</span>
          </div>
          <div className="flex items-center">
            <span className={`${theme.tint} px-1.5 py-0.5 font-bold text-slate-700 w-[74px] border-r ${theme.gridBorder} shrink-0 text-[9px] leading-none`}>GST Payable</span>
            <span className="px-1.5 py-0.5 font-semibold text-slate-800 truncate">{gstPayableBy}</span>
          </div>
          <div className="flex items-center flex-1">
            <span className={`${theme.tint} px-1.5 py-0.5 font-bold text-slate-700 w-[74px] border-r ${theme.gridBorder} shrink-0 text-[9px] leading-none h-full flex items-center`}>Del. Type</span>
            <span className="px-1.5 py-0.5 font-semibold text-slate-800 truncate">
              {(() => {
                const raw = String(booking.deliveryType || '').toLowerCase();
                if (!raw || raw.includes('godown')) return 'GD';
                if (raw.includes('door')) return 'DD';
                if (raw.includes('cross')) return 'CD';
                return booking.deliveryType;
              })()}
            </span>
          </div>
        </div>

        {/* Col 4: Charges + G. Total */}
        <div className="flex-[1.05] flex flex-col justify-between text-[10.5px] leading-tight">
          <div className={`divide-y ${theme.divideColor}`}>
            <div className="flex justify-between py-0.5 px-1.5">
              <span className="text-slate-600 font-medium">Freight:</span>
              <span className="font-bold text-slate-900 tabular-nums">₹{parseFloat(booking.charges?.freightAmount || 0).toFixed(2)}</span>
            </div>
            <div className="flex justify-between py-0.5 px-1.5">
              <span className="text-slate-600 font-medium">PF Charges:</span>
              <span className="font-bold text-slate-900 tabular-nums">₹{parseFloat(booking.charges?.pf || 0).toFixed(2)}</span>
            </div>
            <div className="flex justify-between py-0.5 px-1.5">
              <span className="text-slate-600 font-medium">Labour:</span>
              <span className="font-bold text-slate-900 tabular-nums">₹{parseFloat(booking.charges?.hamali || 0).toFixed(2)}</span>
            </div>
            <div className="flex justify-between py-0.5 px-1.5">
              <span className="text-slate-600 font-medium">DD Charge:</span>
              <span className="font-bold text-slate-900 tabular-nums">₹{parseFloat(booking.charges?.ddCharge || 0).toFixed(2)}</span>
            </div>
            <div className="flex justify-between py-0.5 px-1.5">
              <span className="text-slate-600 font-medium">Local Coll.:</span>
              <span className="font-bold text-slate-900 tabular-nums">₹{parseFloat(booking.charges?.localCollection || 0).toFixed(2)}</span>
            </div>
            <div className="flex justify-between py-0.5 px-1.5">
              <span className="text-slate-600 font-medium">Bilty Chg.:</span>
              <span className="font-bold text-slate-900 tabular-nums">₹{(parseFloat(booking.charges?.biltyCharge ?? 10) || 0).toFixed(2)}</span>
            </div>
            <div className="flex justify-between py-0.5 px-1.5">
              <span className="text-slate-600 font-medium">GST ({booking.charges?.gstRate || 0}%):</span>
              <span className="font-bold text-slate-900 tabular-nums">₹{parseFloat(booking.charges?.gstAmount || 0).toFixed(2)}</span>
            </div>
          </div>
          <div className={`mt-auto flex justify-between items-center border-t ${theme.gridBorder} px-1.5 py-1 ${theme.tint}`}>
            <span className="font-extrabold text-[9.5px] uppercase text-slate-800">G. Total:</span>
            <span className={`font-black text-[14px] leading-none tabular-nums ${theme.accentText}`}>
              ₹{parseFloat(booking.charges?.totalAmount || 0).toFixed(2)}
            </span>
          </div>
        </div>

        {/* Col 5: OWNER'S RISK */}
        <div
          className={`w-4 border-l ${theme.gridBorder} ${theme.tint} flex items-center justify-center text-[7px] font-extrabold uppercase tracking-widest ${theme.accentText} select-none shrink-0`}
          style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
        >
          OWNER&apos;S RISK
        </div>
      </div>

      {/* Band 4: Footer (T&C E.&O.E. | Consignee Signature with Rubber Stamp | PAN/GST & For Company) */}
      <div className={`px-2 py-1 flex justify-between items-end ${theme.tint} text-[8.5px] text-slate-600 leading-tight gap-2`}>
        <div className="max-w-[44%]">
          <p className="m-0 font-medium">
            Not responsible for leakage, breakage, damage or shortage. Subject to Jurisdiction only. <b className="text-slate-700">E.&amp;O.E.</b>
          </p>
        </div>
        <div className="text-center shrink-0">
          <div className="text-[9.5px] font-bold text-slate-800 tabular-nums mb-0.5 leading-none">
            {new Date().toLocaleTimeString('en-GB', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
              hour12: false,
              timeZone: 'Asia/Kolkata',
            })}
          </div>
          <div className="border-t border-slate-400 pt-0.5 px-2 text-[9px] font-bold text-slate-700">
            Consignee Signature with Rubber Stamp
          </div>
        </div>
        <div className="text-right shrink-0">
          {(companyPan || companyGst) && (
            <p className={`m-0 text-[8.5px] font-bold leading-none mb-0.5 ${theme.accentText}`}>
              {companyPan ? `PAN: ${companyPan}` : ''}{companyPan && companyGst ? ' • ' : ''}{companyGst ? `GST: ${companyGst}` : ''}
            </p>
          )}
          <p className="m-0 text-[9.5px] font-extrabold text-slate-800 uppercase">
            For, {logisticName}
          </p>
        </div>
      </div>
    </div>
  );
};

export default async function LRPrintPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ mode?: string; print?: string }>;
}) {
  const { id } = await params;
  const resolvedSearch = searchParams ? await searchParams : {};
  const session = await getServerSession(authOptions);
  if (!session) {
    redirect('/admin/login');
  }

  const sessionLogisticName = (session?.user as any)?.logisticName || 'Trust Logistic';

  const headersList = await headers();
  const host = headersList.get('host') || 'localhost:3000';
  const protocol = process.env.NODE_ENV === 'development' ? 'http' : 'https';
  const appUrl = `${protocol}://${host}`;

  await connectToDatabase();
  const booking = await Booking.findById(id)
    .populate('branch', 'name code address city state pincode phone')
    .populate('bookingBranch', 'name code address city state pincode phone')
    .populate('destinationBranch', 'name code address city state pincode phone')
    .populate('vehicle', 'vehicleNumber vehicleType')
    .populate('driver', 'name phone')
    .populate('logisticId', 'name phone companyLogo gstNumber panNumber printSettings')
    .lean() as any;

  if (!booking) {
    return <div className="p-8 text-center text-red-500 font-semibold text-lg">Booking/LR not found.</div>;
  }

  // Find if this booking is assigned to any active Challan
  const loadedChallan = await Challan.findOne({
    bookings: booking._id,
    isDeleted: false
  })
    .populate('truckNo', 'vehicleNumber vehicleType')
    .populate('driverName', 'name phone')
    .lean() as any;

  // Augment booking with active vehicle and driver for print display
  if (loadedChallan) {
    booking.challanNumber = loadedChallan.challanNumber;
    if (loadedChallan.truckNo) {
      booking.vehicle = loadedChallan.truckNo;
    }
    if (loadedChallan.driverName) {
      booking.driver = loadedChallan.driverName;
    }
  }

  const logisticName = booking.logisticId?.name || sessionLogisticName;
  const companyPhone = booking.logisticId?.phone || booking.bookingBranch?.phone || booking.branch?.phone || '';
  const activeBranch = booking.bookingBranch || booking.branch;
  const companyAddress = [
    activeBranch?.address,
    activeBranch?.city,
    activeBranch?.state,
    activeBranch?.pincode,
  ]
    .filter(Boolean)
    .join(', ');
  const companyPan = booking.logisticId?.panNumber || '';
  const companyGst = booking.logisticId?.gstNumber || '';

  const trackingUrl = `${appUrl}/track?lr=${booking.lrNumber}`;
  const printSettings = normalizePrintSettings(booking.logisticId?.printSettings);
  const customEnabled = printSettings.enableCustomPrint;
  const activeMode: 'digital' | 'preprinted' = customEnabled
    ? resolvedSearch?.mode === 'digital'
      ? 'digital'
      : resolvedSearch?.mode === 'preprinted'
      ? 'preprinted'
      : printSettings.defaultMode
    : 'digital';
  const fieldValueMap = activeMode === 'preprinted' ? getBookingFieldValueMap(booking) : {};

  return (
    <div className="w-full mx-auto print:p-0 print:m-0 print:max-w-none bg-gray-100 print:bg-white min-h-screen print:min-h-0 py-8">
      {/* CSS style block for clean print styling (Removes headers/footers & forces A4 single page height) */}
      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          @page {
            size: A4 portrait;
            margin: 0 !important;
          }
          html, body {
            margin: 0 !important;
            padding: 0 !important;
            width: 210mm !important;
            height: 297mm !important;
            max-height: 297mm !important;
            overflow: hidden !important;
            background: white !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
        }
      `}} />
      
      {/* Top Actions - Hidden in Print */}
      <div className="flex flex-wrap items-center justify-center gap-3 print:hidden mb-6 max-w-[21cm] mx-auto px-2">
        <Link 
          href="/admin/bookings" 
          className="flex items-center gap-2 px-5 py-2 bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 hover:text-brand-primary font-semibold text-sm rounded-xl transition-all"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Bookings
        </Link>

        {customEnabled && (
          <div className="inline-flex items-center bg-white border border-slate-300 rounded-xl p-1 gap-1">
            <Link
              href={`/admin/bookings/${id}/print?mode=digital`}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                activeMode === 'digital'
                  ? 'bg-brand-primary text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Digital Print
            </Link>
            <Link
              href={`/admin/bookings/${id}/print?mode=preprinted`}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                activeMode === 'preprinted'
                  ? 'bg-brand-primary text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Pre-Printed Paper
            </Link>
          </div>
        )}

        <PrintButton />
      </div>

      {activeMode === 'preprinted' ? (
        /* Custom Pre-Printed Stationery Overlay (210mm x 297mm A4) */
        <div
          className="bg-white mx-auto shadow-lg border border-slate-300 print:shadow-none print:m-0 print:border-none relative overflow-hidden"
          style={{ width: '210mm', height: '297mm', boxSizing: 'border-box' }}
        >
          {printSettings.stationeryImage && (
            <img
              src={printSettings.stationeryImage}
              alt="Pre-Printed Paper Guide"
              className="absolute inset-0 w-full h-full object-fill opacity-50 pointer-events-none print:hidden"
            />
          )}

          {[0, printSettings.slip2OffsetY, printSettings.slip3OffsetY].map((offsetY, slipIdx) =>
            printSettings.fields
              .filter((f) => f.visible !== false)
              .map((field) => {
                if (field.key === 'qrCode') {
                  return (
                    <div
                      key={`slip-${slipIdx}-qr`}
                      style={{
                        left: `${field.x}%`,
                        top: `${Math.min(98.5, field.y + offsetY)}%`,
                      }}
                      className="absolute"
                    >
                      <QRCodeDisplay value={trackingUrl} size={field.fontSize || 44} />
                    </div>
                  );
                }
                const val = fieldValueMap[field.key];
                if (!val) return null;
                return (
                  <div
                    key={`slip-${slipIdx}-${field.key}`}
                    style={{
                      left: `${field.x}%`,
                      top: `${Math.min(98.5, field.y + offsetY)}%`,
                      fontSize: `${field.fontSize || 10}px`,
                    }}
                    className={`absolute whitespace-nowrap leading-none text-black ${
                      field.bold !== false ? 'font-bold' : 'font-medium'
                    }`}
                  >
                    {val}
                  </div>
                );
              })
          )}
        </div>
      ) : (
        /* A4 Paper Format for Print (3-in-1 Portrait Digital) */
        <div 
          className="bg-white mx-auto shadow-lg border border-gray-300 print:shadow-none print:m-0 print:w-full print:border-none relative" 
          style={{ width: '21cm', padding: '0.2cm', WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact', boxSizing: 'border-box' }}
        >
          {/* Slip 1: Consignee Copy (Green) */}
          <LRCopy booking={booking} copyType="Consignee Copy" themeKey="green" trackingUrl={trackingUrl} logisticName={logisticName} companyLogo={booking.logisticId?.companyLogo} companyPhone={companyPhone} companyAddress={companyAddress} companyPan={companyPan} companyGst={companyGst} />

          {/* Cut Line 1 */}
          <div className="flex items-center justify-center m-0 p-0 text-slate-400 overflow-hidden h-[0.3cm]">
            <Scissors className="w-2.5 h-2.5 mr-1.5 shrink-0" />
            <div className="h-[1px] w-full border-t border-dashed border-slate-400 flex-1"></div>
          </div>

          {/* Slip 2: Consignor / Office Copy (Pink) */}
          <LRCopy booking={booking} copyType="Consignor Copy" themeKey="pink" trackingUrl={trackingUrl} logisticName={logisticName} companyLogo={booking.logisticId?.companyLogo} companyPhone={companyPhone} companyAddress={companyAddress} companyPan={companyPan} companyGst={companyGst} />

          {/* Cut Line 2 */}
          <div className="flex items-center justify-center m-0 p-0 text-slate-400 overflow-hidden h-[0.3cm]">
            <Scissors className="w-2.5 h-2.5 mr-1.5 shrink-0" />
            <div className="h-[1px] w-full border-t border-dashed border-slate-400 flex-1"></div>
          </div>

          {/* Slip 3: Driver / Accounts Copy (Blue) */}
          <LRCopy booking={booking} copyType="Driver / Office Copy" themeKey="blue" trackingUrl={trackingUrl} logisticName={logisticName} companyLogo={booking.logisticId?.companyLogo} companyPhone={companyPhone} companyAddress={companyAddress} companyPan={companyPan} companyGst={companyGst} />
        </div>
      )}
    </div>
  );
}




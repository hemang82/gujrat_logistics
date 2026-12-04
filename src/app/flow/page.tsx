'use client';

import React, { useState } from 'react';
import {
  Building2,
  PackagePlus,
  FileSpreadsheet,
  Truck,
  QrCode,
  PackageCheck,
  MapPin,
  Banknote,
  Receipt,
  BarChart3,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  Lock,
  Copy,
  Check,
  Smartphone,
  Monitor,
  Globe,
  Clock,
  Layers,
  Info,
} from 'lucide-react';

type Lang = 'gu' | 'en';
type RoleFilter = 'all' | 'origin' | 'driver' | 'destination' | 'admin';

interface FlowStep {
  id: string;
  phase: 'master' | 'booking' | 'delivery' | 'accounts';
  stepNo: string;
  roles: RoleFilter[];
  icon: React.ReactNode;
  title: { gu: string; en: string };
  subtitle: { gu: string; en: string };
  statusBadge?: { label: string; cls: string };
  routePath: string;
  howItWorks: { gu: string[]; en: string[] };
  rules: { gu: string[]; en: string[] };
  wireframeType:
    | 'master'
    | 'lr-booking'
    | 'challan'
    | 'lorry-hire'
    | 'qr-scan'
    | 'receive-memo'
    | 'dispatch-tracking'
    | 'delivery-entry'
    | 'cash-collection'
    | 'billing-reports';
}

const MICRO: React.CSSProperties = { fontSize: '10px', lineHeight: '14px' };
const SUB: React.CSSProperties = { fontSize: '12px', lineHeight: '17px' };

const FLOW_STEPS: FlowStep[] = [
  {
    id: 'master',
    phase: 'master',
    stepNo: '01',
    roles: ['admin'],
    icon: <Building2 className="w-4 h-4" />,
    title: { gu: 'Master Setup & QR PIN', en: 'Master Setup & QR PIN' },
    subtitle: {
      gu: 'બ્રાન્ચ, ગાડી, ડ્રાઇવર, પાર્ટી અને 4-Digit QR PIN સેટઅપ',
      en: 'Branches, Fleet, Clients, Items & Company 4-Digit QR PIN',
    },
    statusBadge: { label: 'One-Time Setup', cls: 'bg-slate-100 text-slate-700 border-slate-200' },
    routePath: '/admin/branches • /admin/settings/print-stationery',
    howItWorks: {
      gu: [
        'Logistic Admin બધી બ્રાન્ચ (જેમ કે Aslali, Surat, Vapi), ગાડીઓ, ડ્રાઇવરો અને Clients ઉમેરે છે.',
        'Print Stationery માં જઈને Pre-printed 3-in-1 A4 alignment અને બધી બ્રાન્ચ માટે એક જ 4-Digit QR PIN (જેમ કે 1234) સેટ કરે છે.',
        'દરેક બ્રાન્ચના Dashboard પર હાલનો Challan Accept Code (QR PIN) તરત જ દેખાય છે.',
      ],
      en: [
        'Logistic Admin configures Branches (Aslali, Surat, etc.), Vehicles, Drivers, Clients, and PKG & Items.',
        'In Print Stationery Settings, Admin sets pre-printed 3-in-1 A4 alignment and a single 4-Digit QR Receiving PIN.',
        'The active Challan Accept Code is live-synced on every Branch Dashboard header.',
      ],
    },
    rules: {
      gu: [
        'QR PIN બદલાતા જ બધી બ્રાન્ચના Dashboard પર નવો કોડ અપડેટ થાય છે.',
        'Multi-tenant સુરક્ષા: દરેક કંપનીનો ડેટા સંપૂર્ણ અલગ રહે છે.',
      ],
      en: [
        'Updating QR PIN once applies across all branches immediately.',
        'Strict multi-tenant isolation keeps each Logistic company data separate.',
      ],
    },
    wireframeType: 'master',
  },
  {
    id: 'lr-booking',
    phase: 'booking',
    stepNo: '02',
    roles: ['origin'],
    icon: <PackagePlus className="w-4 h-4" />,
    title: { gu: 'New LR Booking (બિલ્ટી)', en: 'New LR Booking (Bilty)' },
    subtitle: {
      gu: 'માલની નોંધણી, Paid / To Pay / TBB અને 3-in-1 QR બિલ્ટી પ્રિન્ટ',
      en: 'Consignment booking, Payment mode & 3-in-1 QR Bilty Print',
    },
    statusBadge: { label: 'LR: pending', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
    routePath: '/bookings/new',
    howItWorks: {
      gu: [
        'બુકિંગ બ્રાન્ચ (દા.ત. Surat) Consignor, Consignee, Destination Branch (દા.ત. Aslali) અને Items (Pkgs, Weight, Description) ભરે છે.',
        'Payment Type પસંદ કરે છે: Paid (રોકડ મળી ગઈ), To Pay (માલ પહોંચે ત્યારે લેવાના), અથવા T.B.B. (ખાતામાં મહિને બિલ).',
        'Submit & Print દબાવતા જ LR બને છે અને 3-in-1 A4 Bilty (Tracking QR સાથે) પ્રિન્ટ થાય છે.',
      ],
      en: [
        'Origin branch selects Consignor, Consignee, Destination Branch, and Cargo Items (Pkgs, Weight, Description).',
        'Chooses Payment Condition: Paid, To Pay (collect at destination), or T.B.B. (monthly account billing).',
        'Submit & Print generates the LR and prints a 3-in-1 A4 Bilty with a public /track QR code.',
      ],
    },
    rules: {
      gu: [
        'LR બને ત્યારે શરૂઆતમાં status "pending" રહે છે.',
        'Print માં toast notification ક્યારેય છપાતું નથી.',
      ],
      en: [
        'Newly created LRs start in "pending" status.',
        'Toast notifications are automatically hidden during printing.',
      ],
    },
    wireframeType: 'lr-booking',
  },
  {
    id: 'challan',
    phase: 'booking',
    stepNo: '03',
    roles: ['origin'],
    icon: <FileSpreadsheet className="w-4 h-4" />,
    title: { gu: 'Lorry Challan / Crossing Memo', en: 'Lorry Challan / Crossing Memo' },
    subtitle: {
      gu: 'Destination ફરજિયાત + LRs લોડિંગ + Dispatch GPS + Scan QR',
      en: 'Required Destination + Load LRs + Dispatch GPS + Scan QR',
    },
    statusBadge: { label: 'Challan: pending', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
    routePath: '/challans/new • /challans/crossing/new',
    howItWorks: {
      gu: [
        'ઓરિજિન બ્રાન્ચ Destination Branch ફરજિયાત પસંદ કરે છે (તેના વગર Challan નહીં બને).',
        'પછી તેમાં pending LRs લોડ કરે છે. બ્રાઉઝર પરથી Dispatch GPS લોકેશન પણ silently save થાય છે.',
        'Challan Details અને Print બંને પર "Scan Receive" QR Code આપોઆપ છપાઈને આવે છે (ક્લિક કરવાથી Zoom Modal ખૂલે છે).',
      ],
      en: [
        'Origin branch selects Destination Branch (mandatory — challan cannot be created without it).',
        'Loads pending LRs onto the memo. Origin Dispatch GPS coordinates are captured silently.',
        'Both Challan Details (click to zoom) and Print Header display the "Scan Receive" QR code.',
      ],
    },
    rules: {
      gu: [
        'જ્યાં સુધી Lorry Hire ન બને ત્યાં સુધી Challan "pending" રહે છે — આ સ્થિતિમાં QR scan નહીં થઈ શકે.',
        'Challan બને એટલે તેના LRs લોક થઈ જાય છે (ભૂલથી Double loading ન થાય).',
      ],
      en: [
        'Challan remains "pending" until Lorry Hire is created — QR scan is blocked while pending.',
        'Loaded LRs are locked from duplicate loading on other challans.',
      ],
    },
    wireframeType: 'challan',
  },
  {
    id: 'lorry-hire',
    phase: 'booking',
    stepNo: '04',
    roles: ['origin', 'admin'],
    icon: <Truck className="w-4 h-4" />,
    title: { gu: 'Lorry Hire & CEWB (ગાડી રવાનગી)', en: 'Lorry Hire & CEWB Dispatch' },
    subtitle: {
      gu: 'ગાડી-ડ્રાઇવર ફાળવણી, ભાડું અને Consolidated E-Way Bill',
      en: 'Assign Vehicle/Driver, Freight & Consolidated E-Way Bill',
    },
    statusBadge: { label: 'Challan: in_transit', cls: 'bg-teal-50 text-teal-800 border-teal-200' },
    routePath: '/lorry-hire/new',
    howItWorks: {
      gu: [
        'એક કે વધુ Challans ને જોડીને Lorry Hire વાઉચર બને છે (Truck No, Driver, ભાડું, Advance).',
        'Lorry Hire બનતા જ Challan નો status "in_transit" થાય છે અને exact "inTransitAt" સમય નોંધાય છે.',
        'જરૂર હોય તો અહીંથી જ 1-ક્લિકમાં Consolidated E-Way Bill (CEWB Part-B) જનરેટ થાય છે.',
      ],
      en: [
        'One or more Challans are linked to a Lorry Hire voucher with Vehicle, Driver & Freight details.',
        'Creating Lorry Hire switches Challan status to "in_transit" and records the departure timestamp.',
        'Consolidated E-Way Bill (CEWB Part-B) can be generated directly from here.',
      ],
    },
    rules: {
      gu: [
        'ફક્ત Lorry Hire ("in_transit") થયા પછી જ Destination પર QR Scan ચાલુ થાય છે.',
        'Lorry Hire થી QR Scan વચ્ચેનો સમય (Transit Duration) આપોઆપ ગણાય છે.',
      ],
      en: [
        'QR Receiving is strictly unlocked only after Lorry Hire sets status to "in_transit".',
        'Transit duration is automatically calculated from Lorry Hire time to QR Scan time.',
      ],
    },
    wireframeType: 'lorry-hire',
  },
  {
    id: 'qr-scan',
    phase: 'delivery',
    stepNo: '05',
    roles: ['driver', 'destination'],
    icon: <QrCode className="w-4 h-4" />,
    title: { gu: 'Mobile QR Scan (No Login)', en: 'Mobile QR Scan (No Login)' },
    subtitle: {
      gu: 'GPS + 4-Digit PIN → LR Goods ચેક (Price વગર) → Final Confirm',
      en: 'GPS + 4-Digit PIN → Verify LR Goods (No Prices) → Confirm',
    },
    statusBadge: { label: 'Challan: delivered • LR: out_for_delivery', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
    routePath: '/qr-receive/[id] (Public Mobile)',
    howItWorks: {
      gu: [
        'ગાડી Destination પર પહોંચે એટલે ડ્રાઇવર/સ્ટાફ Challan નો QR scan કરે છે — Login વગર મોબાઇલ પેજ ખૂલે છે, જ્યાં કંપનીનો લોગો, નામ, એડ્રેસ અને ફોન દેખાય છે.',
        'Step 1: ફોનનું GPS auto-detect થાય છે (GPS બંધ હોય તો પણ કામ અટકતું નથી) અને 4-Digit PIN નાખી "Verify PIN & View LRs" દબાવે છે.',
        'Step 2: બધા LR ની વિગત (LR No, Consignor → Consignee, Goods, Pkgs, Weight — કોઈ પણ ભાવ/Freight વગર) દેખાય છે. Cancel અથવા Confirm → Final Confirmation પછી જ Receive થાય છે.',
      ],
      en: [
        'At destination, driver/staff scans the Challan QR — opens without login showing full Company branding, address, phone & load summary.',
        'Step 1: Auto-detects GPS (works even if GPS is denied) and verifies the 4-Digit PIN via "Verify PIN & View LRs".',
        'Step 2: Displays all LR goods details (without freight/prices) for physical check, followed by Cancel or Confirm + Final Confirmation modal.',
      ],
    },
    rules: {
      gu: [
        'Lorry Hire વગર ("pending") scan થાય તો Block રહેશે ("Lorry Hire Pending").',
        'એક વાર Receive થયા પછી બીજી વાર scan થાય તો "Memo Already Received" બતાવે છે.',
      ],
      en: [
        'Blocked if Challan is still "pending" (Lorry Hire not created yet).',
        'Second scan shows "Memo Already Received" with original timestamp & GPS.',
      ],
    },
    wireframeType: 'qr-scan',
  },
  {
    id: 'receive-memo',
    phase: 'delivery',
    stepNo: '06',
    roles: ['destination'],
    icon: <PackageCheck className="w-4 h-4" />,
    title: { gu: 'Office Receive Memo (Manual Backup)', en: 'Office Receive Memo (Manual Backup)' },
    subtitle: {
      gu: 'ફક્ત પોતાની બ્રાન્ચના આવનારા Challan જ દેખાય',
      en: 'Branch-isolated incoming Challan acceptance',
    },
    statusBadge: { label: 'Method: manual', cls: 'bg-blue-50 text-blue-800 border-blue-200' },
    routePath: '/delivery/receive-memo',
    howItWorks: {
      gu: [
        'જો કોઈ કારણસર QR scan ન થયું હોય, તો Destination Branch પોતાના ઓફિસ પેનલમાંથી Receive Memo ખોલી શકે છે.',
        'સુરત → અસલાલી મોકલેલો Challan ફક્ત અસલાલીના જ Receive Memo માં દેખાશે (બીજી કોઈ બ્રાન્ચને નહીં).',
        'Accept કરતા જ Challan "delivered" (manual) અને બધા LRs "out_for_delivery" થઈ જાય છે.',
      ],
      en: [
        'Backup manual receiving from the branch panel if QR scan was not used.',
        'Strictly branch-isolated: only memos where memoDestinationBranch matches the logged-in branch are shown.',
        'Accepting marks Challan "delivered" (manual) and all LRs "out_for_delivery".',
      ],
    },
    rules: {
      gu: [
        'Branch isolation: સુરત પોતાના મોકલેલા અસલાલીના મેમોને પોતે Accept નહીં કરી શકે.',
      ],
      en: [
        'Strict incoming isolation prevents origin branch from accepting its own outgoing memo.',
      ],
    },
    wireframeType: 'receive-memo',
  },
  {
    id: 'dispatch-tracking',
    phase: 'delivery',
    stepNo: '07',
    roles: ['origin', 'admin'],
    icon: <MapPin className="w-4 h-4" />,
    title: { gu: 'Dispatch & QR Tracking Monitor', en: 'Dispatch & QR Tracking Monitor' },
    subtitle: {
      gu: 'લાઇવ સ્ટેટસ, GPS Map View, Transit Time અને WhatsApp QR',
      en: 'Live KPIs, GPS Map View, Transit Time & WhatsApp QR Share',
    },
    statusBadge: { label: 'Live GPS & Transit', cls: 'bg-rose-50 text-rose-800 border-rose-200' },
    routePath: '/delivery/dispatch-tracking',
    howItWorks: {
      gu: [
        'દિવસ મુજબ (All Dates / Today / Last 7 Days / Pick Date) બધા outgoing Challans એક જ જગ્યાએ દેખાય છે.',
        'કયો Challan "QR Scanned" થયો, કયો "Manual Office" થયો અને કોની Lorry Hire બાકી છે તે KPI pills માં દેખાય છે.',
        'Map View બટનથી Dispatch GPS અને Receive GPS બંને Google Maps માં ખૂલે છે + WhatsApp પર ડ્રાઇવરને QR લિંક મોકલી શકાય છે.',
      ],
      en: [
        'Filter outgoing dispatches by All Dates, Today, Last 7 Days, Specific Date, Status, or Receive Method.',
        'Interactive KPI pills show Total, QR Scanned, Manual Received, and Pending counts.',
        'Map View compares Dispatch vs Receive GPS on Google Maps, plus 1-click WhatsApp QR link & Transit Duration.',
      ],
    },
    rules: {
      gu: [
        'Lorry Hire થી QR Scan વચ્ચેનો ચોક્કસ સમય ("Transit: Xh Ym") અહીં દેખાય છે.',
      ],
      en: [
        'Displays exact transit duration ("Transit: Xh Ym") from Lorry Hire to QR Receive.',
      ],
    },
    wireframeType: 'dispatch-tracking',
  },
  {
    id: 'delivery-entry',
    phase: 'delivery',
    stepNo: '08',
    roles: ['destination'],
    icon: <CheckCircle2 className="w-4 h-4" />,
    title: { gu: 'Delivery Entry (પાર્ટીને ડિલિવરી)', en: 'Delivery Entry (Handover to Consignee)' },
    subtitle: {
      gu: 'To Pay માટે 1-Click "Deliver & Collect Cash" અથવા "Deliver Only"',
      en: '1-Click "Deliver & Collect Cash" or "Deliver Only" for To Pay',
    },
    statusBadge: { label: 'LR: delivered', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
    routePath: '/delivery/delivery-entry',
    howItWorks: {
      gu: [
        'QR Scan કે Receive Memo પછી બધા LRs Destination Branch ની Delivery Entry → Pending ટેબમાં આવી જાય છે.',
        'Paid / TBB LR પર Deliver દબાવતા સીધું "delivered" થાય છે.',
        'To Pay LR પર Deliver દબાવતા સ્માર્ટ વિકલ્પ આવે છે: "Deliver & Collect Cash" (1-ક્લિકમાં માલ + કેશ લેજર જમા) અથવા "Deliver Only (Cash Pending)".',
      ],
      en: [
        'All received LRs ("out_for_delivery") appear in the Destination Branch Pending Delivery tab.',
        'Paid / TBB LRs mark delivered directly.',
        'To Pay LRs offer 2 choices: "Deliver & Collect Cash" (marks delivered, paid & credits Branch Ledger in 1 click) or "Deliver Only".',
      ],
    },
    rules: {
      gu: [
        'Branch Isolation: સુરત → અસલાલી મોકલેલા LRs ફક્ત અસલાલીની Delivery Entry માં જ દેખાશે.',
      ],
      en: [
        'Branch Isolation: Branch users only see LRs whose destinationBranch matches their branch.',
      ],
    },
    wireframeType: 'delivery-entry',
  },
  {
    id: 'cash-collection',
    phase: 'delivery',
    stepNo: '09',
    roles: ['destination', 'admin'],
    icon: <Banknote className="w-4 h-4" />,
    title: { gu: 'Cash Collection (બાકી ઉઘરાણી)', en: 'Cash Collection (Pending To-Pay)' },
    subtitle: {
      gu: 'Deliver Only કરેલા To Pay LRs ની રોકડ જમા + Branch Ledger',
      en: 'Collect pending To-Pay cash & auto-credit Branch Ledger',
    },
    statusBadge: { label: 'isPaid: true • Ledger Credit', cls: 'bg-orange-50 text-orange-800 border-orange-200' },
    routePath: '/delivery/cash-collection',
    howItWorks: {
      gu: [
        'જો કોઈ To Pay LR "Deliver Only (Keep Cash Pending)" થી ડિલિવર થયો હોય, અથવા ગોડાઉન અને કેશિયર અલગ હોય, તો તે અહીં દેખાય છે.',
        'ફક્ત 3 શરતો વાળા LR જ આવે છે: delivered + to_pay + isPaid=false.',
        'Collect Cash દબાવતા જ isPaid = true થાય છે અને રકમ Destination Branch ના Cash Ledger માં આપોઆપ Credit થાય છે.',
      ],
      en: [
        'Lists To-Pay LRs that were delivered with "Deliver Only" (pending cash) or handled by a separate cashier.',
        'Filters strictly for: status = delivered, paymentCondition = to_pay, isPaid = false (for that branch).',
        'Clicking Collect Cash marks isPaid = true and credits the Destination Branch Cash Ledger.',
      ],
    },
    rules: {
      gu: [
        'Paid અને T.B.B. LR ક્યારેય Cash Collection માં આવતા નથી.',
      ],
      en: [
        'Paid and T.B.B. bookings never appear in Cash Collection.',
      ],
    },
    wireframeType: 'cash-collection',
  },
  {
    id: 'billing-reports',
    phase: 'accounts',
    stepNo: '10',
    roles: ['admin'],
    icon: <BarChart3 className="w-4 h-4" />,
    title: { gu: 'Branch Ledger, TBB Billing & Reports', en: 'Branch Ledger, TBB Billing & Reports' },
    subtitle: {
      gu: 'બ્રાન્ચ કેશ હિસાબ, TBB કંપની ઇન્વોઇસ, ખર્ચા અને GST રિપોર્ટ્સ',
      en: 'Branch Cash Ledger, TBB Invoices, Expenses & GST Reports',
    },
    statusBadge: { label: 'Accounts & Audit', cls: 'bg-indigo-50 text-indigo-800 border-indigo-200' },
    routePath: '/accounts/branch-ledger • /billing • /reports',
    howItWorks: {
      gu: [
        'Branch Ledger: દરેક બ્રાન્ચમાં આવેલી Paid / Cash Collection રકમ અને ખર્ચનો લાઇવ કેશ હિસાબ.',
        'Billing: T.B.B. (Account) પાર્ટીઓના બધા LRs ભેગા કરીને GST સાથેનું Invoice પ્રિન્ટ થાય છે.',
        'Reports: Daily Booking, Left Booking (બાકી લોડિંગ), Memo, Lorry Hire અને GST રિપોર્ટ્સ Excel/Print માં મળે છે.',
      ],
      en: [
        'Branch Ledger: Live cash book of Paid bookings, Cash Collections, and Branch Expenses.',
        'T.B.B. Billing: Consolidates credit-account LRs into GST-ready party invoices.',
        'Reports: Daily Booking, Left Booking, Memo, Lorry Hire, and GST/Tax reports.',
      ],
    },
    rules: {
      gu: [
        'બધા મોડ્યુલ એકબીજા સાથે રિયલ-ટાઇમમાં જોડાયેલા હોવાથી ડબલ એન્ટ્રી કરવાની જરૂર પડતી નથી.',
      ],
      en: [
        'All modules are real-time synced — zero duplicate manual accounting needed.',
      ],
    },
    wireframeType: 'billing-reports',
  },
];

function WireframePreview({ type }: { type: FlowStep['wireframeType'] }) {
  switch (type) {
    case 'master':
      return (
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2.5">
          <div className="flex items-center justify-between bg-white border border-slate-200 rounded-lg px-3 py-2">
            <span style={MICRO} className="font-bold text-slate-700">Print Stationery &amp; QR PIN</span>
            <div className="flex items-center gap-1.5">
              <span style={MICRO} className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 font-mono font-bold text-emerald-800">
                QR PIN: 1234
              </span>
              <span style={MICRO} className="px-2 py-0.5 rounded bg-teal-700 text-white font-bold">
                Save
              </span>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {['Branches (5)', 'Vehicles (12)', 'Clients (48)'].map((item) => (
              <div key={item} className="bg-white border border-slate-200 rounded-lg p-2 text-center">
                <div className="h-2 w-10 bg-teal-100 rounded mx-auto mb-1" />
                <span style={MICRO} className="font-bold text-slate-700">{item}</span>
              </div>
            ))}
          </div>
        </div>
      );

    case 'lr-booking':
      return (
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
          <div className="bg-white border border-slate-200 rounded-lg p-2.5 flex items-center justify-between">
            <div>
              <span style={MICRO} className="text-slate-400 uppercase font-bold block">3-in-1 Bilty Print</span>
              <span className="text-xs font-extrabold text-teal-700">LR-1014 • Surat → Aslali</span>
            </div>
            <div className="w-9 h-9 bg-slate-100 border border-slate-300 rounded flex items-center justify-center">
              <QrCode className="w-6 h-6 text-slate-700" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-1.5 text-center">
            <div className="bg-emerald-50 border border-emerald-200 rounded-md py-1 font-bold text-emerald-800" style={MICRO}>PAID</div>
            <div className="bg-amber-50 border border-amber-200 rounded-md py-1 font-bold text-amber-800" style={MICRO}>TO PAY</div>
            <div className="bg-blue-50 border border-blue-200 rounded-md py-1 font-bold text-blue-800" style={MICRO}>T.B.B.</div>
          </div>
        </div>
      );

    case 'challan':
      return (
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
          <div className="bg-white border border-slate-200 rounded-lg p-2.5 flex items-center justify-between gap-2">
            <div className="space-y-1">
              <span style={MICRO} className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-bold">
                CH: ASLA-809 (Pending)
              </span>
              <p style={SUB} className="font-bold text-slate-800">Surat → Aslali (Required)</p>
              <p style={MICRO} className="text-slate-500 flex items-center gap-1">
                <MapPin className="w-3 h-3 text-rose-500" /> Dispatch GPS Saved
              </p>
            </div>
            <div className="bg-white border border-teal-200 rounded-lg p-1.5 text-center shrink-0">
              <QrCode className="w-8 h-8 text-slate-800 mx-auto" />
              <span style={{ fontSize: '8px' }} className="font-bold text-teal-700 block mt-0.5">
                ZOOM QR
              </span>
            </div>
          </div>
        </div>
      );

    case 'lorry-hire':
      return (
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
          <div className="bg-white border border-slate-200 rounded-lg p-2.5 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900">Lorry Hire #LH-204</span>
              <span style={MICRO} className="px-2 py-0.5 rounded-full bg-teal-100 text-teal-800 font-bold">
                in_transit
              </span>
            </div>
            <div style={MICRO} className="text-slate-600 flex items-center justify-between">
              <span>Truck: GJ27TT2097</span>
              <span>CEWB: 3710046018</span>
            </div>
            <div style={MICRO} className="bg-teal-50 border border-teal-200 rounded px-2 py-1 text-teal-800 font-semibold flex items-center gap-1">
              <Clock className="w-3 h-3" /> QR Scan Unlocked + Transit Timer Started
            </div>
          </div>
        </div>
      );

    case 'qr-scan':
      return (
        <div className="bg-slate-100 border border-slate-200 rounded-xl p-3 flex justify-center">
          <div className="w-60 bg-white border border-slate-300 rounded-2xl overflow-hidden shadow-xs">
            <div className="bg-teal-700 text-white px-3 py-1.5 flex items-center justify-between" style={MICRO}>
              <span className="font-bold">GUJRAT LOGISTIC</span>
              <span className="bg-white/20 px-1.5 rounded font-bold">#ASLA-809</span>
            </div>
            <div className="p-2.5 space-y-2">
              <div className="bg-emerald-50 border border-emerald-200 rounded px-2 py-1 flex items-center gap-1 text-emerald-800 font-semibold" style={MICRO}>
                <MapPin className="w-3 h-3" /> GPS Verified • PIN: ••••
              </div>
              <div className="border border-slate-200 rounded-lg p-2 space-y-1">
                <div className="flex justify-between font-bold text-slate-800" style={MICRO}>
                  <span className="text-teal-700">LR-1014</span>
                  <span>25 Pkgs • 400 Kg</span>
                </div>
                <p style={{ fontSize: '9px' }} className="text-slate-500 truncate">
                  Test Consignor → Test Consignee (No Price)
                </p>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <div className="border border-slate-300 rounded py-1 text-center font-bold text-slate-600" style={MICRO}>
                  Cancel
                </div>
                <div className="bg-teal-700 text-white rounded py-1 text-center font-bold" style={MICRO}>
                  Confirm
                </div>
              </div>
            </div>
          </div>
        </div>
      );

    case 'receive-memo':
      return (
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="bg-teal-50 px-3 py-1.5 border-b border-slate-200 flex justify-between" style={MICRO}>
              <span className="font-bold text-slate-800">Incoming for: Aslali Only</span>
              <span className="text-teal-700 font-bold">1 Pending</span>
            </div>
            <div className="p-2.5 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-slate-800">ASLA-809</p>
                <p style={MICRO} className="text-slate-500">From: Surat • 1 LR</p>
              </div>
              <span style={MICRO} className="px-2.5 py-1 rounded bg-teal-700 text-white font-bold">
                Accept Memo
              </span>
            </div>
          </div>
        </div>
      );

    case 'dispatch-tracking':
      return (
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
          <div className="grid grid-cols-3 gap-1.5 text-center">
            <div className="bg-emerald-50 border border-emerald-200 rounded py-1 font-bold text-emerald-800" style={MICRO}>QR: 5</div>
            <div className="bg-blue-50 border border-blue-200 rounded py-1 font-bold text-blue-800" style={MICRO}>Manual: 2</div>
            <div className="bg-amber-50 border border-amber-200 rounded py-1 font-bold text-amber-800" style={MICRO}>Pending: 1</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-2.5 flex items-center justify-between">
            <div>
              <span style={MICRO} className="px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                QR Scanned
              </span>
              <p style={MICRO} className="text-emerald-700 font-bold mt-1">Transit: 4h 20m</p>
            </div>
            <div className="flex gap-1">
              <span style={MICRO} className="px-2 py-1 rounded border border-rose-200 bg-rose-50 text-rose-700 font-bold">
                Map View
              </span>
              <span style={MICRO} className="px-2 py-1 rounded border border-emerald-200 bg-emerald-50 text-emerald-700 font-bold">
                WhatsApp
              </span>
            </div>
          </div>
        </div>
      );

    case 'delivery-entry':
      return (
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
          <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-slate-900">To-Pay: LR-1014</span>
              <span style={MICRO} className="font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                ₹2,500
              </span>
            </div>
            <div className="bg-emerald-600 text-white rounded-lg py-1.5 text-center font-bold" style={MICRO}>
              Deliver &amp; Collect Cash (₹2,500)
            </div>
            <div className="border border-slate-300 text-slate-700 rounded-lg py-1 text-center font-semibold" style={MICRO}>
              Deliver Only (Keep Cash Pending)
            </div>
          </div>
        </div>
      );

    case 'cash-collection':
      return (
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
          <div className="bg-white border border-slate-200 rounded-lg p-2.5 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-slate-800">LR-1014 (Delivered)</span>
              <p style={MICRO} className="text-slate-500">To-Pay Pending: ₹2,500</p>
            </div>
            <span style={MICRO} className="px-2.5 py-1 rounded bg-orange-600 text-white font-bold">
              Collect Cash
            </span>
          </div>
        </div>
      );

    case 'billing-reports':
      return (
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 grid grid-cols-2 gap-2">
          <div className="bg-white border border-slate-200 rounded-lg p-2">
            <span style={MICRO} className="text-slate-400 font-bold uppercase block">Branch Ledger</span>
            <span className="text-xs font-extrabold text-emerald-700">Credit: ₹18,400</span>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-2">
            <span style={MICRO} className="text-slate-400 font-bold uppercase block">T.B.B. Invoice</span>
            <span className="text-xs font-extrabold text-indigo-700">GST Ready PDF</span>
          </div>
        </div>
      );
  }
}

export default function ProjectFlowGuidePage() {
  const [lang, setLang] = useState<Lang>('gu');
  const [role, setRole] = useState<RoleFilter>('all');
  const [selectedId, setSelectedId] = useState<string>('lr-booking');
  const [copied, setCopied] = useState(false);

  const selectedStep = FLOW_STEPS.find((s) => s.id === selectedId) || FLOW_STEPS[0];

  const handleCopyLink = async () => {
    if (typeof window === 'undefined') return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const phaseMeta: Record<FlowStep['phase'], { gu: string; en: string; badge: string }> = {
    master: { gu: '1. Master Setup', en: '1. Master Setup', badge: 'bg-slate-100 text-slate-700 border-slate-200' },
    booking: { gu: '2. Booking & Dispatch (0 → 0)', en: '2. Booking & Dispatch (0 → 0)', badge: 'bg-amber-50 text-amber-800 border-amber-200' },
    delivery: { gu: '3. Delivery & QR Tracking (0 → 0)', en: '3. Delivery & QR Tracking (0 → 0)', badge: 'bg-teal-50 text-teal-800 border-teal-200' },
    accounts: { gu: '4. Accounts & Reports', en: '4. Accounts & Reports', badge: 'bg-indigo-50 text-indigo-800 border-indigo-200' },
  };

  const phases: FlowStep['phase'][] = ['master', 'booking', 'delivery', 'accounts'];

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 pb-12">
      {/* Sticky Top SaaS Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-teal-700 text-white flex items-center justify-center shrink-0">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-extrabold text-slate-900 tracking-tight">
                {lang === 'gu'
                  ? 'Transport Management System — સંપૂર્ણ ફ્લો ગાઇડ'
                  : 'Transport Management System — Complete Interactive Flow'}
              </h1>
              <p style={MICRO} className="text-slate-500 font-medium">
                {lang === 'gu'
                  ? 'કોઈ પણ સ્ટેપ પર ક્લિક કરો અને Wireframe Preview સાથે પૂરી કાર્યપદ્ધતિ સમજો'
                  : 'Click any module step to view its 0-to-0 workflow, rules & wireframe preview'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Role Filter Pills */}
            <div className="inline-flex items-center bg-slate-100 border border-slate-200 rounded-lg p-0.5">
              {(
                [
                  { id: 'all', gu: 'બધા', en: 'All' },
                  { id: 'origin', gu: 'Origin', en: 'Origin' },
                  { id: 'driver', gu: 'Driver QR', en: 'Driver QR' },
                  { id: 'destination', gu: 'Destination', en: 'Destination' },
                  { id: 'admin', gu: 'Admin', en: 'Admin' },
                ] as const
              ).map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setRole(r.id)}
                  style={MICRO}
                  className={`px-2.5 py-1 rounded-md font-bold transition-colors cursor-pointer ${
                    role === r.id ? 'bg-teal-700 text-white' : 'text-slate-600 hover:bg-white'
                  }`}
                >
                  {lang === 'gu' ? r.gu : r.en}
                </button>
              ))}
            </div>

            {/* Language Switch */}
            <button
              type="button"
              onClick={() => setLang((l) => (l === 'gu' ? 'en' : 'gu'))}
              style={MICRO}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 font-bold text-slate-700 cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 text-teal-700" />
              {lang === 'gu' ? 'English' : 'ગુજરાતી'}
            </button>

            {/* Copy Public Link */}
            <button
              type="button"
              onClick={handleCopyLink}
              style={MICRO}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? (lang === 'gu' ? 'Copied!' : 'Copied!') : (lang === 'gu' ? 'Copy Link' : 'Copy Link')}
            </button>
          </div>
        </div>
      </header>

      {/* Main 2-Column Interactive Layout */}
      <main className="max-w-7xl mx-auto px-4 pt-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Interactive Module-Wise Flowchart */}
        <div className="lg:col-span-7 space-y-5">
          {/* Status Lifecycle Banner */}
          <div className="bg-white border border-slate-200 rounded-2xl p-3.5 shadow-2xs">
            <p style={MICRO} className="uppercase tracking-wider font-bold text-slate-400 mb-2">
              {lang === 'gu' ? 'આખા સિસ્ટમનો Live Status Flow (0 → 0)' : 'End-to-End Status Lifecycle (0 → 0)'}
            </p>
            <div className="flex flex-wrap items-center gap-1.5" style={MICRO}>
              <span className="px-2 py-1 rounded-md bg-amber-50 border border-amber-200 text-amber-800 font-bold">
                1. LR &amp; Challan: pending
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
              <span className="px-2 py-1 rounded-md bg-teal-50 border border-teal-200 text-teal-800 font-bold">
                2. Lorry Hire: in_transit
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
              <span className="px-2 py-1 rounded-md bg-blue-50 border border-blue-200 text-blue-800 font-bold">
                3. QR / Memo: out_for_delivery
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
              <span className="px-2 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold">
                4. Delivery: delivered + Cash/Ledger
              </span>
            </div>
          </div>

          {/* Phase Sections */}
          {phases.map((phaseKey) => {
            const items = FLOW_STEPS.filter((s) => s.phase === phaseKey);
            const meta = phaseMeta[phaseKey];
            return (
              <section key={phaseKey} className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <span style={MICRO} className={`px-2.5 py-1 rounded-full border font-bold uppercase tracking-wide ${meta.badge}`}>
                    {lang === 'gu' ? meta.gu : meta.en}
                  </span>
                  <div className="h-px flex-1 bg-slate-200" />
                </div>

                <div className="space-y-2">
                  {items.map((step, idx) => {
                    const isSelected = step.id === selectedId;
                    const matchesRole = role === 'all' || step.roles.includes(role);
                    return (
                      <React.Fragment key={step.id}>
                        <button
                          type="button"
                          onClick={() => setSelectedId(step.id)}
                          className={`w-full text-left rounded-2xl border p-3.5 transition-all cursor-pointer flex items-start justify-between gap-3 ${
                            isSelected
                              ? 'bg-white border-teal-600 ring-2 ring-teal-600/15 shadow-sm'
                              : matchesRole
                              ? 'bg-white border-slate-200 hover:border-teal-300 shadow-2xs'
                              : 'bg-white/60 border-slate-200/70 opacity-45 hover:opacity-80'
                          }`}
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <div
                              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                                isSelected
                                  ? 'bg-teal-700 text-white border-teal-700'
                                  : 'bg-slate-50 text-slate-700 border-slate-200'
                              }`}
                            >
                              {step.icon}
                            </div>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span style={MICRO} className="font-mono font-bold text-slate-400">
                                  STEP {step.stepNo}
                                </span>
                                <h3 className="text-xs sm:text-sm font-extrabold text-slate-900">
                                  {lang === 'gu' ? step.title.gu : step.title.en}
                                </h3>
                              </div>
                              <p style={SUB} className="text-slate-600 mt-0.5">
                                {lang === 'gu' ? step.subtitle.gu : step.subtitle.en}
                              </p>
                            </div>
                          </div>

                          {step.statusBadge && (
                            <span
                              style={MICRO}
                              className={`px-2 py-0.5 rounded-md border font-bold shrink-0 hidden sm:inline-block ${step.statusBadge.cls}`}
                            >
                              {step.statusBadge.label}
                            </span>
                          )}
                        </button>

                        {idx < items.length - 1 && (
                          <div className="flex justify-center">
                            <div className="w-0.5 h-3 bg-slate-300" />
                          </div>
                        )}
                      </React.Fragment>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>

        {/* Right: Sticky Inspector + Wireframe Preview */}
        <aside className="lg:col-span-5 lg:sticky lg:top-20 bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span style={MICRO} className="px-2 py-0.5 rounded bg-teal-500/20 border border-teal-400/30 text-teal-200 font-bold">
                STEP {selectedStep.stepNo}
              </span>
              <h2 className="text-xs sm:text-sm font-bold truncate">
                {lang === 'gu' ? selectedStep.title.gu : selectedStep.title.en}
              </h2>
            </div>
            <span style={MICRO} className="text-slate-400 font-mono truncate hidden sm:inline">
              {selectedStep.routePath.split('•')[0]}
            </span>
          </div>

          <div className="p-4 space-y-4">
            {/* Wireframe Preview */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span style={MICRO} className="uppercase tracking-wider font-bold text-slate-400 flex items-center gap-1">
                  {selectedStep.wireframeType === 'qr-scan' ? (
                    <Smartphone className="w-3.5 h-3.5 text-teal-700" />
                  ) : (
                    <Monitor className="w-3.5 h-3.5 text-teal-700" />
                  )}
                  {lang === 'gu' ? 'Screen Wireframe Preview' : 'Screen Wireframe Preview'}
                </span>
                {selectedStep.statusBadge && (
                  <span style={MICRO} className={`px-2 py-0.5 rounded border font-bold ${selectedStep.statusBadge.cls}`}>
                    {selectedStep.statusBadge.label}
                  </span>
                )}
              </div>
              <WireframePreview type={selectedStep.wireframeType} />
            </div>

            {/* How It Works */}
            <div className="space-y-1.5">
              <h3 style={MICRO} className="uppercase tracking-wider font-bold text-slate-400 flex items-center gap-1">
                <Info className="w-3.5 h-3.5 text-teal-700" />
                {lang === 'gu' ? 'આ મોડ્યુલ કેવી રીતે કામ કરે છે?' : 'How This Module Works'}
              </h3>
              <ul className="space-y-1.5">
                {(lang === 'gu' ? selectedStep.howItWorks.gu : selectedStep.howItWorks.en).map((pt, i) => (
                  <li key={i} style={SUB} className="flex items-start gap-2 text-slate-700">
                    <span className="w-4 h-4 rounded-full bg-teal-50 border border-teal-200 text-teal-700 font-bold flex items-center justify-center shrink-0 mt-0.5" style={{ fontSize: '9px' }}>
                      {i + 1}
                    </span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Important Rules */}
            <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3 space-y-1.5">
              <h3 style={MICRO} className="uppercase tracking-wider font-bold text-amber-900 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-amber-700" />
                {lang === 'gu' ? 'ખાસ નિયમો અને સુરક્ષા' : 'Key Rules & Validations'}
              </h3>
              <ul className="space-y-1">
                {(lang === 'gu' ? selectedStep.rules.gu : selectedStep.rules.en).map((r, i) => (
                  <li key={i} style={SUB} className="text-amber-950 flex items-start gap-1.5">
                    <Lock className="w-3 h-3 text-amber-700 shrink-0 mt-1" />
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}

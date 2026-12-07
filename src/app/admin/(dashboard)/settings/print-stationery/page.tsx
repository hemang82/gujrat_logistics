'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Printer,
  Upload,
  Eye,
  EyeOff,
  Save,
  RotateCcw,
  Loader2,
  Sliders,
  CheckCircle2,
  Move,
  Lock,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { useUserStore } from '@/store/useUserStore';
import { QRCodeSVG } from 'qrcode.react';
import {
  CompanyPrintSettings,
  DEFAULT_PRINT_FIELDS,
  DEFAULT_PRINT_SETTINGS,
  PrintFieldConfig,
  normalizePrintSettings,
} from '@/lib/printTemplate';

const SAMPLE_VALUES: Record<string, string> = {
  lrNumber: '1012',
  bookingDate: '03/12/2026',
  bookingTime: '06:13:15',
  fromBranch: 'ASLALI (ASLA)',
  toBranch: 'VAPI (VAPI)',
  consignorName: 'SHREE RAM TEXTILES PVT LTD',
  consigneeName: 'RAJENDRA TRADERS & CO.',
  consignorGst: '24AAXFG0652R1Z0',
  consigneeGst: '24BBBPT1234K1Z5',
  totalPkgs: '15',
  description: 'COTTON FABRICS BOXES',
  invoiceNo: 'INV-4092',
  totalWeight: '250 Kg',
  gstPayableBy: 'Consignee',
  deliveryType: 'GD',
  deliveryAt: 'VAPI (VAPI)',
  freightAmount: '₹2,850.00',
  otherCharges: '₹60.00',
  totalAmount: '₹2,910.00',
  paymentCondition: 'TO PAY',
  ewayBillNo: 'EWB: 441098273615',
};

export default function PrintStationerySettingsPage() {
  const { user } = useUserStore();
  const canEdit = user?.role === 'logistic' || user?.role === 'superadmin';

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [settings, setSettings] = useState<CompanyPrintSettings>(DEFAULT_PRINT_SETTINGS);
  const [showBgOnScreen, setShowBgOnScreen] = useState(true);
  const [receivingPin, setReceivingPin] = useState('1234');
  const [selectedKey, setSelectedKey] = useState<string>('lrNumber');
  const [draggingKey, setDraggingKey] = useState<string | null>(null);

  const canvasRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/admin/print-settings', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          setSettings(normalizePrintSettings(data.printSettings));
          if (data.receivingPin) setReceivingPin(String(data.receivingPin));
        }
      } catch (err) {
        console.error('Failed to load print settings:', err);
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  // Compress uploaded stationery scan so MongoDB document stays lightweight
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 1100;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const compressed = canvas.toDataURL('image/jpeg', 0.72);
          setSettings((prev) => ({ ...prev, stationeryImage: compressed }));
          toast.success('Pre-printed paper image loaded! Drag fields onto the boxes.');
        }
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  };

  const updateField = (key: string, patch: Partial<PrintFieldConfig>) => {
    setSettings((prev) => ({
      ...prev,
      fields: prev.fields.map((f) => (f.key === key ? { ...f, ...patch } : f)),
    }));
  };

  // Pointer drag handling inside A4 canvas
  useEffect(() => {
    if (!draggingKey) return;

    const handlePointerMove = (e: PointerEvent) => {
      if (!canvasRef.current) return;
      const rect = canvasRef.current.getBoundingClientRect();
      const xPct = Math.min(96, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100));
      const yPct = Math.min(32.5, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100));
      updateField(draggingKey, {
        x: Math.round(xPct * 10) / 10,
        y: Math.round(yPct * 10) / 10,
      });
    };

    const handlePointerUp = () => setDraggingKey(null);

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [draggingKey]);

  const handleSave = async () => {
    if (!canEdit) return;
    if (!/^\d{4}$/.test(receivingPin.trim())) {
      toast.error('QR Receiving PIN must be exactly 4 digits.');
      return;
    }
    setIsSaving(true);
    try {
      const res = await fetch('/api/admin/print-settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ printSettings: settings, receivingPin: receivingPin.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save');
      setSettings(normalizePrintSettings(data.printSettings));
      if (data.receivingPin) setReceivingPin(String(data.receivingPin));
      toast.success('Settings & QR Receiving PIN saved for all branches.');
    } catch (err: any) {
      toast.error(err.message || 'Could not save settings');
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetDefaults = () => {
    setSettings((prev) => ({
      ...prev,
      slip2OffsetY: 33.33,
      slip3OffsetY: 66.66,
      fields: DEFAULT_PRINT_FIELDS.map((f) => ({ ...f })),
    }));
    toast.success('Reset field positions to default 3-in-1 A4 coordinates.');
  };

  const selectedField = settings.fields.find((f) => f.key === selectedKey) || settings.fields[0];

  if (isLoading) {
    return (
      <div className="w-full pb-8 space-y-4">
        <div className="bg-white border border-slate-300/90 rounded-xl px-5 py-3 flex items-center gap-2 text-xs text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin text-brand-primary" />
          Loading print stationery settings...
        </div>
      </div>
    );
  }

  return (
    <div className="w-full pb-12 space-y-4 print:p-0 print:m-0">
      <style
        dangerouslySetInnerHTML={{
          __html: `
        @media print {
          @page { size: A4 portrait; margin: 0 !important; }
          html, body { margin: 0 !important; padding: 0 !important; width: 210mm !important; height: 297mm !important; background: white !important; }
        }
      `,
        }}
      />

      {/* SaaS Header Toolbar */}
      <div className="print:hidden bg-white border border-slate-300/90 rounded-xl px-4 py-2.5 flex flex-col xl:flex-row justify-between items-start xl:items-center gap-3">
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-brand-primary/10 border border-brand-primary/20 flex items-center justify-center shrink-0">
            <Sliders className="w-4 h-4 text-brand-primary" />
          </div>
          <div>
            <h1 className="text-base font-bold text-slate-900 tracking-tight leading-tight whitespace-nowrap">
              Custom Pre-Printed LR Stationery
            </h1>
            <p className="text-[11px] text-slate-500 whitespace-nowrap">
              Align pre-printed paper once for all branches
            </p>
          </div>
        </div>

        <div className="flex flex-wrap xl:flex-nowrap items-center gap-1.5 w-full xl:w-auto justify-start xl:justify-end">
          {canEdit && (
            <>
              <div
                className="flex items-center gap-1.5 px-2.5 h-8 rounded-lg border border-slate-300/90 bg-slate-50/70 whitespace-nowrap"
                title="4-digit PIN used across all branches for Challan QR Receive"
              >
                <span className="text-xs font-semibold text-slate-700">QR PIN:</span>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  value={receivingPin}
                  onChange={(e) => setReceivingPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  className="w-12 text-center text-xs font-bold tracking-widest bg-white border border-slate-300 rounded px-1 py-0.5 outline-none focus:border-brand-primary"
                />
              </div>
              <label className="flex items-center gap-1.5 px-2.5 h-8 rounded-lg border border-slate-300/90 bg-slate-50/70 cursor-pointer select-none whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={settings.enableCustomPrint}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      enableCustomPrint: e.target.checked,
                      defaultMode: e.target.checked ? prev.defaultMode : 'digital',
                    }))
                  }
                  className="accent-brand-primary w-3.5 h-3.5 rounded"
                />
                <span className="text-xs font-semibold text-slate-800">Enable Custom Print</span>
              </label>
            </>
          )}

          {settings.enableCustomPrint && canEdit && (
            <select
              value={settings.defaultMode}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  defaultMode: e.target.value === 'preprinted' ? 'preprinted' : 'digital',
                }))
              }
              className="h-8 px-2 rounded-lg border border-slate-300/90 bg-white text-xs font-semibold text-slate-700 focus:outline-none focus:ring-1 focus:ring-brand-primary/40 whitespace-nowrap"
              title="Default mode when opening LR Print"
            >
              <option value="digital">Default: Digital</option>
              <option value="preprinted">Default: Pre-Printed</option>
            </select>
          )}

          {canEdit && (
            <label className="cursor-pointer shrink-0">
              <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
              <div className="h-8 px-2.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300/90 rounded-lg font-semibold text-xs flex items-center gap-1.5 transition-colors whitespace-nowrap">
                <Upload className="w-3.5 h-3.5 text-brand-primary" />
                Upload Scan
              </div>
            </label>
          )}

          <Button
            type="button"
            variant="outline"
            onClick={() => setShowBgOnScreen(!showBgOnScreen)}
            className="h-8 px-2.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border-slate-300/90 shadow-none whitespace-nowrap"
          >
            {showBgOnScreen ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            {showBgOnScreen ? 'Hide Scan' : 'Show Scan'}
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={() => window.print()}
            className="h-8 px-2.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border-slate-300/90 shadow-none whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            Test Print
          </Button>

          {canEdit && (
            <Button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="h-8 px-3.5 bg-brand-primary hover:bg-brand-primary-dark text-white rounded-lg font-semibold text-xs shadow-none flex items-center gap-1.5 whitespace-nowrap"
            >
              {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              Save Settings
            </Button>
          )}
        </div>
      </div>

      {!canEdit && (
        <div className="print:hidden bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex items-center gap-2.5 text-xs text-amber-900">
          <Lock className="w-4 h-4 shrink-0 text-amber-600" />
          <span>
            Print template settings are managed by your Logistic Head Office. Contact your Logistic Admin to enable or adjust pre-printed stationery alignment.
          </span>
        </div>
      )}

      {canEdit && !settings.enableCustomPrint && (
        <div className="print:hidden bg-slate-50 border border-slate-300/90 rounded-xl px-4 py-3 flex items-center justify-between gap-3 text-xs text-slate-600">
          <span>
            Custom Pre-Printed Print is currently <b className="text-slate-800">OFF</b>. All branches will use the standard Digital 3-in-1 Print. Turn ON <b>Enable Custom Print</b> above to calibrate and activate pre-printed paper printing.
          </span>
        </div>
      )}

      {/* Main Editor Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start print:block">
        {/* Left: Interactive A4 Canvas */}
        <div className="xl:col-span-8 flex justify-center overflow-x-auto bg-slate-100/80 border border-slate-300/90 rounded-xl p-4 print:p-0 print:border-none print:bg-white">
          <div
            ref={canvasRef}
            className="bg-white shadow-sm border border-slate-300 relative select-none print:shadow-none print:border-none print:m-0 shrink-0"
            style={{ width: '210mm', height: '297mm', boxSizing: 'border-box' }}
          >
            {/* Background Pre-Printed Scan (Screen Only) */}
            {settings.stationeryImage && showBgOnScreen ? (
              <img
                src={settings.stationeryImage}
                alt="Pre-printed Stationery"
                className="absolute inset-0 w-full h-full object-fill opacity-75 pointer-events-none print:hidden"
              />
            ) : (
              <div className="absolute inset-0 flex flex-col justify-between pointer-events-none print:hidden">
                {[0, 1, 2].map((part) => (
                  <div
                    key={part}
                    className="flex-1 border-b border-dashed border-slate-300 last:border-b-0 flex items-center justify-center"
                  >
                    <span className="text-[11px] font-semibold uppercase tracking-widest text-slate-300">
                      Slip {part + 1} — Upload your pre-printed paper scan to align fields
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Part 1 (Draggable Master Fields) */}
            {settings.fields
              .filter((f) => f.visible !== false)
              .map((field) => {
                const isSelected = field.key === selectedKey;
                return (
                  <div
                    key={`p1-${field.key}`}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      setSelectedKey(field.key);
                      if (canEdit) setDraggingKey(field.key);
                    }}
                    style={{
                      left: `${field.x}%`,
                      top: `${field.y}%`,
                      fontSize: field.key === 'qrCode' ? undefined : `${field.fontSize || 10}px`,
                    }}
                    className={`absolute whitespace-nowrap leading-none px-1 py-0.5 rounded transition-colors print:p-0 print:bg-transparent print:border-none ${
                      canEdit ? 'cursor-move' : 'cursor-default'
                    } ${field.bold !== false ? 'font-bold' : 'font-medium'} text-black ${
                      isSelected
                        ? 'bg-emerald-100/90 border border-brand-primary ring-1 ring-brand-primary/40 z-20'
                        : 'bg-sky-50/75 border border-sky-300/60 hover:bg-sky-100/90 z-10'
                    }`}
                    title={`${field.label} (${field.x}%, ${field.y}%)`}
                  >
                    {field.key === 'qrCode' ? (
                      <div className="bg-white p-0.5 rounded print:p-0">
                        <QRCodeSVG value="https://trustlogistic.in/track?lr=1012" size={field.fontSize || 44} />
                      </div>
                    ) : (
                      SAMPLE_VALUES[field.key] || field.label
                    )}
                  </div>
                );
              })}

            {/* Part 2 & Part 3 Mirrored Previews */}
            {[settings.slip2OffsetY, settings.slip3OffsetY].map((offsetY, slipIdx) =>
              settings.fields
                .filter((f) => f.visible !== false)
                .map((field) => (
                  <div
                    key={`p${slipIdx + 2}-${field.key}`}
                    style={{
                      left: `${field.x}%`,
                      top: `${Math.min(98.5, field.y + offsetY)}%`,
                      fontSize: field.key === 'qrCode' ? undefined : `${field.fontSize || 10}px`,
                    }}
                    className={`absolute whitespace-nowrap leading-none px-1 py-0.5 rounded pointer-events-none print:p-0 print:bg-transparent print:border-none ${
                      field.bold !== false ? 'font-bold' : 'font-medium'
                    } text-black bg-slate-100/65 border border-slate-300/60 print:text-black`}
                  >
                    {field.key === 'qrCode' ? (
                      <div className="bg-white p-0.5 rounded print:p-0">
                        <QRCodeSVG value="https://trustlogistic.in/track?lr=1012" size={field.fontSize || 44} />
                      </div>
                    ) : (
                      SAMPLE_VALUES[field.key] || field.label
                    )}
                  </div>
                ))
            )}
          </div>
        </div>

        {/* Right: Field Calibration Inspector */}
        <div className="xl:col-span-4 space-y-4 print:hidden">
          {/* Selected Field Controls */}
          {selectedField && (
            <div className="bg-white border border-slate-300/90 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-200/80 pb-2.5">
                <div>
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                    <Move className="w-3.5 h-3.5 text-brand-primary" />
                    Selected: {selectedField.label}
                  </h2>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Drag on paper or fine-tune exact % coordinates
                  </p>
                </div>
                <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={!canEdit}
                    checked={selectedField.visible !== false}
                    onChange={(e) => updateField(selectedField.key, { visible: e.target.checked })}
                    className="accent-brand-primary"
                  />
                  Show
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-600">Left X (%)</label>
                  <Input
                    type="number"
                    step="0.2"
                    min="0"
                    max="96"
                    disabled={!canEdit}
                    value={selectedField.x}
                    onChange={(e) => updateField(selectedField.key, { x: parseFloat(e.target.value) || 0 })}
                    className="h-8 text-xs mt-1 border-slate-300/90 shadow-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-600">Top Y (%)</label>
                  <Input
                    type="number"
                    step="0.2"
                    min="0"
                    max="32.5"
                    disabled={!canEdit}
                    value={selectedField.y}
                    onChange={(e) => updateField(selectedField.key, { y: parseFloat(e.target.value) || 0 })}
                    className="h-8 text-xs mt-1 border-slate-300/90 shadow-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-600">
                    {selectedField.key === 'qrCode' ? 'QR Size (px)' : 'Font Size (px)'}
                  </label>
                  <Input
                    type="number"
                    step={selectedField.key === 'qrCode' ? '2' : '0.5'}
                    min={selectedField.key === 'qrCode' ? '24' : '7'}
                    max={selectedField.key === 'qrCode' ? '96' : '18'}
                    disabled={!canEdit}
                    value={selectedField.fontSize || (selectedField.key === 'qrCode' ? 44 : 10)}
                    onChange={(e) => updateField(selectedField.key, { fontSize: parseFloat(e.target.value) || 10 })}
                    className="h-8 text-xs mt-1 border-slate-300/90 shadow-none"
                  />
                </div>
                <div className="flex items-end pb-1">
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={!canEdit}
                      checked={selectedField.bold !== false}
                      onChange={(e) => updateField(selectedField.key, { bold: e.target.checked })}
                      className="accent-brand-primary w-4 h-4"
                    />
                    Bold Text
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* Slip 2 & Slip 3 Offset Controls */}
          <div className="bg-white border border-slate-300/90 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                Slip 2 &amp; Slip 3 Vertical Spacing
              </h2>
              {canEdit && (
                <button
                  type="button"
                  onClick={handleResetDefaults}
                  className="text-[11px] font-semibold text-slate-500 hover:text-brand-primary inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" /> Reset
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-slate-600">Slip 2 Offset Y (%)</label>
                <Input
                  type="number"
                  step="0.2"
                  disabled={!canEdit}
                  value={settings.slip2OffsetY}
                  onChange={(e) =>
                    setSettings((prev) => ({ ...prev, slip2OffsetY: parseFloat(e.target.value) || 0 }))
                  }
                  className="h-8 text-xs mt-1 border-slate-300/90 shadow-none"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-600">Slip 3 Offset Y (%)</label>
                <Input
                  type="number"
                  step="0.2"
                  disabled={!canEdit}
                  value={settings.slip3OffsetY}
                  onChange={(e) =>
                    setSettings((prev) => ({ ...prev, slip3OffsetY: parseFloat(e.target.value) || 0 }))
                  }
                  className="h-8 text-xs mt-1 border-slate-300/90 shadow-none"
                />
              </div>
            </div>
          </div>

          {/* Field List Quick Selector */}
          <div className="bg-white border border-slate-300/90 rounded-xl p-4 space-y-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800">
              All Bilty Fields ({settings.fields.filter((f) => f.visible !== false).length} Active)
            </h2>
            <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 border border-slate-200/80 rounded-lg">
              {settings.fields.map((f) => (
                <div
                  key={f.key}
                  onClick={() => setSelectedKey(f.key)}
                  className={`px-3 py-2 flex items-center justify-between text-xs cursor-pointer transition-colors ${
                    f.key === selectedKey ? 'bg-brand-primary/[0.08] font-semibold text-brand-primary' : 'hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <span>{f.label}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-slate-400 tabular-nums">
                      {f.x}%, {f.y}%
                    </span>
                    <input
                      type="checkbox"
                      disabled={!canEdit}
                      checked={f.visible !== false}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => updateField(f.key, { visible: e.target.checked })}
                      className="accent-brand-primary"
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="pt-1 flex items-center gap-1.5 text-[11px] text-slate-500">
              <CheckCircle2 className="w-3.5 h-3.5 text-brand-primary shrink-0" />
              <span>Once saved, all branches automatically print with these exact coordinates.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

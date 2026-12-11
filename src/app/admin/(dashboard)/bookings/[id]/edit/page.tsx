'use client';

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { ThemeSelect } from '@/components/ui/theme-select';
import { DatePicker } from '@/components/ui/date-picker';
import { Plus, Trash2, ArrowLeft, Printer, ShieldCheck, ChevronDown, MapPin, AlertTriangle } from 'lucide-react';
import { useUserStore } from '@/store/useUserStore';
import { SearchSelect } from '@/components/ui/search-select';
import { BranchAutocomplete } from '@/components/ui/branch-autocomplete';
import { PortalDropdown } from '@/components/ui/portal-dropdown';
import { MultiEwbField } from '@/components/ui/multi-ewb-field';
import { getWhatsAppShareLink } from '@/lib/whatsappShare';
import { advanceToNextField, formatBranchOptions } from '@/lib/form-nav';
import { useBookingDropdownPreload } from '@/hooks/useBookingDropdownPreload';
import { applyResolvedRateToRow, RateSource } from '@/lib/rateMasterUtils';


export default function EditBookingPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  const [isLoading, setIsLoading] = useState(false);
  const [submitAction, setSubmitAction] = useState<'save' | 'print'>('save');
  const [isFetching, setIsFetching] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isFetchingEway, setIsFetchingEway] = useState(false);
  const [loadedOnChallan, setLoadedOnChallan] = useState<string | null>(null);
  
  const user = useUserStore((state) => state.user);
  const canEdit = user?.role === 'logistic' || user?.role === 'superadmin' || user?.permissions?.bookings?.canEdit !== false;

  // Autocomplete suggestion states (preloaded on page load for 0ms filtering)
  const { mergeRemoteParties, getPartyMatches, getMasterMatches, resolveItemRate } = useBookingDropdownPreload();
  const [consignorSuggestions, setConsignorSuggestions] = useState<any[]>([]);
  const [consigneeSuggestions, setConsigneeSuggestions] = useState<any[]>([]);
  const [showConsignorDropdown, setShowConsignorDropdown] = useState(false);
  const [showConsigneeDropdown, setShowConsigneeDropdown] = useState(false);
  const [consignorHighlightIndex, setConsignorHighlightIndex] = useState(-1);
  const [consigneeHighlightIndex, setConsigneeHighlightIndex] = useState(-1);

  // Packaging & Description autocomplete states
  const [packagingSuggestions, setPackagingSuggestions] = useState<string[]>([]);
  const [descriptionSuggestions, setDescriptionSuggestions] = useState<string[]>([]);
  const [activePackagingIndex, setActivePackagingIndex] = useState<number | null>(null);
  const [activeDescriptionIndex, setActiveDescriptionIndex] = useState<number | null>(null);
  const [packagingHighlightIndex, setPackagingHighlightIndex] = useState(-1);
  const [descriptionHighlightIndex, setDescriptionHighlightIndex] = useState(-1);
  const consignorAnchorRef = useRef<HTMLDivElement>(null);
  const consigneeAnchorRef = useRef<HTMLDivElement>(null);
  const pkgsInputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const packagingDropdownRefs = useRef<(HTMLDivElement | null)[]>([]);
  const descriptionDropdownRefs = useRef<(HTMLDivElement | null)[]>([]);
  const packagingInputAnchorRefs = useRef<(HTMLDivElement | null)[]>([]);
  const descriptionInputAnchorRefs = useRef<(HTMLDivElement | null)[]>([]);

  const handleFetchEwayBill = async (overrideNumber?: string | boolean, forceRefresh: boolean = false) => {
    const isBool = typeof overrideNumber === 'boolean';
    const targetEwb = (!isBool && typeof overrideNumber === 'string' ? overrideNumber : formData.ewayBillNo || '').trim();
    const shouldRefresh = isBool ? overrideNumber : forceRefresh;

    setErrors(prev => {
      const copy = { ...prev };
      delete copy.ewayBillNo;
      return copy;
    });

    if (!targetEwb || !/^\d{12}$/.test(targetEwb)) {
      setErrors(prev => ({
        ...prev,
        ewayBillNo: "Please enter a valid 12-digit E-Way Bill Number"
      }));
      return;
    }

    setIsFetchingEway(true);
    try {
      const url = `/api/admin/bookings/fetch-ewaybill?number=${targetEwb}${shouldRefresh ? '&refresh=true' : ''}`;
      const res = await fetch(url);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      // Auto-fill values in form
      setFormData(prev => ({
        ...prev,
        consignorName: data.consignor.name,
        consignorGst: data.consignor.gst,
        consignorPhone: data.consignor.phone,
        consigneeName: data.consignee.name,
        consigneeGst: data.consignee.gst,
        consigneePhone: data.consignee.phone,
        destinationBranch: data.destinationBranch,
        invoiceNo: data.invoiceNumber,
        value: data.totalValue.toString(),
        freightAmount: data.items.reduce((sum: number, item: any) => sum + (Number(item.amount) || 0), 0).toString()
      }));

      // Map loaded items
      if (data.items && data.items.length > 0) {
        setItems(data.items.map((item: any) => ({
          packages: item.packages.toString(),
          packaging: item.packaging,
          description: item.description,
          weight: item.weight.toString(),
          nw: item.nw,
          rate: item.rate.toString(),
          amount: item.amount.toString()
        })));
      }

      toast.success("E-Way Bill details fetched and auto-filled!");
    } catch (err: any) {
      setErrors(prev => ({
        ...prev,
        ewayBillNo: `Fetch failed: ${err.message || 'Could not reach server'}`
      }));
    } finally {
      setIsFetchingEway(false);
    }
  };

  const [branchesList, setBranchesList] = useState<{ value: string; label: string; code: string }[]>([]);

  // Form State
  const [formData, setFormData] = useState({
    bookingType: 'auto',
    branch: '',
    grNo: '',
    bookingDate: new Date().toISOString().split('T')[0],
    bookingBranch: '',
    destinationBranch: '',
    rateType: 'to_pay', // "to_pay" | "paid" | "tbb"

    consignorName: '',
    consignorGst: '',
    consignorPhone: '',
    consigneeName: '',
    consigneeGst: '',
    consigneePhone: '',

    value: '',
    deliveryType: 'Godown Delivery',
    pvtMarka: '',
    invoiceNo: '',
    ewayBillNo: '',

    freightAmount: '0.00',
    pf: '0.00',
    labour: '0.00',
    ddCharge: '0.00',
    localCollection: '0.00',
    biltyCharge: '10.00',
    gstRate: '0',
  });

  useEffect(() => {
    fetch('/api/admin/branches?limit=100')
      .then(res => res.json())
      .then(data => {
        if (data && data.branches && data.branches.length > 0) {
          setBranchesList(formatBranchOptions(data.branches));
        }
      })
      .catch(err => console.error('Error fetching branches:', err));
  }, []);

  const destinationBranchOptions = useMemo(
    () => branchesList.filter(b => b.value !== formData.branch && b.value !== formData.bookingBranch && b.value !== (user as any)?.branch),
    [branchesList, formData.branch, formData.bookingBranch, (user as any)?.branch]
  );

  const [items, setItems] = useState([
    { packages: '', packaging: '', description: '', weight: '', nw: 'N', rate: '', amount: '' }
  ]);
  const [rateSources, setRateSources] = useState<(RateSource | null)[]>([null]);

  const applyConsignorRates = useCallback(
    (consignorName: string) => {
      setItems((prevItems) => {
        let anyUpdated = false;
        const nextSources = [...rateSources];
        const nextItems = prevItems.map((row, idx) => {
          const pkg = (row.packaging || '').trim();
          if (!pkg) return row;
          const curSource = nextSources[idx];
          if (curSource === 'manual' && row.rate) return row;
          const resolved = resolveItemRate(consignorName, pkg);
          if (resolved.source === 'client' || resolved.source === 'default') {
            const { row: updated, source } = applyResolvedRateToRow(row, row.packaging, resolved, curSource);
            nextSources[idx] = source;
            anyUpdated = true;
            return updated;
          }
          return row;
        });

        if (anyUpdated) {
          setRateSources(nextSources);
          const totalFreight = nextItems.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);
          setFormData((prev) => ({ ...prev, freightAmount: totalFreight.toFixed(2) }));
          return nextItems;
        }
        return prevItems;
      });
    },
    [rateSources, resolveItemRate]
  );

  // Consignor suggestions autocomplete (0ms local preload filter + background fallback for >250 parties)
  useEffect(() => {
    const { matches, highlightIdx } = getPartyMatches(formData.consignorName);
    setConsignorSuggestions(matches);
    setConsignorHighlightIndex(highlightIdx);

    const q = formData.consignorName.trim();
    if (q.length < 2) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/admin/bookings/suggest-customers?q=${encodeURIComponent(q)}`, { signal: controller.signal });
        if (res.ok) {
          const data = await res.json();
          mergeRemoteParties(data);
        }
      } catch { /* abort or ignore */ }
    }, 150);

    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [formData.consignorName, getPartyMatches, mergeRemoteParties]);

  // Consignee suggestions autocomplete (0ms local preload filter + background fallback for >250 parties)
  useEffect(() => {
    const { matches, highlightIdx } = getPartyMatches(formData.consigneeName);
    setConsigneeSuggestions(matches);
    setConsigneeHighlightIndex(highlightIdx);

    const q = formData.consigneeName.trim();
    if (q.length < 2) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/admin/bookings/suggest-customers?q=${encodeURIComponent(q)}`, { signal: controller.signal });
        if (res.ok) {
          const data = await res.json();
          mergeRemoteParties(data);
        }
      } catch { /* abort or ignore */ }
    }, 150);

    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [formData.consigneeName, getPartyMatches, mergeRemoteParties]);

  const handleConsignorKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // Tab key autocomplete selection
    if (e.key === 'Tab') {
      const firstMatch = consignorSuggestions[0];
      if (firstMatch && formData.consignorName) {
        const hasMatch = firstMatch.name.toLowerCase().startsWith(formData.consignorName.toLowerCase());
        if (hasMatch) {
          setFormData(prev => ({
            ...prev,
            consignorName: firstMatch.name,
            consignorGst: firstMatch.gst,
            consignorPhone: firstMatch.phone
          }));
          applyConsignorRates(firstMatch.name);
          setShowConsignorDropdown(false);
          setConsignorHighlightIndex(-1);
          return;
        }
      }
    }

    if (!showConsignorDropdown || consignorSuggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setConsignorHighlightIndex(prev => 
        prev < consignorSuggestions.length - 1 ? prev + 1 : 0
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setConsignorHighlightIndex(prev => 
        prev > 0 ? prev - 1 : consignorSuggestions.length - 1
      );
    } else if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      const targetEl = e.currentTarget;
      if (consignorHighlightIndex >= 0 && consignorHighlightIndex < consignorSuggestions.length) {
        const selected = consignorSuggestions[consignorHighlightIndex];
        setFormData(prev => ({
          ...prev,
          consignorName: selected.name,
          consignorGst: selected.gst,
          consignorPhone: selected.phone
        }));
        applyConsignorRates(selected.name);
      }
      setShowConsignorDropdown(false);
      setConsignorHighlightIndex(-1);
      setTimeout(() => advanceToNextField(targetEl), 0);
    } else if (e.key === 'Escape') {
      setShowConsignorDropdown(false);
      setConsignorHighlightIndex(-1);
    }
  };

  const handleConsigneeKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // Tab key autocomplete selection
    if (e.key === 'Tab') {
      const firstMatch = consigneeSuggestions[0];
      if (firstMatch && formData.consigneeName) {
        const hasMatch = firstMatch.name.toLowerCase().startsWith(formData.consigneeName.toLowerCase());
        if (hasMatch) {
          setFormData(prev => ({
            ...prev,
            consigneeName: firstMatch.name,
            consigneeGst: firstMatch.gst,
            consigneePhone: firstMatch.phone
          }));
          setShowConsigneeDropdown(false);
          setConsigneeHighlightIndex(-1);
          return;
        }
      }
    }

    if (!showConsigneeDropdown || consigneeSuggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setConsigneeHighlightIndex(prev => 
        prev < consigneeSuggestions.length - 1 ? prev + 1 : 0
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setConsigneeHighlightIndex(prev => 
        prev > 0 ? prev - 1 : consigneeSuggestions.length - 1
      );
    } else if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      const targetEl = e.currentTarget;
      if (consigneeHighlightIndex >= 0 && consigneeHighlightIndex < consigneeSuggestions.length) {
        const selected = consigneeSuggestions[consigneeHighlightIndex];
        setFormData(prev => ({
          ...prev,
          consigneeName: selected.name,
          consigneeGst: selected.gst,
          consigneePhone: selected.phone
        }));
      }
      setShowConsigneeDropdown(false);
      setConsigneeHighlightIndex(-1);
      setTimeout(() => advanceToNextField(targetEl), 0);
    } else if (e.key === 'Escape') {
      setShowConsigneeDropdown(false);
      setConsigneeHighlightIndex(-1);
    }
  };

  const isManual = formData.bookingType === 'manual';

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    let { name, value } = e.target;

    // Apply validation mask
    if (name === 'consignorName' || name === 'consigneeName') {
      value = value.replace(/[^a-zA-Z\s.]/g, '');
    } else if (name === 'consignorPhone' || name === 'consigneePhone') {
      value = value.replace(/\D/g, '').slice(0, 10);
    } else if (name === 'consignorGst' || name === 'consigneeGst') {
      value = value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    } else if (['value', 'freightAmount', 'pf', 'labour', 'ddCharge', 'localCollection', 'biltyCharge', 'gstRate', 'ewayBillNo', 'grNo'].includes(name)) {
      if (name === 'grNo') {
        value = value.replace(/[^a-zA-Z0-9-]/g, '').toUpperCase();
      } else if (name === 'ewayBillNo') {
        value = value.replace(/\D/g, '').slice(0, 12);
      } else {
        value = value.replace(/[^0-9.]/g, '');
        if ((value.match(/\./g) || []).length > 1) {
          value = value.slice(0, -1);
        }
      }
    }

    setFormData(prev => ({ ...prev, [name]: value }));

    if (name === 'consignorName') {
      setShowConsignorDropdown(true);
      applyConsignorRates(value);
    } else if (name === 'consigneeName') {
      setShowConsigneeDropdown(true);
    }

    if (errors[name]) {
      const newErrors = { ...errors };
      delete newErrors[name];
      setErrors(newErrors);
    }
  };

  useEffect(() => {
    async function fetchBooking() {
      try {
        const res = await fetch(`/api/admin/bookings/${id}`);
        if (!res.ok) throw new Error('Failed to fetch');
        const booking = await res.json();

        // Map items from booking or synthesize one from legacy material field
        const loadedItems = booking.items && booking.items.length > 0
          ? booking.items.map((it: any) => ({
            packages: it.packages?.toString() || '',
            packaging: it.packaging || '',
            description: it.description || '',
            weight: it.weight?.toString() || '',
            nw: it.nw || 'N',
            rate: it.rate?.toString() || '',
            amount: it.amount?.toString() || ''
          }))
          : [{
            packages: booking.material?.quantity?.toString() || '1',
            packaging: booking.material?.packagingType || '',
            description: booking.material?.itemName || '',
            weight: booking.material?.weight?.toString() || '0',
            nw: 'N',
            rate: booking.material?.weight
              ? (booking.charges?.freightAmount / booking.material.weight).toFixed(2)
              : '0.00',
            amount: booking.charges?.freightAmount?.toString() || '0.00'
          }];

        setFormData({
          bookingType: booking.bookingType || 'auto',
          branch: booking.branch?._id || booking.branch || booking.bookingBranch?._id || booking.bookingBranch || '',
          grNo: booking.lrNumber || '',
          bookingDate: booking.bookingDate ? new Date(booking.bookingDate).toISOString().split('T')[0] : '',
          bookingBranch: booking.bookingBranch?._id || booking.bookingBranch || '',
          destinationBranch: booking.destinationBranch?._id || booking.destinationBranch || '',
          rateType: booking.rateType || booking.paymentCondition || 'to_pay',

          consignorName: booking.consignor?.name || '',
          consignorGst: booking.consignor?.gstNumber || '',
          consignorPhone: booking.consignor?.phone || '',
          consigneeName: booking.consignee?.name || '',
          consigneeGst: booking.consignee?.gstNumber || '',
          consigneePhone: booking.consignee?.phone || '',

          value: booking.value?.toString() || '',
          deliveryType: booking.deliveryType || 'Godown Delivery',
          pvtMarka: booking.pvtMarka || '',
          invoiceNo: booking.invoiceNo || '',
          ewayBillNo: booking.ewayBillNo || '',

          freightAmount: booking.charges?.freightAmount?.toString() || '0.00',
          pf: booking.charges?.pf?.toString() || '0.00',
          labour: booking.charges?.hamali?.toString() || '0.00',
          ddCharge: booking.charges?.ddCharge?.toString() || '0.00',
          localCollection: booking.charges?.localCollection?.toString() || '0.00',
          biltyCharge: booking.charges?.biltyCharge?.toString() || '10.00',
          gstRate: booking.charges?.gstRate?.toString() || '0',
        });


        setItems(loadedItems);
        setRateSources(loadedItems.map(() => 'manual'));
        if (booking.loadedOnChallan) {
          setLoadedOnChallan(booking.loadedOnChallan);
        }
      } catch (error) {
        toast.error('Could not load booking details');
      } finally {
        setIsFetching(false);
      }
    }
    if (id) fetchBooking();
  }, [id]);



  // Instant 0ms local master filtering from preloaded lists
  const fetchMasterSuggestions = useCallback((type: 'packaging' | 'description', query: string = '') => {
    const { matches, highlightIdx } = getMasterMatches(type, query);
    if (type === 'packaging') {
      setPackagingSuggestions(matches);
      setPackagingHighlightIndex(highlightIdx);
    } else {
      setDescriptionSuggestions(matches);
      setDescriptionHighlightIndex(highlightIdx);
    }
  }, [getMasterMatches]);

  // Auto-save new masters entries after successful booking
  const autoSaveMasters = useCallback(async (bookingItems: typeof items) => {
    const payloads = [];
    for (const item of bookingItems) {
      if (item.packaging && item.packaging.trim()) payloads.push({ type: 'packaging', name: item.packaging.trim() });
      if (item.description && item.description.trim()) payloads.push({ type: 'description', name: item.description.trim() });
    }
    
    if (payloads.length === 0) return;
    
    try {
      await fetch('/api/admin/masters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: payloads })
      });
    } catch { /* ignore */ }
  }, []);

  const handleItemChange = (index: number, field: string, value: string) => {
    const newItems = [...items];

    if (field === 'packages') {
      value = value.replace(/\D/g, '');
    } else if (['weight', 'rate', 'amount'].includes(field)) {
      value = value.replace(/[^0-9.]/g, '');
      if ((value.match(/\./g) || []).length > 1) {
        value = value.slice(0, -1);
      }
    }

    newItems[index] = { ...newItems[index], [field]: value };

    // Fetch autocomplete suggestions for packaging / description
    if (field === 'packaging') {
      setActivePackagingIndex(index);
      setActiveDescriptionIndex(null);
      fetchMasterSuggestions('packaging', value);

      const resolved = resolveItemRate(formData.consignorName, value);
      const curSource = rateSources[index];
      const { row: updatedRow, source: nextSource } = applyResolvedRateToRow(
        newItems[index],
        value,
        resolved,
        curSource
      );
      newItems[index] = updatedRow;
      setRateSources((prev) => {
        const next = [...prev];
        next[index] = value.trim() ? nextSource : null;
        return next;
      });
    } else if (field === 'description') {
      setActiveDescriptionIndex(index);
      setActivePackagingIndex(null);
      fetchMasterSuggestions('description', value);
    } else if (field === 'rate') {
      setRateSources((prev) => {
        const next = [...prev];
        next[index] = value ? 'manual' : null;
        return next;
      });
    }

    // Automatically calculate amount:
    // If NW basis is 'W' / 'w', calculate based on Weight. Otherwise calculate based on Packages.
    if (['packages', 'weight', 'rate', 'nw'].includes(field)) {
      const pkgs = parseInt(newItems[index].packages) || 0;
      const wt = parseFloat(newItems[index].weight) || 0;
      const rt = parseFloat(newItems[index].rate) || 0;
      const basis = (newItems[index].nw || 'N').toUpperCase();

      if (basis === 'W') {
        newItems[index].amount = (wt * rt).toFixed(2);
      } else {
        newItems[index].amount = (pkgs * rt).toFixed(2);
      }
    }

    setItems(newItems);

    const totalFreight = newItems.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);
    setFormData(prev => ({ ...prev, freightAmount: totalFreight.toFixed(2) }));

    const errKey = `item_${index}_${field}`;
    if (errors[errKey]) {
      const newErrors = { ...errors };
      delete newErrors[errKey];
      setErrors(newErrors);
    }
  };

  const selectPackagingSuggestion = (index: number, name: string) => {
    const newItems = [...items];
    const resolved = resolveItemRate(formData.consignorName, name);
    const { row: updatedRow, source: nextSource } = applyResolvedRateToRow(
      newItems[index],
      name,
      resolved,
      rateSources[index]
    );
    newItems[index] = updatedRow;
    setItems(newItems);
    setRateSources((prev) => {
      const next = [...prev];
      next[index] = nextSource;
      return next;
    });

    const totalFreight = newItems.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);
    setFormData((prev) => ({ ...prev, freightAmount: totalFreight.toFixed(2) }));

    setActivePackagingIndex(null);
    setPackagingSuggestions([]);
    setPackagingHighlightIndex(-1);
  };

  const selectDescriptionSuggestion = (index: number, name: string) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], description: name };
    setItems(newItems);
    setActiveDescriptionIndex(null);
    setDescriptionSuggestions([]);
    setDescriptionHighlightIndex(-1);
  };

  const handlePackagingKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Tab' && packagingSuggestions.length > 0 && items[index].packaging) {
      const firstMatch = packagingSuggestions[0];
      if (firstMatch.toLowerCase().startsWith(items[index].packaging.toLowerCase())) {
        selectPackagingSuggestion(index, firstMatch);
        if (firstMatch.toLowerCase() !== items[index].packaging.toLowerCase()) {
          e.preventDefault();
        }
        return;
      }
    }

    if (activePackagingIndex !== index || packagingSuggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setPackagingHighlightIndex(prev => prev < packagingSuggestions.length - 1 ? prev + 1 : 0);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setPackagingHighlightIndex(prev => prev > 0 ? prev - 1 : packagingSuggestions.length - 1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      const targetEl = e.currentTarget;
      if (packagingHighlightIndex >= 0 && packagingHighlightIndex < packagingSuggestions.length) {
        selectPackagingSuggestion(index, packagingSuggestions[packagingHighlightIndex]);
      } else {
        setActivePackagingIndex(null);
        setPackagingHighlightIndex(-1);
      }
      setTimeout(() => advanceToNextField(targetEl), 0);
    } else if (e.key === 'Escape') {
      setActivePackagingIndex(null);
      setPackagingHighlightIndex(-1);
    }
  };

  const handleDescriptionKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Tab' && descriptionSuggestions.length > 0 && items[index].description) {
      const firstMatch = descriptionSuggestions[0];
      if (firstMatch.toLowerCase().startsWith(items[index].description.toLowerCase())) {
        selectDescriptionSuggestion(index, firstMatch);
        if (firstMatch.toLowerCase() !== items[index].description.toLowerCase()) {
          e.preventDefault();
        }
        return;
      }
    }

    if (activeDescriptionIndex !== index || descriptionSuggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setDescriptionHighlightIndex(prev => prev < descriptionSuggestions.length - 1 ? prev + 1 : 0);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setDescriptionHighlightIndex(prev => prev > 0 ? prev - 1 : descriptionSuggestions.length - 1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      const targetEl = e.currentTarget;
      if (descriptionHighlightIndex >= 0 && descriptionHighlightIndex < descriptionSuggestions.length) {
        selectDescriptionSuggestion(index, descriptionSuggestions[descriptionHighlightIndex]);
      } else {
        setActiveDescriptionIndex(null);
        setDescriptionHighlightIndex(-1);
      }
      setTimeout(() => advanceToNextField(targetEl), 0);
    } else if (e.key === 'Escape') {
      setActiveDescriptionIndex(null);
      setDescriptionHighlightIndex(-1);
    }
  };

  const addItem = () => {
    const nextIndex = items.length;
    setItems([...items, { packages: '', packaging: '', description: '', weight: '', nw: 'N', rate: '', amount: '' }]);
    setRateSources((prev) => [...prev, null]);
    setTimeout(() => {
      pkgsInputRefs.current[nextIndex]?.focus();
    }, 0);
  };

  const deleteItem = (index: number) => {
    if (items.length === 1) return;
    const newItems = items.filter((_, idx) => idx !== index);
    setItems(newItems);
    setRateSources((prev) => prev.filter((_, idx) => idx !== index));

    const totalFreight = newItems.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);
    setFormData(prev => ({ ...prev, freightAmount: totalFreight.toFixed(2) }));
  };

  const calculateTotal = () => {
    const freight = parseFloat(formData.freightAmount) || 0;
    const pf = parseFloat(formData.pf) || 0;
    const labour = parseFloat(formData.labour) || 0;
    const ddCharge = parseFloat(formData.ddCharge) || 0;
    const localCollection = parseFloat(formData.localCollection) || 0;
    const biltyCharge = parseFloat(formData.biltyCharge) || 0;
    const gstRate = parseFloat(formData.gstRate) || 0;

    const subTotal = freight + pf + labour + ddCharge + localCollection + biltyCharge;
    const gstAmount = (subTotal * gstRate) / 100;
    const total = subTotal + gstAmount;

    return { subTotal, gstAmount, total };
  };

  // Keyboard Shortcut: Enter to instantly Save & Print
  const submitActionRef = useRef<'save' | 'print'>('save');

  

  const validateEwbBlur = (val: string) => {
    const cleaned = (val || '').trim();
    if (cleaned.length > 0 && cleaned.length < 12) {
      setErrors(prev => ({ ...prev, ewayBillNo: 'E-Way Bill must be 12 digits' }));
    } else {
      setErrors(prev => {
        if (!prev.ewayBillNo) return prev;
        const copy = { ...prev };
        delete copy.ewayBillNo;
        return copy;
      });
    }
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.bookingBranch) newErrors.bookingBranch = "Please enter Booking Branch";
    if (!formData.destinationBranch) {
      newErrors.destinationBranch = "Please select Destination Branch";
    } else if (formData.destinationBranch === (formData.bookingBranch || formData.branch)) {
      newErrors.destinationBranch = "Destination Branch cannot be the same as Booking Branch";
    }
    if (!formData.consignorName) newErrors.consignorName = "Please enter Consignor Name";
    if (!formData.consigneeName) newErrors.consigneeName = "Please enter Consignee Name";
    if (!formData.bookingDate) newErrors.bookingDate = "Please enter Booking Date";
    if (!formData.grNo) newErrors.grNo = "Please enter LR No";

    const phoneRegex = /^\d{10}$/;
    if (formData.consignorPhone && !phoneRegex.test(formData.consignorPhone)) newErrors.consignorPhone = "Invalid 10-digit phone number";
    if (formData.consigneePhone && !phoneRegex.test(formData.consigneePhone)) newErrors.consigneePhone = "Invalid 10-digit phone number";

    const gstRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
    if (formData.consignorGst && !gstRegex.test(formData.consignorGst)) newErrors.consignorGst = "Invalid GST format";
    if (formData.consigneeGst && !gstRegex.test(formData.consigneeGst)) newErrors.consigneeGst = "Invalid GST format";

    if (formData.ewayBillNo) {
      const ewbs = formData.ewayBillNo.split(',').map(s => s.trim()).filter(Boolean);
      const isAll12 = ewbs.length > 0 && ewbs.every(e => /^\d{12}$/.test(e));
      if (!isAll12) newErrors.ewayBillNo = "E-Way Bill must be exactly 12 digits";
    }

    items.forEach((item, index) => {
      if (!item.packages) newErrors[`item_${index}_packages`] = "Please enter Pkgs";
      if (!item.description) newErrors[`item_${index}_description`] = "Please enter Description";
    });

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) {
      toast.error('Please fix validation errors');
      return false;
    }
    return true;
  };

  const submitBooking = async (actionOverride?: 'save' | 'print') => {
    const actionToPerform = actionOverride || submitActionRef.current || submitAction;
    if (actionOverride) {
      submitActionRef.current = actionOverride;
      setSubmitAction(actionOverride);
    }
    if (!validateForm()) return;

    setIsLoading(true);
    const { gstAmount, total } = calculateTotal();

    const payload = {
      bookingType: formData.bookingType,
      branch: formData.branch,
      lrNumber: formData.grNo,
      bookingDate: new Date(formData.bookingDate),
      bookingBranch: formData.bookingBranch,
      destinationBranch: formData.destinationBranch,
      rateType: formData.rateType,
      paymentCondition: formData.rateType,

      consignor: {
        name: formData.consignorName,
        phone: formData.consignorPhone || '0000000000',
        address: formData.bookingBranch,
        gstNumber: formData.consignorGst
      },
      consignee: {
        name: formData.consigneeName,
        phone: formData.consigneePhone || '0000000000',
        address: formData.destinationBranch,
        gstNumber: formData.consigneeGst
      },

      items: items.map(item => ({
        packages: parseInt(item.packages) || 1,
        packaging: item.packaging || 'Bora',
        description: item.description || 'Goods',
        weight: parseFloat(item.weight) || 0,
        nw: item.nw || 'N',
        rate: parseFloat(item.rate) || 0,
        amount: parseFloat(item.amount) || 0
      })),

      value: parseFloat(formData.value) || 0,
      deliveryType: formData.deliveryType,
      pvtMarka: formData.pvtMarka,
      invoiceNo: formData.invoiceNo,
      ewayBillNo: formData.ewayBillNo,

      charges: {
        freightAmount: parseFloat(formData.freightAmount) || 0,
        hamali: parseFloat(formData.labour) || 0,
        surCharge: 0,
        pf: parseFloat(formData.pf) || 0,
        ddCharge: parseFloat(formData.ddCharge) || 0,
        localCollection: parseFloat(formData.localCollection) || 0,
        biltyCharge: parseFloat(formData.biltyCharge) || 0,
        gstRate: parseFloat(formData.gstRate) || 0,
        gstAmount: gstAmount,
        totalAmount: total,
      }
    };

    try {
      const response = await fetch(`/api/admin/bookings/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        autoSaveMasters(items);
        toast.success('LR Updated Successfully!');
        router.refresh();
        if (actionToPerform === 'print') {
          router.push(`/admin/bookings/${id}/print?print=true`);
        } else {
          router.push(`/admin/bookings/${id}`);
        }
      } else {
        const errorData = await response.json();
        toast.error(`Failed to update LR: ${errorData.error || errorData.details}`);
      }
    } catch (error) {
      toast.error('An error occurred while updating LR.');
    } finally {
      setIsLoading(false);
    }
  };

  const totals = calculateTotal();

  const renderError = (field: string) => {
    if (errors[field]) {
      return <p className="text-red-500 text-[10.5px] mt-1 font-medium leading-tight">{errors[field]}</p>;
    }
    return null;
  };

  const renderCellError = (field: string) => {
    if (errors[field]) {
      return <p className="text-red-500 text-[10px] font-medium absolute left-0 top-[calc(100%+3px)] leading-none whitespace-nowrap">{errors[field]}</p>;
    }
    return null;
  };


  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        const savePrintBtn = document.getElementById('save-print-share-edit-btn') as HTMLButtonElement | null;
        if (savePrintBtn && !savePrintBtn.disabled) {
          savePrintBtn.click();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  if (isFetching) {
    return <div className="p-8 text-center text-gray-500">Loading booking details...</div>;
  }

  if (loadedOnChallan) {
    return (
      <div className="p-8 mt-10 max-w-lg mx-auto bg-amber-50 border border-amber-200 rounded-xl text-center shadow-sm">
        <AlertTriangle className="w-12 h-12 text-amber-600 mx-auto mb-3" />
        <h2 className="text-xl font-bold text-amber-800">LR Edit Locked</h2>
        <p className="text-sm text-amber-700 mt-2">
          This LR is currently loaded on <strong className="font-extrabold text-amber-900">Challan No: {loadedOnChallan}</strong>.
        </p>
        <p className="text-xs text-amber-600 mt-1">
          To edit this LR, please remove it from the Challan first.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Button 
            onClick={() => router.push(`/admin/bookings/${id}`)}
            variant="outline"
            className="border-amber-300 text-amber-800 hover:bg-amber-100"
          >
            View LR Details
          </Button>
          <Button 
            onClick={() => router.push('/admin/bookings')}
            className="bg-brand-primary hover:bg-brand-primary-dark text-white font-bold"
          >
            Back to Bookings
          </Button>
        </div>
      </div>
    );
  }

  if (user && !canEdit) {
    return (
      <div className="p-8 mt-10 max-w-md mx-auto bg-red-50 border border-red-200 rounded-xl text-center shadow-sm">
        <AlertTriangle className="w-10 h-10 text-red-500 mx-auto mb-3" />
        <h2 className="text-lg font-bold text-red-700">Access Denied</h2>
        <p className="text-sm text-red-600 mt-1">You do not have permission to edit Bookings. Please contact your Logistic Admin.</p>
        <Button 
          onClick={() => router.push('/admin/bookings')}
          className="mt-4 bg-red-600 hover:bg-red-700 text-white"
        >
          Go Back
        </Button>
      </div>
    );
  }

  return (
    <div className="w-full pb-2">
      <form
        id="edit-booking-form"
        onSubmit={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            const target = e.target as HTMLElement;
            // If Enter on E-Way bill input or fetch button, advance if blank or trigger fetch if value present
            if (target && (target.getAttribute('name') === 'ewayBillNo' || target.id === 'fetch-ewb-btn' || target.closest('#fetch-ewb-btn'))) {
              e.preventDefault();
              e.stopPropagation();
              const inputVal = (target as HTMLInputElement).value ?? formData.ewayBillNo ?? '';
              if (!inputVal.trim() && target.tagName === 'INPUT') {
                advanceToNextField(target);
              } else {
                handleFetchEwayBill();
              }
              return;
            }
            // If focus is directly on the submit buttons, allow normal submit; otherwise move focus to next input (ERP Enter navigation)
            if (!target || (!target.closest('#save-print-share-btn') && !target.closest('#save-print-share-edit-btn') && target.tagName !== 'BUTTON')) {
              if (target && target.tagName !== 'TEXTAREA') {
                e.preventDefault();
                const openPortal = document.querySelector('[data-portal-dropdown="true"]');
                if (!openPortal) {
                  advanceToNextField(target);
                }
              }
            }
          }
        }}
        noValidate
        className="space-y-3"
      >

        {/* Unified Single Sheet Card Container */}
        <div className="bg-white border border-slate-200/90 shadow-none rounded-xl relative z-10 !overflow-visible">
          <div className="flex flex-wrap items-center justify-between px-4 py-1.5 border-b border-slate-100 bg-white rounded-t-xl gap-2">
            <div className="flex items-center gap-3">
              <Button
                type="button"
                onClick={() => router.back()}
                variant="outline"
                className="h-8 w-8 p-0 rounded-lg shrink-0 text-slate-500 hover:text-brand-primary hover:bg-brand-primary/10 transition-colors border border-slate-200 shadow-none"
                title="Go Back"
              >
                <ArrowLeft className="w-4 h-4" />
              </Button>
              <div>
                <h1 className="text-sm sm:text-base font-semibold text-slate-800 leading-tight">
                  {isManual ? 'Edit Manual Booking' : 'Edit Booking'}
                </h1>
              </div>
            </div>
            <div className="hidden sm:flex items-center gap-2 text-[11px] text-slate-400 font-medium">
              <span className="px-1.5 py-0.5 rounded bg-slate-50 border border-slate-200/80 text-slate-500 font-mono">
                Enter
              </span>
              <span>Next Field</span>
              <span className="text-slate-300">•</span>
              <span className="px-1.5 py-0.5 rounded bg-slate-50 border border-slate-200/80 text-slate-500 font-mono">
                Ctrl + S
              </span>
              <span>Save &amp; Print</span>
            </div>
          </div>
          <div className="px-4 py-2 space-y-2">
          {/* Section 1: Booking & Route Details */}
          <div className="relative z-40 focus-within:z-50 !overflow-visible">
            <div className="flex items-center gap-1.5 pb-0.5 mb-1.5 border-b border-slate-100/80">
              <span className="w-1 h-2.5 bg-brand-primary/40 rounded-full inline-block"></span>
              <span className="booking-section-title font-semibold text-slate-400 uppercase tracking-[0.08em]">
                1. Booking & Route Details
              </span>
            </div>
          <div className="space-y-2">
            {isManual ? (
              /* Manual Mode (Row 1 & Row 2) */
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div className="space-y-1 relative ">
                    <Label className="booking-field-label font-semibold text-slate-800">LR No <span className="text-red-500">*</span></Label>
                    <Input name="grNo" value={formData.grNo} onChange={handleChange} placeholder="Please enter LR No" className={`h-10 rounded-[5px] text-sm xl:text-[15px] text-slate-800 font-semibold uppercase ${errors.grNo ? 'border-red-500' : 'border-slate-300/85'}`} />
                    {renderError('grNo')}
                  </div>
                  <div className="space-y-1">
                    <Label className="booking-field-label font-semibold text-slate-800">Branch</Label>
                    <Input name="branch" value={branchesList.find(b => b.value === formData.branch)?.label || formData.branch} readOnly className="h-10 rounded-[5px] border border-slate-200 bg-slate-100 text-slate-600 cursor-not-allowed text-sm xl:text-[15px] font-medium" />
                  </div>
                  <div className="space-y-1 flex flex-col justify-start">
                    <Label className="booking-field-label font-semibold text-slate-800 mb-0.5">Booking Date</Label>
                    <DatePicker
                      value={formData.bookingDate}
                      onChange={(dateStr) => setFormData(prev => ({ ...prev, bookingDate: dateStr }))}
                      className="h-10 rounded-[5px] border border-slate-300/85 text-sm xl:text-[15px]"
                    />
                    {renderError('bookingDate')}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-0.5">
                  <div className="space-y-1">
                    <Label className="booking-field-label font-semibold text-slate-800">E Way Bill No</Label>
                    <MultiEwbField
                      value={formData.ewayBillNo}
                      onChange={(val) => setFormData(prev => ({ ...prev, ewayBillNo: val }))}
                      error={errors.ewayBillNo}
                      onErrorChange={(err) => setErrors(prev => {
                        const c = { ...prev };
                        if (err) c.ewayBillNo = err;
                        else delete c.ewayBillNo;
                        return c;
                      })}
                      showFetchButton={!!user?.ewbApiAccess}
                      isFetching={isFetchingEway}
                      onFetch={(ewb) => handleFetchEwayBill(ewb)}
                      className="h-10 text-sm xl:text-[15px]"
                    />
                    {renderError('ewayBillNo')}
                  </div>
                  <div className="space-y-1 relative">
                    <Label className="booking-field-label font-semibold text-slate-800">Destination Branch <span className="text-red-500">*</span></Label>
                    <BranchAutocomplete
                      name="destinationBranch"
                      value={formData.destinationBranch}
                      onChange={handleChange as any}
                      options={destinationBranchOptions}
                      placeholder="Select Branch"
                      error={!formData.destinationBranch && !!errors.destinationBranch}
                      className="h-10 text-sm xl:text-[15px]"
                    />
                    {renderError('destinationBranch')}
                  </div>
                  <div className="space-y-1">
                    <Label className="booking-field-label font-semibold text-slate-800">Rate Type</Label>
                    <ThemeSelect
                      name="rateType"
                      value={formData.rateType}
                      onChange={handleChange as any}
                      options={[
                        { value: 'to_pay', label: 'To Pay' },
                        { value: 'paid', label: 'Paid' },
                        { value: 'tbb', label: 'T.B.B. (Account)' }
                      ]}
                      className="flex h-10 w-full rounded-[5px] border border-slate-300/85 px-2.5 text-xs sm:text-sm xl:text-[15px] focus-visible:outline-none"
                    />
                  </div>
                </div>
              </>
            ) : (
              /* Auto Mode (Row 1 & Row 2) */
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div className="space-y-1">
                    <Label className="booking-field-label font-semibold text-slate-800">LR No</Label>
                    <Input name="grNo" value={formData.grNo} readOnly disabled tabIndex={-1} className="h-10 rounded-[5px] border border-slate-200 bg-slate-100 text-slate-500 cursor-not-allowed select-none font-medium text-sm xl:text-[15px]" />
                  </div>
                  <div className="space-y-1">
                    <Label className="booking-field-label font-semibold text-slate-800">Branch</Label>
                    <Input name="branch" value={branchesList.find(b => b.value === formData.branch)?.label || formData.branch} readOnly disabled tabIndex={-1} className="h-10 rounded-[5px] border border-slate-200 bg-slate-100 text-slate-500 cursor-not-allowed select-none text-sm xl:text-[15px] font-medium" />
                  </div>
                  <div className="space-y-1 flex flex-col justify-start">
                    <Label className="booking-field-label font-semibold text-slate-800 mb-0.5">Booking Date</Label>
                    <DatePicker
                      value={formData.bookingDate}
                      onChange={(dateStr) => setFormData(prev => ({ ...prev, bookingDate: dateStr }))}
                      className="h-10 rounded-[5px] border border-slate-300/85 text-sm xl:text-[15px]"
                    />
                    {renderError('bookingDate')}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-0.5">
                  <div className="space-y-1">
                    <Label className="booking-field-label font-semibold text-slate-800">E Way Bill No</Label>
                    <MultiEwbField
                      value={formData.ewayBillNo}
                      onChange={(val) => setFormData(prev => ({ ...prev, ewayBillNo: val }))}
                      error={errors.ewayBillNo}
                      onErrorChange={(err) => setErrors(prev => {
                        const c = { ...prev };
                        if (err) c.ewayBillNo = err;
                        else delete c.ewayBillNo;
                        return c;
                      })}
                      showFetchButton={!!user?.ewbApiAccess}
                      isFetching={isFetchingEway}
                      onFetch={(ewb) => handleFetchEwayBill(ewb)}
                      className="h-10 text-sm xl:text-[15px]"
                    />
                    {renderError('ewayBillNo')}
                  </div>
                  <div className="space-y-1 relative">
                    <Label className="booking-field-label font-semibold text-slate-800">Destination Branch <span className="text-red-500">*</span></Label>
                    <BranchAutocomplete
                      name="destinationBranch"
                      value={formData.destinationBranch}
                      onChange={handleChange as any}
                      options={destinationBranchOptions}
                      placeholder="Select Branch"
                      error={!formData.destinationBranch && !!errors.destinationBranch}
                      className="h-10 text-sm xl:text-[15px]"
                    />
                    {renderError('destinationBranch')}
                  </div>
                  <div className="space-y-1">
                    <Label className="booking-field-label font-semibold text-slate-800">Rate Type</Label>
                    <ThemeSelect
                      name="rateType"
                      value={formData.rateType}
                      onChange={handleChange as any}
                      options={[
                        { value: 'to_pay', label: 'To Pay' },
                        { value: 'paid', label: 'Paid' },
                        { value: 'tbb', label: 'T.B.B. (Account)' }
                      ]}
                      className="flex h-10 w-full rounded-[5px] border border-slate-300/85 px-2.5 text-xs sm:text-sm xl:text-[15px] focus-visible:outline-none"
                    />
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Section 2: Consignor & Consignee Details */}
        <div className={`relative !overflow-visible transition-none ${showConsignorDropdown || showConsigneeDropdown ? "z-50" : "z-30 focus-within:z-50"}`}>

          <div className="flex items-center gap-2 pb-1 mb-1.5 border-b border-slate-100">
            <span className="w-1 h-2.5 bg-brand-primary/40 rounded-full inline-block"></span>
            <span className="booking-section-title font-semibold text-slate-400 uppercase tracking-[0.08em]">
              2. Consignor & Consignee Details
            </span>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-2 xl:gap-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-100">
            {/* Left side: Consignor */}
            <div className="pr-0 lg:pr-2 xl:pr-3">
              <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_132px_102px] xl:grid-cols-12 gap-1 xl:gap-2 items-end">
                <div className={`xl:col-span-5 min-w-0 space-y-1 relative ${showConsignorDropdown ? "z-50" : "z-20"}`}>
                  <Label className="booking-field-label font-semibold text-slate-800 whitespace-nowrap block truncate">
                    Consignor <span className="hidden xl:inline">(Sender)</span> <span className="text-red-500">*</span>
                  </Label>
                  <div ref={consignorAnchorRef} className="relative bg-white focus-within:bg-[#F0FDFA] rounded-[5px] transition-colors">
                    {/* Backdrop autocomplete suggestion */}
                    {formData.consignorName && consignorSuggestions.length > 0 && consignorSuggestions[0].name.toLowerCase().startsWith(formData.consignorName.toLowerCase()) && (
                      <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-sm text-slate-300 select-none font-medium z-0 pl-[1px]">
                        <span className="opacity-0">{consignorSuggestions[0].name.slice(0, formData.consignorName.length)}</span>
                        <span>{consignorSuggestions[0].name.slice(formData.consignorName.length)}</span>
                      </div>
                    )}
                    <Input 
                      name="consignorName" 
                      value={formData.consignorName} 
                      onChange={handleChange} 
                      onFocus={(e) => {
                        const { matches, highlightIdx } = getPartyMatches(formData.consignorName);
                        setConsignorSuggestions(matches);
                        setConsignorHighlightIndex(highlightIdx);
                        setShowConsignorDropdown(true);
                        e.currentTarget.select();
                      }} 
                      onBlur={() => setTimeout(() => setShowConsignorDropdown(false), 80)} 
                      onKeyDown={handleConsignorKeyDown} 
                      placeholder="" 
                      className={`h-10 text-xs sm:text-sm xl:text-[15px] font-semibold text-slate-900 rounded-[5px] relative z-10 bg-transparent focus:bg-transparent focus-visible:bg-transparent px-2 xl:px-2.5 ${errors.consignorName ? 'border-red-500' : 'border-slate-300/85'}`} 
                    />
                  </div>
                  {renderError('consignorName')}

                  <PortalDropdown open={showConsignorDropdown && consignorSuggestions.length > 0} anchorRef={consignorAnchorRef} maxHeight={224} minWidth={360}>
                    {consignorSuggestions.map((suggestion, index) => {
                      const isHighlighted = index === consignorHighlightIndex;
                      const isSelected = formData.consignorName === suggestion.name;
                      return (
                        <div
                          key={suggestion.name}
                          onMouseDown={(e) => {
                            e.preventDefault();
                            setFormData(prev => ({
                              ...prev,
                              consignorName: suggestion.name,
                              consignorGst: suggestion.gst,
                              consignorPhone: suggestion.phone
                            }));
                            applyConsignorRates(suggestion.name);
                            setShowConsignorDropdown(false);
                            setConsignorHighlightIndex(-1);
                          }}
                          className={`flex flex-col px-3 py-1.5 border-b border-slate-100 last:border-b-0 cursor-pointer transition-colors ${
                            isSelected
                              ? 'bg-brand-primary/10 text-brand-primary'
                              : isHighlighted
                              ? 'bg-slate-100 text-slate-900'
                              : 'hover:bg-slate-100 text-slate-800'
                          }`}
                        >
                          <span className={`text-[13px] leading-tight truncate ${isSelected ? 'font-semibold' : 'font-medium'}`}>{suggestion.name}</span>
                          {(suggestion.gst || suggestion.phone) && (
                            <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-500 font-normal truncate">
                              {suggestion.gst && <span className="font-mono">GST: {suggestion.gst}</span>}
                              {suggestion.gst && suggestion.phone && <span>•</span>}
                              {suggestion.phone && <span className="tabular-nums">Ph: {suggestion.phone}</span>}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </PortalDropdown>
                </div>
                <div className="xl:col-span-4 min-w-0 space-y-1">
                  <Label className="booking-field-label font-semibold text-slate-800 whitespace-nowrap block truncate">
                    <span className="xl:hidden">GSTIN</span>
                    <span className="hidden xl:inline">Consignor GST</span>
                  </Label>
                  <Input name="consignorGst" value={formData.consignorGst} onChange={handleChange} placeholder="" className="h-10 text-[11px] xl:text-xs font-mono font-semibold text-slate-900 rounded-[5px] border border-slate-300/85 uppercase px-1 xl:px-2 placeholder:text-[10px] xl:placeholder:text-[11px] tracking-tight" />
                  {renderError('consignorGst')}
                </div>
                <div className="xl:col-span-3 min-w-0 space-y-1">
                  <Label className="booking-field-label font-semibold text-slate-800 whitespace-nowrap block truncate">Phone</Label>
                  <Input name="consignorPhone" value={formData.consignorPhone} onChange={handleChange} placeholder="" className="h-10 text-[11px] xl:text-xs font-semibold text-slate-900 rounded-[5px] border border-slate-300/85 px-1 xl:px-2 placeholder:text-[10.5px] xl:placeholder:text-xs tabular-nums" />
                  {renderError('consignorPhone')}
                </div>
              </div>
            </div>

            {/* Right side: Consignee */}
            <div className="pt-3 lg:pt-0 pl-0 lg:pl-2 xl:pl-3">
              <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_132px_102px] xl:grid-cols-12 gap-1 xl:gap-2 items-end">
                <div className={`xl:col-span-5 min-w-0 space-y-1 relative ${showConsigneeDropdown ? "z-50" : "z-20"}`}>
                  <Label className="booking-field-label font-semibold text-slate-800 whitespace-nowrap block truncate">
                    Consignee <span className="hidden xl:inline">(Receiver)</span> <span className="text-red-500">*</span>
                  </Label>
                  <div ref={consigneeAnchorRef} className="relative bg-white focus-within:bg-[#F0FDFA] rounded-[5px] transition-colors">
                    {/* Backdrop autocomplete suggestion */}
                    {formData.consigneeName && consigneeSuggestions.length > 0 && consigneeSuggestions[0]?.name.toLowerCase().startsWith(formData.consigneeName.toLowerCase()) && (
                      <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-sm text-slate-300 select-none font-medium z-0 pl-[1px]">
                        <span className="opacity-0">{consigneeSuggestions[0].name.slice(0, formData.consigneeName.length)}</span>
                        <span>{consigneeSuggestions[0].name.slice(formData.consigneeName.length)}</span>
                      </div>
                    )}
                    <Input 
                      name="consigneeName" 
                      value={formData.consigneeName} 
                      onChange={handleChange} 
                      onFocus={(e) => {
                        const { matches, highlightIdx } = getPartyMatches(formData.consigneeName);
                        setConsigneeSuggestions(matches);
                        setConsigneeHighlightIndex(highlightIdx);
                        setShowConsigneeDropdown(true);
                        e.currentTarget.select();
                      }} 
                      onBlur={() => setTimeout(() => setShowConsigneeDropdown(false), 80)} 
                      onKeyDown={handleConsigneeKeyDown} 
                      placeholder="" 
                      className={`h-10 text-xs sm:text-sm xl:text-[15px] font-semibold text-slate-900 rounded-[5px] relative z-10 bg-transparent focus:bg-transparent focus-visible:bg-transparent px-2 xl:px-2.5 ${errors.consigneeName ? 'border-red-500' : 'border-slate-300/85'}`} 
                    />
                  </div>
                  {renderError('consigneeName')}

                  <PortalDropdown open={showConsigneeDropdown && consigneeSuggestions.length > 0} anchorRef={consigneeAnchorRef} maxHeight={224} minWidth={360}>
                    {consigneeSuggestions.map((suggestion, index) => {
                      const isHighlighted = index === consigneeHighlightIndex;
                      const isSelected = formData.consigneeName === suggestion.name;
                      return (
                        <div
                          key={suggestion.name}
                          onMouseDown={(e) => {
                            e.preventDefault();
                            setFormData(prev => ({
                              ...prev,
                              consigneeName: suggestion.name,
                              consigneeGst: suggestion.gst,
                              consigneePhone: suggestion.phone
                            }));
                            setShowConsigneeDropdown(false);
                            setConsigneeHighlightIndex(-1);
                          }}
                          className={`flex flex-col px-3 py-1.5 border-b border-slate-100 last:border-b-0 cursor-pointer transition-colors ${
                            isSelected
                              ? 'bg-brand-primary/10 text-brand-primary'
                              : isHighlighted
                              ? 'bg-slate-100 text-slate-900'
                              : 'hover:bg-slate-100 text-slate-800'
                          }`}
                        >
                          <span className={`text-[13px] leading-tight truncate ${isSelected ? 'font-semibold' : 'font-medium'}`}>{suggestion.name}</span>
                          {(suggestion.gst || suggestion.phone) && (
                            <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-500 font-normal truncate">
                              {suggestion.gst && <span className="font-mono">GST: {suggestion.gst}</span>}
                              {suggestion.gst && suggestion.phone && <span>•</span>}
                              {suggestion.phone && <span className="tabular-nums">Ph: {suggestion.phone}</span>}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </PortalDropdown>
                </div>
                <div className="xl:col-span-4 min-w-0 space-y-1">
                  <Label className="booking-field-label font-semibold text-slate-800 whitespace-nowrap block truncate">
                    <span className="xl:hidden">GSTIN</span>
                    <span className="hidden xl:inline">Consignee GST</span>
                  </Label>
                  <Input name="consigneeGst" value={formData.consigneeGst} onChange={handleChange} placeholder="" className="h-10 text-[11px] xl:text-xs font-mono font-semibold text-slate-900 rounded-[5px] border border-slate-300/85 uppercase px-1 xl:px-2 placeholder:text-[10px] xl:placeholder:text-[11px] tracking-tight" />
                  {renderError('consigneeGst')}
                </div>
                <div className="xl:col-span-3 min-w-0 space-y-1">
                  <Label className="booking-field-label font-semibold text-slate-800 whitespace-nowrap block truncate">Phone</Label>
                  <Input name="consigneePhone" value={formData.consigneePhone} onChange={handleChange} placeholder="" className="h-10 text-[11px] xl:text-xs font-semibold text-slate-900 rounded-[5px] border border-slate-300/85 px-1 xl:px-2 placeholder:text-[10.5px] xl:placeholder:text-xs tabular-nums" />
                  {renderError('consigneePhone')}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Section 3: Material & Parcel Details */}
        <div className={`relative !overflow-visible ${activePackagingIndex !== null || activeDescriptionIndex !== null ? "z-50" : "z-20 focus-within:z-50"}`}>
          <div className="flex items-center justify-between pb-0.5 mb-1.5 border-b border-slate-100/80">
            <div className="flex items-center gap-1.5">
              <span className="w-1 h-2.5 bg-brand-primary/40 rounded-full inline-block"></span>
              <span className="booking-section-title font-semibold text-slate-400 uppercase tracking-[0.08em]">
                3. Material & Packages Details
              </span>
            </div>
          </div>
          <div className="space-y-1.5">
            <div className="border border-slate-200/80 rounded-lg overflow-hidden">
              <div className="bg-slate-50/90 border-b border-slate-200/80 py-1.5 px-2.5 grid grid-cols-12 gap-1.5 booking-table-header font-bold uppercase text-slate-700 hidden lg:grid tracking-wider rounded-t-lg">
                <div className="col-span-1 text-right pr-1">Pkgs <span className="text-red-500">*</span></div>
                <div className="col-span-2">Packaging</div>
                <div className="col-span-3">Description <span className="text-red-500">*</span></div>
                <div className="col-span-2 text-right pr-1">Weight</div>
                <div className="col-span-1 text-center">N / W</div>
                <div className="col-span-1 text-right pr-1">Rate</div>
                <div className="col-span-2 text-right pr-10">Amount</div>
              </div>
              <div className="p-2 space-y-1.5 bg-white rounded-b-lg">
                {items.map((item, index) => (
                  <div key={index} className={`grid grid-cols-1 sm:grid-cols-6 lg:grid-cols-12 gap-1.5 items-start border-b pb-2.5 lg:border-none lg:pb-0 relative ${activePackagingIndex === index || activeDescriptionIndex === index ? "z-50" : "z-10"}`}>

                    <div className="sm:col-span-1 lg:col-span-1 relative ">
                      <Label className="booking-field-label font-semibold text-slate-800 lg:hidden">Pkgs <span className="text-red-500">*</span></Label>
                      <Input
                        ref={(el) => { pkgsInputRefs.current[index] = el; }}
                        value={item.packages}
                        onChange={(e) => handleItemChange(index, 'packages', e.target.value)}
                        placeholder=""
                        className={`h-10 text-sm xl:text-[15px] font-semibold text-slate-900 rounded-[5px] text-right tabular-nums ${errors[`item_${index}_packages`] ? 'border-red-500' : 'border-slate-300/85'}`}
                      />
                    </div>
                    <div className="sm:col-span-2 lg:col-span-2 relative " ref={el => { packagingDropdownRefs.current[index] = el; }}>
                      <Label className="booking-field-label font-semibold text-slate-800 lg:hidden">Packaging</Label>
                      <div ref={el => { packagingInputAnchorRefs.current[index] = el; }} className="relative bg-white focus-within:bg-[#F0FDFA] rounded-[5px] transition-colors">
                        {/* Backdrop autocomplete suggestion */}
                        {item.packaging && activePackagingIndex === index && packagingSuggestions.length > 0 && packagingSuggestions[0].toLowerCase().startsWith(item.packaging.toLowerCase()) && (
                          <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-sm text-slate-300 select-none font-medium z-0 pl-[1px]">
                            <span className="opacity-0">{packagingSuggestions[0].slice(0, item.packaging.length)}</span>
                            <span>{packagingSuggestions[0].slice(item.packaging.length)}</span>
                          </div>
                        )}
                        <Input
                          value={item.packaging}
                          onChange={(e) => handleItemChange(index, 'packaging', e.target.value)}
                          onFocus={(e) => { setActivePackagingIndex(index); fetchMasterSuggestions('packaging', item.packaging); e.currentTarget.select(); }}
                          onBlur={() => setTimeout(() => setActivePackagingIndex(null), 80)}
                          onKeyDown={(e) => handlePackagingKeyDown(index, e)}
                          placeholder="Bora / Bag / Roll"
                          className="h-10 text-sm xl:text-[15px] font-semibold text-slate-900 rounded-[5px] relative z-10 bg-transparent focus:bg-transparent focus-visible:bg-transparent pr-7 border border-slate-300/85"
                          autoComplete="off"
                        />
                        <PortalDropdown open={activePackagingIndex === index && packagingSuggestions.length > 0} anchorRef={{ current: packagingInputAnchorRefs.current[index] }} maxHeight={224}>
                          {packagingSuggestions.map((s, si) => {
                            const previewRate = resolveItemRate(formData.consignorName, s);
                            return (
                              <div
                                key={si}
                                onMouseDown={(e) => { e.preventDefault(); selectPackagingSuggestion(index, s); }}
                                className={`flex items-center justify-between gap-2 px-3 py-1.5 text-[13px] cursor-pointer transition-colors ${item.packaging === s ? 'bg-brand-primary/10 text-brand-primary font-semibold' : si === packagingHighlightIndex ? 'bg-slate-100 text-slate-900 font-medium' : 'hover:bg-slate-100 text-slate-800 font-normal'}`}
                              >
                                <span className="truncate">{s}</span>
                                {previewRate.source !== 'manual' && (
                                  <span
                                    className={`text-[11px] shrink-0 tabular-nums ${
                                      previewRate.source === 'client'
                                        ? 'font-semibold text-emerald-700/90'
                                        : 'font-medium text-slate-400'
                                    }`}
                                  >
                                    ₹{previewRate.rate}/{previewRate.basis === 'W' ? 'Kg' : 'Pkg'}
                                    {previewRate.source === 'client' ? ' · Client' : ''}
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </PortalDropdown>
                      </div>
                    </div>
                    <div className="sm:col-span-3 lg:col-span-3 relative " ref={el => { descriptionDropdownRefs.current[index] = el; }}>
                      <Label className="booking-field-label font-semibold text-slate-800 lg:hidden">Description <span className="text-red-500">*</span></Label>
                      <div ref={el => { descriptionInputAnchorRefs.current[index] = el; }} className="relative bg-white focus-within:bg-[#F0FDFA] rounded-[5px] transition-colors">
                        {/* Backdrop autocomplete suggestion */}
                        {item.description && activeDescriptionIndex === index && descriptionSuggestions.length > 0 && descriptionSuggestions[0].toLowerCase().startsWith(item.description.toLowerCase()) && (
                          <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-sm text-slate-300 select-none font-medium z-0 pl-[1px]">
                            <span className="opacity-0">{descriptionSuggestions[0].slice(0, item.description.length)}</span>
                            <span>{descriptionSuggestions[0].slice(item.description.length)}</span>
                          </div>
                        )}
                        <Input
                          value={item.description}
                          onChange={(e) => handleItemChange(index, 'description', e.target.value)}
                          onFocus={(e) => { setActiveDescriptionIndex(index); fetchMasterSuggestions('description', item.description); e.currentTarget.select(); }}
                          onBlur={() => setTimeout(() => setActiveDescriptionIndex(null), 80)}
                          onKeyDown={(e) => handleDescriptionKeyDown(index, e)}
                          placeholder="Hardware / Cycle / Kirana"
                          className={`h-10 text-sm xl:text-[15px] font-semibold text-slate-900 rounded-[5px] relative z-10 bg-transparent focus:bg-transparent focus-visible:bg-transparent ${errors[`item_${index}_description`] ? 'border-red-500' : 'border-slate-300/85'}`}
                          autoComplete="off"
                        />
                        <PortalDropdown open={activeDescriptionIndex === index && descriptionSuggestions.length > 0} anchorRef={{ current: descriptionInputAnchorRefs.current[index] }} maxHeight={224}>
                          {descriptionSuggestions.map((s, si) => (
                            <div
                              key={si}
                              onMouseDown={(e) => { e.preventDefault(); selectDescriptionSuggestion(index, s); }}
                              className={`flex items-center justify-between px-3 py-1.5 text-[13px] cursor-pointer transition-colors ${item.description === s ? 'bg-brand-primary/10 text-brand-primary font-semibold' : si === descriptionHighlightIndex ? 'bg-slate-100 text-slate-900 font-medium' : 'hover:bg-slate-100 text-slate-800 font-normal'}`}
                            >
                              <span className="truncate">{s}</span>
                            </div>
                          ))}
                        </PortalDropdown>
                      </div>
                    </div>
                    <div className="sm:col-span-2 lg:col-span-2 relative ">
                      <Label className="booking-field-label font-semibold text-slate-800 lg:hidden">Weight</Label>
                      <Input
                        value={item.weight}
                        onChange={(e) => handleItemChange(index, 'weight', e.target.value)}
                        placeholder="0.00"
                        className="h-10 text-xs sm:text-sm xl:text-[15px] font-semibold text-slate-900 rounded-[5px] border border-slate-300/85 text-right tabular-nums"
                      />
                    </div>
                    <div className="sm:col-span-1 lg:col-span-1 relative ">
                      <Label className="booking-field-label font-semibold text-slate-800 lg:hidden">N / W</Label>
                      <ThemeSelect
                        name="nw"
                        value={item.nw || 'N'}
                        placeholder="N"
                        onChange={(e) => handleItemChange(index, 'nw', e.target.value)}
                        options={[
                          { value: 'N', label: 'N' },
                          { value: 'W', label: 'W' }
                        ]}
                        className="h-10 text-center font-bold px-1.5 pr-6 text-sm xl:text-[15px]"
                      />
                    </div>
                    <div className="sm:col-span-1 lg:col-span-1 relative ">
                      <Label className="booking-field-label font-semibold text-slate-800 lg:hidden">Rate</Label>
                      <Input
                        value={item.rate}
                        onChange={(e) => handleItemChange(index, 'rate', e.target.value)}
                        placeholder=""
                        className="h-10 text-xs sm:text-sm xl:text-[15px] font-semibold text-slate-900 rounded-[5px] border border-slate-300/85 text-right tabular-nums"
                      />
                      {(rateSources[index] || (item.packaging.trim() && item.rate)) && (
                        <div className="flex justify-end mt-0.5">
                          <span
                            className={`text-[9px] font-bold leading-none px-1.5 py-0.5 rounded ${
                              rateSources[index] === 'client'
                                ? 'bg-emerald-50 text-emerald-700'
                                : rateSources[index] === 'default'
                                ? 'bg-teal-50 text-teal-700'
                                : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {rateSources[index] === 'client'
                              ? 'Client Rate'
                              : rateSources[index] === 'default'
                              ? 'Default'
                              : 'Manual'}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="sm:col-span-2 lg:col-span-2 relative flex items-end xl:items-center gap-1.5">
                      <div className="flex-1 min-w-0">
                        <Label className="booking-field-label font-semibold text-slate-800 lg:hidden">Amount</Label>
                        <Input
                          value={item.amount}
                          onChange={(e) => handleItemChange(index, 'amount', e.target.value)}
                          placeholder=""
                          className="h-10 text-xs sm:text-sm xl:text-[15px] font-semibold text-slate-900 rounded-[5px] border border-slate-300/85 text-right tabular-nums"
                        />
                      </div>
                      {items.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          onClick={() => deleteItem(index)}
                          className="h-10 w-8 p-0 rounded-[5px] text-slate-400 hover:text-red-600 hover:bg-red-50 shrink-0"
                          title="Remove Row"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                      {index === items.length - 1 ? (
                        <Button
                          type="button"
                          onClick={addItem}
                          className="h-10 w-10 p-0 rounded-[5px] bg-slate-50 hover:bg-brand-primary/10 text-brand-primary border border-slate-300/85 hover:border-brand-primary/40 shadow-none shrink-0 flex items-center justify-center transition-colors"
                          title="Add New Row"
                        >
                          <Plus className="w-4.5 h-4.5 stroke-[2.25]" />
                        </Button>
                      ) : items.length > 1 && (
                        <div className="w-10 shrink-0" aria-hidden="true" />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>


          </div>
        </div>

        {/* Sections 4 & 5: Side-by-Side Grid */}
        <div className="relative z-10 focus-within:z-50 !overflow-visible">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 lg:gap-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-100 items-stretch">
            {/* Section 4: Additional Details */}
            <div className="pr-0 lg:pr-3 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 pb-1 mb-1.5 border-b border-slate-100">
                  <span className="w-1 h-2.5 bg-brand-primary/40 rounded-full inline-block"></span>
                  <span className="booking-section-title font-semibold text-slate-400 uppercase tracking-[0.08em]">
                    4. Additional Details
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <Label className="booking-field-label font-semibold text-slate-800">Invoice No</Label>
                    <Input name="invoiceNo" value={formData.invoiceNo} onChange={handleChange} placeholder="" className="h-10 text-sm xl:text-[15px] font-semibold text-slate-900 rounded-[5px] border border-slate-300/85" />
                    {renderError('invoiceNo')}
                  </div>
                  <div className="space-y-1">
                    <Label className="booking-field-label font-semibold text-slate-800">Value</Label>
                    <Input name="value" value={formData.value} onChange={handleChange} placeholder="" className="h-10 text-sm xl:text-[15px] font-semibold text-slate-900 rounded-[5px] border border-slate-300/85 text-right tabular-nums" />
                    {renderError('value')}
                  </div>
                  <div className="space-y-1">
                    <Label className="booking-field-label font-semibold text-slate-800">Del. Type</Label>
                    <ThemeSelect
                      name="deliveryType"
                      value={formData.deliveryType}
                      onChange={handleChange as any}
                      options={[
                        { value: 'Godown Delivery', label: 'Godown Delivery' },
                        { value: 'Door Delivery', label: 'Door Delivery' }
                      ]}
                      className="flex h-10 w-full rounded-[5px] border border-slate-300/85 px-2.5 text-xs sm:text-sm xl:text-[15px] focus-visible:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="booking-field-label font-semibold text-slate-800">Pvt. Marka</Label>
                    <Input name="pvtMarka" value={formData.pvtMarka} onChange={handleChange} placeholder="" className="h-10 text-sm xl:text-[15px] font-semibold text-slate-900 rounded-[5px] border border-slate-300/85" />
                    {renderError('pvtMarka')}
                  </div>
                  <div className="space-y-1">
                    <Label className="booking-field-label font-semibold text-slate-800">GST Rate (%)</Label>
                    <ThemeSelect
                      name="gstRate"
                      value={formData.gstRate}
                      onChange={handleChange as any}
                      options={[
                        { value: '0', label: '0% GST' },
                        { value: '5', label: '5% GST' },
                        { value: '12', label: '12% GST' },
                        { value: '18', label: '18% GST' }
                      ]}
                      className="flex h-10 w-full rounded-[5px] border border-slate-300/85 px-2.5 text-xs sm:text-sm xl:text-[15px] focus-visible:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="booking-field-label font-semibold text-slate-800">Custom GST (%)</Label>
                    <Input
                      name="gstRate"
                      value={formData.gstRate}
                      onChange={handleChange}
                      placeholder=""
                      className="h-10 text-sm xl:text-[15px] font-semibold text-slate-900 rounded-[5px] border border-slate-300/85 text-right tabular-nums w-full"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Column 2 (Right): Section 5 + Action Buttons Stacked */}
            <div className="pt-3 lg:pt-0 pl-0 lg:pl-3 flex flex-col justify-between gap-3">
              {/* Section 5: Financial Charges (Compact) */}
              <div>
                <div className="flex items-center gap-2 pb-1 mb-1.5 border-b border-slate-100">
                  <span className="w-1 h-2.5 bg-brand-primary/40 rounded-full inline-block"></span>
                  <span className="booking-section-title font-semibold text-slate-400 uppercase tracking-[0.08em]">
                    5. Charges & Financials
                  </span>
                </div>
                <div className="space-y-2.5">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 items-end">
                    <div className="space-y-1 min-w-0">
                      <Label className="booking-field-label font-semibold text-slate-800 whitespace-nowrap block">Freight</Label>
                      <Input name="freightAmount" value={formData.freightAmount} onChange={handleChange} placeholder="0.00" className="h-10 text-xs sm:text-sm xl:text-[15px] font-semibold text-slate-900 rounded-[5px] border border-slate-300/85 text-right tabular-nums" />
                    </div>
                    <div className="space-y-1 min-w-0">
                      <Label className="booking-field-label font-semibold text-slate-800 whitespace-nowrap block">PF</Label>
                      <Input name="pf" value={formData.pf} onChange={handleChange} placeholder="0.00" className="h-10 text-xs sm:text-sm xl:text-[15px] font-semibold text-slate-900 rounded-[5px] border border-slate-300/85 text-right tabular-nums" />
                    </div>
                    <div className="space-y-1 min-w-0">
                      <Label className="booking-field-label font-semibold text-slate-800 whitespace-nowrap block" title="Labour (Hamali)">
                        <span className="xl:hidden">Hamali</span>
                        <span className="hidden xl:inline">Labour (Hamali)</span>
                      </Label>
                      <Input name="labour" value={formData.labour} onChange={handleChange} placeholder="0.00" className="h-10 text-xs sm:text-sm xl:text-[15px] font-semibold text-slate-900 rounded-[5px] border border-slate-300/85 text-right tabular-nums" />
                    </div>
                    <div className="space-y-1 min-w-0">
                      <Label className="booking-field-label font-semibold text-slate-800 whitespace-nowrap block">
                        {isManual ? 'Tempo Chg.' : 'DD Chg.'}
                      </Label>
                      <Input name="ddCharge" value={formData.ddCharge} onChange={handleChange} placeholder="0.00" className="h-10 text-xs sm:text-sm xl:text-[15px] font-semibold text-slate-900 rounded-[5px] border border-slate-300/85 text-right tabular-nums" />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-0.5 items-end">
                    <div className="space-y-1 min-w-0">
                      <Label className="booking-field-label font-semibold text-slate-800 whitespace-nowrap block" title="Local Collection">
                        <span className="xl:hidden">Local Chg.</span>
                        <span className="hidden xl:inline">Local Collection</span>
                      </Label>
                      <Input name="localCollection" value={formData.localCollection} onChange={handleChange} placeholder="0.00" className="h-10 text-xs sm:text-sm xl:text-[15px] font-semibold text-slate-900 rounded-[5px] border border-slate-300/85 text-right tabular-nums" />
                    </div>
                    <div className="space-y-1 min-w-0">
                      <Label className="booking-field-label font-semibold text-slate-800 whitespace-nowrap block">Bilty Chg.</Label>
                      <Input name="biltyCharge" value={formData.biltyCharge} onChange={handleChange} placeholder="10.00" className="h-10 text-xs sm:text-sm xl:text-[15px] font-semibold text-slate-900 rounded-[5px] border border-slate-300/85 text-right tabular-nums" />
                    </div>
                    <div className="space-y-1 min-w-0">
                      <Label className="booking-field-label font-semibold text-slate-800 whitespace-nowrap block">Total Amount</Label>
                      <div className="h-10 rounded-[5px] border border-emerald-400/80 bg-emerald-50/70 text-emerald-900 flex items-center justify-end px-3 font-bold text-[15px] tabular-nums">
                        {'\u20B9'} {totals.total.toFixed(2)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons - Sits strictly under Section 5 on the right */}
              <div className="pt-2.5 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <Button
                  variant="outline"
                  type="button"
                  onClick={() => router.back()}
                  className="h-10 px-5 rounded-[5px] border border-gray-300 hover:bg-gray-50 text-sm font-semibold text-slate-700 shadow-none transition-colors"
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  onClick={() => submitBooking('save')}
                  disabled={isLoading}
                  className="h-10 px-5 rounded-[5px] bg-white border border-gray-300 hover:bg-gray-50 text-slate-700 text-sm font-semibold shadow-none transition-colors"
                >
                  {isLoading && submitAction === 'save' ? 'Saving...' : 'Save Changes'}
                </Button>
                <Button
                  id="save-print-share-edit-btn"
                  type="button"
                  onClick={() => submitBooking('print')}
                  disabled={isLoading}
                  className="h-10 px-6 rounded-[5px] bg-brand-primary hover:bg-brand-primary-dark text-white text-sm font-bold shadow-none flex items-center gap-2 transition-all"
                >
                  {isLoading && submitAction === 'print' ? 'Printing...' : (
                    <>
                      <Printer className="w-4 h-4" /> Save & Print
                      
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>

          </div>
        {/* Closing Unified Single Sheet Card Container */}
        </div>

      </form>

    </div>
  );
}





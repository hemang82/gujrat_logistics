'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { DatePicker } from '@/components/ui/date-picker';
import { ThemeSelect } from '@/components/ui/theme-select';
import { UserCircle, FileText, Phone, Trash2, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { useUserStore } from '@/store/useUserStore';
import ConfirmDialog from '@/components/admin/ConfirmDialog';

export default function EditDriverPage() {
  const router = useRouter();
  const params = useParams();
  const id = params?.id;

  const [isLoading, setIsLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [formData, setFormData] = useState({
    name: '', bloodGroup: '', status: 'available', address: '',
    phone: '', alternatePhone: '',
    licenseNumber: '', licenseExpiry: '', aadharNumber: '', assignedVehicle: '', branch: ''
  });

  const [vehicles, setVehicles] = useState<any[]>([]);

  const { user } = useUserStore();
  const [branches, setBranches] = useState<any[]>([]);
  const [branchSearch, setBranchSearch] = useState('');
  const [showBranchDropdown, setShowBranchDropdown] = useState(false);
  const [branchHighlightIndex, setBranchHighlightIndex] = useState(-1);

  const filteredBranches = branches.filter(b => b.name.toLowerCase().includes(branchSearch.toLowerCase()));

  useEffect(() => {
    fetch('/api/admin/vehicles').then(res => res.json()).then(data => {
      setVehicles(data || []);
    }).catch(err => console.error(err));

    if (user?.role === 'logistic' || user?.role === 'superadmin') {
      fetch('/api/admin/branches')
        .then(res => res.json())
        .then(data => {
          if (data.branches) setBranches(data.branches);
        })
        .catch(err => console.error(err));
    }
  }, [user]);

  const formatDate = (dateString?: string) => {
    if (!dateString) return '';
    return new Date(dateString).toISOString().split('T')[0];
  };

  useEffect(() => {
    if (!id) return;
    const fetchDriver = async () => {
      try {
        const res = await fetch(`/api/admin/drivers/${id}`);
        if (!res.ok) throw new Error('Failed to fetch driver');
        const data = await res.json();
        
        setFormData({
          name: data.name || '',
          bloodGroup: data.bloodGroup || '',
          status: data.status || 'available',
          address: data.address || '',
          phone: data.phone || '',
          alternatePhone: data.alternatePhone || '',
          licenseNumber: data.licenseNumber || '',
          licenseExpiry: formatDate(data.licenseExpiry),
          aadharNumber: data.aadharNumber || '',
          assignedVehicle: data.assignedVehicle?._id || data.assignedVehicle || '',
          branch: data.branch?._id || data.branch || ''
        });

        // Also fetch branch name for search box if applicable
        if (data.branch) {
            fetch(`/api/admin/branches/${data.branch?._id || data.branch}`)
            .then(res => res.json())
            .then(bdata => {
                if (bdata && bdata.name) setBranchSearch(bdata.name);
            }).catch(console.error);
        }
      } catch (err: any) {
        toast.error(err.message);
      } finally {
        setFetching(false);
      }
    };
    fetchDriver();
  }, [id]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement> | { target: { name: string, value: string } }) => {
    let { name, value } = e.target;

    if (name === 'name') {
      value = value.replace(/[^a-zA-Z\s]/g, '');
    } else if (name === 'phone' || name === 'alternatePhone') {
      value = value.replace(/\D/g, '').slice(0, 10);
    } else if (name === 'licenseNumber') {
      value = value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    } else if (name === 'aadharNumber') {
      value = value.replace(/\D/g, '').slice(0, 12);
    }

    setFormData({ ...formData, [name]: value });
    if (errors[name]) {
      const newErrors = { ...errors };
      delete newErrors[name];
      setErrors(newErrors);
    }
  };

  const handleDateChange = (name: string, value: string) => {
    setFormData({ ...formData, [name]: value });
  };

  const handleBranchSearchChange = (value: string) => {
    setBranchSearch(value);
    setShowBranchDropdown(true);
    setBranchHighlightIndex(-1);
    if (!value) {
      setFormData(prev => ({ ...prev, branch: '' }));
    }
    if (errors.branch) {
      setErrors(prev => {
        const copy = { ...prev };
        delete copy.branch;
        return copy;
      });
    }
  };

  const handleBranchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Tab') {
      const firstMatch = filteredBranches[0];
      if (firstMatch && branchSearch) {
        if (firstMatch.name.toLowerCase().startsWith(branchSearch.toLowerCase())) {
          setFormData(prev => ({ ...prev, branch: firstMatch._id }));
          setBranchSearch(firstMatch.name);
          setShowBranchDropdown(false);
          setBranchHighlightIndex(-1);
          return;
        }
      }
    }

    if (!showBranchDropdown || filteredBranches.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setBranchHighlightIndex(prev => prev < filteredBranches.length - 1 ? prev + 1 : 0);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setBranchHighlightIndex(prev => prev > 0 ? prev - 1 : filteredBranches.length - 1);
    } else if (e.key === 'Enter') {
      if (branchHighlightIndex >= 0 && branchHighlightIndex < filteredBranches.length) {
        e.preventDefault();
        const selected = filteredBranches[branchHighlightIndex];
        setFormData(prev => ({ ...prev, branch: selected._id }));
        setBranchSearch(selected.name);
        setShowBranchDropdown(false);
        setBranchHighlightIndex(-1);
      }
    } else if (e.key === 'Escape') {
      setShowBranchDropdown(false);
      setBranchHighlightIndex(-1);
    }
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    
    if (!formData.name) newErrors.name = 'Please enter Driver Name';
    if (!formData.status) newErrors.status = 'Please enter Status';
    if (!formData.licenseNumber) newErrors.licenseNumber = 'Please enter License Number';

    const phoneRegex = /^[6-9]\d{9}$/;
    if (!formData.phone) {
      newErrors.phone = 'Please enter Primary Phone';
    } else if (!phoneRegex.test(formData.phone)) {
      newErrors.phone = 'Invalid 10-digit number';
    }

    if (formData.alternatePhone && !phoneRegex.test(formData.alternatePhone)) {
      newErrors.alternatePhone = 'Invalid 10-digit number';
    }

    if ((user?.role === 'logistic' || user?.role === 'superadmin') && !formData.branch) {
      newErrors.branch = 'Please assign a branch';
    }

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) {
      toast.error('Please fix validation errors');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    
    setIsLoading(true);

    try {
      const response = await fetch(`/api/admin/drivers/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        toast.success('Driver updated successfully!');
        router.push('/admin/fleet/drivers');
        router.refresh();
      } else {
        const errorData = await response.json();
        toast.error(`Failed to update driver: ${errorData.error}`);
      }
    } catch (error) {
      toast.error('An error occurred while updating the driver.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/admin/drivers/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete driver');
      
      toast.success('Driver deleted successfully');
      setDeleteConfirmOpen(false);
      router.push('/admin/fleet/drivers');
      router.refresh();
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setIsLoading(false);
    }
  }

  const ErrorText = ({ field }: { field: string }) => errors[field] ? <p className="text-red-500 text-xs mt-1 font-medium">{errors[field]}</p> : null;

  if (fetching) {
    return (
      <div className="w-full pb-8 space-y-4">
        <div className="flex items-center gap-3 bg-white px-5 py-2.5 rounded-xl border border-slate-300/90">
          <div className="h-8 w-8 bg-slate-200 rounded-lg animate-pulse" />
          <div className="space-y-1.5">
            <div className="h-4 w-44 bg-slate-200 rounded animate-pulse" />
            <div className="h-3 w-52 bg-slate-100 rounded animate-pulse" />
          </div>
        </div>
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {[1, 2].map((c) => (
            <Card key={c} className="border border-slate-300/90 shadow-none rounded-xl bg-white overflow-hidden py-0 gap-0">
              <div className="bg-slate-50/80 border-b border-slate-200 py-3 px-5">
                <div className="h-3.5 w-32 bg-slate-200 rounded animate-pulse" />
              </div>
              <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="space-y-1.5">
                    <div className="h-3 w-24 bg-slate-200 rounded animate-pulse" />
                    <div className="h-9 w-full bg-slate-100 rounded-md animate-pulse" />
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full pb-8 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between bg-white px-5 py-2.5 rounded-xl shadow-none border border-slate-300/90 gap-3">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            onClick={() => router.back()}
            variant="outline"
            className="h-8 w-8 p-0 rounded-lg border-slate-300/80 shrink-0 text-slate-600 hover:text-brand-primary hover:bg-brand-primary/10 transition-colors"
            title="Go Back"
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <h1 className="text-sm sm:text-base font-semibold text-slate-800 tracking-tight leading-tight">Edit Driver: {formData.name}</h1>
            <p className="text-[11px] text-slate-500 mt-0.5">Update driver profile and documents</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button type="button" onClick={() => setDeleteConfirmOpen(true)} variant="outline" className="h-8 px-3 rounded-lg text-red-600 border-red-200 hover:bg-red-50 text-xs font-semibold">
            <Trash2 className="w-3.5 h-3.5 mr-1.5" /> Delete
          </Button>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            const target = e.target as HTMLElement;
            if (target.tagName !== 'TEXTAREA' && (target as HTMLButtonElement).type !== 'submit') {
              e.preventDefault();
            }
          }
        }}
        className="space-y-4"
      >
        
        <Card className="border border-slate-300/90 shadow-none rounded-xl overflow-visible bg-white py-0 gap-0">
          <CardContent className="p-5 space-y-6">
            {/* Section 1: Personal Details */}
            <div className="space-y-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 uppercase tracking-wider pb-2 border-b border-slate-100">
                <span className="w-1 h-3.5 rounded-full bg-brand-primary inline-block shrink-0" />
                <span>1. Personal Details</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {(user?.role === 'logistic' || user?.role === 'superadmin') && (
                  <div className="space-y-1 relative">
                    <Label className="text-xs font-medium text-slate-600">Assign Branch <span className="text-red-500">*</span></Label>
                    <div className="relative">
                      {branchSearch && filteredBranches.length > 0 && filteredBranches[0].name.toLowerCase().startsWith(branchSearch.toLowerCase()) && (
                        <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-sm text-slate-400 select-none font-medium z-0 pl-[1px]">
                          <span className="opacity-0">{filteredBranches[0].name.slice(0, branchSearch.length)}</span>
                          <span>{filteredBranches[0].name.slice(branchSearch.length)}</span>
                        </div>
                      )}
                      <Input
                        value={branchSearch}
                        onChange={(e) => handleBranchSearchChange(e.target.value)}
                        onFocus={() => setShowBranchDropdown(true)}
                        onBlur={() => setTimeout(() => setShowBranchDropdown(false), 250)}
                        onKeyDown={handleBranchKeyDown}
                        placeholder="Search Branch..."
                        className="h-9 text-sm rounded-[6px] relative z-10 bg-transparent border-slate-300/80 focus-visible:border-brand-primary focus-visible:ring-brand-primary shadow-none"
                      />
                      {showBranchDropdown && filteredBranches.length > 0 && (
                        <div className="absolute z-50 left-0 right-0 mt-1 w-full bg-white rounded-lg border border-slate-200 p-1 shadow-lg max-h-56 overflow-y-auto">
                          {filteredBranches.map((suggestion, index) => (
                            <div
                              key={suggestion._id}
                              onMouseDown={() => {
                                setFormData(prev => ({ ...prev, branch: suggestion._id }));
                                setBranchSearch(suggestion.name);
                                setShowBranchDropdown(false);
                                setBranchHighlightIndex(-1);
                              }}
                              className={`flex flex-col px-3 py-2 text-xs font-semibold rounded-md cursor-pointer transition-colors ${index === branchHighlightIndex
                                  ? 'bg-brand-primary/10 text-brand-primary'
                                  : 'hover:bg-slate-50 text-slate-800'
                                }`}
                            >
                              <span>{suggestion.name}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <ErrorText field="branch" />
                  </div>
                )}

                <div className="space-y-1">
                  <Label className="text-xs font-medium text-slate-600">Full Name <span className="text-red-500">*</span></Label>
                  <Input name="name" placeholder="Driver's Full Name" value={formData.name} onChange={handleChange} className={`h-9 bg-white rounded-[6px] text-sm shadow-none ${errors.name ? 'border-red-500 focus-visible:ring-red-500' : 'border-slate-300/80 focus-visible:border-brand-primary focus-visible:ring-brand-primary'}`} />
                  <ErrorText field="name" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-medium text-slate-600">Status <span className="text-red-500">*</span></Label>
                  <ThemeSelect 
                    name="status" 
                    value={formData.status} 
                    onChange={handleChange as any} 
                    options={[
                      { value: 'available', label: 'Available' },
                      { value: 'on-trip', label: 'On Trip' },
                      { value: 'on-leave', label: 'On Leave' },
                      { value: 'inactive', label: 'Inactive' }
                    ]}
                    className={`flex w-full h-9 rounded-[6px] bg-white border px-3 text-sm focus-visible:outline-none focus-visible:ring-1 shadow-none ${errors.status ? 'border-red-500 focus-visible:ring-red-500' : 'border-slate-300/80 focus-visible:border-brand-primary focus-visible:ring-brand-primary'}`}
                  />
                  <ErrorText field="status" />
                </div>
                <div className="space-y-1 md:col-span-2 lg:col-span-3">
                  <Label className="text-xs font-medium text-slate-600">Residential Address</Label>
                  <textarea name="address" rows={2} placeholder="Full address" value={formData.address} onChange={handleChange} className="flex w-full rounded-[6px] bg-white border border-slate-300/80 p-2.5 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:border-brand-primary focus-visible:ring-brand-primary shadow-none resize-none" />
                </div>
              </div>
            </div>

            {/* Section 2: Contact Information */}
            <div className="space-y-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 uppercase tracking-wider pb-2 border-b border-slate-100">
                <span className="w-1 h-3.5 rounded-full bg-brand-primary inline-block shrink-0" />
                <span>2. Contact Information</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label className="text-xs font-medium text-slate-600">Primary Phone <span className="text-red-500">*</span></Label>
                  <Input name="phone" placeholder="10-digit mobile number" value={formData.phone} onChange={handleChange} className={`h-9 bg-white rounded-[6px] text-sm shadow-none ${errors.phone ? 'border-red-500 focus-visible:ring-red-500' : 'border-slate-300/80 focus-visible:border-brand-primary focus-visible:ring-brand-primary'}`} />
                  <ErrorText field="phone" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-medium text-slate-600">Emergency Phone</Label>
                  <Input name="alternatePhone" placeholder="Emergency contact number" value={formData.alternatePhone} onChange={handleChange} className={`h-9 bg-white rounded-[6px] text-sm shadow-none ${errors.alternatePhone ? 'border-red-500 focus-visible:ring-red-500' : 'border-slate-300/80 focus-visible:border-brand-primary focus-visible:ring-brand-primary'}`} />
                  <ErrorText field="alternatePhone" />
                </div>
              </div>
            </div>

            {/* Section 3: License & KYC */}
            <div className="space-y-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 uppercase tracking-wider pb-2 border-b border-slate-100">
                <span className="w-1 h-3.5 rounded-full bg-brand-primary inline-block shrink-0" />
                <span>3. License &amp; KYC</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <Label className="text-xs font-medium text-slate-600">Driving License Number <span className="text-red-500">*</span></Label>
                  <Input name="licenseNumber" placeholder="DL Number" value={formData.licenseNumber} onChange={handleChange} className={`h-9 bg-white rounded-[6px] text-sm shadow-none uppercase ${errors.licenseNumber ? 'border-red-500 focus-visible:ring-red-500' : 'border-slate-300/80 focus-visible:border-brand-primary focus-visible:ring-brand-primary'}`} />
                  <ErrorText field="licenseNumber" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-medium text-slate-600">License Expiry Date</Label>
                  <DatePicker value={formData.licenseExpiry} onChange={(date) => handleDateChange('licenseExpiry', date)} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-medium text-slate-600">Aadhar Card Number</Label>
                  <Input name="aadharNumber" placeholder="12-digit Aadhar" value={formData.aadharNumber} onChange={handleChange} className="h-9 bg-white rounded-[6px] text-sm border-slate-300/80 focus-visible:border-brand-primary focus-visible:ring-brand-primary shadow-none" />
                </div>
              </div>
            </div>
          </CardContent>

          {/* Action Buttons */}
          <div className="flex justify-end gap-2.5 px-5 py-3.5 border-t border-slate-200 bg-slate-50/50 rounded-b-xl">
            <Button variant="outline" type="button" onClick={() => router.back()} className="h-9 px-4 rounded-lg border-slate-300 text-xs font-medium">
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading} className="h-9 px-5 rounded-lg bg-brand-primary hover:bg-brand-primary-dark text-white shadow-none text-xs font-semibold transition-all">
              {isLoading ? 'Updating...' : 'Update Driver'}
            </Button>
          </div>
        </Card>

      </form>

      <ConfirmDialog
        isOpen={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        onConfirm={handleDelete}
        title="Delete Driver?"
        description="Are you sure you want to delete this driver? This action cannot be undone and will permanently remove this driver profile and logs from the system."
        confirmText={isLoading ? 'Deleting...' : 'Yes, delete it'}
        cancelText="Cancel"
        variant="danger"
        isLoading={isLoading}
        closeOnConfirm={false}
      />
    </div>
  );
}

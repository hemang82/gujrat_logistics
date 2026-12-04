'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { DatePicker } from '@/components/ui/date-picker';
import { ThemeSelect } from '@/components/ui/theme-select';
import { Truck, FileText, UserCircle, Trash2, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { useUserStore } from '@/store/useUserStore';
import ConfirmDialog from '@/components/admin/ConfirmDialog';

export default function EditVehiclePage() {
  const router = useRouter();
  const params = useParams();
  const id = params?.id;

  const [isLoading, setIsLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [formData, setFormData] = useState({
    vehicleNumber: '', type: '', capacity: '', make: '', model: '', status: 'available',
    rcNumber: '', rcExpiry: '', insuranceExpiry: '', fitnessExpiry: '', nationalPermitExpiry: '',
    ownerName: '', ownerPhone: '', assignedDriver: '', branch: ''
  });

  const [drivers, setDrivers] = useState<any[]>([]);

  const { user } = useUserStore();
  const [branches, setBranches] = useState<any[]>([]);
  const [branchSearch, setBranchSearch] = useState('');
  const [showBranchDropdown, setShowBranchDropdown] = useState(false);
  const [branchHighlightIndex, setBranchHighlightIndex] = useState(-1);

  const filteredBranches = branches.filter(b => b.name.toLowerCase().includes(branchSearch.toLowerCase()));

  useEffect(() => {
    fetch('/api/admin/drivers').then(res => res.json()).then(data => {
      setDrivers(data || []);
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
    const fetchVehicle = async () => {
      try {
        const res = await fetch(`/api/admin/vehicles/${id}`);
        if (!res.ok) throw new Error('Failed to fetch vehicle');
        const data = await res.json();
        
        setFormData({
          vehicleNumber: data.vehicleNumber || '',
          type: data.type || '',
          capacity: data.capacity || '',
          make: data.make || '',
          model: data.model || '',
          status: data.status || 'available',
          rcNumber: data.rcNumber || '',
          rcExpiry: formatDate(data.rcExpiry),
          insuranceExpiry: formatDate(data.insuranceExpiry),
          fitnessExpiry: formatDate(data.fitnessExpiry),
          nationalPermitExpiry: formatDate(data.nationalPermitExpiry),
          ownerName: data.ownerName || '',
          ownerPhone: data.ownerPhone || '',
          assignedDriver: data.assignedDriver?._id || data.assignedDriver || '',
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
    fetchVehicle();
  }, [id]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement> | { target: { name: string, value: string } }) => {
    let { name, value } = e.target;

    if (name === 'vehicleNumber' || name === 'rcNumber') {
      value = value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    } else if (name === 'ownerPhone') {
      value = value.replace(/\D/g, '').slice(0, 10);
    } else if (name === 'ownerName') {
      value = value.replace(/[^a-zA-Z\s]/g, '');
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
    
    if (!formData.vehicleNumber) newErrors.vehicleNumber = 'Please enter Vehicle Number';
    if (!formData.type) newErrors.type = 'Please enter Vehicle Type';
    if (!formData.capacity) newErrors.capacity = 'Please enter Capacity';
    if (!formData.status) newErrors.status = 'Please enter Status';

    const phoneRegex = /^[6-9]\d{9}$/;
    if (formData.ownerPhone && !phoneRegex.test(formData.ownerPhone)) {
      newErrors.ownerPhone = 'Invalid 10-digit number';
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
      const response = await fetch(`/api/admin/vehicles/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        toast.success('Vehicle updated successfully!');
        router.push('/admin/fleet/vehicles');
        router.refresh();
      } else {
        const errorData = await response.json();
        toast.error(`Failed to update vehicle: ${errorData.error}`);
      }
    } catch (error) {
      toast.error('An error occurred while updating the vehicle.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/admin/vehicles/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete vehicle');
      
      toast.success('Vehicle deleted successfully');
      setDeleteConfirmOpen(false);
      router.push('/admin/fleet/vehicles');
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
        <Card className="border border-slate-300/90 shadow-none rounded-xl bg-white overflow-hidden py-0 gap-0">
          <div className="bg-slate-50/80 border-b border-slate-200 py-3 px-5">
            <div className="h-3.5 w-36 bg-slate-200 rounded animate-pulse" />
          </div>
          <div className="p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
            {Array.from({ length: 9 }).map((_, i) => (
              <div key={i} className="space-y-1.5">
                <div className="h-3 w-24 bg-slate-200 rounded animate-pulse" />
                <div className="h-9 w-full bg-slate-100 rounded-md animate-pulse" />
              </div>
            ))}
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="w-full pb-8 space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-white px-5 py-2.5 rounded-xl shadow-none border border-slate-300/90 gap-3">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.back()}
            className="h-8 w-8 p-0 rounded-lg border-slate-300/80 shrink-0 text-slate-600 hover:text-brand-primary"
            title="Back"
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <h1 className="text-sm sm:text-base font-semibold text-slate-800 tracking-tight leading-tight">Edit Vehicle: {formData.vehicleNumber}</h1>
            <p className="text-[11px] text-slate-500 mt-0.5">Update vehicle details and documents</p>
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
        
        {/* Unified Single Card */}
        <Card className="border border-slate-300/90 shadow-none rounded-xl overflow-visible bg-white py-0 gap-0">
          <CardContent className="p-5 space-y-6">
            {/* Section 1: Core Details */}
            <div className="space-y-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 uppercase tracking-wider pb-2 border-b border-slate-100">
                <span className="w-1 h-3.5 rounded-full bg-brand-primary inline-block shrink-0" />
                <span>1. Vehicle Core Details</span>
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
                  <Label className="text-xs font-medium text-slate-600">Vehicle Number <span className="text-red-500">*</span></Label>
                  <Input name="vehicleNumber" placeholder="GJ01XX1234" value={formData.vehicleNumber} onChange={handleChange} className={`h-9 bg-white rounded-[6px] text-sm shadow-none uppercase ${errors.vehicleNumber ? 'border-red-500 focus-visible:ring-red-500' : 'border-slate-300/80 focus-visible:border-brand-primary focus-visible:ring-brand-primary'}`} />
                  <ErrorText field="vehicleNumber" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-medium text-slate-600">Vehicle Type <span className="text-red-500">*</span></Label>
                  <ThemeSelect 
                    name="type" 
                    value={formData.type} 
                    onChange={handleChange as any} 
                    options={[
                      { value: 'Open', label: 'Open' },
                      { value: 'Container', label: 'Container' },
                      { value: 'Trailer', label: 'Trailer' },
                      { value: 'LCV', label: 'LCV' }
                    ]}
                    placeholder="Select Type"
                    className={`flex w-full h-9 rounded-[6px] bg-white border px-3 text-sm focus-visible:outline-none focus-visible:ring-1 shadow-none ${errors.type ? 'border-red-500 focus-visible:ring-red-500' : 'border-slate-300/80 focus-visible:border-brand-primary focus-visible:ring-brand-primary'}`}
                  />
                  <ErrorText field="type" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-medium text-slate-600">Capacity <span className="text-red-500">*</span></Label>
                  <Input name="capacity" placeholder="e.g. 10 Ton" value={formData.capacity} onChange={handleChange} className={`h-9 bg-white rounded-[6px] text-sm shadow-none ${errors.capacity ? 'border-red-500 focus-visible:ring-red-500' : 'border-slate-300/80 focus-visible:border-brand-primary focus-visible:ring-brand-primary'}`} />
                  <ErrorText field="capacity" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-medium text-slate-600">Make (Brand)</Label>
                  <Input name="make" placeholder="e.g. Tata, Ashok Leyland" value={formData.make} onChange={handleChange} className="h-9 bg-white rounded-[6px] text-sm border-slate-300/80 focus-visible:border-brand-primary focus-visible:ring-brand-primary shadow-none" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-medium text-slate-600">Model</Label>
                  <Input name="model" placeholder="e.g. Signa 5530" value={formData.model} onChange={handleChange} className="h-9 bg-white rounded-[6px] text-sm border-slate-300/80 focus-visible:border-brand-primary focus-visible:ring-brand-primary shadow-none" />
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
                      { value: 'maintenance', label: 'Under Maintenance' }
                    ]}
                    className={`flex w-full h-9 rounded-[6px] bg-white border px-3 text-sm focus-visible:outline-none focus-visible:ring-1 shadow-none ${errors.status ? 'border-red-500 focus-visible:ring-red-500' : 'border-slate-300/80 focus-visible:border-brand-primary focus-visible:ring-brand-primary'}`}
                  />
                </div>
              </div>
            </div>

            {/* Section 2: Documentation Details */}
            <div className="space-y-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 uppercase tracking-wider pb-2 border-b border-slate-100">
                <span className="w-1 h-3.5 rounded-full bg-brand-primary inline-block shrink-0" />
                <span>2. Compliance &amp; Documents</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <Label className="text-xs font-medium text-slate-600">RC Number</Label>
                  <Input name="rcNumber" placeholder="Please enter RC number" value={formData.rcNumber} onChange={handleChange} className="h-9 bg-white rounded-[6px] text-sm border-slate-300/80 focus-visible:border-brand-primary focus-visible:ring-brand-primary shadow-none" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-medium text-slate-600">RC Expiry Date</Label>
                  <DatePicker value={formData.rcExpiry} onChange={(date) => handleDateChange('rcExpiry', date)} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-medium text-slate-600">Insurance Expiry Date</Label>
                  <DatePicker value={formData.insuranceExpiry} onChange={(date) => handleDateChange('insuranceExpiry', date)} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-medium text-slate-600">Fitness Expiry Date</Label>
                  <DatePicker value={formData.fitnessExpiry} onChange={(date) => handleDateChange('fitnessExpiry', date)} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-medium text-slate-600">National Permit Expiry</Label>
                  <DatePicker value={formData.nationalPermitExpiry} onChange={(date) => handleDateChange('nationalPermitExpiry', date)} />
                </div>
              </div>
            </div>

            {/* Section 3: Ownership Details */}
            <div className="space-y-3.5">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 uppercase tracking-wider">
                  <span className="w-1 h-3.5 rounded-full bg-brand-primary inline-block shrink-0" />
                  <span>3. Ownership Details (Optional)</span>
                </div>
                <span className="text-[11px] text-slate-400 hidden sm:inline">If the vehicle is attached or hired</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label className="text-xs font-medium text-slate-600">Owner Name</Label>
                  <Input name="ownerName" placeholder="Owner's full name" value={formData.ownerName} onChange={handleChange} className="h-9 bg-white rounded-[6px] text-sm border-slate-300/80 focus-visible:border-brand-primary focus-visible:ring-brand-primary shadow-none" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-medium text-slate-600">Owner Phone</Label>
                  <Input name="ownerPhone" placeholder="10-digit mobile number" value={formData.ownerPhone} onChange={handleChange} className={`h-9 bg-white rounded-[6px] text-sm shadow-none ${errors.ownerPhone ? 'border-red-500 focus-visible:ring-red-500' : 'border-slate-300/80 focus-visible:border-brand-primary focus-visible:ring-brand-primary'}`} />
                  <ErrorText field="ownerPhone" />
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
              {isLoading ? 'Updating...' : 'Update Vehicle'}
            </Button>
          </div>
        </Card>

      </form>

      <ConfirmDialog
        isOpen={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        onConfirm={handleDelete}
        title="Delete Vehicle?"
        description="Are you sure you want to delete this vehicle? This action cannot be undone and will permanently remove this vehicle details and logs from the system."
        confirmText={isLoading ? 'Deleting...' : 'Yes, delete it'}
        cancelText="Cancel"
        variant="danger"
        isLoading={isLoading}
        closeOnConfirm={false}
      />
    </div>
  );
}

import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import connectToDatabase from '@/lib/db';
import Driver from '@/models/Driver';
import Vehicle from '@/models/Vehicle';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Plus, Search, Users, AlertTriangle, Phone, Contact, IdCard, CalendarClock, CarFront } from 'lucide-react';
import Link from 'next/link';
import ListActions from '@/components/admin/ListActions';
import StatusFilter from '@/components/admin/StatusFilter';
import { formatDate } from '@/lib/dateUtils';

export const dynamic = 'force-dynamic';

export default async function DriversPage({ searchParams }: { searchParams: Promise<{ search?: string; status?: string }> }) {
  await getServerSession(authOptions);
  await connectToDatabase();
  
  const resolvedParams = await searchParams;
  const search = resolvedParams?.search || '';
  const statusFilter = resolvedParams?.status || '';
  
  const session = await getServerSession(authOptions);
  const query: any = { isDeleted: { $ne: true } };
  if (session && (session.user as any).role === 'logistic') {
    query.logisticId = (session.user as any).id;
  } else if (session && (session.user as any).logisticId) {
    query.logisticId = (session.user as any).logisticId;
  }

  if (session && ((session.user as any).role === 'branch_user' || (session.user as any).role === 'branch')) {
    query.branch = (session.user as any).branchId || (session.user as any).branch;
  }
  if (statusFilter) {
    query.status = statusFilter;
  }
  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { phone: { $regex: search, $options: 'i' } },
      { licenseNumber: { $regex: search, $options: 'i' } }
    ];
  }

  const drivers = await Driver.find(query).populate('assignedVehicle', 'vehicleNumber type').populate('branch', 'name').sort({ createdAt: -1 }).lean();

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'available': return <span className="bg-green-50 text-brand-success border border-green-200 px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider">Available</span>;
      case 'on-trip': return <span className="bg-blue-50 text-brand-info border border-blue-200 px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider">On Trip</span>;
      case 'on-leave': return <span className="bg-yellow-50 text-yellow-700 border border-yellow-200 px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider">On Leave</span>;
      case 'inactive': return <span className="bg-gray-50 text-gray-600 border border-gray-200 px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider">Inactive</span>;
      default: return <span className="bg-gray-50 text-gray-600 border border-gray-200 px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider">{status}</span>;
    }
  };

  return (
    <div className="w-full pb-6">
      <Card className="border border-slate-300/90 shadow-none rounded-xl bg-white overflow-visible py-0 gap-0">
        {/* Line 1: Unified Title & Primary Action */}
        <div className="flex flex-row justify-between items-center px-5 py-2.5 border-b border-slate-200 bg-white rounded-t-xl gap-3">
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-semibold text-slate-800 tracking-tight leading-tight flex items-center gap-2">
              <Contact className="w-4 h-4 text-brand-primary shrink-0" />
              <span>Drivers Directory</span>
            </h1>
            <p className="text-[11px] text-slate-500 font-normal leading-tight mt-0.5 truncate">
              Manage all your drivers, helpers, and their licenses
            </p>
          </div>
          <Link href="/admin/fleet/drivers/new" className="shrink-0">
            <Button className="bg-brand-primary hover:bg-brand-primary-dark text-white h-9 px-3.5 rounded-lg text-xs font-semibold shadow-none flex items-center gap-1.5 transition-all">
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Add New Driver</span>
              <span className="sm:hidden">Add</span>
            </Button>
          </Link>
        </div>

        {/* Line 2: Slim Filter Strip */}
        <div className="border-b border-slate-200 px-5 py-2 bg-slate-50/70 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
          <span className="text-xs font-medium text-slate-500 hidden sm:inline-block tabular-nums">
            Showing <span className="font-semibold text-slate-700">{drivers.length}</span> Drivers
          </span>
          <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto items-stretch sm:items-center">
            <StatusFilter
              paramName="status"
              placeholder="All Status"
              options={[
                { value: 'available', label: 'Available' },
                { value: 'on-trip', label: 'On Trip' },
                { value: 'on-leave', label: 'On Leave' },
                { value: 'inactive', label: 'Inactive' },
              ]}
            />
            <form className="relative w-full sm:w-64">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                name="search"
                defaultValue={search}
                placeholder="Search name, phone, or license..."
                className="w-full pl-8 pr-3 h-8 border border-slate-300/80 rounded-[6px] focus:outline-none focus:ring-1 focus:ring-brand-primary focus:border-brand-primary text-xs bg-white"
              />
            </form>
          </div>
        </div>
        
        <CardContent className="p-0 rounded-b-xl overflow-hidden">
          
          {drivers.length === 0 ? (
            <div className="p-12 text-center text-gray-500">
              <div className="flex flex-col items-center justify-center">
                <Contact className="w-16 h-16 text-gray-200 mb-4" />
                <p className="text-lg font-semibold text-slate-700">No drivers found.</p>
                <p className="text-sm mt-1">Click 'Add New Driver' to register your first driver.</p>
              </div>
            </div>
          ) : (
            <>
              {/* DESKTOP TABLE VIEW */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[800px]">
                  <thead>
                    <tr className="bg-brand-primary/[0.06] text-slate-800 text-[11px] font-semibold uppercase tracking-wider border-b border-brand-primary/20 divide-x divide-brand-primary/15 whitespace-nowrap">
                      <th className="py-2.5 px-3.5 w-16 text-center">Sr.</th>
                      <th className="py-2.5 px-3.5 w-[30%]">Driver Details</th>
                      <th className="py-2.5 px-3.5 w-[25%]">License & KYC</th>
                      {(session?.user as any)?.role === 'logistic' && (
                        <th className="py-2.5 px-3.5 w-[15%]">Branch</th>
                      )}
                      <th className="py-2.5 px-3.5 w-[15%]">Current Status</th>
                      <th className="py-2.5 px-3.5 w-[20%]">Assigned Vehicle</th>
                      <th className="py-2.5 px-3.5 w-[10%] text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/80 text-[13px]">
                    {drivers.map((d: any, index: number) => {
                      const isLicenseExpiring = d.licenseExpiry && new Date(d.licenseExpiry) < new Date(Date.now() + 30*24*60*60*1000);
                      return (
                        <tr key={d._id.toString()} className="odd:bg-white even:bg-slate-50/40 hover:bg-emerald-50/40 transition-colors divide-x divide-slate-200/60">
                          <td className="py-2.5 px-3.5 text-center font-medium text-xs text-slate-600 tabular-nums">{index + 1}</td>
                          <td className="px-4 py-3.5 align-middle">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-full bg-brand-secondary/10 flex items-center justify-center text-brand-secondary font-bold shrink-0">
                                {d.name.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <p className="font-bold text-gray-900 text-sm">{d.name}</p>
                                <div className="flex items-center gap-1.5 text-[11px] text-gray-500 font-medium mt-0.5">
                                  <Phone className="w-3 h-3 text-gray-400" /> {d.phone}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 align-middle">
                            <p className="font-bold tracking-wide text-gray-800 text-sm">{d.licenseNumber || 'N/A'}</p>
                            <div className="flex items-center gap-2 mt-1">
                              {isLicenseExpiring ? (
                                <div className="flex items-center gap-1 text-red-600 text-[10px] font-bold bg-red-50 px-2 py-0.5 rounded border border-red-100 uppercase">
                                  <AlertTriangle className="w-3 h-3" /> Expiring Soon
                                </div>
                              ) : (
                                d.licenseExpiry && <p className="text-[10px] text-green-600 font-bold bg-green-50 px-2 py-0.5 rounded border border-green-100 uppercase tracking-wider">Valid</p>
                              )}
                            </div>
                          </td>
                          {(session?.user as any)?.role === 'logistic' && (
                            <td className="px-4 py-3.5 align-middle">
                              {d.branch ? (
                                <span className="font-semibold text-gray-800 text-sm">{d.branch.name}</span>
                              ) : (
                                <span className="text-[11px] font-semibold px-2 py-1 bg-gray-100 text-gray-500 rounded-md border border-gray-200">Unassigned</span>
                              )}
                            </td>
                          )}
                          <td className="px-4 py-3.5 align-middle">
                            {getStatusBadge(d.status)}
                          </td>
                          <td className="px-4 py-3.5 align-middle">
                            {d.assignedVehicle ? (
                              <div>
                                <p className="text-sm font-bold text-gray-800 uppercase tracking-wide">{d.assignedVehicle.vehicleNumber}</p>
                                <p className="text-[11px] text-gray-500 font-medium">{d.assignedVehicle.type}</p>
                              </div>
                            ) : (
                              <span className="text-[11px] font-semibold px-2 py-1 bg-gray-100 text-gray-500 rounded-md border border-gray-200">Unassigned</span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 align-middle text-right">
                            <ListActions 
                              id={d._id.toString()} 
                              moduleName="drivers" 
                              viewUrl={`/admin/fleet/drivers/${d._id}`}
                              editUrl={`/admin/fleet/drivers/${d._id}/edit`} 
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* MOBILE CARD VIEW */}
              <div className="md:hidden flex flex-col gap-2 p-3 bg-gray-50/50">
                {drivers.map((d: any) => {
                  const isLicenseExpiring = d.licenseExpiry && new Date(d.licenseExpiry) < new Date(Date.now() + 30*24*60*60*1000);
                  
                  return (
                    <div key={d._id.toString()} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden relative">
                      {/* Top Bar - Status */}
                      <div className="bg-gray-50/50 px-3 py-2 border-b border-gray-50 flex justify-between items-center">
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4 text-brand-secondary" />
                          {getStatusBadge(d.status)}
                        </div>
                        {isLicenseExpiring && (
                          <div className="flex items-center gap-1 text-red-600 text-xs font-bold bg-red-50 px-1.5 py-1 rounded border border-red-100 uppercase">
                            <AlertTriangle className="w-3 h-3" /> Alert
                          </div>
                        )}
                      </div>

                      {/* Main Info */}
                      <div className="p-3">
                        <div className="flex justify-between items-start mb-2">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full bg-brand-secondary/10 flex items-center justify-center text-brand-secondary font-bold text-sm shrink-0">
                              {d.name.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <h3 className="text-sm font-black text-gray-800 mb-0.5">{d.name}</h3>
                              <p className="text-xs text-gray-500 font-medium flex items-center gap-1">
                                <Phone className="w-3 h-3 text-brand-secondary/70" />
                                {d.phone}
                              </p>
                            </div>
                          </div>
                        </div>

                        {(session?.user as any)?.role === 'logistic' && (
                          <div className="mb-2 px-2.5">
                            <p className="text-[10px] text-gray-500 mb-0.5 uppercase font-bold tracking-wider">Branch</p>
                            <p className="text-sm font-semibold text-gray-800">{d.branch?.name || <span className="text-gray-400 font-medium text-xs">Unassigned</span>}</p>
                          </div>
                        )}

                        {/* Details Grid */}
                        <div className="grid grid-cols-2 gap-y-2 gap-x-2 text-xs bg-gray-50/50 rounded-lg p-2.5 border border-gray-50 mb-2">
                          <div>
                            <p className="text-gray-400 text-xs uppercase font-bold mb-0.5">Vehicle</p>
                            {d.assignedVehicle ? (
                              <div className="flex items-center gap-1 text-gray-800 font-bold text-xs uppercase tracking-wide">
                                <CarFront className="w-3 h-3 text-gray-400" />
                                <span className="truncate">{d.assignedVehicle.vehicleNumber}</span>
                              </div>
                            ) : (
                              <p className="text-xs text-gray-400 font-medium">Unassigned</p>
                            )}
                          </div>
                          
                          <div>
                            <p className="text-gray-400 text-xs uppercase font-bold mb-0.5">License</p>
                            <div className="space-y-0.5">
                              <p className="font-bold text-brand-secondary tracking-wider text-xs flex items-center gap-1">
                                <IdCard className="w-3 h-3" />
                                {d.licenseNumber || 'N/A'}
                              </p>
                              <p className={`font-medium text-[9px] flex items-center gap-1 mt-0.5 ${isLicenseExpiring ? 'text-red-600' : 'text-gray-500'}`}>
                                <CalendarClock className={`w-2.5 h-2.5 ${isLicenseExpiring ? 'text-red-500' : 'text-gray-400'}`} />
                                Exp: {formatDate(d.licenseExpiry)}
                              </p>
                            </div>
                          </div>
                        </div>
                        
                        {/* Actions */}
                        <div className="flex justify-end pt-1 border-t border-gray-50">
                          <ListActions 
                            id={d._id.toString()} 
                            moduleName="drivers" 
                            viewUrl={`/admin/fleet/drivers/${d._id}`}
                            editUrl={`/admin/fleet/drivers/${d._id}/edit`} 
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

        </CardContent>
      </Card>
    </div>
  );
}




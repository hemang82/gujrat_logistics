import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import connectToDatabase from '@/lib/db';
import Vehicle from '@/models/Vehicle';
import Driver from '@/models/Driver';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Plus, Search, Truck, AlertTriangle, FileText, CalendarClock, ShieldAlert, CircleUserRound } from 'lucide-react';
import Link from 'next/link';
import ListActions from '@/components/admin/ListActions';
import StatusFilter from '@/components/admin/StatusFilter';
import { formatDate } from '@/lib/dateUtils';

export const dynamic = 'force-dynamic';

export default async function VehiclesPage({ searchParams }: { searchParams: Promise<{ search?: string; status?: string }> }) {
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
      { vehicleNumber: { $regex: search, $options: 'i' } },
      { type: { $regex: search, $options: 'i' } }
    ];
  }

  const vehicles = await Vehicle.find(query).populate('assignedDriver', 'name phone').populate('branch', 'name').sort({ createdAt: -1 }).lean();

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'available': return <span className="bg-green-50 text-brand-success border border-green-200 px-2 py-0.5 rounded text-xs font-bold uppercase">Available</span>;
      case 'on-trip': return <span className="bg-blue-50 text-brand-info border border-blue-200 px-2 py-0.5 rounded text-xs font-bold uppercase">On Trip</span>;
      case 'maintenance': return <span className="bg-red-50 text-red-600 border border-red-200 px-2 py-0.5 rounded text-xs font-bold uppercase">Maintenance</span>;
      default: return <span className="bg-gray-50 text-gray-600 border border-gray-200 px-2 py-0.5 rounded text-xs font-bold uppercase">{status}</span>;
    }
  };

  return (
    <div className="w-full pb-6">
      <Card className="border border-slate-300/90 shadow-none rounded-xl bg-white overflow-visible py-0 gap-0">
        {/* Line 1: Unified Title & Primary Action */}
        <div className="flex flex-row justify-between items-center px-5 py-2.5 border-b border-slate-200 bg-white rounded-t-xl gap-3">
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-semibold text-slate-800 tracking-tight leading-tight flex items-center gap-2">
              <Truck className="w-4 h-4 text-brand-primary shrink-0" />
              <span>Vehicles Directory</span>
            </h1>
            <p className="text-[11px] text-slate-500 font-normal leading-tight mt-0.5 truncate">
              Manage all your transport vehicles and their documents
            </p>
          </div>
          <Link href="/admin/fleet/vehicles/new" className="shrink-0">
            <Button className="bg-brand-primary hover:bg-brand-primary-dark text-white h-9 px-3.5 rounded-lg text-xs font-semibold shadow-none flex items-center gap-1.5 transition-all">
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Add New Vehicle</span>
              <span className="sm:hidden">Add</span>
            </Button>
          </Link>
        </div>

        {/* Line 2: Slim Filter Strip */}
        <div className="border-b border-slate-200 px-5 py-2 bg-slate-50/70 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
          <span className="text-xs font-medium text-slate-500 hidden sm:inline-block tabular-nums">
            Showing <span className="font-semibold text-slate-700">{vehicles.length}</span> Vehicles
          </span>
          <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto items-stretch sm:items-center">
            <StatusFilter
              paramName="status"
              placeholder="All Status"
              options={[
                { value: 'available', label: 'Available' },
                { value: 'on-trip', label: 'On Trip' },
                { value: 'maintenance', label: 'Maintenance' },
              ]}
            />
            <form className="relative w-full sm:w-64">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                name="search"
                defaultValue={search}
                placeholder="Search by RC number or type..."
                className="w-full pl-8 pr-3 h-8 border border-slate-300/80 rounded-[6px] focus:outline-none focus:ring-1 focus:ring-brand-primary focus:border-brand-primary text-xs bg-white"
              />
            </form>
          </div>
        </div>
        
        <CardContent className="p-0 rounded-b-xl overflow-hidden">
          
          {vehicles.length === 0 ? (
            <div className="p-12 text-center text-gray-500">
              <div className="flex flex-col items-center justify-center">
                <Truck className="w-16 h-16 text-gray-200 mb-4" />
                <p className="text-lg font-semibold text-slate-700">No vehicles found.</p>
                <p className="text-sm mt-1">Click 'Add New Vehicle' to register your first vehicle.</p>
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
                      <th className="py-2.5 px-3.5">Vehicle Details</th>
                      <th className="py-2.5 px-3.5">Type & Capacity</th>
                      {(session?.user as any)?.role === 'logistic' && (
                        <th className="py-2.5 px-3.5">Branch</th>
                      )}
                      <th className="py-2.5 px-3.5">Current Status</th>
                      <th className="py-2.5 px-3.5">Assigned Driver</th>
                      <th className="py-2.5 px-3.5">Doc Expiry</th>
                      <th className="py-2.5 px-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/80 text-[13px]">
                    {vehicles.map((v: any, index: number) => {
                      const isInsuranceExpiring = v.insuranceExpiry && new Date(v.insuranceExpiry) < new Date(Date.now() + 30*24*60*60*1000);
                      return (
                        <tr key={v._id.toString()} className="odd:bg-white even:bg-slate-50/40 hover:bg-emerald-50/40 transition-colors divide-x divide-slate-200/60">
                          <td className="py-2.5 px-3.5 text-center font-medium text-xs text-slate-600 tabular-nums">{index + 1}</td>
                          <td className="py-2.5 px-3.5">
                            <Link href={`/admin/fleet/vehicles/${v._id}`} className="font-semibold text-brand-primary text-sm tracking-wide hover:underline">
                              {v.vehicleNumber}
                            </Link>
                            <p className="text-xs text-slate-500 font-medium mt-0.5">{v.make || 'Unknown Make'} {v.model}</p>
                          </td>
                          <td className="py-2.5 px-3.5">
                            <p className="font-semibold text-slate-700">{v.type}</p>
                            <p className="text-xs text-slate-500 font-medium">{v.capacity}</p>
                          </td>
                          {(session?.user as any)?.role === 'logistic' && (
                            <td className="py-2.5 px-3.5">
                              {v.branch ? (
                                <span className="text-xs font-semibold text-slate-800">{v.branch.name}</span>
                              ) : (
                                <span className="text-xs font-semibold px-2 py-0.5 bg-slate-100 text-slate-500 rounded border border-slate-200">Unassigned</span>
                              )}
                            </td>
                          )}
                          <td className="py-2.5 px-3.5">
                            {getStatusBadge(v.status)}
                          </td>
                          <td className="py-2.5 px-3.5">
                            {v.assignedDriver ? (
                              <div>
                                <p className="text-xs font-semibold text-slate-800">{v.assignedDriver.name}</p>
                                <p className="text-[11px] text-slate-500 tabular-nums">{v.assignedDriver.phone}</p>
                              </div>
                            ) : (
                              <span className="text-xs font-semibold px-2 py-0.5 bg-slate-100 text-slate-500 rounded border border-slate-200">Unassigned</span>
                            )}
                          </td>
                          <td className="py-2.5 px-3.5">
                            {isInsuranceExpiring ? (
                              <div className="flex items-center gap-1.5 text-red-600 text-xs font-semibold bg-red-50 px-2 py-0.5 rounded w-fit border border-red-200/70">
                                <ShieldAlert className="w-3 h-3" /> Check Docs
                              </div>
                            ) : (
                              v.insuranceExpiry ? <p className="text-xs text-emerald-600 font-medium bg-emerald-50 px-2 py-0.5 rounded w-fit border border-emerald-200/70">Valid</p> : <span className="text-xs text-slate-400">-</span>
                            )}
                          </td>
                          <td className="py-2 px-3.5 text-right">
                            <ListActions 
                              id={v._id.toString()} 
                              moduleName="vehicles" 
                              viewUrl={`/admin/fleet/vehicles/${v._id}`}
                              editUrl={`/admin/fleet/vehicles/${v._id}/edit`} 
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
                {vehicles.map((v: any) => {
                  const isInsuranceExpiring = v.insuranceExpiry && new Date(v.insuranceExpiry) < new Date(Date.now() + 30*24*60*60*1000);
                  
                  return (
                    <div key={v._id.toString()} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden relative">
                      {/* Top Bar - Status */}
                      <div className="bg-gray-50/50 px-3 py-2 border-b border-gray-50 flex justify-between items-center">
                        <div className="flex items-center gap-2">
                          <Truck className="w-4 h-4 text-brand-primary" />
                          {getStatusBadge(v.status)}
                        </div>
                        {isInsuranceExpiring && (
                          <div className="flex items-center gap-1 text-red-600 text-xs font-bold bg-red-50 px-1.5 py-1 rounded border border-red-100">
                            <ShieldAlert className="w-3 h-3" /> Docs Alert
                          </div>
                        )}
                      </div>

                      {/* Main Info */}
                      <div className="p-3">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <h3 className="text-lg font-black text-brand-primary tracking-wide mb-0.5">{v.vehicleNumber}</h3>
                            <p className="text-xs text-gray-500 font-medium flex items-center gap-1.5">
                              <span className="px-1.5 py-0.5 bg-gray-100 rounded text-gray-700">{v.type}</span>
                              •
                              <span>{v.capacity}</span>
                            </p>
                          </div>
                        </div>

                        {(session?.user as any)?.role === 'logistic' && (
                          <div className="mb-2 px-2.5">
                            <p className="text-xs text-gray-500 mb-0.5 uppercase font-bold tracking-wider">Branch</p>
                            <p className="text-sm font-semibold text-gray-800">{v.branch?.name || <span className="text-gray-400 font-medium">Unassigned</span>}</p>
                          </div>
                        )}

                        {/* Details Grid */}
                        <div className="grid grid-cols-2 gap-y-2 gap-x-2 text-xs bg-gray-50/50 rounded-lg p-2.5 border border-gray-50 mb-2">
                          <div>
                            <p className="text-gray-400 text-xs uppercase font-bold mb-0.5">Driver</p>
                            {v.assignedDriver ? (
                              <div className="flex items-center gap-1 text-gray-800 font-medium">
                                <CircleUserRound className="w-3.5 h-3.5 text-gray-400" />
                                <span className="truncate">{v.assignedDriver.name}</span>
                              </div>
                            ) : (
                              <p className="text-xs text-gray-400 font-medium">Unassigned</p>
                            )}
                          </div>
                          
                          <div>
                            <p className="text-gray-400 text-xs uppercase font-bold mb-0.5">Insurance Till</p>
                            <p className={`font-medium flex items-center gap-1 ${isInsuranceExpiring ? 'text-red-600' : 'text-gray-700'}`}>
                              <CalendarClock className={`w-3.5 h-3.5 ${isInsuranceExpiring ? 'text-red-500' : 'text-gray-400'}`} />
                              {formatDate(v.insuranceExpiry)}
                            </p>
                          </div>
                        </div>
                        
                        {/* Actions */}
                        <div className="flex justify-end pt-1 border-t border-gray-50">
                          <ListActions 
                            id={v._id.toString()} 
                            moduleName="vehicles" 
                            viewUrl={`/admin/fleet/vehicles/${v._id}`}
                            editUrl={`/admin/fleet/vehicles/${v._id}/edit`} 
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




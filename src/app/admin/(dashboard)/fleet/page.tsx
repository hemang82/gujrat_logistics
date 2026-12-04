import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import connectToDatabase from '@/lib/db';
import Vehicle from '@/models/Vehicle';
import Driver from '@/models/Driver';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Truck, Users, AlertTriangle, CheckCircle, Clock, Wrench } from 'lucide-react';
import Link from 'next/link';
import { formatDate } from '@/lib/dateUtils';

export const dynamic = 'force-dynamic';

export default async function FleetDashboard() {
  await getServerSession(authOptions);
  const session = await getServerSession(authOptions);
  await connectToDatabase();

  const baseQuery: any = { isDeleted: { $ne: true } };
  const userRole = (session?.user as any)?.role;
  const logisticId = userRole === 'logistic' ? (session?.user as any)?.id : (session?.user as any)?.logisticId;
  const userBranch = (session?.user as any)?.branch;

  if (logisticId) {
    baseQuery.logisticId = logisticId;
  }

  // Branch Isolation
  if (userRole === 'branch' || userRole === 'branch_user') {
    if (userBranch) {
      let branchId = typeof userBranch === 'object' && userBranch._id ? userBranch._id : userBranch;
      try {
        if (typeof branchId === 'string' && /^[0-9a-fA-F]{24}$/.test(branchId)) {
          const mongoose = require('mongoose');
          branchId = new mongoose.Types.ObjectId(branchId);
        }
      } catch(e) {}
      
      baseQuery.branch = branchId;
    }
  }


  // Fetch counts
  const totalVehicles = await Vehicle.countDocuments(baseQuery);
  const availableVehicles = await Vehicle.countDocuments({ ...baseQuery, status: 'available' });
  const onTripVehicles = await Vehicle.countDocuments({ ...baseQuery, status: 'on-trip' });
  const maintenanceVehicles = await Vehicle.countDocuments({ ...baseQuery, status: 'maintenance' });

  const totalDrivers = await Driver.countDocuments(baseQuery);
  const availableDrivers = await Driver.countDocuments({ ...baseQuery, status: 'available' });
  const onTripDrivers = await Driver.countDocuments({ ...baseQuery, status: 'on-trip' });

  // Get expiring documents (within 30 days)
  const thirtyDaysFromNow = new Date();
  thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);

  const expiringInsurance = await Vehicle.find({ ...baseQuery, insuranceExpiry: { $lt: thirtyDaysFromNow, $gt: new Date() } }).select('vehicleNumber insuranceExpiry').lean();
  const expiringFitness = await Vehicle.find({ ...baseQuery, fitnessExpiry: { $lt: thirtyDaysFromNow, $gt: new Date() } }).select('vehicleNumber fitnessExpiry').lean();
  const expiringLicenses = await Driver.find({ ...baseQuery, licenseExpiry: { $lt: thirtyDaysFromNow, $gt: new Date() } }).select('name licenseExpiry').lean();

  return (
    <div className="w-full pb-6 space-y-5">
      {/* Unified Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between bg-white px-5 py-3 rounded-xl border border-slate-300/90 gap-3">
        <div className="min-w-0">
          <h1 className="text-sm sm:text-base font-semibold text-slate-800 tracking-tight leading-tight flex items-center gap-2">
            <Truck className="w-4 h-4 text-brand-primary shrink-0" />
            <span>Fleet &amp; Vehicles</span>
          </h1>
          <p className="text-[11px] text-slate-500 font-normal leading-tight mt-0.5 truncate">
            Overview of your transport assets, drivers, and expiring documents
          </p>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Link href="/admin/fleet/vehicles">
          <Card className="border border-slate-300/90 shadow-none rounded-xl bg-white hover:border-brand-primary transition-colors cursor-pointer py-0 gap-0">
            <CardContent className="p-4 sm:p-5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-brand-primary/10 flex items-center justify-center text-brand-primary shrink-0">
                  <Truck className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-semibold text-slate-800 truncate">Manage Vehicles</h3>
                  <p className="text-xs text-slate-500 mt-0.5 tabular-nums">Trucks, LCVs, Trailers ({totalVehicles} total)</p>
                </div>
              </div>
              <Button variant="outline" size="sm" className="h-8 px-3 text-xs font-semibold rounded-lg border-slate-300 text-brand-primary shrink-0">
                View All
              </Button>
            </CardContent>
          </Card>
        </Link>

        <Link href="/admin/fleet/drivers">
          <Card className="border border-slate-300/90 shadow-none rounded-xl bg-white hover:border-brand-secondary transition-colors cursor-pointer py-0 gap-0">
            <CardContent className="p-4 sm:p-5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-brand-secondary/10 flex items-center justify-center text-brand-secondary shrink-0">
                  <Users className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-semibold text-slate-800 truncate">Manage Drivers</h3>
                  <p className="text-xs text-slate-500 mt-0.5 tabular-nums">Drivers &amp; Helpers ({totalDrivers} total)</p>
                </div>
              </div>
              <Button variant="outline" size="sm" className="h-8 px-3 text-xs font-semibold rounded-lg border-slate-300 text-brand-secondary shrink-0">
                View All
              </Button>
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Status Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="border border-slate-300/90 shadow-none rounded-xl bg-white overflow-hidden py-0 gap-0">
          <CardHeader className="border-b border-slate-200 px-5 py-2.5 bg-slate-50/70">
            <CardTitle className="text-xs font-semibold text-slate-700 uppercase tracking-wider">Vehicle Status</CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 rounded-lg bg-emerald-50/70 border border-emerald-200/70">
                <CheckCircle className="w-5 h-5 text-emerald-600 mx-auto mb-1.5" />
                <p className="text-xl font-bold text-emerald-700 tabular-nums">{availableVehicles}</p>
                <p className="text-[11px] font-semibold uppercase text-emerald-600 mt-0.5">Available</p>
              </div>
              <div className="p-3 rounded-lg bg-blue-50/70 border border-blue-200/70">
                <Clock className="w-5 h-5 text-blue-600 mx-auto mb-1.5" />
                <p className="text-xl font-bold text-blue-700 tabular-nums">{onTripVehicles}</p>
                <p className="text-[11px] font-semibold uppercase text-blue-600 mt-0.5">On Trip</p>
              </div>
              <div className="p-3 rounded-lg bg-red-50/70 border border-red-200/70">
                <Wrench className="w-5 h-5 text-red-600 mx-auto mb-1.5" />
                <p className="text-xl font-bold text-red-700 tabular-nums">{maintenanceVehicles}</p>
                <p className="text-[11px] font-semibold uppercase text-red-600 mt-0.5">Maintenance</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border border-slate-300/90 shadow-none rounded-xl bg-white overflow-hidden py-0 gap-0">
          <CardHeader className="border-b border-slate-200 px-5 py-2.5 bg-slate-50/70">
            <CardTitle className="text-xs font-semibold text-slate-700 uppercase tracking-wider">Driver Status</CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="p-3 rounded-lg bg-emerald-50/70 border border-emerald-200/70">
                <CheckCircle className="w-5 h-5 text-emerald-600 mx-auto mb-1.5" />
                <p className="text-xl font-bold text-emerald-700 tabular-nums">{availableDrivers}</p>
                <p className="text-[11px] font-semibold uppercase text-emerald-600 mt-0.5">Available</p>
              </div>
              <div className="p-3 rounded-lg bg-blue-50/70 border border-blue-200/70">
                <Clock className="w-5 h-5 text-blue-600 mx-auto mb-1.5" />
                <p className="text-xl font-bold text-blue-700 tabular-nums">{onTripDrivers}</p>
                <p className="text-[11px] font-semibold uppercase text-blue-600 mt-0.5">On Trip</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Expiry Alerts */}
      <Card className="border border-red-200/90 shadow-none rounded-xl bg-white overflow-hidden py-0 gap-0">
        <CardHeader className="border-b border-red-200/70 px-5 py-2.5 bg-red-50/60">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
            <CardTitle className="text-xs font-semibold text-red-700 uppercase tracking-wider">Expiring Documents (Next 30 Days)</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-slate-200/70">
            {expiringInsurance.length === 0 && expiringFitness.length === 0 && expiringLicenses.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 font-medium">All documents are up to date!</div>
            ) : (
              <>
                {expiringInsurance.map((v: any) => (
                  <div key={`ins-${v._id}`} className="px-5 py-3 flex justify-between items-center bg-white hover:bg-slate-50/60 gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-800">Vehicle {v.vehicleNumber}</p>
                      <p className="text-xs text-red-600 font-medium">Insurance Expiring</p>
                    </div>
                    <p className="text-xs font-semibold text-slate-700 tabular-nums">{formatDate(v.insuranceExpiry)}</p>
                  </div>
                ))}
                {expiringFitness.map((v: any) => (
                  <div key={`fit-${v._id}`} className="px-5 py-3 flex justify-between items-center bg-white hover:bg-slate-50/60 gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-800">Vehicle {v.vehicleNumber}</p>
                      <p className="text-xs text-red-600 font-medium">Fitness Certificate Expiring</p>
                    </div>
                    <p className="text-xs font-semibold text-slate-700 tabular-nums">{formatDate(v.fitnessExpiry)}</p>
                  </div>
                ))}
                {expiringLicenses.map((d: any) => (
                  <div key={`lic-${d._id}`} className="px-5 py-3 flex justify-between items-center bg-white hover:bg-slate-50/60 gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-800">Driver: {d.name}</p>
                      <p className="text-xs text-red-600 font-medium">License Expiring</p>
                    </div>
                    <p className="text-xs font-semibold text-slate-700 tabular-nums">{formatDate(d.licenseExpiry)}</p>
                  </div>
                ))}
              </>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

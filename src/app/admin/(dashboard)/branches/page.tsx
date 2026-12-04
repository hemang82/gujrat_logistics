import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import connectToDatabase from '@/lib/db';
import Branch from '@/models/Branch';
import User from '@/models/User';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Plus, MapPin } from 'lucide-react';
import Link from 'next/link';
import Pagination from '@/components/admin/Pagination';
import ListActions from '@/components/admin/ListActions';
import BranchesFilter from '@/components/admin/BranchesFilter';

export const dynamic = 'force-dynamic';

export default async function BranchesPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; state?: string; page?: string; hasLogin?: string }>;
}) {
  const session = await getServerSession(authOptions);
  await connectToDatabase();

  const resolvedParams = await searchParams;
  const search = resolvedParams?.search || '';
  const state = resolvedParams?.state || '';
  const hasLogin = resolvedParams?.hasLogin || '';
  const page = parseInt(resolvedParams?.page || '1', 10);
  const limit = 15;

  // Build query
  const query: any = { isDeleted: { $ne: true } };

  if (session && (session.user as any).role === 'logistic') {
    query.logisticId = (session.user as any).id;
  } else if (session && (session.user as any).logisticId) {
    query.logisticId = (session.user as any).logisticId;
  }

  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { code: { $regex: search, $options: 'i' } },
      { pincode: { $regex: search, $options: 'i' } },
    ];
  }

  if (state) {
    query.state = state;
  }

  if (hasLogin === 'true') {
    const usersWithBranch = await User.find({ role: 'branch', branch: { $exists: true } }).select('branch');
    const branchIds = usersWithBranch.map(u => u.branch);
    query._id = { $in: branchIds };
  } else if (hasLogin === 'false') {
    const usersWithBranch = await User.find({ role: 'branch', branch: { $exists: true } }).select('branch');
    const branchIds = usersWithBranch.map(u => u.branch);
    query._id = { $nin: branchIds };
  }

  const skip = (page - 1) * limit;

  // Fetch paginated branches & total count in parallel
  const [branches, totalBranches] = await Promise.all([
    Branch.find(query)
      .sort({ name: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Branch.countDocuments(query),
  ]);
  const totalPages = Math.ceil(totalBranches / limit);

  return (
    <div className="w-full pb-6">
      <Card className="border border-slate-300/90 shadow-none rounded-xl bg-white overflow-visible py-0 gap-0">
        {/* Line 1: Unified Title & Primary Actions */}
        <div className="flex flex-row justify-between items-center px-5 py-2.5 border-b border-slate-200 bg-white rounded-t-xl gap-3">
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-semibold text-slate-800 tracking-tight leading-tight truncate">Branches &amp; Outlets</h1>
            <p className="text-[11px] text-slate-500 font-normal leading-tight mt-0.5 truncate">Manage corporate offices, agent points, and delivery hubs</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link href="/admin/branches/new">
              <Button className="bg-brand-primary hover:bg-brand-primary-dark text-white h-9 px-3.5 rounded-lg text-xs font-semibold shadow-none flex items-center justify-center gap-1.5 transition-all">
                <Plus className="w-3.5 h-3.5" />
                <span>Add New Branch</span>
              </Button>
            </Link>
          </div>
        </div>

        {/* Line 2: Slim Filter Strip */}
        <div className="border-b border-slate-200 px-5 py-2 bg-slate-50/70">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-2">
            <span className="text-xs font-medium text-slate-500 hidden lg:inline-block">
              Showing <span className="font-semibold text-slate-700">{branches.length}</span> of <span className="font-semibold text-slate-700">{totalBranches}</span> Branches
            </span>
            <BranchesFilter />
          </div>
        </div>
        <CardContent className="p-0 rounded-b-xl overflow-hidden">
          {/* Desktop Table View */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-brand-primary/[0.06] text-slate-800 text-[11px] font-semibold uppercase tracking-wider border-b border-brand-primary/20 divide-x divide-brand-primary/15 whitespace-nowrap">
                  <th className="py-2.5 px-3.5 w-16 text-center">Sr.</th>
                  <th className="py-2.5 px-3.5">Code</th>
                  <th className="py-2.5 px-3.5">Branch Name</th>
                  <th className="py-2.5 px-3.5">State</th>
                  <th className="py-2.5 px-3.5">PinCode</th>
                  <th className="py-2.5 px-3.5">Phone</th>
                  <th className="py-2.5 px-3.5">Type</th>
                  <th className="py-2.5 px-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 text-[13px]">
                {branches.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-slate-500">
                      <div className="flex flex-col items-center justify-center">
                        <MapPin className="w-12 h-12 text-slate-300 mb-3" />
                        <p className="font-medium">No branches found. Add a new branch to get started.</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  branches.map((br: any, index: number) => (
                    <tr key={br._id.toString()} className="odd:bg-white even:bg-slate-50/40 hover:bg-emerald-50/40 transition-colors divide-x divide-slate-200/60 whitespace-nowrap">
                      <td className="py-2.5 px-3.5 text-center font-medium text-xs text-slate-600 tabular-nums">{(page - 1) * limit + index + 1}</td>
                      <td className="py-2.5 px-3.5 font-semibold text-brand-primary uppercase">{br.code}</td>
                      <td className="py-2.5 px-3.5 font-medium text-slate-900">{br.name}</td>
                      <td className="py-2.5 px-3.5 text-slate-700 font-medium">{br.state}</td>
                      <td className="py-2.5 px-3.5 text-slate-700 font-medium tabular-nums">{br.pincode || 'N/A'}</td>
                      <td className="py-2.5 px-3.5 text-slate-700 font-medium tabular-nums">{br.phone || 'N/A'}</td>
                      <td className="py-2.5 px-3.5">
                        <span className="text-[11px] font-semibold uppercase px-2 py-0.5 rounded bg-brand-primary/10 text-brand-primary border border-brand-primary/15">
                          {br.bookingInward === 'B' ? 'Booking Only' : br.bookingInward === 'I' ? 'Inward Only' : 'Both (B/I)'}
                        </span>
                      </td>
                      <td className="py-2 px-3.5 text-right">
                        <ListActions
                          id={br._id.toString()}
                          moduleName="branches"
                          viewUrl={`/admin/branches/${br._id}`}
                          editUrl={`/admin/branches/${br._id}/edit`}
                        />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile View: Compact Premium Cards */}
          <div className="md:hidden flex flex-col gap-3 p-3 bg-gray-50/50">
            {branches.length === 0 ? (
              <div className="p-8 text-center bg-white rounded-xl border border-gray-100 text-gray-500 flex flex-col items-center justify-center">
                <MapPin className="w-10 h-10 text-gray-300 mb-2" />
                <p className="text-sm">No branches found.</p>
              </div>
            ) : (
              branches.map((br: any) => (
                <div key={br._id.toString()} className="bg-white border border-gray-100 rounded-xl p-3.5 shadow-sm relative overflow-hidden group flex flex-col">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <span className="text-xs bg-brand-primary/10 text-brand-primary px-1.5 py-0.5 rounded font-bold uppercase tracking-wider mb-1 inline-block">
                        {br.code}
                      </span>
                      <h3 className="text-base font-bold text-brand-text-primary">{br.name}</h3>
                    </div>
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-wide">
                      {br.state}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs text-gray-500 mb-3.5 border-t border-gray-50 pt-2.5">
                    <div>
                      <span className="text-xs text-gray-400 block uppercase">PinCode</span>
                      <span className="font-medium text-gray-700">{br.pincode || 'N/A'}</span>
                    </div>
                    <div>
                      <span className="text-xs text-gray-400 block uppercase">Phone</span>
                      <span className="font-medium text-gray-700">{br.phone || 'N/A'}</span>
                    </div>
                  </div>
                  <div className="flex justify-between items-center border-t border-gray-100 pt-2.5 mt-auto">
                    <span className="text-xs font-bold uppercase text-brand-primary">
                      {br.bookingInward || 'B/I'}
                    </span>
                    <ListActions
                      id={br._id.toString()}
                      moduleName="branches"
                      viewUrl={`/admin/branches/${br._id}`}
                      editUrl={`/admin/branches/${br._id}/edit`}
                    />
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="border-t border-gray-100 p-4 flex justify-end">
              <Pagination currentPage={page} totalPages={totalPages} />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}



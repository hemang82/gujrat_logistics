import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import connectToDatabase from '@/lib/db';
import Expense from '@/models/Expense';
import Vehicle from '@/models/Vehicle';
import Driver from '@/models/Driver';
import Booking from '@/models/Booking';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Plus, Search, FileText, Download, Calendar as CalendarIcon, Wallet } from 'lucide-react';
import Link from 'next/link';
import Pagination from '@/components/admin/Pagination';
import ListActions from '@/components/admin/ListActions';
import ExpensesFilter from '@/components/admin/ExpensesFilter';
import StatusFilter from '@/components/admin/StatusFilter';
import { formatDate } from '@/lib/dateUtils';
import { formatCurrency } from '@/lib/currencyUtils';

export const dynamic = 'force-dynamic';

export default async function ExpensesPage({ searchParams }: { searchParams: Promise<{ search?: string, type?: string, page?: string, startDate?: string, endDate?: string }> }) {
  await getServerSession(authOptions);
  await connectToDatabase();
  
  // Prevent Next.js/Turbopack from tree-shaking the models used in populate
  Vehicle.init();
  Driver.init();
  Booking.init();
  
  const resolvedParams = await searchParams;
  const search = resolvedParams?.search || '';
  const type = resolvedParams?.type || '';
  const startDate = resolvedParams?.startDate || '';
  const endDate = resolvedParams?.endDate || '';
  const page = parseInt(resolvedParams?.page || '1', 10);
  const limit = 15;
  
  // Build query
  const query: any = { isDeleted: { $ne: true } };
  const session = await getServerSession(authOptions);
  if (session && (session.user as any).role === 'logistic') {
    query.logisticId = (session.user as any).id;
  } else if (session && (session.user as any).logisticId) {
    query.logisticId = (session.user as any).logisticId;
  }
  
  if (session && ((session.user as any).role === 'branch_user' || (session.user as any).role === 'branch')) {
    query.branch = (session.user as any).branchId || (session.user as any).branch;
  }
  
  if (type) {
    query.expenseType = type;
  }
  
  if (search) {
    query.$or = [
      { description: { $regex: search, $options: 'i' } }
    ];
  }

  if (startDate || endDate) {
    query.date = {};
    if (startDate) query.date.$gte = new Date(startDate);
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      query.date.$lte = end;
    }
  }

  const skip = (page - 1) * limit;

  // Fetch paginated expenses
  const expenses = await Expense.find(query)
    .populate('vehicle', 'vehicleNumber type')
    .populate('driver', 'name')
    .populate('booking', 'lrNumber')
    .populate('branch', 'name')
    .sort({ date: -1 })
    .skip(skip)
    .limit(limit)
    .lean();

  const totalExpenses = await Expense.countDocuments(query);
  const totalPages = Math.ceil(totalExpenses / limit);

  // Calculate totals for quick stats
  const currentMonthStart = new Date();
  currentMonthStart.setDate(1);
  currentMonthStart.setHours(0,0,0,0);

  const monthExpenses = await Expense.aggregate([
    { $match: { isDeleted: { $ne: true }, date: { $gte: currentMonthStart } } },
    { $group: { _id: "$expenseType", total: { $sum: "$amount" } } }
  ]);

  let totalMonthAmount = 0;
  let totalFuel = 0;
  let totalMaintenance = 0;

  monthExpenses.forEach(exp => {
    totalMonthAmount += exp.total;
    if (exp._id === 'fuel') totalFuel += exp.total;
    if (exp._id === 'maintenance') totalMaintenance += exp.total;
  });

  const getExpenseColor = (type: string) => {
    switch(type) {
      case 'fuel': return 'text-orange-600 bg-orange-50 border-orange-200';
      case 'toll': return 'text-blue-600 bg-blue-50 border-blue-200';
      case 'maintenance': return 'text-red-600 bg-red-50 border-red-200';
      case 'driver_bhatta': return 'text-purple-600 bg-purple-50 border-purple-200';
      case 'rto_challan': return 'text-rose-600 bg-rose-50 border-rose-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  return (
    <div className="w-full pb-6 space-y-5">
      {/* Analytics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border border-brand-primary/30 shadow-none rounded-xl bg-gradient-to-br from-brand-primary to-brand-primary-dark text-white py-0 gap-0">
          <CardContent className="p-4 sm:p-5 flex items-center justify-between">
            <div>
              <p className="text-brand-primary-light font-medium text-xs uppercase tracking-wider mb-1">Total Expenses (This Month)</p>
              <h3 className="text-2xl font-bold tabular-nums">{formatCurrency(totalMonthAmount)}</h3>
            </div>
            <div className="w-10 h-10 rounded-lg bg-white/20 flex items-center justify-center shrink-0">
              <Wallet className="w-5 h-5 text-white" />
            </div>
          </CardContent>
        </Card>
        <Card className="border border-slate-300/90 shadow-none rounded-xl bg-white py-0 gap-0">
          <CardContent className="p-4 sm:p-5 flex items-center justify-between">
            <div>
              <p className="text-slate-500 font-medium text-xs uppercase tracking-wider mb-1">Fuel Expenses</p>
              <h3 className="text-2xl font-bold text-slate-800 tabular-nums">{formatCurrency(totalFuel)}</h3>
            </div>
          </CardContent>
        </Card>
        <Card className="border border-slate-300/90 shadow-none rounded-xl bg-white py-0 gap-0">
          <CardContent className="p-4 sm:p-5 flex items-center justify-between">
            <div>
              <p className="text-slate-500 font-medium text-xs uppercase tracking-wider mb-1">Maintenance / Repair</p>
              <h3 className="text-2xl font-bold text-slate-800 tabular-nums">{formatCurrency(totalMaintenance)}</h3>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border border-slate-300/90 shadow-none rounded-xl bg-white overflow-visible py-0 gap-0">
        {/* Line 1: Unified Title & Primary Action */}
        <div className="flex flex-row justify-between items-center px-5 py-2.5 border-b border-slate-200 bg-white rounded-t-xl gap-3">
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-semibold text-slate-800 tracking-tight leading-tight flex items-center gap-2">
              <Wallet className="w-4 h-4 text-brand-primary shrink-0" />
              <span>Expenses &amp; Maintenance</span>
            </h1>
            <p className="text-[11px] text-slate-500 font-normal leading-tight mt-0.5 truncate">Track fuel, tolls, repairs, and trip expenses</p>
          </div>
          <Link href="/admin/expenses/new" className="shrink-0">
            <Button className="bg-brand-primary hover:bg-brand-primary-dark text-white h-9 px-3.5 rounded-lg text-xs font-semibold shadow-none flex items-center gap-1.5 transition-all">
              <Plus className="w-3.5 h-3.5" />
              <span>Log Expense</span>
            </Button>
          </Link>
        </div>

        {/* Line 2: Slim Filter Strip */}
        <div className="border-b border-slate-200 px-5 py-2 bg-slate-50/70 flex flex-col xl:flex-row justify-between items-start xl:items-center gap-2">
          <span className="text-xs font-medium text-slate-500 hidden xl:inline-block tabular-nums">
            Showing <span className="font-semibold text-slate-700">{expenses.length}</span> of <span className="font-semibold text-slate-700">{totalExpenses}</span> Expenses
          </span>
          <div className="flex flex-wrap gap-2 items-center w-full xl:w-auto">
            <StatusFilter
              paramName="type"
              placeholder="All Types"
              options={[
                { value: 'fuel', label: 'Fuel / Diesel' },
                { value: 'toll', label: 'Toll Tax' },
                { value: 'maintenance', label: 'Maintenance' },
                { value: 'driver_bhatta', label: 'Driver Bhatta' },
                { value: 'rto_challan', label: 'RTO / Challan' },
                { value: 'other', label: 'Other' },
              ]}
            />
            <ExpensesFilter />
          </div>
        </div>
        <CardContent className="p-0 rounded-b-xl overflow-hidden">
          {/* Desktop View */}
          <div className="overflow-x-auto hidden md:block">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-brand-primary/[0.06] text-slate-800 text-[11px] font-semibold uppercase tracking-wider border-b border-brand-primary/20 divide-x divide-brand-primary/15 whitespace-nowrap">
                  <th className="py-2.5 px-3.5 w-16 text-center">Sr.</th>
                  <th className="py-2.5 px-3.5">Date</th>
                  <th className="py-2.5 px-3.5">Type</th>
                  <th className="py-2.5 px-3.5">Vehicle</th>
                  {(session?.user as any)?.role === 'logistic' && (
                    <th className="py-2.5 px-3.5">Branch</th>
                  )}
                  <th className="py-2.5 px-3.5">Driver / LR</th>
                  <th className="py-2.5 px-3.5 text-right">Amount</th>
                  <th className="py-2.5 px-3.5">Payment</th>
                  <th className="py-2.5 px-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 text-[13px]">
                {expenses.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-slate-500">
                      <div className="flex flex-col items-center justify-center">
                        <FileText className="w-12 h-12 text-slate-300 mb-3" />
                        <p className="font-medium">No expenses logged yet.</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  expenses.map((expense: any, index: number) => (
                    <tr key={expense._id.toString()} className="odd:bg-white even:bg-slate-50/40 hover:bg-emerald-50/40 transition-colors divide-x divide-slate-200/60 whitespace-nowrap">
                      <td className="py-2.5 px-3.5 text-center font-medium text-xs text-slate-600 tabular-nums">{(page - 1) * limit + index + 1}</td>
                      <td className="py-2.5 px-3.5 text-slate-700 font-medium tabular-nums">
                        {formatDate(expense.date)}
                      </td>
                      <td className="py-2.5 px-3.5">
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wider border inline-block ${getExpenseColor(expense.expenseType)}`}>
                          {expense.expenseType.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="py-2.5 px-3.5 font-semibold text-slate-900">
                        {expense.vehicle?.vehicleNumber || 'N/A'}
                      </td>
                      {(session?.user as any)?.role === 'logistic' && (
                        <td className="py-2.5 px-3.5">
                          {expense.branch ? (
                            <span className="font-medium text-slate-800">{expense.branch.name}</span>
                          ) : (
                            <span className="text-[11px] font-medium px-2 py-0.5 bg-slate-100 text-slate-500 rounded-md border border-slate-200">Unassigned</span>
                          )}
                        </td>
                      )}
                      <td className="py-2.5 px-3.5 text-slate-700">
                        {expense.driver && <span className="block font-medium">{expense.driver.name}</span>}
                        {expense.booking && <span className="block text-xs text-brand-primary font-semibold">{expense.booking.lrNumber}</span>}
                        {!expense.driver && !expense.booking && '-'}
                      </td>
                      <td className="py-2.5 px-3.5 text-right font-semibold text-slate-900 tabular-nums">
                        {formatCurrency(expense.amount)}
                      </td>
                      <td className="py-2.5 px-3.5 capitalize text-slate-700 font-medium">
                        {expense.paymentMethod}
                      </td>
                      <td className="py-2 px-3.5 text-right">
                        <ListActions 
                          id={expense._id.toString()} 
                          moduleName="expenses" 
                          viewUrl={`/admin/expenses/${expense._id}`} 
                          editUrl={`/admin/expenses/${expense._id}/edit`} 
                        />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile View */}
          <div className="md:hidden flex flex-col gap-3 p-3 bg-gray-50/50">
            {expenses.length === 0 ? (
              <div className="p-8 text-center text-gray-500 bg-white rounded-xl border border-gray-100 shadow-sm">
                <FileText className="w-10 h-10 text-gray-300 mb-3 mx-auto" />
                <p className="text-sm font-medium">No expenses logged yet.</p>
              </div>
            ) : (
              expenses.map((expense: any) => (
                <div key={expense._id.toString()} className="bg-white border border-gray-100 rounded-xl p-3 shadow-sm">
                  <div className="flex justify-between items-center mb-2">
                    <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wider border ${getExpenseColor(expense.expenseType)}`}>
                      {expense.expenseType.replace('_', ' ')}
                    </span>
                    <span className="font-bold text-gray-800 text-sm">{formatCurrency(expense.amount)}</span>
                  </div>
                  {(session?.user as any)?.role === 'logistic' && (
                    <div className="mb-2">
                      <p className="text-[10px] text-gray-500 mb-0.5 uppercase font-bold tracking-wider">Branch</p>
                      <p className="text-sm font-semibold text-gray-800">{expense.branch?.name || <span className="text-gray-400 font-medium text-xs">Unassigned</span>}</p>
                    </div>
                  )}
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-semibold text-brand-text-primary text-sm">{expense.vehicle?.vehicleNumber || 'N/A'}</span>
                    <span className="text-xs text-gray-400 flex items-center gap-1">
                      <CalendarIcon className="w-3 h-3" />
                      {formatDate(expense.date)}
                    </span>
                  </div>
                  <div className="flex justify-end pt-2 border-t border-gray-50">
                    <ListActions 
                      id={expense._id.toString()} 
                      moduleName="expenses" 
                      viewUrl={`/admin/expenses/${expense._id}`} 
                      editUrl={`/admin/expenses/${expense._id}/edit`} 
                    />
                  </div>
                </div>
              ))
            )}
          </div>

          <Pagination totalPages={totalPages} currentPage={page} />
        </CardContent>
      </Card>
    </div>
  );
}



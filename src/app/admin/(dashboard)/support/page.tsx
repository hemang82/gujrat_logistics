'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { ThemeSelect } from '@/components/ui/theme-select';
import ConfirmDialog from '@/components/admin/ConfirmDialog';
import { MessageSquarePlus, LifeBuoy, Send, User, ShieldCheck, Search, Eye } from 'lucide-react';
import { useUserStore } from '@/store/useUserStore';

export default function SupportPage() {
  const [tickets, setTickets] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isNewTicketOpen, setIsNewTicketOpen] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<any>(null);
  const [replyMessage, setReplyMessage] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [resolveConfirmOpen, setResolveConfirmOpen] = useState(false);
  const { user } = useUserStore();

  const [formData, setFormData] = useState({
    subject: '',
    description: '',
    priority: 'medium'
  });

  const fetchTickets = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/tickets');
      const data = await res.json();
      if (res.ok) setTickets(data.data || []);
    } catch {
      toast.error('Failed to load tickets');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      if (res.ok) {
        toast.success('Ticket created successfully!');
        setIsNewTicketOpen(false);
        setFormData({ subject: '', description: '', priority: 'medium' });
        fetchTickets();
      } else {
        toast.error('Failed to create ticket');
      }
    } catch {
      toast.error('Error creating ticket');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSendReply = async () => {
    if (!replyMessage.trim() || !selectedTicket) return;
    try {
      const res = await fetch(`/api/tickets/${selectedTicket._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: replyMessage })
      });
      if (res.ok) {
        const data = await res.json();
        setSelectedTicket(data.data);
        setReplyMessage('');
        fetchTickets();
      }
    } catch {
      toast.error('Failed to send reply');
    }
  };

  const handleCloseTicket = async () => {
    if (!selectedTicket) return;
    try {
      const res = await fetch(`/api/tickets/${selectedTicket._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'resolved' })
      });
      if (res.ok) {
        toast.success('Ticket resolved');
        const data = await res.json();
        setSelectedTicket(data.data);
        setResolveConfirmOpen(false);
        fetchTickets();
      }
    } catch {
      toast.error('Failed to resolve ticket');
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'open':
        return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase bg-orange-50 text-orange-700 border border-orange-200/80">Open</span>;
      case 'in-progress':
        return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase bg-blue-50 text-blue-700 border border-blue-200/80">In Progress</span>;
      case 'resolved':
        return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200/80">Resolved</span>;
      default:
        return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase bg-slate-100 text-slate-700 border border-slate-200">{status}</span>;
    }
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'high':
        return <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold uppercase bg-red-50 text-red-700 border border-red-200/70">High</span>;
      case 'medium':
        return <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold uppercase bg-amber-50 text-amber-700 border border-amber-200/70">Medium</span>;
      default:
        return <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold uppercase bg-slate-100 text-slate-600 border border-slate-200">Low</span>;
    }
  };

  const filteredTickets = tickets.filter((t) => {
    const matchesSearch =
      !search ||
      t.subject?.toLowerCase().includes(search.toLowerCase()) ||
      t.ticketId?.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="w-full pb-6">
      <Card className="border border-slate-300/90 shadow-none rounded-xl bg-white overflow-hidden py-0 gap-0">
        {/* Line 1: Unified Header */}
        <div className="flex flex-row justify-between items-center px-5 py-2.5 border-b border-slate-200 bg-white rounded-t-xl gap-3">
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-semibold text-slate-800 tracking-tight leading-tight flex items-center gap-2">
              <LifeBuoy className="w-4 h-4 text-brand-primary shrink-0" />
              <span>Help &amp; Support</span>
            </h1>
            <p className="text-[11px] text-slate-500 font-normal leading-tight mt-0.5 truncate">
              Raise issues and track responses from our support team
            </p>
          </div>
          <Button
            onClick={() => setIsNewTicketOpen(true)}
            className="bg-brand-primary hover:bg-brand-primary-dark text-white h-9 px-3.5 rounded-lg text-xs font-semibold shadow-none flex items-center gap-1.5 shrink-0 transition-all"
          >
            <MessageSquarePlus className="w-3.5 h-3.5" />
            <span>Create Ticket</span>
          </Button>
        </div>

        {/* Line 2: Slim Filter Strip */}
        <div className="border-b border-slate-200 px-5 py-2 bg-slate-50/70 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
          <span className="text-xs font-medium text-slate-500 hidden sm:inline-block tabular-nums">
            Showing <span className="font-semibold text-slate-700">{filteredTickets.length}</span> of <span className="font-semibold text-slate-700">{tickets.length}</span> Tickets
          </span>
          <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto items-stretch sm:items-center">
            <div className="w-full sm:w-40 shrink-0">
              <ThemeSelect
                name="statusFilter"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                options={[
                  { value: 'all', label: 'All Status' },
                  { value: 'open', label: 'Open' },
                  { value: 'in-progress', label: 'In Progress' },
                  { value: 'resolved', label: 'Resolved' }
                ]}
                className="h-8 w-full bg-white rounded-[6px] border-slate-300/80 shadow-none text-xs"
              />
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 w-3.5 h-3.5" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search Ticket ID or Subject..."
                className="pl-8 bg-white border-slate-300/80 focus-visible:ring-brand-primary h-8 text-xs rounded-[6px] shadow-none"
              />
            </div>
          </div>
        </div>

        <CardContent className="p-0 rounded-b-xl overflow-hidden">
          {/* Desktop Table View */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-brand-primary/[0.06] text-slate-800 text-[11px] font-semibold uppercase tracking-wider border-b border-brand-primary/20 divide-x divide-brand-primary/15 whitespace-nowrap">
                  <th className="py-2.5 px-3 w-14 text-center">Sr.</th>
                  <th className="py-2.5 px-3.5">Ticket ID</th>
                  <th className="py-2.5 px-3.5">Subject</th>
                  <th className="py-2.5 px-3.5 text-center">Priority</th>
                  <th className="py-2.5 px-3.5 text-center">Status</th>
                  <th className="py-2.5 px-3.5">Created</th>
                  <th className="py-2.5 px-3.5 text-center">Replies</th>
                  <th className="py-2.5 px-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 text-[13px]">
                {isLoading ? (
                  Array.from({ length: 6 }).map((_, idx) => (
                    <tr key={idx} className="odd:bg-white even:bg-slate-50/40 divide-x divide-slate-200/60">
                      <td className="py-2.5 px-3 text-center"><div className="h-3.5 w-5 bg-slate-200/80 rounded mx-auto animate-pulse" /></td>
                      <td className="py-2.5 px-3.5"><div className="h-3.5 w-24 bg-slate-200/80 rounded animate-pulse" /></td>
                      <td className="py-2.5 px-3.5"><div className="h-3.5 w-48 bg-slate-200/80 rounded animate-pulse" /></td>
                      <td className="py-2.5 px-3.5 text-center"><div className="h-5 w-16 bg-slate-200/80 rounded mx-auto animate-pulse" /></td>
                      <td className="py-2.5 px-3.5 text-center"><div className="h-5 w-16 bg-slate-200/80 rounded-full mx-auto animate-pulse" /></td>
                      <td className="py-2.5 px-3.5"><div className="h-3.5 w-20 bg-slate-200/80 rounded animate-pulse" /></td>
                      <td className="py-2.5 px-3.5 text-center"><div className="h-5 w-8 bg-slate-200/80 rounded-full mx-auto animate-pulse" /></td>
                      <td className="py-2 px-3.5 text-right"><div className="h-7 w-16 bg-slate-100 rounded-lg ml-auto animate-pulse" /></td>
                    </tr>
                  ))
                ) : filteredTickets.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-16 text-center text-slate-500">
                      <LifeBuoy className="w-10 h-10 text-slate-300 mx-auto mb-2.5" />
                      <p className="text-sm font-semibold text-slate-800">No Tickets Found</p>
                      <p className="text-xs text-slate-400 mt-1 mb-4">If you are facing any issues, create a support ticket.</p>
                      <Button onClick={() => setIsNewTicketOpen(true)} variant="outline" size="sm" className="h-8 text-xs rounded-lg border-slate-300">
                        Create your first ticket
                      </Button>
                    </td>
                  </tr>
                ) : (
                  filteredTickets.map((ticket, idx) => (
                    <tr
                      key={ticket._id}
                      onClick={() => setSelectedTicket(ticket)}
                      className="odd:bg-white even:bg-slate-50/40 hover:bg-emerald-50/40 transition-colors divide-x divide-slate-200/60 cursor-pointer"
                    >
                      <td className="py-2.5 px-3 text-center text-slate-500 font-medium tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-3.5 font-semibold text-brand-primary whitespace-nowrap tabular-nums">
                        {ticket.ticketId}
                      </td>
                      <td className="py-2.5 px-3.5 font-medium text-slate-800 max-w-xs truncate">
                        {ticket.subject}
                      </td>
                      <td className="py-2.5 px-3.5 text-center whitespace-nowrap">
                        {getPriorityBadge(ticket.priority)}
                      </td>
                      <td className="py-2.5 px-3.5 text-center whitespace-nowrap">
                        {getStatusBadge(ticket.status)}
                      </td>
                      <td className="py-2.5 px-3.5 text-slate-600 text-xs whitespace-nowrap tabular-nums">
                        {new Date(ticket.createdAt).toLocaleDateString('en-IN')}
                      </td>
                      <td className="py-2.5 px-3.5 text-center">
                        <span className="inline-flex items-center justify-center bg-slate-100 text-slate-700 text-xs font-semibold px-2 py-0.5 rounded-full tabular-nums">
                          {ticket.replies?.length || 0}
                        </span>
                      </td>
                      <td className="py-2 px-3.5 text-right">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={(e) => { e.stopPropagation(); setSelectedTicket(ticket); }}
                          className="h-7.5 px-2.5 text-xs font-semibold rounded-lg border-slate-300/80 text-brand-primary hover:bg-brand-primary/10 shadow-none inline-flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" /> Open
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile Card View */}
          <div className="md:hidden divide-y divide-slate-200">
            {isLoading ? (
              Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="p-4 space-y-2">
                  <div className="flex justify-between">
                    <div className="h-4 w-24 bg-slate-200 rounded animate-pulse" />
                    <div className="h-5 w-16 bg-slate-200 rounded-full animate-pulse" />
                  </div>
                  <div className="h-3.5 w-48 bg-slate-100 rounded animate-pulse" />
                </div>
              ))
            ) : filteredTickets.length === 0 ? (
              <div className="p-10 text-center text-slate-500">
                <LifeBuoy className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-semibold text-slate-800">No Tickets Found</p>
              </div>
            ) : (
              filteredTickets.map((ticket) => (
                <div
                  key={ticket._id}
                  onClick={() => setSelectedTicket(ticket)}
                  className="p-4 hover:bg-slate-50/70 transition-colors cursor-pointer space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-brand-primary tabular-nums">{ticket.ticketId}</span>
                    <div className="flex items-center gap-1.5">
                      {getPriorityBadge(ticket.priority)}
                      {getStatusBadge(ticket.status)}
                    </div>
                  </div>
                  <p className="text-sm font-semibold text-slate-800 line-clamp-1">{ticket.subject}</p>
                  <div className="flex justify-between items-center text-xs text-slate-500 tabular-nums">
                    <span>{new Date(ticket.createdAt).toLocaleDateString('en-IN')}</span>
                    <span>{ticket.replies?.length || 0} Replies</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* New Ticket Modal */}
      <Dialog open={isNewTicketOpen} onOpenChange={setIsNewTicketOpen}>
        <DialogContent className="sm:max-w-[480px] rounded-xl border border-slate-200 p-0 overflow-hidden bg-white shadow-lg">
          <DialogHeader className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70">
            <DialogTitle className="text-sm sm:text-base font-semibold text-slate-800">Create Support Ticket</DialogTitle>
            <DialogDescription className="text-xs text-slate-500">Describe your issue in detail. Our team will respond shortly.</DialogDescription>
          </DialogHeader>
          <form
            onSubmit={handleCreateTicket}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                const target = e.target as HTMLElement;
                if (target.tagName !== 'TEXTAREA' && (target as HTMLButtonElement).type !== 'submit') {
                  e.preventDefault();
                }
              }
            }}
            className="p-5 space-y-4"
          >
            <div className="space-y-1">
              <Label className="text-xs font-medium text-slate-600">Subject <span className="text-red-500">*</span></Label>
              <Input
                required
                value={formData.subject}
                onChange={e => setFormData({ ...formData, subject: e.target.value })}
                placeholder="e.g., Unable to generate E-Way Bill"
                className="h-9 rounded-[6px] border-slate-300/80 text-sm shadow-none focus-visible:border-brand-primary focus-visible:ring-1 focus-visible:ring-brand-primary"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-medium text-slate-600">Priority</Label>
              <ThemeSelect
                name="priority"
                value={formData.priority}
                onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                options={[
                  { value: 'low', label: 'Low' },
                  { value: 'medium', label: 'Medium' },
                  { value: 'high', label: 'High (Urgent)' }
                ]}
                className="h-9 w-full rounded-[6px] border-slate-300/80 text-sm shadow-none bg-white"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-medium text-slate-600">Description <span className="text-red-500">*</span></Label>
              <Textarea
                required
                value={formData.description}
                onChange={e => setFormData({ ...formData, description: e.target.value })}
                placeholder="Please describe the issue..."
                className="min-h-[110px] rounded-[6px] border-slate-300/80 text-sm shadow-none resize-none focus-visible:border-brand-primary focus-visible:ring-1 focus-visible:ring-brand-primary"
              />
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsNewTicketOpen(false)}
                className="h-9 px-4 rounded-lg border-slate-300 text-xs font-medium shadow-none"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="bg-brand-primary hover:bg-brand-primary-dark text-white h-9 px-5 rounded-lg text-xs font-semibold shadow-none flex items-center justify-center gap-1.5"
              >
                {isSubmitting ? 'Submitting...' : 'Submit Ticket'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Ticket Details/Chat Modal */}
      <Dialog open={!!selectedTicket} onOpenChange={(open) => !open && setSelectedTicket(null)}>
        <DialogContent className="sm:max-w-[600px] max-h-[85vh] flex flex-col p-0 overflow-hidden rounded-xl border border-slate-200 bg-white">
          {selectedTicket && (
            <>
              <div className="px-5 pr-12 py-3.5 border-b border-slate-200 bg-slate-50/70 flex justify-between items-center gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-semibold text-brand-primary tabular-nums">{selectedTicket.ticketId}</span>
                    {getStatusBadge(selectedTicket.status)}
                    {getPriorityBadge(selectedTicket.priority)}
                  </div>
                  <h2 className="text-sm sm:text-base font-semibold text-slate-800 truncate">{selectedTicket.subject}</h2>
                </div>
                {selectedTicket.status !== 'resolved' && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setResolveConfirmOpen(true)}
                    className="h-8 px-3 rounded-lg text-xs font-semibold text-emerald-700 border-emerald-200 hover:bg-emerald-50 shrink-0 shadow-none"
                  >
                    Mark as Resolved
                  </Button>
                )}
              </div>
              
              <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/40">
                {selectedTicket.replies?.map((reply: any, idx: number) => {
                  const isMine = reply.sender === user?.role || (reply.sender === 'branch' && user?.role === 'branch_user');
                  return (
                    <div key={idx} className={`flex flex-col max-w-[85%] ${isMine ? 'ml-auto items-end' : 'mr-auto items-start'}`}>
                      <div className="flex items-center gap-1.5 mb-1 mx-1">
                        {isMine ? (
                          <>
                            <span className="text-[10px] text-slate-400 font-medium tabular-nums">{new Date(reply.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                            <span className="text-xs font-semibold text-slate-700">You</span>
                            <User className="w-3.5 h-3.5 text-slate-400" />
                          </>
                        ) : (
                          <>
                            <ShieldCheck className="w-3.5 h-3.5 text-brand-primary" />
                            <span className="text-xs font-semibold text-brand-primary">Support Team</span>
                            <span className="text-[10px] text-slate-400 font-medium tabular-nums">{new Date(reply.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          </>
                        )}
                      </div>
                      <div className={`p-3 rounded-xl text-sm ${isMine ? 'bg-brand-primary text-white rounded-tr-sm' : 'bg-white border border-slate-200 text-slate-800 rounded-tl-sm'}`}>
                        {reply.message}
                      </div>
                    </div>
                  );
                })}
              </div>

              {selectedTicket.status !== 'resolved' ? (
                <div className="p-3.5 border-t border-slate-200 bg-white flex gap-2 items-center">
                  <Input
                    value={replyMessage}
                    onChange={e => setReplyMessage(e.target.value)}
                    placeholder="Type your reply..."
                    className="flex-1 rounded-lg bg-slate-50 border-slate-300/80 focus-visible:ring-brand-primary h-9 px-3 text-sm shadow-none"
                    onKeyDown={e => e.key === 'Enter' && handleSendReply()}
                  />
                  <Button onClick={handleSendReply} className="rounded-lg h-9 px-3.5 shrink-0 bg-brand-primary text-white hover:bg-brand-primary-dark shadow-none">
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              ) : (
                <div className="p-3.5 border-t border-slate-200 bg-slate-50 text-center">
                  <p className="text-xs font-semibold text-slate-600">This ticket has been resolved and closed.</p>
                </div>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        isOpen={resolveConfirmOpen}
        onClose={() => setResolveConfirmOpen(false)}
        onConfirm={handleCloseTicket}
        title="Resolve Ticket?"
        description="Are you sure you want to mark this support ticket as resolved?"
        confirmText="Yes, Resolve"
        cancelText="Cancel"
        variant="success"
      />
    </div>
  );
}

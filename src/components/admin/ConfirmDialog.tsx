import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { AlertTriangle, CheckCircle2, AlertCircle } from 'lucide-react';

interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'danger' | 'primary' | 'success';
  isLoading?: boolean;
  closeOnConfirm?: boolean;
}

export default function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  variant = 'primary',
  isLoading = false,
  closeOnConfirm = true,
}: ConfirmDialogProps) {
  const Icon = variant === 'danger' ? AlertTriangle : variant === 'success' ? CheckCircle2 : AlertCircle;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open && !isLoading) onClose(); }}>
      <DialogContent className="sm:max-w-md bg-white overflow-hidden p-6 rounded-2xl shadow-xl border border-slate-200/80">
        <DialogHeader>
          <div
            className={`mx-auto flex h-12 w-12 items-center justify-center rounded-full mb-3 ${
              variant === 'danger'
                ? 'bg-red-100 text-red-600'
                : variant === 'success'
                ? 'bg-emerald-100 text-emerald-600'
                : 'bg-brand-primary/10 text-brand-primary'
            }`}
          >
            <Icon className="h-6 w-6" aria-hidden="true" />
          </div>
          <DialogTitle className="text-center text-lg sm:text-xl font-bold text-slate-900">
            {title}
          </DialogTitle>
          <DialogDescription className="text-center text-sm text-slate-500 mt-1.5 leading-relaxed">
            {description}
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-row justify-center gap-3 mt-6 w-full border-t border-slate-100 pt-4">
          <Button
            type="button"
            variant="outline"
            className="flex-1 h-10 rounded-full bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:text-slate-900 text-sm font-medium shadow-none"
            onClick={onClose}
            disabled={isLoading}
          >
            {cancelText}
          </Button>
          <Button
            type="button"
            disabled={isLoading}
            onClick={() => {
              onConfirm();
              if (closeOnConfirm) onClose();
            }}
            className={`flex-1 h-10 rounded-full text-white text-sm font-semibold shadow-none ${
              variant === 'danger'
                ? 'bg-red-600 hover:bg-red-700'
                : variant === 'success'
                ? 'bg-emerald-600 hover:bg-emerald-700'
                : 'bg-brand-primary hover:bg-brand-primary-dark'
            }`}
          >
            {confirmText}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

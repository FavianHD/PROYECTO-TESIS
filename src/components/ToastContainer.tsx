"use client";

import React from 'react';
import type { ToastItem, ToastType } from '@/hooks/useToast';

const ICONS: Record<ToastType, string> = {
  success: '✓',
  error: '✕',
  warning: '⚠',
  info: 'ℹ',
};

const STYLES: Record<ToastType, string> = {
  success: 'bg-green-500',
  error: 'bg-red-500',
  warning: 'bg-amber-500',
  info: 'bg-blue-500',
};

export default function ToastContainer({ toasts }: { toasts: ToastItem[] }) {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-6 right-6 z-[9999] flex flex-col gap-3 pointer-events-none">
      {toasts.map(t => (
        <div
          key={t.id}
          className={`flex items-center gap-3 min-w-[280px] max-w-sm rounded-xl px-5 py-3 text-white shadow-xl ${STYLES[t.type]} transition-all duration-300`}
        >
          <span className="text-lg font-bold leading-none">{ICONS[t.type]}</span>
          <span className="text-sm font-medium leading-snug">{t.message}</span>
        </div>
      ))}
    </div>
  );
}


"use client";

import {
  ShieldCheck,
  Menu,
} from "lucide-react";

interface HeaderProps {
  title: string;
  selectedCount: number;
  onToggleSidebar: () => void;
}

export default function Header({
  title,
  selectedCount,
  onToggleSidebar,
}: HeaderProps) {
  return (
    <header className="flex h-[72px] shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 md:px-7">

      <div className="flex min-w-0 items-center gap-3">

        <button
          onClick={onToggleSidebar}
          aria-label="Toggle sidebar"
          className="rounded-lg p-2 hover:bg-slate-100 lg:hidden"
        >
          <Menu className="size-5" />
        </button>

        <div className="min-w-0">
          <h2 className="truncate text-base font-semibold text-slate-900">
            {title}
          </h2>

          <p className="text-xs text-slate-500">
            {selectedCount > 0
              ? `${selectedCount} document(s) selected`
              : "Searching all ready documents"}
          </p>
        </div>
      </div>

      <div className="hidden shrink-0 items-center gap-2 rounded-full border border-teal-100 bg-teal-50 px-3 py-1.5 text-xs font-medium text-teal-700 sm:flex">
        <ShieldCheck className="size-4" />
        Document-grounded AI
      </div>
    </header>
  );
}

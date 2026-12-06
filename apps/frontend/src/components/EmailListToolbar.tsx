import { Filter, RotateCw, Search } from 'lucide-react';
import React from 'react';

interface EmailListToolbarProps {
  search: string;
  onSearchChange: (val: string) => void;
  onRefresh: () => void;
  isFetching?: boolean;
  showFilters: boolean;
  onToggleFilters: () => void;
  filterContent?: React.ReactNode;
}

export function EmailListToolbar({
  search,
  onSearchChange,
  onRefresh,
  isFetching,
  showFilters,
  onToggleFilters,
  filterContent,
}: EmailListToolbarProps) {
  return (
    <div className="mb-3 space-y-3">
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-[540px]">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search"
            aria-label="Search emails"
            className="w-full rounded-full bg-[#F3F4F6] py-2.5 pl-10 pr-4 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#16A34A]/20"
          />
        </div>

        <button
          type="button"
          onClick={onToggleFilters}
          title="Filter emails"
          aria-label="Toggle filters"
          className={`rounded-full p-2 transition ${
            showFilters
              ? 'bg-[#E7F8EE] text-[#16A34A]'
              : 'text-slate-400 hover:bg-slate-100 hover:text-slate-600'
          }`}
        >
          <Filter className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onRefresh}
          title="Refresh"
          aria-label="Refresh emails"
          className="rounded-full p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
        >
          <RotateCw className={`h-4 w-4 ${isFetching ? 'animate-spin text-[#16A34A]' : ''}`} />
        </button>
      </div>

      {showFilters && filterContent && (
        <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-slate-100 bg-[#FAFAFA] px-3.5 py-2.5">
          {filterContent}
        </div>
      )}
    </div>
  );
}

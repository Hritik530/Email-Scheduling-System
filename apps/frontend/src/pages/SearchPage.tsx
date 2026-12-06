import { useQuery } from '@tanstack/react-query';
import { Database, Search as SearchIcon } from 'lucide-react';
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';
import { Pagination } from '../components/Pagination';
import { StatusBadge } from '../components/StatusBadge';
import { TableSkeleton } from '../components/TableSkeleton';
import { emailsApi, extractApiErrorMessage } from '../services/api';
import { formatRecipientLabel, toPlainSnippet } from '../utils/emailFormat';

const PAGE_SIZE = 15;

export function SearchPage() {
  const navigate = useNavigate();
  const [queryInput, setQueryInput] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['emails', 'search', submittedQuery, status, fromDate, toDate, page],
    queryFn: () =>
      emailsApi.search({
        q: submittedQuery || undefined,
        status: status === 'all' ? undefined : status,
        from: fromDate ? new Date(`${fromDate}T00:00:00`).toISOString() : undefined,
        to: toDate ? new Date(`${toDate}T23:59:59`).toISOString() : undefined,
        page,
        limit: PAGE_SIZE,
      }),
  });

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittedQuery(queryInput.trim());
    setPage(1);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-100 bg-white p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Full-Text Email Search</h2>
            <p className="text-xs text-slate-500">
              Search across recipient email, subject, and body
            </p>
          </div>
          {data && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F3F4F6] px-3 py-1 text-[11px] font-medium text-slate-600">
              <Database className="h-3.5 w-3.5 text-[#16A34A]" />
              Engine: {data.engine === 'elasticsearch' ? 'Elasticsearch' : 'PostgreSQL Fallback'}
            </span>
          )}
        </div>

        <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <SearchIcon className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder="Search by recipient, subject, or body content..."
              className="w-full rounded-full bg-[#F3F4F6] py-2 pl-10 pr-4 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#16A34A]/25"
            />
          </div>

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-[#16A34A] focus:outline-none md:col-span-2"
          >
            <option value="all">All Statuses</option>
            <option value="scheduled">Scheduled</option>
            <option value="processing">Processing</option>
            <option value="sent">Sent</option>
            <option value="failed">Failed</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <input
            type="date"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              setPage(1);
            }}
            aria-label="From date"
            className="rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-700 focus:border-[#16A34A] focus:outline-none md:col-span-2"
          />

          <input
            type="date"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value);
              setPage(1);
            }}
            aria-label="To date"
            className="rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-700 focus:border-[#16A34A] focus:outline-none md:col-span-2"
          />

          <button
            type="submit"
            className="rounded-full border border-[#16A34A] bg-[#00A63E] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#009136] md:col-span-1"
          >
            Search
          </button>
        </form>
      </div>

      <div>
        {isLoading ? (
          <TableSkeleton rows={5} columns={4} />
        ) : isError ? (
          <div className="py-6">
            <ErrorState message={extractApiErrorMessage(error)} onRetry={() => void refetch()} />
          </div>
        ) : !data || data.items.length === 0 ? (
          <div className="py-6">
            <EmptyState
              title="No matching emails"
              description="Try adjusting your search keywords, status filter, or date range."
            />
          </div>
        ) : (
          <>
            <div className="divide-y divide-slate-100">
              {data.items.map((item) => (
                <div
                  key={item.emailId}
                  onClick={() => navigate(`/emails/${item.emailId}`)}
                  className="flex cursor-pointer items-center gap-4 px-2 py-3.5 text-[13px] transition hover:bg-slate-50/70"
                >
                  <div
                    className="w-40 shrink-0 truncate font-medium text-slate-800 sm:w-48"
                    title={item.recipientEmail}
                  >
                    To: {formatRecipientLabel(item.recipientEmail)}
                  </div>
                  <div className="shrink-0">
                    <StatusBadge status={item.status} />
                  </div>
                  <div className="min-w-0 flex-1 truncate">
                    <span className="font-semibold text-slate-900">{item.subject}</span>
                    {item.body && (
                      <span className="text-slate-400"> - {toPlainSnippet(item.body)}</span>
                    )}
                  </div>
                  <span className="hidden shrink-0 text-xs text-slate-400 sm:inline">
                    {new Date(item.sentAt ?? item.scheduledAt).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
            {data.total > data.limit && (
              <Pagination
                page={data.page}
                limit={data.limit}
                total={data.total}
                onPageChange={setPage}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}

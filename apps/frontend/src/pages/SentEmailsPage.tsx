import { useQuery } from '@tanstack/react-query';
import { Star } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EmailListToolbar } from '../components/EmailListToolbar';
import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';
import { Pagination } from '../components/Pagination';
import { TableSkeleton } from '../components/TableSkeleton';
import { emailsApi, extractApiErrorMessage } from '../services/api';
import {
  formatRecipientLabel,
  getStarredIds,
  toggleStarredId,
  toPlainSnippet,
} from '../utils/emailFormat';

const PAGE_SIZE = 15;

export function SentEmailsPage() {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [starredIds, setStarredIds] = useState<Set<string>>(() => getStarredIds());

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['emails', 'sent', page, status, search, fromDate, toDate],
    queryFn: () =>
      emailsApi.getSent({
        page,
        limit: PAGE_SIZE,
        status: status === 'all' ? undefined : status,
        search: search.trim() || undefined,
        from: fromDate ? new Date(`${fromDate}T00:00:00`).toISOString() : undefined,
        to: toDate ? new Date(`${toDate}T23:59:59`).toISOString() : undefined,
      }),
    refetchInterval: 10_000,
  });

  const handleToggleStar = (id: string) => {
    setStarredIds(toggleStarredId(id));
  };

  return (
    <div>
      <EmailListToolbar
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        onRefresh={() => void refetch()}
        isFetching={isFetching}
        showFilters={showFilters}
        onToggleFilters={() => setShowFilters((v) => !v)}
        filterContent={
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 focus:border-[#16A34A] focus:outline-none"
            >
              <option value="all">Sent &amp; Failed</option>
              <option value="sent">Sent Only</option>
              <option value="failed">Failed Only</option>
            </select>

            <input
              type="date"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                setPage(1);
              }}
              aria-label="From date"
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700 focus:border-[#16A34A] focus:outline-none"
            />

            <input
              type="date"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                setPage(1);
              }}
              aria-label="To date"
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700 focus:border-[#16A34A] focus:outline-none"
            />
          </div>
        }
      />

      {isLoading ? (
        <TableSkeleton rows={6} columns={4} />
      ) : isError ? (
        <div className="py-6">
          <ErrorState message={extractApiErrorMessage(error)} onRetry={() => void refetch()} />
        </div>
      ) : !data || data.items.length === 0 ? (
        <div className="py-10">
          <EmptyState
            title="No sent emails yet"
            description="Delivered emails will appear here once scheduled jobs complete."
          />
        </div>
      ) : (
        <>
          <div className="divide-y divide-slate-100">
            {data.items.map((item) => {
              const isStarred = starredIds.has(item.id);
              const snippet = toPlainSnippet(item.body);

              return (
                <div
                  key={item.id}
                  onClick={() => navigate(`/emails/${item.id}`)}
                  className="flex cursor-pointer items-center gap-4 px-2 py-3.5 transition hover:bg-slate-50/70"
                >
                  <div
                    className="w-40 shrink-0 truncate text-[13px] font-medium text-slate-800 sm:w-48"
                    title={item.recipientEmail}
                  >
                    To: {formatRecipientLabel(item.recipientEmail)}
                  </div>

                  <div className="shrink-0">
                    {item.status === 'failed' ? (
                      <span className="inline-flex items-center rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-medium text-rose-600">
                        Failed
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-full bg-[#F3F4F6] px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                        Sent
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 truncate text-[13px]">
                    <span className="font-semibold text-slate-900">{item.subject}</span>
                    {snippet && <span className="text-slate-400"> - {snippet}</span>}
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleStar(item.id);
                    }}
                    aria-label={isStarred ? 'Unstar email' : 'Star email'}
                    className="shrink-0 rounded p-1 text-slate-300 transition hover:text-amber-400"
                  >
                    <Star
                      className={`h-4 w-4 ${
                        isStarred ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                      }`}
                    />
                  </button>
                </div>
              );
            })}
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
  );
}

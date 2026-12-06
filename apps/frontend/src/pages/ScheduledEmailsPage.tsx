import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ban, Clock, Star } from 'lucide-react';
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
  formatScheduledPillTime,
  getStarredIds,
  toggleStarredId,
  toPlainSnippet,
} from '../utils/emailFormat';

const PAGE_SIZE = 15;

export function ScheduledEmailsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [starredIds, setStarredIds] = useState<Set<string>>(() => getStarredIds());

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['emails', 'scheduled', page, status, search],
    queryFn: () =>
      emailsApi.getScheduled({
        page,
        limit: PAGE_SIZE,
        status: status === 'all' ? undefined : status,
        search: search.trim() || undefined,
      }),
    refetchInterval: 8000,
  });

  const cancelMutation = useMutation({
    mutationFn: emailsApi.cancel,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['emails'] });
    },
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
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-medium text-slate-500">Status:</span>
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 focus:border-[#16A34A] focus:outline-none"
            >
              <option value="all">All Pending / Active</option>
              <option value="scheduled">Scheduled</option>
              <option value="processing">Processing</option>
              <option value="cancelled">Cancelled</option>
              <option value="failed">Failed</option>
            </select>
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
            title="No scheduled emails"
            description="Click Compose in the sidebar to schedule your next outbound email."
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
                  className="group flex cursor-pointer items-center gap-4 px-2 py-3.5 transition hover:bg-slate-50/70"
                >
                  <div
                    className="w-40 shrink-0 truncate text-[13px] font-medium text-slate-800 sm:w-48"
                    title={item.recipientEmail}
                  >
                    To: {formatRecipientLabel(item.recipientEmail)}
                  </div>

                  <div className="shrink-0">
                    {item.status === 'cancelled' ? (
                      <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-500">
                        Cancelled
                      </span>
                    ) : item.status === 'failed' ? (
                      <span className="inline-flex items-center rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-medium text-rose-600">
                        Failed
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF0DB] px-2.5 py-0.5 text-[11px] font-medium text-[#C2410C]">
                        <Clock className="h-3 w-3" />
                        {formatScheduledPillTime(item.scheduledAt)}
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 truncate text-[13px]">
                    <span className="font-semibold text-slate-900">{item.subject}</span>
                    {snippet && <span className="text-slate-400"> - {snippet}</span>}
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {item.status === 'scheduled' && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          cancelMutation.mutate(item.id);
                        }}
                        disabled={cancelMutation.isPending}
                        title="Cancel scheduled email"
                        className="hidden items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 group-hover:inline-flex"
                      >
                        <Ban className="h-3 w-3" />
                        Cancel
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleStar(item.id);
                      }}
                      aria-label={isStarred ? 'Unstar email' : 'Star email'}
                      className="rounded p-1 text-slate-300 transition hover:text-amber-400"
                    >
                      <Star
                        className={`h-4 w-4 ${
                          isStarred ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                        }`}
                      />
                    </button>
                  </div>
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

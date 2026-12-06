import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Archive,
  ArrowLeft,
  ChevronDown,
  ExternalLink,
  Loader2,
  Star,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ErrorState } from '../components/ErrorState';
import { useAuth } from '../contexts/AuthContext';
import { emailsApi, extractApiErrorMessage } from '../services/api';
import {
  formatDetailTimestamp,
  formatRecipientLabel,
  getStarredIds,
  toggleStarredId,
} from '../utils/emailFormat';

function sanitizeHtml(rawHtml: string): string {
  return rawHtml
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '');
}

export function EmailDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [starredIds, setStarredIds] = useState<Set<string>>(() => getStarredIds());

  const { data: email, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['emails', 'detail', id],
    queryFn: () => emailsApi.getById(id!),
    enabled: Boolean(id),
  });

  const cancelMutation = useMutation({
    mutationFn: emailsApi.cancel,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['emails'] });
      void refetch();
    },
  });

  const isStarred = id ? starredIds.has(id) : false;

  const renderedHtml = useMemo(() => {
    if (!email) return '';
    const hasHtmlTag = /<\/?[a-z][\s\S]*>/i.test(email.body);
    if (hasHtmlTag) {
      return sanitizeHtml(email.body);
    }
    return '';
  }, [email]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <Loader2 className="h-7 w-7 animate-spin text-[#00A63E]" />
      </div>
    );
  }

  if (isError || !email) {
    return (
      <div className="min-h-screen bg-white p-8">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="mb-4 inline-flex items-center gap-2 text-xs font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>
        <ErrorState
          message={error ? extractApiErrorMessage(error) : 'Email not found'}
          onRetry={() => void refetch()}
        />
      </div>
    );
  }

  const senderDisplay = formatRecipientLabel(email.sender.email);
  const senderInitial = senderDisplay.charAt(0).toUpperCase() || 'S';

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Top Bar */}
      <header className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="Back"
            className="rounded-lg p-1.5 text-slate-700 transition hover:bg-slate-100"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h1 className="truncate text-base font-medium text-slate-900">{email.subject}</h1>
        </div>

        <div className="flex shrink-0 items-center gap-2.5">
          <button
            type="button"
            onClick={() => id && setStarredIds(toggleStarredId(id))}
            title={isStarred ? 'Unstar' : 'Star'}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-amber-400"
          >
            <Star
              className={`h-4 w-4 ${isStarred ? 'fill-amber-400 text-amber-400' : ''}`}
            />
          </button>

          <button
            type="button"
            onClick={() => navigate('/scheduled')}
            title="Back to inbox"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <Archive className="h-4 w-4" />
          </button>

          <button
            type="button"
            disabled={email.status !== 'scheduled' || cancelMutation.isPending}
            onClick={() => cancelMutation.mutate(email.id)}
            title={
              email.status === 'scheduled'
                ? 'Cancel scheduled email'
                : 'Only scheduled emails can be cancelled'
            }
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Trash2 className="h-4 w-4" />
          </button>

          {user?.avatar ? (
            <img
              src={user.avatar}
              alt={user.name}
              className="ml-1 h-7 w-7 rounded-full object-cover"
            />
          ) : (
            <div className="ml-1 flex h-7 w-7 items-center justify-center rounded-full bg-[#E7F8EE] text-xs font-bold text-[#00A63E]">
              {user?.name?.charAt(0).toUpperCase() ?? 'U'}
            </div>
          )}
        </div>
      </header>

      {/* Email Body Container */}
      <main className="mx-auto max-w-4xl px-6 py-8 sm:px-10">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#00A63E] text-sm font-semibold text-white">
              {senderInitial}
            </div>
            <div>
              <div className="flex flex-wrap items-baseline gap-1.5">
                <span className="text-sm font-semibold text-slate-900">{senderDisplay}</span>
                <span className="text-xs text-slate-400">&lt;{email.sender.email}&gt;</span>
              </div>
              <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                <span>to {email.recipientEmail}</span>
                <ChevronDown className="h-3 w-3 text-slate-400" />
              </p>
            </div>
          </div>

          <span className="shrink-0 text-xs text-slate-400">
            {formatDetailTimestamp(email.sentAt ?? email.scheduledAt)}
          </span>
        </div>

        <div className="mt-8 pl-0 sm:pl-[54px]">
          {renderedHtml ? (
            <div
              className="prose prose-sm max-w-none text-[13.5px] leading-relaxed text-slate-800"
              dangerouslySetInnerHTML={{ __html: renderedHtml }}
            />
          ) : (
            <div className="whitespace-pre-wrap text-[13.5px] leading-relaxed text-slate-800">
              {email.body}
            </div>
          )}

          {/* Contextual Delivery Metadata */}
          {(email.etherealPreviewUrl || email.errorMessage || email.status !== 'sent') && (
            <div className="mt-8 flex flex-wrap items-center gap-2.5 border-t border-slate-100 pt-4 text-xs">
              <span className="rounded-full bg-[#F3F4F6] px-2.5 py-0.5 font-medium capitalize text-slate-600">
                Status: {email.status}
              </span>

              {email.etherealPreviewUrl && (
                <a
                  href={email.etherealPreviewUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-full bg-[#E7F8EE] px-3 py-0.5 font-medium text-[#15803D] hover:bg-[#D8F3E3]"
                >
                  Open Ethereal Preview
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}

              {email.errorMessage && (
                <span className="rounded-full bg-rose-50 px-3 py-0.5 font-medium text-rose-600">
                  Error: {email.errorMessage}
                </span>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

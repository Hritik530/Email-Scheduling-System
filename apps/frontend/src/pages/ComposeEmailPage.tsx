import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  AlignLeft,
  ArrowLeft,
  Bold,
  Calendar,
  ChevronsUpDown,
  Clock,
  Indent,
  Italic,
  List,
  ListOrdered,
  Loader2,
  Outdent,
  Paperclip,
  Quote,
  Redo2,
  RemoveFormatting,
  Sparkles,
  Strikethrough,
  Type,
  Underline,
  Undo2,
  Upload,
  X,
} from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { emailsApi, extractApiErrorMessage, sendersApi } from '../services/api';
import { parseRecipientsContent } from '../utils/csvParser';

interface AttachmentPreview {
  id: string;
  name: string;
  sizeLabel: string;
  previewUrl?: string;
}

function toDateTimeLocalString(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function buildTomorrowAt(hour: number, minute = 0): Date {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(hour, minute, 0, 0);
  return d;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function ComposeEmailPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [senderId, setSenderId] = useState('');
  const [recipients, setRecipients] = useState<string[]>([]);
  const [recipientInput, setRecipientInput] = useState('');
  const [showAllRecipients, setShowAllRecipients] = useState(false);
  const [subject, setSubject] = useState('');
  const [delayInput, setDelayInput] = useState('');
  const [hourlyLimitInput, setHourlyLimitInput] = useState('');
  const [bodyHtml, setBodyHtml] = useState('');
  const [attachments, setAttachments] = useState<AttachmentPreview[]>([]);
  const [uploadStats, setUploadStats] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [sendLaterOpen, setSendLaterOpen] = useState(false);
  const [scheduledDateTime, setScheduledDateTime] = useState('');
  const [selectedPreset, setSelectedPreset] = useState<string | null>(null);
  const [hasConfirmedSchedule, setHasConfirmedSchedule] = useState(false);

  const [idempotencyKey] = useState(() => crypto.randomUUID());

  const editorRef = useRef<HTMLDivElement>(null);
  const listFileInputRef = useRef<HTMLInputElement>(null);
  const attachFileInputRef = useRef<HTMLInputElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const { data: senders = [], isLoading: sendersLoading } = useQuery({
    queryKey: ['senders'],
    queryFn: sendersApi.list,
  });

  const activeSenders = useMemo(() => senders.filter((s) => s.isActive), [senders]);

  useEffect(() => {
    if (!senderId && activeSenders.length > 0) {
      setSenderId(activeSenders[0].id);
    }
  }, [activeSenders, senderId]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setSendLaterOpen(false);
      }
    };
    if (sendLaterOpen) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [sendLaterOpen]);

  const etherealMutation = useMutation({
    mutationFn: sendersApi.provisionEthereal,
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: ['senders'] });
      setSenderId(created.id);
      setSubmitError(null);
    },
    onError: (err) => setSubmitError(extractApiErrorMessage(err)),
  });

  const scheduleMutation = useMutation({
    mutationFn: emailsApi.schedule,
    onSuccess: (data) => {
      void queryClient.invalidateQueries({ queryKey: ['emails'] });
      void queryClient.invalidateQueries({ queryKey: ['emails', 'stats'] });
      navigate('/scheduled', {
        state: {
          bannerMessage: data.duplicate
            ? `Campaign already scheduled (${data.scheduledCount} emails).`
            : `Scheduled ${data.scheduledCount} email(s) successfully.`,
        },
      });
    },
    onError: (err) => {
      setSubmitError(extractApiErrorMessage(err));
    },
  });

  const addRecipientsFromText = (raw: string) => {
    const parsed = parseRecipientsContent(raw, 'manual.txt');
    if (parsed.validEmails.length === 0) return false;
    setRecipients((prev) => {
      const merged = new Set(prev);
      for (const email of parsed.validEmails) {
        merged.add(email);
      }
      return Array.from(merged);
    });
    return true;
  };

  const handleRecipientKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (['Enter', ',', 'Tab'].includes(e.key) && recipientInput.trim()) {
      e.preventDefault();
      if (addRecipientsFromText(recipientInput)) {
        setRecipientInput('');
        setSubmitError(null);
      } else {
        setSubmitError(`"${recipientInput.trim()}" is not a valid email address.`);
      }
    } else if (e.key === 'Backspace' && !recipientInput && recipients.length > 0) {
      setRecipients((prev) => prev.slice(0, -1));
    }
  };

  const handleListUpload = async (file: File) => {
    setSubmitError(null);
    setUploadStats(null);
    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.csv') && !lower.endsWith('.txt')) {
      setSubmitError('Please upload a .csv or .txt file.');
      return;
    }
    try {
      const text = await file.text();
      const parsed = parseRecipientsContent(text, file.name);
      if (parsed.validEmails.length === 0) {
        setSubmitError('No valid email addresses found in the uploaded file.');
        return;
      }
      setRecipients((prev) => {
        const merged = new Set(prev);
        for (const email of parsed.validEmails) {
          merged.add(email);
        }
        return Array.from(merged);
      });
      setUploadStats(
        `Loaded ${parsed.validEmails.length} valid email(s) from ${file.name}` +
          (parsed.duplicateCount > 0 ? ` • ${parsed.duplicateCount} duplicate(s) removed` : '') +
          (parsed.invalidEntries.length > 0 ? ` • ${parsed.invalidEntries.length} invalid skipped` : ''),
      );
    } catch {
      setSubmitError('Failed to read uploaded recipient list.');
    }
  };

  const handleAttachmentSelect = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const next: AttachmentPreview[] = [];
    for (const file of Array.from(files)) {
      const isImage = file.type.startsWith('image/');
      next.push({
        id: crypto.randomUUID(),
        name: file.name,
        sizeLabel: formatBytes(file.size),
        previewUrl: isImage ? URL.createObjectURL(file) : undefined,
      });
    }
    setAttachments((prev) => [...prev, ...next]);
  };

  const execFormat = (command: string, value?: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false, value);
    if (editorRef.current) {
      setBodyHtml(editorRef.current.innerHTML);
    }
  };

  const handleSubmit = () => {
    setSubmitError(null);

    let finalRecipients = [...recipients];
    if (recipientInput.trim()) {
      const parsed = parseRecipientsContent(recipientInput, 'manual.txt');
      if (parsed.validEmails.length > 0) {
        const merged = new Set(finalRecipients);
        parsed.validEmails.forEach((e) => merged.add(e));
        finalRecipients = Array.from(merged);
        setRecipients(finalRecipients);
        setRecipientInput('');
      } else {
        setSubmitError(`Invalid recipient email: "${recipientInput.trim()}"`);
        return;
      }
    }

    if (!senderId) {
      setSubmitError('Please select or generate an active sender account.');
      return;
    }
    if (finalRecipients.length === 0) {
      setSubmitError('Please add at least one recipient email.');
      return;
    }
    if (!subject.trim()) {
      setSubmitError('Subject is required.');
      return;
    }

    const html = editorRef.current?.innerHTML ?? bodyHtml;
    const plain = (editorRef.current?.innerText ?? '').trim();
    if (!plain) {
      setSubmitError('Please write your email message.');
      return;
    }

    const parsedDelay = delayInput.trim() ? Number(delayInput) : 2000;
    const parsedLimit = hourlyLimitInput.trim() ? Number(hourlyLimitInput) : 100;

    if (!Number.isFinite(parsedDelay) || parsedDelay < 0) {
      setSubmitError('Delay between emails must be 0 or greater.');
      return;
    }
    if (!Number.isFinite(parsedLimit) || parsedLimit < 1) {
      setSubmitError('Hourly limit must be at least 1.');
      return;
    }

    const startTimeIso =
      hasConfirmedSchedule && scheduledDateTime
        ? new Date(scheduledDateTime).toISOString()
        : new Date(Date.now() + 3000).toISOString();

    scheduleMutation.mutate({
      subject: subject.trim(),
      body: html,
      recipients: finalRecipients,
      startTime: startTimeIso,
      delayBetweenEmails: Math.round(parsedDelay),
      hourlyLimit: Math.round(parsedLimit),
      senderId,
      idempotencyKey,
    });
  };

  const visibleRecipients = showAllRecipients ? recipients : recipients.slice(0, 3);
  const hiddenCount = recipients.length > 3 && !showAllRecipients ? recipients.length - 3 : 0;

  const schedulePresets = [
    { label: 'Tomorrow', date: buildTomorrowAt(9, 0) },
    { label: 'Tomorrow, 10:00 AM', date: buildTomorrowAt(10, 0) },
    { label: 'Tomorrow, 11:00 AM', date: buildTomorrowAt(11, 0) },
    { label: 'Tomorrow, 3:00 PM', date: buildTomorrowAt(15, 0) },
  ];

  const primaryLabel = hasConfirmedSchedule || attachments.length > 0 ? 'Send Later' : 'Send';

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Top Header */}
      <header className="relative flex items-center justify-between px-6 py-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="Back"
            className="rounded-lg p-1.5 text-slate-700 transition hover:bg-slate-100"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h1 className="text-lg font-medium text-slate-800">Compose New Email</h1>
        </div>

        <div className="flex items-center gap-3.5">
          {/* Attachment Trigger */}
          <button
            type="button"
            onClick={() => attachFileInputRef.current?.click()}
            title="Attach file"
            className={`relative rounded-lg p-1.5 transition hover:bg-slate-100 ${
              attachments.length > 0 ? 'text-[#16A34A]' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <Paperclip className="h-4 w-4" />
            {attachments.length > 0 && (
              <span className="absolute -bottom-0.5 -right-0.5 flex h-3.5 min-w-[14px] items-center justify-center rounded-full bg-[#E7F8EE] px-1 text-[9px] font-bold text-[#16A34A]">
                {attachments.length}
              </span>
            )}
          </button>
          <input
            ref={attachFileInputRef}
            type="file"
            multiple
            className="hidden"
            onChange={(e) => handleAttachmentSelect(e.target.files)}
          />

          {/* Schedule Clock Trigger */}
          <button
            type="button"
            onClick={() => setSendLaterOpen((v) => !v)}
            title="Schedule send time"
            className={`rounded-lg p-1.5 transition hover:bg-slate-100 ${
              hasConfirmedSchedule || sendLaterOpen
                ? 'text-[#16A34A]'
                : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <Clock className="h-4 w-4" />
          </button>

          {/* Send / Send Later Primary Pill */}
          <button
            type="button"
            onClick={handleSubmit}
            disabled={scheduleMutation.isPending}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#16A34A] bg-white px-5 py-1.5 text-xs font-medium text-[#16A34A] transition hover:bg-[#E7F8EE] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {scheduleMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {primaryLabel}
          </button>
        </div>

        {/* Send Later Popover */}
        {sendLaterOpen && (
          <div
            ref={popoverRef}
            className="absolute right-6 top-16 z-50 w-72 rounded-xl bg-white p-4 shadow-[0_8px_30px_rgba(15,23,42,0.12)] ring-1 ring-slate-200/80"
          >
            <h2 className="text-[13px] font-semibold text-slate-900">Send Later</h2>

            <div className="mt-3 flex items-center justify-between border-b border-slate-200 pb-2">
              <input
                type="datetime-local"
                value={scheduledDateTime}
                onChange={(e) => {
                  setScheduledDateTime(e.target.value);
                  setSelectedPreset(null);
                }}
                aria-label="Pick date & time"
                className="w-full bg-transparent text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none"
              />
              <Calendar className="ml-2 h-4 w-4 shrink-0 text-slate-400" />
            </div>

            <div className="mt-3 space-y-1">
              {schedulePresets.map((preset) => {
                const isSelected = selectedPreset === preset.label;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setSelectedPreset(preset.label);
                      setScheduledDateTime(toDateTimeLocalString(preset.date));
                    }}
                    className={`block w-full rounded-lg px-2 py-2 text-left text-xs transition ${
                      isSelected
                        ? 'bg-[#E7F8EE] font-medium text-[#15803D]'
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-5 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setHasConfirmedSchedule(false);
                  setScheduledDateTime('');
                  setSelectedPreset(null);
                  setSendLaterOpen(false);
                }}
                className="text-xs font-medium text-slate-600 hover:text-slate-900"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!scheduledDateTime) {
                    setScheduledDateTime(toDateTimeLocalString(buildTomorrowAt(10, 0)));
                    setSelectedPreset('Tomorrow, 10:00 AM');
                  }
                  setHasConfirmedSchedule(true);
                  setSendLaterOpen(false);
                }}
                className="rounded-full border border-[#16A34A] px-4 py-1 text-xs font-medium text-[#16A34A] transition hover:bg-[#E7F8EE]"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Compose Form */}
      <div className="mx-auto max-w-4xl px-6 pb-12 pt-4">
        {submitError && (
          <div className="mb-4 flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{submitError}</span>
            </div>
            <button type="button" onClick={() => setSubmitError(null)}>
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* From Row */}
        <div className="flex items-center py-2.5">
          <span className="w-20 shrink-0 text-xs font-medium text-slate-500">From</span>
          {sendersLoading ? (
            <div className="h-8 w-48 animate-pulse rounded-lg bg-slate-100" />
          ) : activeSenders.length === 0 ? (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => etherealMutation.mutate()}
                disabled={etherealMutation.isPending}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#E7F8EE] px-3 py-1.5 font-medium text-[#15803D] hover:bg-[#D8F3E3]"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {etherealMutation.isPending ? 'Generating...' : 'Auto-Generate Ethereal Sender'}
              </button>
              <Link to="/settings" className="text-slate-500 underline hover:text-slate-800">
                Configure SMTP
              </Link>
            </div>
          ) : (
            <select
              value={senderId}
              onChange={(e) => setSenderId(e.target.value)}
              aria-label="From sender"
              className="rounded-lg bg-[#F3F4F6] px-3 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#16A34A]/25"
            >
              {activeSenders.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.email}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* To Row */}
        <div className="flex items-start border-b border-slate-100 py-2.5">
          <span className="mt-1.5 w-20 shrink-0 text-xs font-medium text-slate-500">To</span>
          <div className="flex flex-1 flex-wrap items-center justify-between gap-2">
            <div className="flex flex-1 flex-wrap items-center gap-1.5">
              {visibleRecipients.map((email) => (
                <span
                  key={email}
                  className="inline-flex items-center gap-1 rounded-full border border-[#16A34A]/60 bg-[#E7F8EE]/50 px-2.5 py-0.5 text-[11px] font-medium text-slate-800"
                >
                  {email}
                  <button
                    type="button"
                    onClick={() => setRecipients((prev) => prev.filter((item) => item !== email))}
                    aria-label={`Remove ${email}`}
                    className="text-slate-400 hover:text-slate-700"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}

              {hiddenCount > 0 && (
                <button
                  type="button"
                  onClick={() => setShowAllRecipients(true)}
                  className="rounded-full border border-[#16A34A]/60 bg-[#E7F8EE]/50 px-2 py-0.5 text-[11px] font-medium text-slate-800 hover:bg-[#E7F8EE]"
                >
                  +{hiddenCount}
                </button>
              )}

              {showAllRecipients && recipients.length > 3 && (
                <button
                  type="button"
                  onClick={() => setShowAllRecipients(false)}
                  className="text-[11px] font-medium text-slate-400 hover:text-slate-600"
                >
                  Collapse
                </button>
              )}

              <input
                type="text"
                value={recipientInput}
                onChange={(e) => setRecipientInput(e.target.value)}
                onKeyDown={handleRecipientKeyDown}
                onBlur={() => {
                  if (recipientInput.trim() && addRecipientsFromText(recipientInput)) {
                    setRecipientInput('');
                  }
                }}
                placeholder={recipients.length === 0 ? 'recipient@example.com' : ''}
                aria-label="Recipient email"
                className="min-w-[160px] flex-1 bg-transparent py-1 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => listFileInputRef.current?.click()}
              className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-[#16A34A] transition hover:text-[#15803D]"
            >
              <Upload className="h-3.5 w-3.5" />
              Upload List
            </button>
            <input
              ref={listFileInputRef}
              type="file"
              accept=".csv,.txt,text/csv,text/plain"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleListUpload(file);
                e.target.value = '';
              }}
            />
          </div>
        </div>

        {uploadStats && (
          <p className="mt-1.5 pl-20 text-[11px] font-medium text-[#16A34A]">{uploadStats}</p>
        )}

        {/* Subject Row */}
        <div className="flex items-center border-b border-slate-100 py-2.5">
          <span className="w-20 shrink-0 text-xs font-medium text-slate-500">Subject</span>
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Subject"
            aria-label="Subject"
            className="flex-1 bg-transparent py-1 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
        </div>

        {/* Delay & Hourly Limit Row */}
        <div className="flex flex-wrap items-center gap-6 py-4">
          <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700">
            <span>Delay between 2 emails</span>
            <input
              type="number"
              min={0}
              value={delayInput}
              onChange={(e) => setDelayInput(e.target.value)}
              placeholder="00"
              title="Delay between emails in milliseconds (default: 2000ms)"
              className="h-9 w-16 rounded-lg border border-slate-200 bg-white px-2 text-center text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#16A34A] focus:outline-none"
            />
          </label>

          <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700">
            <span>Hourly Limit</span>
            <input
              type="number"
              min={1}
              value={hourlyLimitInput}
              onChange={(e) => setHourlyLimitInput(e.target.value)}
              placeholder="00"
              title="Maximum emails per hour per sender (default: 100)"
              className="h-9 w-16 rounded-lg border border-slate-200 bg-white px-2 text-center text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#16A34A] focus:outline-none"
            />
          </label>

          {hasConfirmedSchedule && scheduledDateTime && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF0DB] px-2.5 py-1 text-[11px] font-medium text-[#C2410C]">
              <Clock className="h-3 w-3" />
              Scheduled: {new Date(scheduledDateTime).toLocaleString()}
            </span>
          )}
        </div>

        {/* Rich Text Editor Container */}
        <div className="rounded-xl bg-[#FAFAFA] p-4">
          {/* Floating White Formatting Toolbar Pill */}
          <div className="mb-3 inline-flex flex-wrap items-center gap-0.5 rounded-xl border border-slate-100 bg-white px-2.5 py-1.5 shadow-[0_1px_4px_rgba(15,23,42,0.05)]">
            <ToolbarButton title="Undo" onClick={() => execFormat('undo')}>
              <Undo2 className="h-3.5 w-3.5" />
            </ToolbarButton>
            <ToolbarButton title="Redo" onClick={() => execFormat('redo')}>
              <Redo2 className="h-3.5 w-3.5" />
            </ToolbarButton>

            <span className="mx-1 h-4 w-px bg-slate-200" />

            <ToolbarButton title="Large Heading" onClick={() => execFormat('fontSize', '4')}>
              <Type className="h-3.5 w-3.5" />
            </ToolbarButton>

            <span className="mx-1 h-4 w-px bg-slate-200" />

            <ToolbarButton title="Bold" onClick={() => execFormat('bold')}>
              <Bold className="h-3.5 w-3.5" />
            </ToolbarButton>
            <ToolbarButton title="Italic" onClick={() => execFormat('italic')}>
              <Italic className="h-3.5 w-3.5" />
            </ToolbarButton>
            <ToolbarButton title="Underline" onClick={() => execFormat('underline')}>
              <Underline className="h-3.5 w-3.5" />
            </ToolbarButton>

            <span className="mx-1 h-4 w-px bg-slate-200" />

            <ToolbarButton title="Align Left" onClick={() => execFormat('justifyLeft')}>
              <AlignLeft className="h-3.5 w-3.5" />
            </ToolbarButton>
            <ToolbarButton title="Align Center" onClick={() => execFormat('justifyCenter')}>
              <ChevronsUpDown className="h-3.5 w-3.5" />
            </ToolbarButton>

            <span className="mx-1 h-4 w-px bg-slate-200" />

            <ToolbarButton title="Numbered List" onClick={() => execFormat('insertOrderedList')}>
              <ListOrdered className="h-3.5 w-3.5" />
            </ToolbarButton>
            <ToolbarButton title="Bulleted List" onClick={() => execFormat('insertUnorderedList')}>
              <List className="h-3.5 w-3.5" />
            </ToolbarButton>
            <ToolbarButton title="Outdent" onClick={() => execFormat('outdent')}>
              <Outdent className="h-3.5 w-3.5" />
            </ToolbarButton>
            <ToolbarButton title="Indent" onClick={() => execFormat('indent')}>
              <Indent className="h-3.5 w-3.5" />
            </ToolbarButton>
            <ToolbarButton title="Quote" onClick={() => execFormat('formatBlock', 'blockquote')}>
              <Quote className="h-3.5 w-3.5" />
            </ToolbarButton>
            <ToolbarButton title="Clear Formatting" onClick={() => execFormat('removeFormat')}>
              <RemoveFormatting className="h-3.5 w-3.5" />
            </ToolbarButton>

            <span className="mx-1 h-4 w-px bg-slate-200" />

            <ToolbarButton title="Strikethrough" onClick={() => execFormat('strikeThrough')}>
              <Strikethrough className="h-3.5 w-3.5" />
            </ToolbarButton>
          </div>

          <div
            ref={editorRef}
            contentEditable
            suppressContentEditableWarning
            data-placeholder="Type Your Reply..."
            onInput={(e) => setBodyHtml(e.currentTarget.innerHTML)}
            className="rich-editor min-h-[280px] text-[13px] leading-relaxed text-slate-800 focus:outline-none"
          />
        </div>

        {/* Attachment Thumbnails */}
        {attachments.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-3">
            {attachments.map((att) => (
              <div
                key={att.id}
                className="group relative w-44 overflow-hidden rounded-xl border border-slate-200 bg-slate-50"
              >
                {att.previewUrl ? (
                  <img
                    src={att.previewUrl}
                    alt={att.name}
                    className="h-24 w-full object-cover"
                  />
                ) : (
                  <div className="flex h-24 items-center justify-center bg-slate-100 text-xs text-slate-500">
                    {att.name}
                  </div>
                )}
                <div className="bg-white px-2.5 py-1.5">
                  <p className="truncate text-[11px] font-medium text-slate-800">{att.name}</p>
                  <p className="text-[10px] text-slate-400">{att.sizeLabel}</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setAttachments((prev) => prev.filter((item) => item.id !== att.id))
                  }
                  aria-label={`Remove ${att.name}`}
                  className="absolute right-1.5 top-1.5 rounded-full bg-slate-900/60 p-1 text-white opacity-0 transition group-hover:opacity-100"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function ToolbarButton({
  title,
  onClick,
  children,
}: {
  title: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className="rounded-md p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
    >
      {children}
    </button>
  );
}

import { AlertCircle, Loader2 } from 'lucide-react';
import React, { useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { authApi } from '../services/api';

export function LoginPage() {
  const { isAuthenticated, isLoading } = useAuth();
  const [searchParams] = useSearchParams();
  const [redirecting, setRedirecting] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [formNotice, setFormNotice] = useState<string | null>(null);

  const oauthError = searchParams.get('error');

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <Loader2 className="h-7 w-7 animate-spin text-[#00A63E]" />
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/scheduled" replace />;
  }

  const handleGoogleLogin = () => {
    setRedirecting(true);
    window.location.href = authApi.getGoogleLoginUrl();
  };

  const handleEmailLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setFormNotice('Please enter your Email ID and Password, or continue with Google.');
      return;
    }
    setFormNotice(
      'Email/password authentication is not configured on this server. Please click "Login with Google" above.',
    );
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-white px-4 py-12">
      <div className="w-full max-w-[390px] rounded-xl border border-slate-200/90 bg-white px-8 py-9 shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
        <h1 className="text-center text-2xl font-bold tracking-tight text-slate-900">Login</h1>

        {(oauthError || formNotice) && (
          <div className="mt-5 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{oauthError || formNotice}</span>
          </div>
        )}

        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={redirecting}
          className="mt-6 flex w-full items-center justify-center gap-2.5 rounded-lg bg-[#E7F8EE] px-4 py-2.5 text-[13px] font-medium text-slate-800 transition hover:bg-[#D8F3E3] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {redirecting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin text-[#00A63E]" />
              <span>Redirecting to Google...</span>
            </>
          ) : (
            <>
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              <span>Login with Google</span>
            </>
          )}
        </button>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-slate-200/80" />
          <span className="text-[11px] font-medium text-slate-400">or sign up through email</span>
          <div className="h-px flex-1 bg-slate-200/80" />
        </div>

        <form onSubmit={handleEmailLogin} className="space-y-3">
          <input
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (formNotice) setFormNotice(null);
            }}
            placeholder="Email ID"
            aria-label="Email ID"
            className="w-full rounded-lg bg-[#F3F4F6] px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#16A34A]/30"
          />
          <input
            type="password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (formNotice) setFormNotice(null);
            }}
            placeholder="Password"
            aria-label="Password"
            className="w-full rounded-lg bg-[#F3F4F6] px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#16A34A]/30"
          />

          <button
            type="submit"
            className="mt-2 w-full rounded-lg bg-[#00A63E] py-2.5 text-xs font-semibold text-white transition hover:bg-[#009136]"
          >
            Login
          </button>
        </form>
      </div>
    </div>
  );
}

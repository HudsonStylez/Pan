import { useState } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase.ts';
import { apiFetch, setAuthToken } from '../api.ts';
import { AuthUser } from '../types.ts';

interface AuthGateProps {
  hasSuperAdmin: boolean;
  initialMode?: 'login' | 'register';
  onNavigateEligibility: () => void;
  onAuthenticated: (user: AuthUser, verificationToken?: string) => void;
}

export function AuthGate({
  hasSuperAdmin,
  initialMode,
  onNavigateEligibility,
  onAuthenticated,
}: AuthGateProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'claim'>(initialMode || 'login');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('+234');
  const [password, setPassword] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'claim') {
        const res = await apiFetch<{ token: string; user: AuthUser }>('/api/auth/bootstrap-admin', {
          method: 'POST',
          body: JSON.stringify({ email, phone, password }),
        });
        setAuthToken(res.token);
        onAuthenticated(res.user);
      } else if (mode === 'register') {
        const res = await apiFetch<{
          token: string;
          user: AuthUser;
          verificationToken?: string;
        }>('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({
            email,
            phone,
            password,
            referralCode: referralCode.trim() || undefined,
          }),
        });
        setAuthToken(res.token);
        onAuthenticated(res.user, res.verificationToken);
      } else {
        const res = await apiFetch<{
          token: string;
          user: AuthUser;
          verificationToken?: string;
        }>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        setAuthToken(res.token);
        onAuthenticated(res.user, res.verificationToken);
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleSignIn() {
    setError(null);
    setLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleAuthProvider);
      const idToken = await cred.user.getIdToken();
      const res = await apiFetch<{ token: string; user: AuthUser }>('/api/auth/firebase-signin', {
        method: 'POST',
        body: JSON.stringify({ idToken }),
      });
      setAuthToken(res.token);
      onAuthenticated(res.user);
    } catch (err: any) {
      setError(err.message || 'Google Sign-In could not be completed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10 sm:py-12 space-y-6">
      <div className="bento-glass rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="space-y-2 border-b border-emerald-950/15 dark:border-white/12 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-mono uppercase tracking-widest text-[#92400E] dark:text-amber-300 font-semibold">
              Official Portal Access
            </span>
            <button
              type="button"
              onClick={onNavigateEligibility}
              className="btn-secondary !min-h-9 !px-3.5 !py-1.5 !text-xs"
            >
              Run Free Eligibility Check First
            </button>
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#0D1B17] dark:text-white tracking-wide">
            {mode === 'claim'
              ? 'Claim Initial Super Admin'
              : mode === 'register'
                ? 'Create Applicant Account'
                : 'Sign In to Grant Portal'}
          </h2>
          <p className="text-sm text-[#2F4942] dark:text-stone-300 leading-relaxed">
            New applicants register an account or verify instantly with Gmail, complete KYC identity details, and submit directly into the 200-seat monthly merit pool.
          </p>
        </div>

        <div className="flex items-center gap-1.5 p-1.5 rounded-2xl bento-glass-subtle">
          <button
            type="button"
            onClick={() => {
              setError(null);
              setMode('login');
            }}
            className={`flex-1 min-h-10 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
              mode === 'login'
                ? 'bg-[#0B5335] text-white dark:bg-emerald-500 dark:text-slate-950 shadow-sm'
                : 'text-[#2F4942] dark:text-stone-300 hover:text-[#0D1B17] dark:hover:text-white'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setMode('register');
            }}
            className={`flex-1 min-h-10 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
              mode === 'register'
                ? 'bg-[#0B5335] text-white dark:bg-emerald-500 dark:text-slate-950 shadow-sm'
                : 'text-[#2F4942] dark:text-stone-300 hover:text-[#0D1B17] dark:hover:text-white'
            }`}
          >
            Create Account
          </button>
          {!hasSuperAdmin && (
            <button
              type="button"
              onClick={() => {
                setError(null);
                setMode('claim');
              }}
              className={`flex-1 min-h-10 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
                mode === 'claim'
                  ? 'bg-[#0B5335] dark:bg-emerald-500 text-white dark:text-slate-950 shadow-sm'
                  : 'text-[#0B5335] dark:text-emerald-300 hover:bg-emerald-950/6 dark:hover:bg-white/10'
              }`}
            >
              Claim Admin
            </button>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-2xl border border-red-400/50 bg-red-50/90 dark:bg-red-950/50 px-4 py-3 text-sm text-red-900 dark:text-red-200"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-[#0D1B17] dark:text-stone-100 mb-1.5">
              Official Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="founder@enterprise.org"
              className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          {(mode === 'register' || mode === 'claim') && (
            <div>
              <label className="block text-sm font-semibold text-[#0D1B17] dark:text-stone-100 mb-1.5">
                African / Diaspora Mobile Number (with country code)
              </label>
              <input
                type="tel"
                required={mode === 'register'}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+2348012345678"
                className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm font-mono"
              />
            </div>
          )}

          {mode === 'register' && (
            <div>
              <label className="block text-sm font-semibold text-[#0D1B17] dark:text-stone-100 mb-1.5">
                Community Referral Code (Optional · 50 Verified Referrals Unlock Auto-Spot)
              </label>
              <input
                type="text"
                value={referralCode}
                onChange={(e) => setReferralCode(e.target.value)}
                placeholder="PAEEGF-..."
                className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm font-mono uppercase"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-[#0D1B17] dark:text-stone-100 mb-1.5">
              Password (minimum 8 characters)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter account password"
              className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full !py-3.5 !text-sm"
          >
            {loading
              ? 'Processing...'
              : mode === 'claim'
                ? 'Initialize Super Admin Account'
                : mode === 'register'
                  ? 'Create Applicant Account & Continue'
                  : 'Sign In to Portal'}
          </button>
        </form>

        <div className="pt-4 border-t border-emerald-950/15 dark:border-white/12 space-y-3">
          <button
            type="button"
            disabled={loading}
            onClick={handleGoogleSignIn}
            className="btn-secondary w-full !py-3 !text-xs sm:!text-sm"
          >
            Continue with Gmail / Google Verification
          </button>
        </div>
      </div>

      {/* Clear 3-Step Guided What's Next Card */}
      <div className="bento-glass rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-mono uppercase tracking-widest text-[#0B5335] dark:text-emerald-300 font-semibold">
            What Happens Next After Sign-In
          </span>
          <ArrowRight className="w-4 h-4 text-[#0B5335] dark:text-emerald-300 shrink-0" />
        </div>
        <div className="grid sm:grid-cols-3 gap-3 text-xs sm:text-sm">
          <div className="bento-glass-subtle rounded-2xl p-4 space-y-1">
            <div className="font-mono font-semibold text-[#92400E] dark:text-amber-300 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              Step 1 · Email &amp; KYC
            </div>
            <p className="text-[#2F4942] dark:text-stone-300 leading-relaxed">
              Verify your Gmail/email and save personal KYC &amp; bank details.
            </p>
          </div>
          <div className="bento-glass-subtle rounded-2xl p-4 space-y-1">
            <div className="font-mono font-semibold text-[#0B5335] dark:text-emerald-300 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              Step 2 · Individual / Team
            </div>
            <p className="text-[#2F4942] dark:text-stone-300 leading-relaxed">
              Complete 7 guided proposal stages individually (₦5k) or as a 4–10 team (₦20k).
            </p>
          </div>
          <div className="bento-glass-subtle rounded-2xl p-4 space-y-1">
            <div className="font-mono font-semibold text-[#0B5335] dark:text-emerald-300 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              Step 3 · Slot 1–200 &amp; Publish
            </div>
            <p className="text-[#2F4942] dark:text-stone-300 leading-relaxed">
              Draw your contestant number, clear within 15 mins, and auto-publish your entry.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

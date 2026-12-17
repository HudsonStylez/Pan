import { useState } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase.ts';
import { apiFetch, setAuthToken } from '../api.ts';
import { AuthUser } from '../types.ts';
import { FeedbackToast } from './FeedbackToast.tsx';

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
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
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
            fullName: fullName.trim() || undefined,
            email,
            phone: phone.trim() || undefined,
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
              Grant Portal Access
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
                ? 'Quick Account Sign-Up'
                : 'Sign In to Grant Portal'}
          </h2>
          <p className="text-sm text-[#2F4942] dark:text-stone-300 leading-relaxed">
            {mode === 'register'
              ? 'Create your account in seconds with your email or Google account—then finish your 5 simple application steps.'
              : 'Sign in with your email or Google account to continue your application or track your status and referrals.'}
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

        <FeedbackToast
          feedback={error ? { type: 'err', text: error } : null}
          onDismiss={() => setError(null)}
        />

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label className="block text-sm font-semibold text-[#0D1B17] dark:text-stone-100 mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Amina Adeyemi"
                className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-[#0D1B17] dark:text-stone-100 mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@gmail.com"
              className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          {(mode === 'register' || mode === 'claim') && (
            <div>
              <label className="block text-sm font-semibold text-[#0D1B17] dark:text-stone-100 mb-1.5">
                {mode === 'register' ? 'Phone / WhatsApp Number (Optional)' : 'Admin Phone Number'}
              </label>
              <input
                type="tel"
                required={mode === 'claim'}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+2348012345678 (or skip for now)"
                className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm font-mono"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-[#0D1B17] dark:text-stone-100 mb-1.5">
              Password {mode === 'register' ? '(at least 6 characters)' : ''}
            </label>
            <input
              type="password"
              required
              minLength={mode === 'register' ? 6 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === 'register' ? 'Create a password (6+ characters)' : 'Enter your password'}
              className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          {mode === 'register' && (
            <div>
              <label className="block text-xs font-medium text-[#2F4942] dark:text-stone-300 mb-1.5">
                Referral Code (Optional)
              </label>
              <input
                type="text"
                value={referralCode}
                onChange={(e) => setReferralCode(e.target.value)}
                placeholder="PAEEGF-... (leave blank if none)"
                className="w-full glass-input rounded-xl px-3.5 py-2 text-sm font-mono uppercase"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full !py-3.5 !text-sm"
          >
            {loading
              ? 'Please wait...'
              : mode === 'claim'
                ? 'Initialize Super Admin Account'
                : mode === 'register'
                  ? 'Create Free Account & Start'
                  : 'Sign In to Portal'}
          </button>
        </form>

        <div className="pt-4 border-t border-emerald-950/15 dark:border-white/12 space-y-3">
          <div className="text-center text-xs text-[#2F4942] dark:text-stone-400 font-medium">
            Or sign in instantly with 1 click
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={handleGoogleSignIn}
            className="btn-secondary w-full !py-3 !text-xs sm:!text-sm"
          >
            Continue with Google / Gmail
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
              Step 1 · Email &amp; Profile
            </div>
            <p className="text-[#2F4942] dark:text-stone-300 leading-relaxed">
              Sign in with email or Gmail and choose how you wish to be addressed.
            </p>
          </div>
          <div className="bento-glass-subtle rounded-2xl p-4 space-y-1">
            <div className="font-mono font-semibold text-[#0B5335] dark:text-emerald-300 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              Step 2 · 5 Quick Steps
            </div>
            <p className="text-[#2F4942] dark:text-stone-300 leading-relaxed">
              Complete 5 simple form steps (50 words minimum story) individually (₦5k) or as a team (₦20k).
            </p>
          </div>
          <div className="bento-glass-subtle rounded-2xl p-4 space-y-1">
            <div className="font-mono font-semibold text-[#0B5335] dark:text-emerald-300 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              Step 3 · Pay &amp; Referrals
            </div>
            <p className="text-[#2F4942] dark:text-stone-300 leading-relaxed">
              Submit Step 6 payment inside the 15-min box and track your 50-referral auto-spot progress.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

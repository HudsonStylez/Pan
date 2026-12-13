import { useState } from 'react';
import { ArrowRight, CheckCircle2, ShieldCheck, XCircle } from 'lucide-react';
import { apiFetch } from '../api.ts';
import { defaultPaymentClearingConfig } from '../lib/sim/config.ts';
import {
  EligibilitySeedData,
  PaymentClearingConfig,
  PublicRoutePath,
  TrackType,
} from '../types.ts';

interface EligibilityCheckPageProps {
  africanCountries: string[];
  paymentConfig?: PaymentClearingConfig;
  onNavigate: (path: PublicRoutePath) => void;
  onPassToPortal: (seed: EligibilitySeedData) => void;
}

export function EligibilityCheckPage({
  africanCountries,
  paymentConfig,
  onNavigate,
  onPassToPortal,
}: EligibilityCheckPageProps) {
  const [country, setCountry] = useState('Nigeria');
  const [customCountry, setCustomCountry] = useState('');
  const [dob, setDob] = useState('1992-05-15');
  const [track, setTrack] = useState<TrackType>('BUSINESS');
  const [applicantType, setApplicantType] = useState('REGISTERED_BUSINESS');
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    eligible: boolean;
    track: TrackType;
    country: string;
    reasons: string[];
    summary: string;
  } | null>(null);

  const clearing = paymentConfig || defaultPaymentClearingConfig;
  const activeOptions = (clearing.paymentOptions || []).filter((o) => o.active);
  const activeCorridors = (clearing.rotatingAccounts || []).filter((a) => a.active);

  const effectiveCountry =
    country === '__NON_AFRICAN__' ? customCountry.trim() || 'United States' : country;

  async function handleCheck(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await apiFetch<{
        eligible: boolean;
        track: TrackType;
        country: string;
        reasons: string[];
        summary: string;
      }>('/api/public/eligibility', {
        method: 'POST',
        body: JSON.stringify({
          country: effectiveCountry,
          dob,
          applicantType,
          track,
          consent,
        }),
      });
      setResult(res);
    } catch (err: any) {
      setError(err.message || 'Unable to verify eligibility.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="bento-glass rounded-3xl p-6 sm:p-8 space-y-2.5">
        <div className="text-xs font-mono font-semibold uppercase tracking-widest text-[#92400E] dark:text-amber-300">
          Free Pre-Application Check · No Account Required
        </div>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0D1B17] dark:text-white">
          African Grant Eligibility Verification
        </h1>
        <p className="text-sm text-[#2F4942] dark:text-stone-300 max-w-2xl leading-relaxed">
          Confirm whether your country of citizenship or operation, age, applicant category, and
          selected track satisfy the Pan-African Grant Foundation rules across continental Africa
          and our global diaspora hubs before creating an account.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-red-400/50 bg-red-50/90 dark:bg-red-950/50 px-5 py-3.5 text-xs text-red-900 dark:text-red-200"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleCheck}
          className="lg:col-span-7 bento-glass rounded-3xl p-6 sm:p-7 space-y-5"
        >
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#0D1B17] dark:text-stone-100 mb-1.5">
                Country of Citizenship / Operation (54 African Union States)
              </label>
              <select
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
              >
                {africanCountries.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
                <option value="__NON_AFRICAN__">Non-African Country (Outside AU)</option>
              </select>
            </div>

            {country === '__NON_AFRICAN__' && (
              <div>
                <label className="block text-xs font-semibold text-[#0D1B17] dark:text-stone-100 mb-1.5">
                  Specify Non-African Country
                </label>
                <input
                  value={customCountry}
                  onChange={(e) => setCustomCountry(e.target.value)}
                  placeholder="United Kingdom / Canada / India"
                  className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#0D1B17] dark:text-stone-100 mb-1.5">
                  Date of Birth
                </label>
                <input
                  type="date"
                  required
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0D1B17] dark:text-stone-100 mb-1.5">
                  Grant Track
                </label>
                <select
                  value={track}
                  onChange={(e) => {
                    const nextTrack = e.target.value as TrackType;
                    setTrack(nextTrack);
                    setApplicantType(
                      nextTrack === 'SCHOOL' ? 'STUDENT_OR_SCHOOL' : 'REGISTERED_BUSINESS'
                    );
                  }}
                  className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
                >
                  <option value="BUSINESS">BUSINESS TRACK (35 Monthly Slots · 200 Pool)</option>
                  <option value="SCHOOL">SCHOOL TRACK (15 Monthly Slots · 200 Pool)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0D1B17] dark:text-stone-100 mb-1.5">
                Applicant Type
              </label>
              <select
                value={applicantType}
                onChange={(e) => setApplicantType(e.target.value)}
                className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
              >
                <option value="REGISTERED_BUSINESS">
                  Registered African Business (RC / Corporate Bank)
                </option>
                <option value="STUDENT_OR_SCHOOL">
                  Accredited School / Enrolled Student Innovator
                </option>
                <option value="UNREGISTERED_INDIVIDUAL">
                  Unregistered Individual (No Corporate/School Entity)
                </option>
              </select>
            </div>

            <label className="flex items-start gap-3 bento-glass-subtle rounded-2xl p-4 cursor-pointer">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-0.5 accent-[#0B5335] dark:accent-emerald-400"
              />
              <span className="text-xs text-[#2F4942] dark:text-stone-300 leading-relaxed">
                I confirm my answers are truthful and understand that non-African entities and
                personal bank accounts are strictly rejected during compliance screening.
              </span>
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn-primary w-full !py-3 !text-xs sm:!text-sm"
          >
            {submitting ? 'Checking Rules...' : 'Run Free Eligibility Check'}
          </button>
        </form>

        <div className="lg:col-span-5 space-y-5">
          {!result ? (
            <div className="bento-glass rounded-3xl p-6 space-y-3">
              <div className="text-xs font-mono font-semibold uppercase tracking-wider text-[#0B5335] dark:text-emerald-300">
                Automated Rules Screened
              </div>
              <ul className="space-y-2.5 text-xs text-[#2F4942] dark:text-stone-300 leading-relaxed">
                <li>1. Citizenship &amp; operation within the 54 African Union states.</li>
                <li>2. Minimum age (18+ for Business founders; 16+ for School track).</li>
                <li>3. Track alignment (Registered Corporate Entity vs. Accredited School/Student).</li>
                <li>4. Explicit compliance &amp; anti-fraud consent acknowledgement.</li>
              </ul>
            </div>
          ) : result.eligible ? (
            <div className="bento-glass-emerald rounded-3xl p-6 space-y-4 text-white">
              <div className="flex items-center gap-2 text-amber-300 font-semibold text-sm">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                ELIGIBLE TO APPLY ({result.track} TRACK)
              </div>
              <p className="text-sm text-emerald-50 leading-relaxed">
                {result.summary}
              </p>
              <div className="border-t border-white/20 pt-4 space-y-2">
                <button
                  type="button"
                  onClick={() =>
                    onPassToPortal({
                      country: result.country,
                      dob,
                      track: result.track,
                      applicantType,
                    })
                  }
                  className="btn-amber w-full !py-3 !text-xs sm:!text-sm"
                >
                  Continue to Registration &amp; Application
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <div className="bento-glass rounded-3xl border-red-400/50 p-6 space-y-4">
              <div className="flex items-center gap-2 text-red-800 dark:text-red-300 font-semibold text-sm">
                <XCircle className="w-5 h-5" />
                NOT ELIGIBLE AT THIS TIME
              </div>
              <p className="text-xs text-[#2F4942] dark:text-stone-300">{result.summary}</p>
              <ul className="space-y-2 border-t border-red-500/20 pt-3">
                {result.reasons.map((r, i) => (
                  <li key={i} className="text-xs text-red-900 dark:text-red-200 leading-relaxed">
                    • {r}
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => onNavigate('/faq')}
                className="btn-secondary !text-xs !px-4 !py-2"
              >
                Review Full Eligibility &amp; Fee Rules in FAQ
              </button>
            </div>
          )}

          {/* Transparent Entry Commitment, 15-Min Box & Winner Refund Overview */}
          <div className="bento-glass rounded-3xl p-6 space-y-3">
            <div className="flex items-center gap-2 text-xs font-mono font-semibold uppercase tracking-wider text-[#92400E] dark:text-amber-300">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              200-Slot Monthly Contest &amp; Fee Return Charter
            </div>
            <p className="text-xs text-[#2F4942] dark:text-stone-300 leading-relaxed">
              Entry requires a one-time commitment (<strong className="text-[#0D1B17] dark:text-white">₦5,000 Individual → ₦5M grant</strong> or <strong className="text-[#0D1B17] dark:text-white">₦20,000 Team · 4–10 members</strong>) inside a rotating 15-minute payment box. All 50 monthly winners (announced 25th) receive full fee refund + 1-week entrepreneurship tour. Reroll any following month for ₦1,500.
            </p>
            <div className="space-y-1.5 pt-2 border-t border-emerald-950/15 dark:border-white/12">
              {activeOptions.slice(0, 4).map((opt) => (
                <div key={opt.id} className="flex items-center justify-between text-[11px] font-mono">
                  <span className="text-[#0D1B17] dark:text-stone-200 font-medium truncate pr-2">{opt.label}</span>
                  <span className="text-[#0B5335] dark:text-emerald-300 font-semibold shrink-0">
                    {opt.currencies.join(' · ')}
                  </span>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/legal/refund-policy')}
              className="btn-secondary w-full !text-xs !px-4 !py-2"
            >
              Read Refund, Reroll &amp; Account Rotation Policy
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

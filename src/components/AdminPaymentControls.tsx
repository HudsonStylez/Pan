import { useEffect, useState } from 'react';
import { CreditCard, Plus, RefreshCw, ShieldCheck, Trash2, X } from 'lucide-react';
import { apiFetch } from '../api.ts';
import { defaultPaymentClearingConfig, PAYMENT_PRE_DRAFT_TEMPLATES, programme } from '../lib/sim/config.ts';
import {
  PaymentClearingConfig,
  PaymentClearingOption,
  PaymentPreDraftTemplate,
  RotatingTreasuryAccount,
} from '../types.ts';

interface AdminPaymentConfigPanelProps {
  initialConfig?: PaymentClearingConfig;
  onSaved: (msg: string) => Promise<void>;
  onError: (msg: string) => void;
}

export function AdminPaymentConfigPanel({
  initialConfig,
  onSaved,
  onError,
}: AdminPaymentConfigPanelProps) {
  const [config, setConfig] = useState<PaymentClearingConfig>(
    () => initialConfig || defaultPaymentClearingConfig
  );
  const [saving, setSaving] = useState(false);
  const [expanded, setExpanded] = useState(true);

  useEffect(() => {
    if (initialConfig) {
      setConfig(initialConfig);
    }
  }, [initialConfig]);

  async function handleSaveConfig() {
    setSaving(true);
    try {
      await apiFetch<{ paymentConfig: PaymentClearingConfig }>('/api/admin/payment-config', {
        method: 'PUT',
        body: JSON.stringify(config),
      });
      await onSaved(
        'Saved site-wide Payment Options, Reference Formats & Rotating Treasury Accounts (published in real time across Portal, Policy & FAQ pages).'
      );
    } catch (err: any) {
      onError(err.message || 'Unable to save payment configuration.');
    } finally {
      setSaving(false);
    }
  }

  function addOption() {
    const idx = config.paymentOptions.length + 1;
    const next: PaymentClearingOption = {
      id: `opt-${Date.now()}`,
      code: `CLEARING_METHOD_${idx}`,
      label: 'New Corporate Clearing Channel',
      description: 'Direct corporate or institutional clearing settlement.',
      instructions: 'Transfer from registered corporate bank account quoting Application ID.',
      currencies: ['NGN', 'USD'],
      active: true,
    };
    setConfig((p) => ({ ...p, paymentOptions: [...p.paymentOptions, next] }));
  }

  function addAccount() {
    const idx = config.rotatingAccounts.length + 1;
    const randomAcct = `84${String(10000000 + Math.floor(Math.random() * 89999999))}`;
    const next: RotatingTreasuryAccount = {
      id: `rot-${Date.now()}`,
      label: `Corridor ${String.fromCharCode(64 + idx)} — Foundation Clearing Desk`,
      bankName: 'Pan-African Treasury Settlement Bank',
      accountName: programme.paymentAccountName,
      accountNumber: randomAcct,
      swiftOrRouting: 'PATSNGLA',
      referenceFormat: config.referenceFormat || 'PAEEGF-{CYCLE}-C{CONTESTANT}-{APPID}',
      currency: 'NGN',
      methodCode: config.paymentOptions[0]?.code || 'CORPORATE_BANK_TRANSFER',
      notes: 'Active rotating treasury collection account.',
      active: true,
    };
    setConfig((p) => ({ ...p, rotatingAccounts: [...p.rotatingAccounts, next] }));
  }

  function applyPreDraftTemplate(tpl: PaymentPreDraftTemplate) {
    setConfig((p) => {
      const updatedOptions = p.paymentOptions.map((opt) =>
        opt.code === tpl.methodCode ? { ...opt, active: true } : opt
      );
      const existingIdx = p.rotatingAccounts.findIndex(
        (a) => a.accountNumber === tpl.accountNumber
      );
      const nextAcct: RotatingTreasuryAccount = {
        id: existingIdx >= 0 ? p.rotatingAccounts[existingIdx].id : `rot-tpl-${tpl.id}`,
        label: tpl.name,
        bankName: tpl.bankName,
        accountName: tpl.accountName,
        accountNumber: tpl.accountNumber,
        swiftOrRouting: tpl.swiftOrRouting,
        referenceFormat: tpl.referenceFormat,
        currency: tpl.currency,
        methodCode: tpl.methodCode,
        notes: tpl.notes,
        active: true,
      };
      const updatedAccounts =
        existingIdx >= 0
          ? p.rotatingAccounts.map((a, i) => (i === existingIdx ? nextAcct : a))
          : [nextAcct, ...p.rotatingAccounts];
      return {
        ...p,
        referenceFormat: tpl.referenceFormat,
        paymentOptions: updatedOptions,
        rotatingAccounts: updatedAccounts,
      };
    });
  }

  return (
    <div className="bento-glass rounded-3xl p-6 space-y-5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-950/15 dark:border-white/10 pb-3">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-wider text-[#0B5335] dark:text-emerald-300 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            Site-Wide Direct Clearing &amp; Anti-Spoofing Account Rotation
          </div>
          <h2 className="font-serif text-xl font-semibold text-[#0D1B17] dark:text-white mt-0.5">
            Payment Options &amp; Rotating Security Treasury Accounts
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            className="btn-secondary font-mono text-xs"
          >
            {expanded ? 'Collapse Config' : 'Expand Config'}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSaveConfig}
            className="btn-primary text-xs"
          >
            {saving ? 'Publishing Site-Wide...' : 'Save Payment Options & Rotation Policy'}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="space-y-6">
          {/* 5 Seeded Pre-Draft Format Templates */}
          <div className="bento-glass-subtle rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#92400E] dark:text-amber-300 font-semibold">
                  5 Seeded Pre-Draft Account &amp; Reference Formats
                </div>
                <p className="text-[11px] text-[#2F4942] dark:text-stone-300">
                  Click any pre-draft template to populate the active treasury account number, bank corridor, currency, and reference format before publishing site-wide.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
              {(config.preDraftTemplates && config.preDraftTemplates.length > 0
                ? config.preDraftTemplates
                : PAYMENT_PRE_DRAFT_TEMPLATES
              ).map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => applyPreDraftTemplate(tpl)}
                  className="text-left bento-glass rounded-xl p-3.5 hover:border-[#0B5335] dark:hover:border-emerald-400/50 transition-colors space-y-1 cursor-pointer"
                >
                  <div className="font-semibold text-[#0D1B17] dark:text-white">
                    {tpl.name}
                  </div>
                  <div className="font-mono text-[11px] text-[#0B5335] dark:text-emerald-300 font-semibold">
                    Acct: {tpl.accountNumber} · {tpl.currency} · {tpl.referenceFormat}
                  </div>
                  <div className="text-[11px] text-[#2F4942] dark:text-stone-300">
                    {tpl.bankName} — {tpl.description}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Rotation Policy & Reference Format Controls */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 bento-glass-subtle rounded-2xl p-4">
            <div>
              <label className="block font-medium text-[#0D1B17] dark:text-stone-200 mb-1">
                Security Account Rotation Mode
              </label>
              <select
                value={config.rotationMode}
                onChange={(e) =>
                  setConfig((p) => ({
                    ...p,
                    rotationMode: e.target.value as PaymentClearingConfig['rotationMode'],
                  }))
                }
                className="glass-input w-full px-3 py-2 font-mono rounded-xl"
              >
                <option value="PER_APPLICATION_HASH">PER_APPLICATION_HASH (Auto Rotate)</option>
                <option value="ROUND_ROBIN">ROUND_ROBIN (Sequential Rotate)</option>
                <option value="MANUAL_ADMIN_ASSIGNED">MANUAL_ADMIN_ASSIGNED</option>
              </select>
            </div>
            <div>
              <label className="block font-medium text-[#0D1B17] dark:text-stone-200 mb-1">
                Default Reference ID Format
              </label>
              <input
                value={config.referenceFormat || 'PAEEGF-{CYCLE}-C{CONTESTANT}-{APPID}'}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, referenceFormat: e.target.value }))
                }
                placeholder="PAEEGF-{CYCLE}-C{CONTESTANT}-{APPID}"
                className="glass-input w-full px-3 py-2 font-mono rounded-xl"
              />
              <div className="text-[10px] text-[#2F4942] dark:text-stone-400 mt-1 font-mono">
                Tokens: {'{CYCLE} {CONTESTANT} {APPID} {TIER}'}
              </div>
            </div>
            <div>
              <label className="block font-medium text-[#0D1B17] dark:text-stone-200 mb-1">
                Applicant Portal &amp; Policy Rotation Notice
              </label>
              <textarea
                rows={2}
                value={config.rotationNotice}
                onChange={(e) => setConfig((p) => ({ ...p, rotationNotice: e.target.value }))}
                className="glass-input w-full px-3 py-2 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-medium text-[#0D1B17] dark:text-stone-200 mb-1">
                Security &amp; Verification Policy Note
              </label>
              <textarea
                rows={2}
                value={config.securityPolicyNote}
                onChange={(e) => setConfig((p) => ({ ...p, securityPolicyNote: e.target.value }))}
                className="glass-input w-full px-3 py-2 rounded-xl"
              />
            </div>
          </div>

          {/* Payment Methods List */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-sm text-[#0D1B17] dark:text-white flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-[#0B5335] dark:text-emerald-300" />
                Active Website Payment Options ({config.paymentOptions.filter((o) => o.active).length} active)
              </span>
              <button
                type="button"
                onClick={addOption}
                className="btn-secondary text-xs"
              >
                <Plus className="w-3.5 h-3.5" /> Add Payment Option
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {config.paymentOptions.map((opt, idx) => (
                <div key={opt.id} className="bento-glass-subtle rounded-2xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-2 cursor-pointer font-mono font-semibold text-[#0B5335] dark:text-emerald-300">
                      <input
                        type="checkbox"
                        checked={opt.active}
                        onChange={(e) =>
                          setConfig((p) => {
                            const next = [...p.paymentOptions];
                            next[idx] = { ...next[idx], active: e.target.checked };
                            return { ...p, paymentOptions: next };
                          })
                        }
                        className="accent-[#0B5335]"
                      />
                      {opt.active ? 'ACTIVE SITE-WIDE' : 'DISABLED'}
                    </label>
                    {config.paymentOptions.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setConfig((p) => ({
                            ...p,
                            paymentOptions: p.paymentOptions.filter((_, i) => i !== idx),
                          }))
                        }
                        className="btn-danger !min-h-8 !py-1 !px-2.5 text-xs"
                        title="Remove payment option"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      value={opt.label}
                      placeholder="Option Label"
                      onChange={(e) =>
                        setConfig((p) => {
                          const next = [...p.paymentOptions];
                          next[idx] = { ...next[idx], label: e.target.value };
                          return { ...p, paymentOptions: next };
                        })
                      }
                      className="sm:col-span-2 glass-input px-2.5 py-1.5 rounded-xl font-semibold"
                    />
                    <input
                      value={opt.code}
                      placeholder="METHOD_CODE"
                      onChange={(e) =>
                        setConfig((p) => {
                          const next = [...p.paymentOptions];
                          next[idx] = { ...next[idx], code: e.target.value.toUpperCase() };
                          return { ...p, paymentOptions: next };
                        })
                      }
                      className="glass-input px-2.5 py-1.5 rounded-xl font-mono"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      value={opt.description}
                      placeholder="Description shown to applicants"
                      onChange={(e) =>
                        setConfig((p) => {
                          const next = [...p.paymentOptions];
                          next[idx] = { ...next[idx], description: e.target.value };
                          return { ...p, paymentOptions: next };
                        })
                      }
                      className="sm:col-span-2 glass-input px-2.5 py-1.5 rounded-xl"
                    />
                    <input
                      value={opt.currencies.join(', ')}
                      placeholder="NGN, USD"
                      onChange={(e) =>
                        setConfig((p) => {
                          const next = [...p.paymentOptions];
                          next[idx] = {
                            ...next[idx],
                            currencies: e.target.value
                              .split(',')
                              .map((s) => s.trim().toUpperCase())
                              .filter(Boolean),
                          };
                          return { ...p, paymentOptions: next };
                        })
                      }
                      className="glass-input px-2.5 py-1.5 rounded-xl font-mono"
                    />
                  </div>
                  <input
                    value={opt.instructions}
                    placeholder="Transfer instructions..."
                    onChange={(e) =>
                      setConfig((p) => {
                        const next = [...p.paymentOptions];
                        next[idx] = { ...next[idx], instructions: e.target.value };
                        return { ...p, paymentOptions: next };
                      })
                    }
                    className="glass-input w-full px-2.5 py-1.5 rounded-xl"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Rotating Security Treasury Accounts Pool */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-sm text-[#0D1B17] dark:text-white flex items-center gap-2">
                <RefreshCw className="w-4 h-4 text-[#92400E] dark:text-amber-300" />
                Rotating Security Treasury Accounts Pool (
                {config.rotatingAccounts.filter((a) => a.active).length} active corridors)
              </span>
              <button
                type="button"
                onClick={addAccount}
                className="btn-secondary text-xs"
              >
                <Plus className="w-3.5 h-3.5" /> Add Rotating Account
              </button>
            </div>

            <div className="space-y-3">
              {config.rotatingAccounts.map((acct, idx) => (
                <div key={acct.id} className="bento-glass-subtle rounded-2xl p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-2 cursor-pointer font-mono font-semibold text-[#0B5335] dark:text-emerald-300">
                      <input
                        type="checkbox"
                        checked={acct.active}
                        onChange={(e) =>
                          setConfig((p) => {
                            const next = [...p.rotatingAccounts];
                            next[idx] = { ...next[idx], active: e.target.checked };
                            return { ...p, rotatingAccounts: next };
                          })
                        }
                        className="accent-[#0B5335]"
                      />
                      {acct.active ? 'IN ROTATION POOL' : 'PAUSED'}
                    </label>
                    {config.rotatingAccounts.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setConfig((p) => ({
                            ...p,
                            rotatingAccounts: p.rotatingAccounts.filter((_, i) => i !== idx),
                          }))
                        }
                        className="btn-danger !min-h-8 !py-1 !px-2.5 text-xs"
                        title="Remove rotating account"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2">
                    <input
                      value={acct.label}
                      placeholder="Corridor Label"
                      onChange={(e) =>
                        setConfig((p) => {
                          const next = [...p.rotatingAccounts];
                          next[idx] = { ...next[idx], label: e.target.value };
                          return { ...p, rotatingAccounts: next };
                        })
                      }
                      className="lg:col-span-2 glass-input px-2.5 py-1.5 rounded-xl font-semibold"
                    />
                    <input
                      value={acct.bankName}
                      placeholder="Clearing Bank Name"
                      onChange={(e) =>
                        setConfig((p) => {
                          const next = [...p.rotatingAccounts];
                          next[idx] = { ...next[idx], bankName: e.target.value };
                          return { ...p, rotatingAccounts: next };
                        })
                      }
                      className="lg:col-span-2 glass-input px-2.5 py-1.5 rounded-xl"
                    />
                    <input
                      value={acct.accountNumber}
                      placeholder="10-Digit Account Number"
                      onChange={(e) =>
                        setConfig((p) => {
                          const next = [...p.rotatingAccounts];
                          next[idx] = { ...next[idx], accountNumber: e.target.value };
                          return { ...p, rotatingAccounts: next };
                        })
                      }
                      className="glass-input px-2.5 py-1.5 rounded-xl font-mono font-semibold"
                    />
                    <input
                      value={acct.currency}
                      placeholder="NGN"
                      onChange={(e) =>
                        setConfig((p) => {
                          const next = [...p.rotatingAccounts];
                          next[idx] = { ...next[idx], currency: e.target.value.toUpperCase() };
                          return { ...p, rotatingAccounts: next };
                        })
                      }
                      className="glass-input px-2.5 py-1.5 rounded-xl font-mono"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      value={acct.accountName}
                      placeholder="Beneficiary Account Name"
                      onChange={(e) =>
                        setConfig((p) => {
                          const next = [...p.rotatingAccounts];
                          next[idx] = { ...next[idx], accountName: e.target.value };
                          return { ...p, rotatingAccounts: next };
                        })
                      }
                      className="glass-input px-2.5 py-1.5 rounded-xl"
                    />
                    <input
                      value={acct.swiftOrRouting || ''}
                      placeholder="SWIFT / Routing / Paybill"
                      onChange={(e) =>
                        setConfig((p) => {
                          const next = [...p.rotatingAccounts];
                          next[idx] = { ...next[idx], swiftOrRouting: e.target.value };
                          return { ...p, rotatingAccounts: next };
                        })
                      }
                      className="glass-input px-2.5 py-1.5 rounded-xl font-mono"
                    />
                    <select
                      value={acct.methodCode}
                      onChange={(e) =>
                        setConfig((p) => {
                          const next = [...p.rotatingAccounts];
                          next[idx] = { ...next[idx], methodCode: e.target.value };
                          return { ...p, rotatingAccounts: next };
                        })
                      }
                      className="glass-input px-2.5 py-1.5 rounded-xl font-mono"
                    >
                      {config.paymentOptions.map((opt) => (
                        <option key={opt.id} value={opt.code}>
                          {opt.code}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      value={acct.referenceFormat || ''}
                      placeholder="Custom Corridor Reference Format (e.g. PAEEGF-{CYCLE}-C{CONTESTANT}-{APPID})"
                      onChange={(e) =>
                        setConfig((p) => {
                          const next = [...p.rotatingAccounts];
                          next[idx] = { ...next[idx], referenceFormat: e.target.value };
                          return { ...p, rotatingAccounts: next };
                        })
                      }
                      className="glass-input px-2.5 py-1.5 rounded-xl font-mono"
                    />
                    <input
                      value={acct.notes || ''}
                      placeholder="Corridor display note for applicants..."
                      onChange={(e) =>
                        setConfig((p) => {
                          const next = [...p.rotatingAccounts];
                          next[idx] = { ...next[idx], notes: e.target.value };
                          return { ...p, rotatingAccounts: next };
                        })
                      }
                      className="glass-input px-2.5 py-1.5 rounded-xl"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const PAYMENT_STATUS_OPTIONS = [
  'PENDING',
  'PAID',
  'UNDERPAID',
  'PAID_OVERPAID',
  'LATE_PAYMENT',
  'ORPHAN_PAYMENT',
  'REFUNDED',
  'FAILED',
];

export function EditPaymentModal({
  payment,
  clearingConfig,
  onClose,
  onSaved,
  onError,
}: {
  payment: any;
  clearingConfig: PaymentClearingConfig;
  onClose: () => void;
  onSaved: (msg: string) => Promise<void>;
  onError: (msg: string) => void;
}) {
  const [applicationId, setApplicationId] = useState(
    payment.applicationId ? String(payment.applicationId) : ''
  );
  const [amount, setAmount] = useState(String(payment.amount ?? 0));
  const [expectedAmount, setExpectedAmount] = useState(
    payment.expectedAmount != null ? String(payment.expectedAmount) : ''
  );
  const [currency, setCurrency] = useState(payment.currency || 'NGN');
  const [gateway, setGateway] = useState(payment.gateway || 'CORPORATE_BANK_TRANSFER');
  const [targetAccountNumber, setTargetAccountNumber] = useState(payment.targetAccountNumber || '');
  const [targetAccountLabel, setTargetAccountLabel] = useState(payment.targetAccountLabel || '');
  const [gatewayReference, setGatewayReference] = useState(payment.gatewayReference || '');
  const [receiptNumber, setReceiptNumber] = useState(payment.receiptNumber || '');
  const [status, setStatus] = useState(payment.status || 'PAID');
  const [notes, setNotes] = useState(payment.notes || '');
  const [syncApplicationStatus, setSyncApplicationStatus] = useState(true);
  const [notifyApplicant, setNotifyApplicant] = useState(false);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch(`/api/admin/payments/${payment.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          applicationId: applicationId.trim() ? Number(applicationId) : null,
          amount: Number(amount),
          expectedAmount: expectedAmount.trim() ? Number(expectedAmount) : null,
          currency: currency.trim().toUpperCase(),
          gateway: gateway.trim(),
          targetAccountNumber: targetAccountNumber.trim() || null,
          targetAccountLabel: targetAccountLabel.trim() || null,
          gatewayReference: gatewayReference.trim(),
          receiptNumber: receiptNumber.trim() || null,
          status,
          notes: notes.trim() || null,
          syncApplicationStatus,
          notifyApplicant,
        }),
      });
      await onSaved(`Updated Payment #${payment.id} (${status}) with full audit log.`);
      onClose();
    } catch (err: any) {
      onError(err.message || 'Unable to update payment record.');
    } finally {
      setSaving(false);
    }
  }

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-2xl bento-glass rounded-3xl p-6 space-y-4 max-h-[92vh] overflow-y-auto text-xs"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-emerald-950/15 dark:border-white/10 pb-3">
          <div>
            <div className="font-mono text-[#92400E] dark:text-amber-300 uppercase font-semibold">
              Unrestricted Admin Payment Update
            </div>
            <h3 className="font-serif text-xl font-semibold text-[#0D1B17] dark:text-white">
              Edit Payment #{payment.id} ({payment.gatewayReference})
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Edit Payment Modal"
            className="btn-secondary !min-h-9 !p-2"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-medium mb-1">Application ID (Optional)</label>
              <input
                type="number"
                value={applicationId}
                onChange={(e) => setApplicationId(e.target.value)}
                placeholder="Blank = Orphan"
                className="glass-input w-full px-3 py-2 font-mono rounded-xl"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Amount Paid</label>
              <input
                type="number"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="glass-input w-full px-3 py-2 font-mono tabular-nums rounded-xl"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Expected Amount</label>
              <input
                type="number"
                value={expectedAmount}
                onChange={(e) => setExpectedAmount(e.target.value)}
                placeholder="Cycle fee"
                className="glass-input w-full px-3 py-2 font-mono tabular-nums rounded-xl"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Currency</label>
              <input
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="glass-input w-full px-3 py-2 font-mono rounded-xl"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Payment Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="glass-input w-full px-3 py-2 font-mono rounded-xl"
              >
                {PAYMENT_STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Clearing Method</label>
              <select
                value={gateway}
                onChange={(e) => setGateway(e.target.value)}
                className="glass-input w-full px-3 py-2 font-mono rounded-xl"
              >
                {clearingConfig.paymentOptions.map((o) => (
                  <option key={o.id} value={o.code}>
                    {o.code}
                  </option>
                ))}
                {!clearingConfig.paymentOptions.some((o) => o.code === gateway) && (
                  <option value={gateway}>{gateway}</option>
                )}
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Target Rotated Account</label>
              <input
                value={targetAccountNumber}
                onChange={(e) => setTargetAccountNumber(e.target.value)}
                className="glass-input w-full px-3 py-2 font-mono rounded-xl"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-medium mb-1">Quick-Fill Treasury Corridor</label>
              <select
                value=""
                onChange={(e) => {
                  const found = clearingConfig.rotatingAccounts.find(
                    (a) => a.id === e.target.value
                  );
                  if (found) {
                    setTargetAccountNumber(found.accountNumber);
                    setTargetAccountLabel(`${found.bankName} — ${found.label}`);
                    setGateway(found.methodCode);
                    setCurrency(found.currency);
                  }
                }}
                className="glass-input w-full px-3 py-2 rounded-xl"
              >
                <option value="">Select corridor to pre-fill account &amp; method...</option>
                {clearingConfig.rotatingAccounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label} ({a.accountNumber} · {a.currency})
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block font-medium mb-1">Corridor / Desk Label</label>
              <input
                value={targetAccountLabel}
                onChange={(e) => setTargetAccountLabel(e.target.value)}
                className="glass-input w-full px-3 py-2 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Receipt Number</label>
              <input
                value={receiptNumber}
                onChange={(e) => setReceiptNumber(e.target.value)}
                placeholder="Auto-issued if PAID"
                className="glass-input w-full px-3 py-2 font-mono rounded-xl"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block font-medium mb-1">Clearing Reference</label>
              <input
                value={gatewayReference}
                onChange={(e) => setGatewayReference(e.target.value)}
                className="glass-input w-full px-3 py-2 font-mono rounded-xl"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block font-medium mb-1">Governance / Audit Note</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Explain manual adjustment or bank clearing verification..."
                className="glass-input w-full px-3 py-2 rounded-xl"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-5 pt-1">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={syncApplicationStatus}
                onChange={(e) => setSyncApplicationStatus(e.target.checked)}
                className="accent-[#0B5335]"
              />
              <span>Sync Application Status &amp; Payment Status Automatically</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={notifyApplicant}
                onChange={(e) => setNotifyApplicant(e.target.checked)}
                className="accent-[#0B5335]"
              />
              <span>Dispatch Update Notice to Applicant Outbox</span>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-emerald-950/15 dark:border-white/10">
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="btn-primary text-xs"
            >
              {saving ? 'Saving Payment...' : 'Save Payment Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function CreatePaymentModal({
  applications,
  clearingConfig,
  onClose,
  onCreated,
  onError,
}: {
  applications: any[];
  clearingConfig: PaymentClearingConfig;
  onClose: () => void;
  onCreated: (msg: string) => Promise<void>;
  onError: (msg: string) => void;
}) {
  const [applicationId, setApplicationId] = useState(
    applications[0]?.id ? String(applications[0].id) : ''
  );
  const [amount, setAmount] = useState('5000');
  const [expectedAmount, setExpectedAmount] = useState('5000');
  const [currency, setCurrency] = useState('NGN');
  const [gateway, setGateway] = useState(
    clearingConfig.paymentOptions[0]?.code || 'CORPORATE_BANK_TRANSFER'
  );
  const [targetAccountNumber, setTargetAccountNumber] = useState(
    clearingConfig.rotatingAccounts[0]?.accountNumber || ''
  );
  const [targetAccountLabel, setTargetAccountLabel] = useState(
    clearingConfig.rotatingAccounts[0]
      ? `${clearingConfig.rotatingAccounts[0].bankName} — ${clearingConfig.rotatingAccounts[0].label}`
      : ''
  );
  const [status, setStatus] = useState('PAID');
  const [notes, setNotes] = useState('');
  const [syncApplicationStatus, setSyncApplicationStatus] = useState(true);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch('/api/admin/payments', {
        method: 'POST',
        body: JSON.stringify({
          applicationId: applicationId.trim() ? Number(applicationId) : null,
          amount: Number(amount),
          expectedAmount: expectedAmount.trim() ? Number(expectedAmount) : null,
          currency: currency.trim().toUpperCase(),
          gateway,
          targetAccountNumber: targetAccountNumber.trim() || null,
          targetAccountLabel: targetAccountLabel.trim() || null,
          status,
          notes: notes.trim() || null,
          syncApplicationStatus,
        }),
      });
      await onCreated('Manual payment / clearing entry recorded and audit logged.');
      onClose();
    } catch (err: any) {
      onError(err.message || 'Unable to record manual payment.');
    } finally {
      setSaving(false);
    }
  }

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-2xl bento-glass rounded-3xl p-6 space-y-4 max-h-[92vh] overflow-y-auto text-xs"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-emerald-950/15 dark:border-white/10 pb-3">
          <div>
            <div className="font-mono text-[#0B5335] dark:text-emerald-300 uppercase font-semibold">
              Direct Treasury Entry
            </div>
            <h3 className="font-serif text-xl font-semibold text-[#0D1B17] dark:text-white">
              Record Manual Payment or Adjustment
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Create Payment Modal"
            className="btn-secondary !min-h-9 !p-2"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block font-medium mb-1">Link Application (Optional)</label>
              <select
                value={applicationId}
                onChange={(e) => setApplicationId(e.target.value)}
                className="glass-input w-full px-3 py-2 rounded-xl font-mono"
              >
                <option value="">Unmatched / Orphan Clearing Entry</option>
                {applications.map((a) => (
                  <option key={a.id} value={String(a.id)}>
                    APP-{a.id} · {a.track} · {a.displayName || a.applicantEmail} ({a.status})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Amount Settled</label>
              <input
                type="number"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="glass-input w-full px-3 py-2 font-mono tabular-nums rounded-xl"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Expected Cycle Fee</label>
              <input
                type="number"
                value={expectedAmount}
                onChange={(e) => setExpectedAmount(e.target.value)}
                className="glass-input w-full px-3 py-2 font-mono tabular-nums rounded-xl"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Clearing Method</label>
              <select
                value={gateway}
                onChange={(e) => setGateway(e.target.value)}
                className="glass-input w-full px-3 py-2 font-mono rounded-xl"
              >
                {clearingConfig.paymentOptions.map((o) => (
                  <option key={o.id} value={o.code}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="glass-input w-full px-3 py-2 font-mono rounded-xl"
              >
                {PAYMENT_STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Rotated Treasury Corridor</label>
              <select
                value={targetAccountNumber}
                onChange={(e) => {
                  const found = clearingConfig.rotatingAccounts.find(
                    (a) => a.accountNumber === e.target.value
                  );
                  setTargetAccountNumber(e.target.value);
                  if (found) {
                    setTargetAccountLabel(`${found.bankName} — ${found.label}`);
                    setCurrency(found.currency);
                  }
                }}
                className="glass-input w-full px-3 py-2 rounded-xl"
              >
                {clearingConfig.rotatingAccounts.map((a) => (
                  <option key={a.id} value={a.accountNumber}>
                    {a.label} ({a.accountNumber} · {a.currency})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Currency</label>
              <input
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="glass-input w-full px-3 py-2 font-mono rounded-xl"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-medium mb-1">Reconciliation Note</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Teller slip number, bank wire reference, or governance note..."
                className="glass-input w-full px-3 py-2 rounded-xl"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={syncApplicationStatus}
              onChange={(e) => setSyncApplicationStatus(e.target.checked)}
              className="accent-[#0B5335]"
            />
            <span>Automatically sync linked Application paymentStatus &amp; status</span>
          </label>

          <div className="flex justify-end gap-2 pt-3 border-t border-emerald-950/15 dark:border-white/10">
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="btn-primary text-xs"
            >
              {saving ? 'Recording...' : 'Record Payment Entry'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

import { Printer, X, ShieldCheck } from 'lucide-react';
import { OfficialReceipt } from '../types.ts';

interface ReceiptModalProps {
  receipt: OfficialReceipt | null;
  onClose: () => void;
}

export function ReceiptModal({ receipt, onClose }: ReceiptModalProps) {
  if (!receipt) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Official Payment Receipt"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="print-only-receipt w-full max-w-2xl rounded-3xl bento-glass overflow-hidden shadow-2xl"
      >
        <div className="no-print flex items-center justify-between px-6 py-4 border-b border-emerald-950/15 dark:border-white/12 bg-white/80 dark:bg-[#0D1614]/85">
          <span className="text-xs font-mono font-semibold tracking-wider uppercase text-[#2F4942] dark:text-stone-300">
            Statutory Payment Receipt
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => window.print()}
              className="btn-primary !min-h-9 !px-3.5 !py-1.5 !text-xs"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Receipt
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close receipt"
              className="btn-secondary !min-h-9 !px-2.5 !py-1.5"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 pb-6 border-b border-emerald-950/15 dark:border-white/12">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-[#0B5335] dark:text-emerald-300">
                <ShieldCheck className="w-5 h-5 shrink-0" />
                <span className="text-xs font-mono font-semibold uppercase tracking-wider">
                  Official Verified Receipt
                </span>
              </div>
              <h2 className="font-serif text-2xl font-bold text-[#0D1B17] dark:text-white">
                {receipt.programmeLegalName}
              </h2>
              <p className="text-xs text-[#2F4942] dark:text-stone-400 max-w-md">
                {receipt.registeredAddress}
              </p>
            </div>
            <div className="sm:text-right space-y-1">
              <div className="text-xs text-[#2F4942] dark:text-stone-400">Receipt Number</div>
              <div className="font-mono text-base font-semibold text-[#0D1B17] dark:text-white tabular-nums">
                {receipt.receiptNumber}
              </div>
              <div className="text-xs font-mono font-semibold text-[#0B5335] dark:text-emerald-300">
                {receipt.status === 'PAID' || receipt.status === 'PAID_OVERPAID'
                  ? 'Paid & Verified'
                  : receipt.status === 'REFUNDED'
                    ? 'Refunded'
                    : receipt.status}
              </div>
            </div>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="rounded-2xl bento-glass-subtle p-4">
              <dt className="text-xs text-[#2F4942] dark:text-stone-400">Applicant Name</dt>
              <dd className="font-semibold text-[#0D1B17] dark:text-white mt-0.5">{receipt.applicantName}</dd>
            </div>
            <div className="rounded-2xl bento-glass-subtle p-4">
              <dt className="text-xs text-[#2F4942] dark:text-stone-400">Venture or School</dt>
              <dd className="font-semibold text-[#0D1B17] dark:text-white mt-0.5">
                {receipt.entityLegalName}
              </dd>
            </div>
            <div className="rounded-2xl bento-glass-subtle p-4">
              <dt className="text-xs text-[#2F4942] dark:text-stone-400">Application Reference</dt>
              <dd className="font-mono text-[#0D1B17] dark:text-white mt-0.5 tabular-nums">
                APP-{receipt.applicationId} · {receipt.track === 'SCHOOL' ? 'School Track' : 'Business Track'}
              </dd>
            </div>
            <div className="rounded-2xl bento-glass-subtle p-4">
              <dt className="text-xs text-[#2F4942] dark:text-stone-400">Clearing Method &amp; Reference</dt>
              <dd className="font-mono text-xs text-[#0D1B17] dark:text-white mt-0.5 break-all">
                {receipt.gateway.replace(/_/g, ' ')} · {receipt.gatewayReference}
              </dd>
            </div>
            <div className="rounded-2xl bento-glass-subtle p-4">
              <dt className="text-xs text-[#2F4942] dark:text-stone-400">Amount Settled</dt>
              <dd className="font-mono text-lg font-semibold text-[#0B5335] dark:text-emerald-300 mt-0.5 tabular-nums">
                {receipt.currency} {receipt.amount.toLocaleString()}
              </dd>
            </div>
            <div className="rounded-2xl bento-glass-subtle p-4">
              <dt className="text-xs text-[#2F4942] dark:text-stone-400">Settlement Timestamp</dt>
              <dd className="font-mono text-xs text-[#0D1B17] dark:text-white mt-0.5 tabular-nums">
                {receipt.paidAt ? new Date(receipt.paidAt).toUTCString() : 'Pending Verification'}
              </dd>
            </div>
          </dl>

          <div className="pt-2 text-xs text-[#2F4942] dark:text-stone-400 leading-relaxed">
            Issued electronically by {receipt.programmeLegalName}. Support &amp; inquiries: {receipt.supportEmail}.
          </div>
        </div>
      </div>
    </div>
  );
}

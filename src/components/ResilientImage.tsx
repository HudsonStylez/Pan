import { useEffect, useState } from 'react';
import { Award } from 'lucide-react';

interface ResilientImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  loading?: 'lazy' | 'eager';
}

export function ResilientImage({
  src,
  alt,
  className = '',
  fallbackLabel,
  loading = 'lazy',
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const cleanSrc = (src || '').trim();
  if (!cleanSrc || failed) {
    const label = (fallbackLabel || alt || 'PAEEGF').trim();
    const initials = label
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('');

    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-[#0B5335] via-[#0F6944] to-[#06291A] text-white p-4 text-center select-none ${className}`}
      >
        <div className="w-10 h-10 rounded-full border border-amber-300/60 bg-white/10 flex items-center justify-center font-serif font-bold text-sm text-amber-200">
          {initials || <Award className="w-4 h-4" />}
        </div>
        <span className="text-[11px] font-medium text-emerald-100 line-clamp-2 max-w-[14rem]">
          {label}
        </span>
      </div>
    );
  }

  return (
    <img
      src={cleanSrc}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

interface BrandCrestProps {
  className?: string;
}

export function BrandCrest({ className = 'w-10 h-10' }: BrandCrestProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="4"
        y="4"
        width="56"
        height="56"
        rx="16"
        className="fill-[#14532D] dark:fill-emerald-950 stroke-[#D97706] dark:stroke-amber-400"
        strokeWidth="2"
      />
      <circle
        cx="32"
        cy="30"
        r="16"
        className="stroke-amber-300/80"
        strokeWidth="1.5"
        strokeDasharray="3 2"
      />
      <path
        d="M32 14C24.5 14 19 20.8 19 29C19 37.2 25.4 45 32 48C38.6 45 45 37.2 45 29C45 20.8 39.5 14 32 14Z"
        className="fill-emerald-800/70 dark:fill-emerald-700/40 stroke-amber-300"
        strokeWidth="1.8"
      />
      <path
        d="M27.5 23.5C29 20.5 34.5 20 37 22.8C39.2 25.2 38.2 29.5 36.2 32C34.2 34.4 33.4 39.5 31.2 41C29.4 39.5 28.8 35.5 27.6 32.8C26.2 29.8 25.6 26.8 27.5 23.5Z"
        className="fill-amber-300"
      />
      <path
        d="M17 44C20.5 48.5 25.8 51.5 32 52C38.2 51.5 43.5 48.5 47 44"
        className="stroke-emerald-300"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

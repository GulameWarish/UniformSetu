interface BrandLogoProps {
  variant?: 'dark' | 'light';
  showTagline?: boolean;
}

export function BrandLogo({ variant = 'dark', showTagline = false }: BrandLogoProps) {
  const textColor = variant === 'light' ? 'text-white' : 'text-[#0F2A4A]';
  const subColor = variant === 'light' ? 'text-slate-300' : 'text-slate-500';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 64 64"
        fill="none"
        className="w-9 h-9 shrink-0"
        aria-hidden="true"
      >
        <rect width="64" height="64" rx="14" fill="#0F2A4A" />
        <path
          d="M18 16L32 10L46 16V34C46 43.5 39.5 50.8 32 54C24.5 50.8 18 43.5 18 34V16Z"
          fill="#1E3A5F"
          stroke="#F59E0B"
          strokeWidth="2.5"
        />
        <path
          d="M23 22L32 32L41 22"
          stroke="#FFFFFF"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M32 32V46" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" />
        <circle cx="32" cy="21" r="2.5" fill="#F59E0B" />
      </svg>
      <div className="leading-tight">
        <span className={`block text-lg font-bold tracking-tight ${textColor}`}>
          Uniform<span className="text-amber-600">Setu</span>
        </span>
        {showTagline && (
          <span className={`block text-[11px] font-medium ${subColor}`}>
            Every School. Every Uniform. One Place.
          </span>
        )}
      </div>
    </div>
  );
}

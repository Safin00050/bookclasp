import React from "react";

export function BookclaspLogo({
  size = 36,
  showWordmark = false,
}: {
  size?: number;
  showWordmark?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="Bookclasp Brand Mark"
        className="shrink-0"
      >
        <rect
          x="1"
          y="1"
          width="38"
          height="38"
          rx="9.5"
          fill="#0F172A"
          stroke="#334155"
          strokeWidth="1.25"
        />
        <rect x="8" y="9.5" width="7" height="4.5" rx="1.2" fill="#10B981" />
        <rect x="18" y="9.5" width="14" height="4.5" rx="1.2" fill="#F8FAFC" />
        <rect x="8" y="17.75" width="11" height="4.5" rx="1.2" fill="#10B981" />
        <rect x="22" y="17.75" width="10" height="4.5" rx="1.2" fill="#F8FAFC" />
        <rect x="8" y="26" width="15" height="4.5" rx="1.2" fill="#10B981" />
        <rect x="26" y="26" width="6" height="4.5" rx="1.2" fill="#F8FAFC" />
      </svg>
      {showWordmark && (
        <span className="font-display font-bold text-xl tracking-tight text-white">
          Bookclasp
        </span>
      )}
    </span>
  );
}

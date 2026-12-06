export function BrandLogo({ className = 'h-7 w-auto' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 88 30"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="ONB"
    >
      {/* Letter O - geometric pixel stencil */}
      <path
        fill="#0F172A"
        d="M5 2h14v4H5V2ZM2 6h5v18H2V6Zm15 0h5v18h-5V6ZM5 24h14v4H5v-4Z"
      />
      <rect x="6" y="4" width="3" height="3" fill="#FFFFFF" />
      <rect x="15" y="23" width="3" height="3" fill="#FFFFFF" />

      {/* Letter N - geometric pixel stencil */}
      <path
        fill="#0F172A"
        d="M28 2h5v26h-5V2Zm15 0h5v26h-5V2ZM33 7h4v5h-4V7Zm3 5h4v6h-4v-6Zm3 6h4v5h-4v-5Z"
      />

      {/* Letter G/B - geometric pixel stencil */}
      <path
        fill="#0F172A"
        d="M54 2h16v4H54V2Zm-3 4h5v18h-5V6Zm15 0h5v5h-5V6Zm-6 7h11v4H60v-4Zm6 4h5v7h-5v-7ZM54 24h16v4H54v-4Z"
      />
      <rect x="55" y="13" width="3" height="3" fill="#FFFFFF" />
      <rect x="66" y="4" width="3" height="3" fill="#FFFFFF" />
    </svg>
  );
}

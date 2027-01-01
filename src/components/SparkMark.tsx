interface SparkMarkProps {
  size?: number;
}

export function SparkMark({ size = 32 }: SparkMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="spark-bg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1e1e23" />
          <stop offset="100%" stopColor="#101013" />
        </linearGradient>
        <linearGradient id="spark-fire" x1="14" y1="50" x2="50" y2="14" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ff2e17" />
          <stop offset="52%" stopColor="#ff7518" />
          <stop offset="100%" stopColor="#ffd000" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx="15" fill="url(#spark-bg)" stroke="rgba(255,120,40,0.28)" strokeWidth="1.5" />
      <path
        d="M32 12C35 23 41 29 52 32C41 35 35 41 32 52C29 41 23 35 12 32C23 29 29 23 32 12Z"
        fill="url(#spark-fire)"
      />
      <path
        d="M32 23C33.4 27.6 36.4 30.6 41 32C36.4 33.4 33.4 36.4 32 41C30.6 36.4 27.6 33.4 23 32C27.6 30.6 30.6 27.6 32 23Z"
        fill="#fff6c2"
        fillOpacity="0.92"
      />
      <path
        d="M47 13C47.7 15.6 48.9 16.8 51.5 17.5C48.9 18.2 47.7 19.4 47 22C46.3 19.4 45.1 18.2 42.5 17.5C45.1 16.8 46.3 15.6 47 13Z"
        fill="#ffd426"
      />
    </svg>
  );
}

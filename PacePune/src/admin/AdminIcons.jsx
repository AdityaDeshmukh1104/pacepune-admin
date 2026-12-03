const PATHS = {
  arrow: <path d="m15 18-6-6 6-6" />,
  forward: <path d="M4 12h15m-6-6 6 6-6 6" />,
  chevron: <path d="m9 6 6 6-6 6" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  home: (
    <>
      <path d="M3 10.5 12 3l9 7.5v8.3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <path d="M9 21v-6a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v6" />
    </>
  ),
  pin: (
    <>
      <path d="M19 10c0 5-7 10-7 10S5 15 5 10a7 7 0 1 1 14 0Z" />
      <circle cx="12" cy="10" r="2.2" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="3.4" />
      <path d="M5 20a7 7 0 0 1 14 0" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8" r="3" />
      <path d="M2 20a7 7 0 0 1 14 0M16 5a3 3 0 1 1 0 6m5 9a6 6 0 0 0-4-5.6" />
    </>
  ),
  bus: (
    <>
      <rect x="4.5" y="3.5" width="15" height="15" rx="3" />
      <path d="M5 12h14m-11-4h8M7 19v2m10-2v2m-9-6h.1m7.8 0h.1" />
    </>
  ),
  metro: (
    <>
      <rect x="6" y="3.5" width="12" height="14" rx="3" />
      <path d="M6 11h12m-9 6.5L6.5 21m8.5-3.5 2.5 3.5m-8-7h.1m4.8 0h.1" />
    </>
  ),
  bell: <path d="M18.5 9c0-3.5-2.6-6-6.5-6S5.5 5.5 5.5 9c0 4-2 4.5-2 6.5h17c0-2-2-2.5-2-6.5ZM10 19a2 2 0 0 0 4 0" />,
  map: (
    <>
      <path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15" />
    </>
  ),
  swap: <path d="M8 20V4M4 8l4-4 4 4m4-4v16m-4-4 4 4 4-4" />,
  search: (
    <>
      <circle cx="10.8" cy="10.8" r="6.3" />
      <path d="m16 16 4 4" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.7" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  walk: (
    <>
      <circle cx="13" cy="4.5" r="2" />
      <path d="M11 21l-1-5 3-4m3 9-1-5-4-4 1-4m-5 5 2-3 3-2 3 3 3 1" />
    </>
  ),
  check: <path d="m4.5 12 5 5L20 6.5" />,
  checkcircle: (
    <>
      <circle cx="12" cy="12" r="8.8" />
      <path d="m8 12 2.5 2.5L16 9" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="8.8" />
      <path d="M12 11v5m0-8h.1" />
    </>
  ),
  alert: (
    <>
      <path d="M10.4 4.9 3.2 17.2a1.5 1.5 0 0 0 1.3 2.3h15a1.5 1.5 0 0 0 1.3-2.3L13.6 4.9a1.8 1.8 0 0 0-3.2 0Z" />
      <path d="M12 9v4m0 3h.1" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 1 1 8 0v3m-4 4v2" />
    </>
  ),
  wifi: <path d="M3 9a13.7 13.7 0 0 1 18 0M6 12a9 9 0 0 1 12 0m-9 3a4.7 4.7 0 0 1 6 0m-3 3h.1" />,
  offline: <path d="M3 9a13.7 13.7 0 0 1 18 0m-7 1a9 9 0 0 1 4 2m-9 3a4.7 4.7 0 0 1 6 0m-3 3h.1M3 3l18 18" />,
  download: <path d="M12 3v12m-4-4 4 4 4-4M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />,
  edit: <path d="M4 16v4h4l11-11-4-4L4 16Zm9-9 4 4m-2-6 2-2 4 4-2 2" />,
  refresh: (
    <>
      <path d="M20 11a8 8 0 0 0-14.5-4.5L3 9m0-5v5h5" />
      <path d="M4 13a8 8 0 0 0 14.5 4.5L21 15m0 5v-5h-5" />
    </>
  ),
  route: (
    <>
      <circle cx="6" cy="17.5" r="2.5" />
      <circle cx="18" cy="6.5" r="2.5" />
      <path d="M8.5 17.5h8a3 3 0 0 0 0-6h-9a2.5 2.5 0 0 1 0-5H15" />
    </>
  ),
  brand: (
    <>
      <path d="m5 18 4.7-12h4.5c2.6 0 3.5 1.8 2.7 3.7-.6 1.7-2.1 2.6-4.3 2.6h-2.5m5.5 4.9 3.4-2.4" />
      <circle cx="5.1" cy="18.2" r=".7" fill="currentColor" />
    </>
  )
};

export function AdminIcon({ name, size = 16 }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {PATHS[name] || PATHS.info}
    </svg>
  );
}

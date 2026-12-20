const ICON = { viewBox: "0 0 24 24", fill: "currentColor", "aria-hidden": true } as const;

/** Racing: a car seen from above, driving right. */
export const CarIcon = ({ className = "size-6" }: { className?: string }) => (
  <svg {...ICON} className={className}>
    <path d="M2 7h2.6v10H2zM20.4 6.5H22.6v11h-2.2zM4.6 10.2 9 9.2h4.2l7.2 1.9v1.8l-7.2 1.9H9l-4.4-1z" />
    <path d="M6 3.6h4.4v3.6H6zM6 16.8h4.4v3.6H6zM15 4.4h3.6v3.2H15zM15 16.4h3.6v3.2H15z" />
    <path d="M7.6 7h1.2v10H7.6zM16.2 7.4h1.2v9.2h-1.2z" />
  </svg>
);

/** Finished: the chequered flag. */
export const FinishIcon = ({ className = "size-6" }: { className?: string }) => (
  <svg {...ICON} className={className}>
    <path d="M3 2.5h2v19H3z" />
    <path d="M5 3.5h16v11H5z" fill="none" stroke="currentColor" strokeWidth="1.4" />
    <path d="M5 3.5h4v3.67H5zM13 3.5h4v3.67h-4zM9 7.17h4v3.67H9zM17 7.17h4v3.67h-4zM5 10.83h4v3.67H5zM13 10.83h4v3.67h-4z" />
  </svg>
);

/** Inactive: a stopwatch on pause. */
export const StoppedIcon = ({ className = "size-6" }: { className?: string }) => (
  <svg {...ICON} className={className}>
    <path d="M9.5 1.5h5v2.4h-5zM18.2 4.9l2 2-1.5 1.5-2-2z" />
    <circle cx="12" cy="13.4" r="7.9" fill="none" stroke="currentColor" strokeWidth="2.2" />
    <path d="M8.9 10h2.2v6.8H8.9zM12.9 10h2.2v6.8h-2.2z" />
  </svg>
);

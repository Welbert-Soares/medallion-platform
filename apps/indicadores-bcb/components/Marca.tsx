/** The Chat with Data mark: a speech balloon holding a small bar chart. Fixed colors, so the shared image can draw it too. */
export function Marca(props: { className?: string; width?: number; height?: number }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" {...props}>
      <rect width="32" height="32" rx="8" fill="#007a55" />
      <g transform="translate(6 6) scale(0.8333)">
        <path d="M5 3h14a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3h-8l-5 4v-4H5a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3z" fill="#fff" />
        <path d="M7.5 14v-3M12 14V9M16.5 14V7" stroke="#007a55" strokeWidth="2.2" strokeLinecap="round" />
      </g>
    </svg>
  );
}

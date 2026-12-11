const ICONS = {
  plus: ["M12 5v14", "M5 12h14"],
  sync: [
    "M21 12a9 9 0 01-9 9 9 9 0 01-6.36-2.64L3 16",
    "M3 21v-5h5",
    "M3 12a9 9 0 019-9c2.4 0 4.6.94 6.36 2.64L21 8",
    "M21 3v5h-5",
  ],
  download: ["M12 3v12", "M7 10l5 5 5-5", "M4 21h16"],
  copy: ["M8 8h11v11H8z", "M5 16H4V5h11v1"],
  external: ["M14 4h6v6", "M20 4l-9 9", "M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5"],
  trash: ["M4 7h16", "M9 7V4h6v3", "M6 7l1 13h10l1-13"],
  check: ["M5 12l4 4L19 6"],
  close: ["M6 6l12 12", "M18 6L6 18"],
  warning: ["M12 4l9 16H3z", "M12 9v5", "M12 17h.01"],
  info: ["M12 3a9 9 0 100 18 9 9 0 000-18z", "M12 11v6", "M12 8h.01"],
  logout: ["M15 4h4a1 1 0 011 1v14a1 1 0 01-1 1h-4", "M10 8l-4 4 4 4", "M6 12h9"],
  sparkle: [
    "M12 3l1.7 4.6L18 9l-4.3 1.4L12 15l-1.7-4.6L6 9l4.3-1.4L12 3z",
    "M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15z",
    "M5 15l.7 1.8L7.5 17.5l-1.8.7L5 20l-.7-1.8L2.5 17.5l1.8-.7L5 15z",
  ],
} as const;

export type IconName = keyof typeof ICONS;

interface IconProps {
  name: IconName;
  className?: string;
}

export default function Icon({ name, className = "h-4 w-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {ICONS[name].map((path) => (
        <path key={path} d={path} />
      ))}
    </svg>
  );
}

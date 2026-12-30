import type { SVGProps } from "react";

// Wider than the other icons: an alarm clock with sound to both sides
const VIEW_BOX = "2 0 32 24";
const RATIO = 32 / 24;

const wide = ({ height, ...props }: SVGProps<SVGSVGElement>) => ({
  ...props,
  height,
  width: Number(height) * RATIO,
  viewBox: VIEW_BOX,
});

export function PixelRingingAlarm(props: SVGProps<SVGSVGElement>) {
  return (
    <svg fill="currentColor" {...wide(props)}>
      <path d="M14 5h8v2h-8zm0 14h8v2h-8zM12 7h2v2h-2zm0 10h2v2h-2zM22 7h2v2h-2zm0 10h2v2h-2zM10 9h2v8h-2zm14 0h2v8h-2zM10 2h2v2h-2zm0 17h2v2h-2zm14 0h2v2h-2zm0-17h2v2h-2zM8 4h2v2H8zm18 0h2v2h-2zm-9 5h2v4h-2zm2 4h2v2h-2zM6 10h2v6H6zm22 0h2v6h-2zM2 8h2v10H2zm2-2h2v2H4zm0 12h2v2H4zM32 8h2v10h-2zm-2-2h2v2h-2zm0 12h2v2h-2z" />
    </svg>
  );
}

export function LineRingingAlarm(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...wide(props)}
    >
      <path d="M11 13a7 7 0 1 0 14 0a7 7 0 1 0-14 0M18 9.5V13l2.5 1.5M13 18.5l-2 2M23 18.5l2 2M7.8 8.9A11 11 0 0 0 7.8 17.1M28.2 8.9A11 11 0 0 1 28.2 17.1M5.2 6.2A14.5 14.5 0 0 0 5.2 19.8M30.8 6.2A14.5 14.5 0 0 1 30.8 19.8" />
      <path
        fill="currentColor"
        d="M10.4 7.7A2.9 2.9 0 0 1 14.2 4.5zM25.6 7.7A2.9 2.9 0 0 0 21.8 4.5z"
      />
    </svg>
  );
}

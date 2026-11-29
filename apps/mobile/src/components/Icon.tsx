import type { ReactNode } from "react";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import type { Category } from "@worn/shared";
import { type ColorName, useTheme } from "../theme";

/**
 * One stroke set, drawn on a 24px grid at 1.5px so it sits beside Inter
 * without shouting. Fills only where a shape is a dot.
 */
const glyphs = {
  closet: (
    <>
      <Path d="M10 6a2 2 0 1 1 2 2v1.5" />
      <Path d="M12 9.5 3.9 15.4a1 1 0 0 0 .6 1.8h15a1 1 0 0 0 .6-1.8L12 9.5Z" />
    </>
  ),
  plus: <Path d="M12 5v14M5 12h14" />,
  close: <Path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />,
  check: <Path d="M5 12.5l4.5 4.5L19 7.5" />,
  chevron: <Path d="M9.5 6l6 6-6 6" />,
  search: (
    <>
      <Circle cx={11} cy={11} r={6.5} />
      <Path d="M16 16l4 4" />
    </>
  ),
  calendar: (
    <>
      <Rect x={3.5} y={5} width={17} height={15.5} rx={2} />
      <Path d="M3.5 10h17M8 3v4M16 3v4" />
    </>
  ),
  chart: <Path d="M4 20h16M7 17v-5M12 17V6M17 17v-8" />,
  settings: (
    <>
      <Path d="M4 7.5h9.5M18.5 7.5H20M4 16.5h1.5M10.5 16.5H20" />
      <Circle cx={16} cy={7.5} r={2.25} />
      <Circle cx={8} cy={16.5} r={2.25} />
    </>
  ),
  camera: (
    <>
      <Path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2.3l1.4-2h5.6l1.4 2h2.3A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5v-9Z" />
      <Circle cx={12} cy={12.8} r={3.4} />
    </>
  ),
  image: (
    <>
      <Rect x={3.5} y={4.5} width={17} height={15} rx={2} />
      <Circle cx={9} cy={9.8} r={1.6} />
      <Path d="M20.5 15.5l-5-5L6 19.5" />
    </>
  ),
  tag: (
    <>
      <Path d="M3.5 11.9V4.5a1 1 0 0 1 1-1h7.4a1 1 0 0 1 .7.3l7.9 7.9a1 1 0 0 1 0 1.4l-7.4 7.4a1 1 0 0 1-1.4 0l-7.9-7.9a1 1 0 0 1-.3-.7Z" />
      <Circle cx={8} cy={8} r={1.5} />
    </>
  ),
  sync: <Path d="M19.5 12a7.5 7.5 0 0 1-13.2 4.9M4.5 12a7.5 7.5 0 0 1 13.2-4.9M17.7 3.5v3.6h-3.6M6.3 20.5v-3.6h3.6" />,
  trash: <Path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l.8 12.1a1.5 1.5 0 0 0 1.5 1.4h6.4a1.5 1.5 0 0 0 1.5-1.4L17.5 7M10 11v5.5M14 11v5.5" />,
  share: <Path d="M12 3.5v11M8 7.2l4-3.7 4 3.7M8 10.5H5.5v10h13v-10H16" />,
  lock: (
    <>
      <Rect x={5} y={10.5} width={14} height={10} rx={2} />
      <Path d="M8 10.5v-3a4 4 0 0 1 8 0v3" />
    </>
  ),
  pencil: <Path d="M4.5 19.5l1-4L15.7 5.3a1.8 1.8 0 0 1 2.5 0l.5.5a1.8 1.8 0 0 1 0 2.5L8.5 18.5l-4 1ZM13.6 7.4l3 3" />,
  archive: (
    <>
      <Rect x={3.5} y={4.5} width={17} height={4} rx={1} />
      <Path d="M5 8.5v10A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5v-10M10 12.5h4" />
    </>
  ),
  sort: <Path d="M7.5 4.5v15M4.5 16.5l3 3 3-3M16.5 19.5v-15M13.5 7.5l3-3 3 3" />,
  grid: (
    <>
      <Rect x={4} y={4} width={6.5} height={6.5} rx={1} />
      <Rect x={13.5} y={4} width={6.5} height={6.5} rx={1} />
      <Rect x={4} y={13.5} width={6.5} height={6.5} rx={1} />
      <Rect x={13.5} y={13.5} width={6.5} height={6.5} rx={1} />
    </>
  ),
  gridDense: <Path d="M4 4h4v4H4zM10 4h4v4h-4zM16 4h4v4h-4zM4 10h4v4H4zM10 10h4v4h-4zM16 10h4v4h-4zM4 16h4v4H4zM10 16h4v4h-4zM16 16h4v4h-4z" />,
  bell: <Path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15L6 16.5ZM10 20.5a2 2 0 0 0 4 0" />,
  clock: (
    <>
      <Circle cx={12} cy={12} r={8} />
      <Path d="M12 7.5V12l3 2" />
    </>
  ),
  user: (
    <>
      <Circle cx={12} cy={8.5} r={3.5} />
      <Path d="M5 20a7 7 0 0 1 14 0" />
    </>
  ),
  layers: <Path d="M12 4l8 4-8 4-8-4 8-4ZM4 12l8 4 8-4M4 16l8 4 8-4" />,
  mail: (
    <>
      <Rect x={3.5} y={5.5} width={17} height={13} rx={2} />
      <Path d="M4 7l8 6 8-6" />
    </>
  ),
  star: <Path d="M12 4l2.4 5 5.4.7-4 3.7 1.1 5.3L12 16l-4.9 2.7 1.1-5.3-4-3.7 5.4-.7L12 4Z" />,
  doc: <Path d="M6.5 3.5h7l4 4v13h-11v-17ZM13.5 3.5v4h4M9 12h6M9 15.5h6" />,
  shield: <Path d="M12 3.5l7 2.5v5.5c0 4.3-3 7.6-7 9-4-1.4-7-4.7-7-9V6l7-2.5Z" />,
  download: <Path d="M12 4v11M8 11l4 4 4-4M5 19.5h14" />,
  currency: (
    <>
      <Circle cx={12} cy={12} r={8} />
      <Path d="M14.6 9.6c-.5-.8-1.4-1.3-2.6-1.3-1.4 0-2.5.8-2.5 1.9 0 2.6 5 1.4 5 4 0 1.1-1.1 1.9-2.5 1.9-1.2 0-2.1-.5-2.6-1.3M12 6.5v1.8M12 15.7v1.8" />
    </>
  ),
  contrast: (
    <>
      <Circle cx={12} cy={12} r={8} />
      <Path d="M12 4a8 8 0 0 1 0 16V4Z" fill="currentColor" />
    </>
  ),
  dots: (
    <>
      <Circle cx={6} cy={12} r={1.2} fill="currentColor" />
      <Circle cx={12} cy={12} r={1.2} fill="currentColor" />
      <Circle cx={18} cy={12} r={1.2} fill="currentColor" />
    </>
  ),
  offline: <Path d="M4 4l16 16M9.2 9.3A7 7 0 0 0 5 11.5M12 7.5a10 10 0 0 1 7 2.8M8 15a5 5 0 0 1 5.5-1M3 8.6a14 14 0 0 1 3-1.8M12 19h.01" />,
  arrowUpRight: <Path d="M7 17L17 7M9 7h8v8" />,
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof glyphs;

const rotation = { right: 0, down: 90, left: 180, up: 270 } as const;

export interface IconProps {
  name: IconName;
  size?: number;
  color?: ColorName;
  /** Overrides `color` when the icon sits on a swatch or photo. */
  tint?: string;
  direction?: keyof typeof rotation;
  strokeWidth?: number;
}

export function Icon({ name, size = 22, color = "fg", tint, direction = "right", strokeWidth = 1.5 }: IconProps) {
  const { colors } = useTheme();
  const stroke = tint ?? colors[color];
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={stroke}
      color={stroke}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={direction !== "right" ? { transform: [{ rotate: `${rotation[direction]}deg` }] } : undefined}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {glyphs[name]}
    </Svg>
  );
}

/** Garment silhouettes for pieces that have no photo yet. */
const garments: Record<Category, ReactNode> = {
  outerwear: <Path d="M8.5 4L12 7l3.5-3 4 2.5V20h-15V6.5l4-2.5ZM12 7v13M9 13h1M14 13h1" />,
  tailoring: <Path d="M8 4l4 7 4-7 4 2.5V20H4V6.5L8 4ZM12 11v9M7 15h2" />,
  shirts: <Path d="M9 4l3 3 3-3 4.5 2.5-1.5 4-2-1V20H8V9.5l-2 1-1.5-4L9 4ZM12 7v13M12 11h.01M12 14h.01M12 17h.01" />,
  tops: <Path d="M8.5 4.5c.5 1.5 1.8 2.3 3.5 2.3s3-.8 3.5-2.3l5 2.5-2 4-2.5-1V20h-8V10l-2.5 1-2-4 5-2.5Z" />,
  knitwear: <Path d="M9 4.5c.6 1.2 1.7 1.8 3 1.8s2.4-.6 3-1.8l4 2 1 12.5h-2.5L16 10v10H8V10l-1.5 9H4l1-12.5 4-2Z M8 18h8M5 17h1.5M17.5 17H19" />,
  denim: <Path d="M6.5 3.5h11L19 20.5h-4.5L12 9.5l-2.5 11H5l1.5-17ZM6.5 6.5h11M8 6.5c0 1.5 1 2.5 2.5 2.5M16 6.5c0 1.5-1 2.5-2.5 2.5" />,
  trousers: <Path d="M6.5 3.5h11L19 20.5h-4.5L12 9.5l-2.5 11H5l1.5-17ZM6.5 6.5h11M12 6.5v3" />,
  shorts: <Path d="M6 5.5h12l1.5 10h-5L12 10l-2.5 5.5h-5L6 5.5ZM6 8h12" />,
  footwear: <Path d="M3.5 16.5v-7c2 0 3.5-1 4.5-2.5l4.5 4.5c2 1.5 5 2 7 3 .6.3 1 .9 1 1.6v.4h-17ZM3.5 16.5v2h17v-2M9.5 9l-1.5 1.5M11 10.5l-1.5 1.5" />,
  bags: <Path d="M5 9h14l-1 11H6L5 9ZM9 9V7a3 3 0 0 1 6 0v2" />,
  headwear: <Path d="M12 7.5a7 7 0 0 0-7 7h14a7 7 0 0 0-7-7ZM5 14.5h15.5c0 1.2-1.2 2-3 2H5M12 6v1.5" />,
  accessories: (
    <>
      <Circle cx={12} cy={12} r={4.5} />
      <Path d="M9.5 8.2L10 4h4l.5 4.2M9.5 15.8L10 20h4l.5-4.2M12 10v2l1.2 1" />
    </>
  ),
};

export function GarmentGlyph({ category, size = 40, color }: { category: Category; size?: number; color: string }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={1.1}
      strokeLinecap="round"
      strokeLinejoin="round"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {garments[category]}
    </Svg>
  );
}

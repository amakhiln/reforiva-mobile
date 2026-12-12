import Svg, { Circle, G, Path, Rect } from "react-native-svg";

/** The Reforvia mark: an "R" drawn as a gauge — stem, bowl and a leg that ends in a waypoint dot (the "via"). Same drawing as
 *  the web app's LogoMark, on a 64 x 64 box. */
export const STEM = "M23 47V17h12.5a9.5 9.5 0 0 1 0 19H23"; // stem and bowl
export const LEG = "M35 36l8 11";
export const STEM_LENGTH = 85; // 30 + 12.5 + half a circle of radius 9.5 (29.9) + 12.5, rounded up
export const LEG_LENGTH = 14; // sqrt(8^2 + 11^2) = 13.6, rounded up
export const DOT = { x: 46.5, y: 49.5, r: 3 }; // in the 64 box

export function ReforviaMark({ size, accent, ink }: { size: number; accent: string; ink: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Rect width={64} height={64} rx={16} fill={accent} />
      <G stroke={ink} strokeWidth={5.5} strokeLinecap="round" strokeLinejoin="round" fill="none">
        <Path d={STEM} />
        <Path d={LEG} />
      </G>
      <Circle cx={DOT.x} cy={DOT.y} r={DOT.r} fill={ink} />
    </Svg>
  );
}

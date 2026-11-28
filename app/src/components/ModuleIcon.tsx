import type { ModuleIcon as Kind } from "@/lib/workspace";
import { IconBrain, IconCoins, IconCube, IconFile, IconHeadset, IconMap, IconMegaphone, IconSpark, IconTruck, IconUsers } from "./icons";

const MAP: Record<Kind, (p: { className?: string }) => React.ReactNode> = {
  brain: IconBrain, spark: IconSpark, file: IconFile, map: IconMap, coins: IconCoins, truck: IconTruck,
  people: IconUsers, megaphone: IconMegaphone, headset: IconHeadset, cube: IconCube,
};

/** A module's icon inside a tinted circle. */
export default function ModuleIcon({ icon, color, size = "md" }: { icon: Kind; color: string; size?: "sm" | "md" | "lg" }) {
  const Icon = MAP[icon];
  const box = size === "lg" ? "h-14 w-14" : size === "sm" ? "h-8 w-8" : "h-11 w-11";
  const ico = size === "lg" ? "h-7 w-7" : size === "sm" ? "h-4 w-4" : "h-5 w-5";
  return (
    <span className={`grid ${box} shrink-0 place-items-center rounded-full border border-line`} style={{ background: `color-mix(in srgb, ${color} 16%, transparent)`, color }}>
      <Icon className={ico} />
    </span>
  );
}

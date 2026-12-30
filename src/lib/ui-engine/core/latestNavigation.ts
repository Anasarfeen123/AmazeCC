import type { FeatureDecisionMap } from "@/lib/designSystem/features";
import type { ScreenId } from "@/lib/designSystem/screens";
import type { EngineConfigV1 } from "./contracts";
import { resolveUxPattern } from "./resolver";

/** Keep the original redesigned navigation until someone explicitly chooses an engine override. */
export function shouldUseOriginalRedesignNavigation(
  shellId: string,
  config: EngineConfigV1,
  decisions: FeatureDecisionMap,
  screenId?: ScreenId,
): boolean {
  if (shellId !== "anas" || decisions["sidebar-style"]?.variant) return false;
  return ["sidebar", "mobile-nav"].every((slot) => resolveUxPattern(config, slot, { screenId }).source === "fallback");
}

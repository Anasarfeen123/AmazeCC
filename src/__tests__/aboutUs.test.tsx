import { describe, expect, it } from "vitest";
import products from "@/data/products.json";
import { SECTIONS } from "@/components/custom/header/settings/sections";
import { getMenu } from "@/lib/navigation/registry";

describe("About us", () => {
  it("is in the menu on its own, not inside Settings", () => {
    const account = getMenu().find((group) => group.id === "account");
    expect(account?.items.map((item) => item.label)).toContain("About us");
    expect(SECTIONS.map((section) => String(section.id))).not.toContain("about");
  });

  it("lists products that each open a real address", () => {
    for (const { name, desc, link } of products) {
      expect(name && desc).toBeTruthy();
      expect(new URL(link).protocol).toBe("https:");
    }
  });
});

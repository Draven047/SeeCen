import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const read = (path: string) => readFileSync(new URL(path, import.meta.url)).toString();

describe("Small-screen layout", () => {
  test("every two-column landing section collapses to one column", () => {
    const css = read("../src/components/landing/landing.css");
    const narrow = css.slice(css.indexOf("@media (max-width: 1023px)"), css.indexOf("@media (max-width: 767px)"));
    const rule = narrow.split("\n").find((line) => line.includes(".lp-ha-row")) || "";
    for (const name of [".lp-split-head", ".lp-ha-row", ".lp-open-grid", ".lp-faq-grid"]) expect(rule).toContain(name);
    expect(rule).toContain("minmax(0, 1fr)");
  });

  test("bottom sheets scroll inside, so the library's filler layer cannot cover content", () => {
    const drawer = read("../src/components/ui/drawer.tsx");
    const sheet = drawer.split("\n").find((line) => line.includes("fixed bottom-2")) || "";
    expect(sheet).toContain("overflow-hidden");
    expect(sheet).not.toContain("overflow-y-auto");
    expect(drawer).toContain("data-drawer-scroll");
  });
});

import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { SegmentedControl } from "../src/components/ui/segmented-control";
import Landing from "../src/pages/Landing";

describe("Dashboard selection controls", () => {
  test("exposes a named radio group and exactly one selected option", () => {
    const html = renderToStaticMarkup(
      <SegmentedControl
        label="Reporting period"
        value="week"
        options={[
          { value: "day", label: "Today" },
          { value: "week", label: "7 days" },
        ]}
        onValueChange={() => {}}
      />,
    );
    expect(html).toContain('role="radiogroup"');
    expect(html).toContain('aria-label="Reporting period"');
    expect(html).toContain('aria-orientation="horizontal"');
    expect(html.match(/aria-checked="true"/g)).toHaveLength(1);
    expect(html.match(/role="radio"/g)).toHaveLength(2);
  });
});

describe("Public landing structure", () => {
  const html = renderToStaticMarkup(
    <MemoryRouter>
      <Landing />
    </MemoryRouter>,
  );

  test("offers working seller and developer paths with no 3D engine or screenshots", () => {
    expect(html).toContain('href="/demo/dashboard"');
    expect(html).toContain("/SELF_HOSTING.md");
    expect(html).toContain("/INSTALL.md");
    expect(html).toContain("/archive/refs/heads/main.zip");
    expect(html).not.toContain("<canvas");
    expect(html).not.toContain("/landing/v");
  });

  test("shows the real product: the Hub queue rendered from its own components", () => {
    expect(html).toContain('role="img"');
    expect(html).toContain("The SeeCen Hub");
    expect(html).toContain("Hand to courier");
    expect(html).toContain("COD with couriers");
    expect(html).toContain("Confirm on WhatsApp");
  });

  test("has addressable sections, accessible controls, and honest demo copy", () => {
    for (const id of ["home", "story", "features", "open-source"]) {
      expect(html).toContain(`id="${id}"`);
    }
    expect(html).toContain("Chapters of the order&#x27;s journey");
    expect(html).toContain('aria-label="Pause motion"');
    expect(html).toContain('aria-label="Open navigation"');
    expect(html).toContain("synthetic sample data");
    expect(html).toContain("browser-local data");
    expect(html).toContain("simulated");
    expect(html.match(/<h1/g)).toHaveLength(1);
  });
});

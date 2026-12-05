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

  test("offers working seller and developer paths without loading 3D", () => {
    expect(html).toContain('href="/demo/dashboard"');
    expect(html).toContain("/SELF_HOSTING.md");
    expect(html).toContain("/archive/refs/heads/main.zip");
    expect(html).not.toContain("<canvas");
    expect(html).toContain("/landing/v4/hub-desktop.png");
    expect(html).toContain("/landing/v4/hub-mobile.png");
  });

  test("has addressable sections, accessible controls, and honest demo copy", () => {
    for (const id of ["home", "workflows", "product", "developers"]) {
      expect(html).toContain(`id="${id}"`);
    }
    expect(html).toContain('aria-label="Order workflow"');
    expect(html).toContain('aria-label="Product areas"');
    expect(html).toContain('aria-label="Pause motion"');
    expect(html).toContain('aria-label="Open navigation"');
    expect(html).toContain("Synthetic sample data");
    expect(html).toContain("Browser-local data");
  });
});

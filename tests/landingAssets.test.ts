import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { chapters, facts, features, problems, questions, quickStart, runModes } from "../src/components/landing/content";
import { sampleBrief, sampleTasks } from "../src/components/landing/fixtures";
import { briefText } from "../src/lib/dailyBrief";

const read = (path: string) => readFileSync(new URL(path, import.meta.url));

describe("Landing page evidence", () => {
  test("the product on the page comes from the real queue engine, not a picture", () => {
    expect(sampleTasks.length).toBeGreaterThanOrEqual(5);
    // Ranked most urgent first, exactly as the Hub ranks them.
    for (let i = 1; i < sampleTasks.length; i++) expect(sampleTasks[i - 1].score).toBeGreaterThanOrEqual(sampleTasks[i].score);
    expect(new Set(sampleTasks.map((task) => task.group)).size).toBeGreaterThanOrEqual(3);
    expect(briefText(sampleBrief)).toContain("past dispatch time");
    const pkg = JSON.parse(read("../package.json").toString());
    expect(pkg.dependencies.three).toBeUndefined();
  });

  test("every chapter of the story leads into the working demo", () => {
    expect(chapters).toHaveLength(6);
    expect(new Set(chapters.map((chapter) => chapter.id)).size).toBe(6);
    for (const chapter of chapters) {
      expect(chapter.path.startsWith("/demo/")).toBe(true);
      expect(chapter.title.length).toBeGreaterThan(8);
      expect(chapter.body.length).toBeGreaterThan(60);
    }
  });

  test("market figures are attributed and the copy stays honest", () => {
    for (const item of problems) {
      expect(item.source.href.startsWith("https://")).toBe(true);
      expect(item.source.label.length).toBeGreaterThan(5);
    }
    expect(facts).toHaveLength(4);
    expect(features.map((feature) => feature.id)).toEqual(["queue", "command", "languages", "invoice", "counter", "coach"]);
    expect(runModes).toHaveLength(3);
    expect(quickStart[0]).toContain("github.com/Draven047/SeeCen");
    const answers = questions.map(([, answer]) => answer).join(" ");
    expect(answers).toContain("simulated");
    expect(answers).toContain("MIT-licensed");
  });

  test("the share image is a real 1200×630 PNG and the page points at it", () => {
    const image = read("../public/social/og-v1.png");
    expect(image.subarray(1, 4).toString()).toBe("PNG");
    expect(image.readUInt32BE(16)).toBe(1200);
    expect(image.readUInt32BE(20)).toBe(630);
    const html = read("../index.html").toString();
    expect(html).toContain("/social/og-v1.png");
    expect(html).toContain('rel="canonical"');
    expect(html).not.toContain("/landing-hub.png");
    expect(html).not.toContain("/landing/v");
  });
});

import { describe, expect, it } from "vitest";
import { buildFrames, buildLiveLocalViewerHtml, buildLocalViewerHtml } from "../src/viewer/local-viewer.js";

describe("local viewer", () => {
  it("builds one replay frame per ply plus the start position", () => {
    const frames = buildFrames(["e2e4", "c7c5"]);

    expect(frames).toHaveLength(3);
    expect(frames[0]?.move).toBeNull();
    expect(frames[1]?.move).toBe("e2e4");
    expect(frames[2]?.move).toBe("c7c5");
  });

  it("renders a standalone replay html document", () => {
    const html = buildLocalViewerHtml({
      gameId: "viewer-test",
      result: "max-plies",
      reason: "stopped_after_2_plies",
      moves: ["e2e4", "c7c5"],
      frames: buildFrames(["e2e4", "c7c5"])
    });

    expect(html).toContain("<!doctype html>");
    expect(html).toContain("viewer-test");
    expect(html).toContain("e2e4");
    expect(html).toContain("c7c5");
  });

  it("renders a live replay html document that polls a log file", () => {
    const html = buildLiveLocalViewerHtml({
      gameId: "viewer-test",
      logFileName: "viewer-test.jsonl",
      pollMs: 500
    });

    expect(html).toContain("<!doctype html>");
    expect(html).toContain("viewer-test live replay");
    expect(html).toContain("viewer-test.jsonl");
    expect(html).toContain("fetch(logFileName");
  });
});

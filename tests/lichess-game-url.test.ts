import { describe, expect, it } from "vitest";
import { lichessGameUrl } from "../src/lichess/game-url.js";

describe("lichess game url", () => {
  it("builds a public watch URL from a game id", () => {
    expect(lichessGameUrl("abc123")).toBe("https://lichess.org/abc123");
  });

  it("does not duplicate a trailing base URL slash", () => {
    expect(lichessGameUrl("abc123", "https://lichess.org/")).toBe("https://lichess.org/abc123");
  });
});

import { describe, expect, it } from "vitest";
import { prefersFrench } from "@/i18n/detect";

describe("prefersFrench", () => {
  it.each([
    ["fr-FR,fr;q=0.9,en;q=0.8", true],
    ["en-US,en;q=0.9,fr;q=0.8", false],
    ["de-DE,fr;q=0.7,en;q=0.3", true],
    ["en;q=0.5,fr;q=0.5", false],
    ["fr;q=0,en;q=0.1", false],
    ["de", false],
    [null, false],
  ])("%s -> %s", (header, expected) => {
    expect(prefersFrench(header)).toBe(expected);
  });
});

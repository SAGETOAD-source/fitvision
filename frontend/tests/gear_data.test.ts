import { describe, expect, it } from "vitest";
import { checkoutDestination, parsePriceMinor } from "../src/app/gear/gearData";

describe("gear listing display helpers", () => {
  it("converts a decimal price into exact minor units", () => {
    expect(parsePriceMinor("499.01")).toBe(49901);
    expect(parsePriceMinor("0.1")).toBe(10);
    expect(parsePriceMinor("1000000")).toBe(100_000_000);
    for (const bad of ["0", "-0.01", "5.001", "1,100", "1e4", "1000000.01", "xyz"]) {
      expect(parsePriceMinor(bad)).toBe(null);
    }
  });

  it("offers an explicit link only to an HTTPS merchant domain", () => {
    expect(checkoutDestination("https://store.example.com/path")?.hostname).toBe("store.example.com");
    for (const bad of ["http://store.example.com", "javascript:alert(1)", "https://user@store.example.com", "https://127.0.0.1"]) {
      expect(checkoutDestination(bad)).toBe(null);
    }
  });
});

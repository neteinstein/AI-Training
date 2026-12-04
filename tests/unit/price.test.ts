import { describe, expect, test } from "vitest";
import { formatPrice } from "@/lib/price";

describe("course prices", () => {
  // Intl separates the amount and the sign with a no-break space.
  const plain = (value: string) => value.replace(/\s/g, " ");

  test("whole euros show no cents; cents show both digits", () => {
    expect(plain(formatPrice("pt", 80))).toBe("80 €");
    expect(plain(formatPrice("pt", 80.5))).toBe("80,50 €");
    expect(formatPrice("en", 80)).toBe("€80");
    expect(formatPrice("en", 1250.5)).toBe("€1,250.50");
  });
});

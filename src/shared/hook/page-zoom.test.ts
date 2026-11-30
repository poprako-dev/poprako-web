import { describe, expect, it } from "vitest";
import { MAX_SCALE, MIN_SCALE, clampScale, zoomAt, type Transform } from "./page-zoom";

const flatRect = { left: 0, top: 0, width: 0, height: 0 };

function transform(overrides: Partial<Transform> = {}): Transform {
  return { scale: 1, offsetX: 0, offsetY: 0, ...overrides };
}

describe("clampScale", () => {
  it("keeps zoom inside the supported range", () => {
    expect(clampScale(0.2)).toBe(MIN_SCALE);
    expect(clampScale(12)).toBe(MAX_SCALE);
    expect(clampScale(2)).toBe(2);
  });
});

describe("zoomAt", () => {
  it("matches the wheel zoom math around the pointer", () => {
    const next = zoomAt(transform({ offsetX: -24 }), 1.08, { clientX: 0, clientY: 0 }, flatRect);
    expect(next.scale).toBe(1.08);
    expect(next.offsetX).toBeCloseTo(-25.92);
    expect(next.offsetY).toBe(0);
  });

  it("returns the same transform when the scale is already clamped", () => {
    const current = transform({ scale: MAX_SCALE });
    expect(zoomAt(current, 2, { clientX: 40, clientY: 40 }, flatRect)).toBe(current);
  });

  it("keeps the anchor fixed when zooming around the container center", () => {
    const rect = { left: 0, top: 0, width: 200, height: 100 };
    const next = zoomAt(transform(), 2, { clientX: 100, clientY: 50 }, rect);
    expect(next.scale).toBe(2);
    expect(next.offsetX).toBe(0);
    expect(next.offsetY).toBe(0);
  });
});

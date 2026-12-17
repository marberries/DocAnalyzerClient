import { formatBytes } from "./formatBytes"; test("formats bytes", () => { expect(formatBytes(0)).toBe("0 B"); expect(formatBytes(2048)).toBe("2.0 KB"); });

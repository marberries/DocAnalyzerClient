import { truncateText } from "./truncateText"; test("truncates text", () => { expect(truncateText("short", 10)).toBe("short"); expect(truncateText("hello world", 6)).toBe("hello..."); });

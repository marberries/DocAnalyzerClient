import { estimateReadingMinutes } from "./readingTime"; test("estimates minutes", () => { expect(estimateReadingMinutes(0)).toBe(0); expect(estimateReadingMinutes(450)).toBe(3); });

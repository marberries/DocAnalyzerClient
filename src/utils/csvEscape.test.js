import { escapeCsvField } from "./csvEscape"; test("escapes CSV", () => { expect(escapeCsvField("plain")).toBe("plain"); expect(escapeCsvField('a,"b"')).toBe('"a,""b"""'); });

import { expect, test } from "bun:test"
import {
  convertKicadModToCircuitJson,
  isValidKicadMod,
} from "../lib/kicad-converter"

test("handles leading S-expression comments and rejects prefix-colliding root tokens", async () => {
  const commentedLegacy = `; KiCad legacy header comment
(module LED_SMD:LED_0603 (layer F.Cu) (tedit 5A030A40)
  (pad 1 smd rect (at -0.775 0) (size 0.85 0.95) (layers F.Cu F.Paste F.Mask))
)`

  expect(isValidKicadMod(commentedLegacy)).toBe(true)
  expect(isValidKicadMod("(modules_list)")).toBe(false)
  expect(isValidKicadMod("(footprint_broken)")).toBe(false)

  const converted = await convertKicadModToCircuitJson(commentedLegacy)
  expect(converted.success).toBe(true)
})

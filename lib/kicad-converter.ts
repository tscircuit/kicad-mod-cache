import { KicadFootprintToCircuitJsonConverter } from "kicad-to-circuit-json"

/**
 * Converts KiCad mod file content to circuit.json format
 */
export async function convertKicadModToCircuitJson(kicadModContent: string) {
  try {
    // Pre-validate content before attempting conversion
    if (!kicadModContent.trim()) {
      throw new Error("Empty content provided")
    }

    const converter = new KicadFootprintToCircuitJsonConverter()
    converter.addFile(
      "footprint.kicad_mod",
      convertLegacyModuleRoot(kicadModContent),
    )
    converter.runUntilFinished()

    const circuitJson = converter.getOutput()
    return {
      success: true,
      data: circuitJson,
      error: null,
    }
  } catch (error: any) {
    return {
      success: false,
      data: null,
      error: error?.message || String(error) || "Unknown conversion error",
    }
  }
}

function convertLegacyModuleRoot(kicadModContent: string) {
  return kicadModContent.replace(
    /^((?:\s|;[^\r\n]*)*)\(module(?=[\s"()])/,
    "$1(footprint",
  )
}

/**
 * Validates if content appears to be a valid KiCad mod file
 */
export function isValidKicadMod(content: string): boolean {
  return /^(?:\s|;[^\r\n]*)*\((?:module|footprint)(?=[\s"()])/.test(content)
}

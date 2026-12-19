import { expect, test } from "bun:test"
import { fetchFile } from "../app/[...anypath]/fetch-file"
import { GET } from "../app/[...anypath]/route"

test("does not double-encode already percent-encoded URL path segments", async () => {
  const originalFetch = global.fetch
  const requests: string[] = []

  global.fetch = (async (url: string | URL) => {
    requests.push(String(url))
    return new Response("footprint content", { status: 200 })
  }) as any

  try {
    const req = new Request(
      "http://localhost/Connector_Phoenix_GMSTB/PhoenixContact_GMSTBA_2%2C5_10-G-7%2C62_1x10_P7.62mm_Horizontal.kicad_mod",
    )
    const res = await GET(req)

    expect(res.status).toBe(200)
    expect(requests[0]).toBe(
      "https://gitlab.com/kicad/libraries/kicad-footprints/-/raw/master/Connector_Phoenix_GMSTB.pretty/PhoenixContact_GMSTBA_2%2C5_10-G-7%2C62_1x10_P7.62mm_Horizontal.kicad_mod?ref_type=heads",
    )
  } finally {
    global.fetch = originalFetch
  }
})

test("rejects non-dot kicad_mod suffix, malformed percent encoding, and path traversal", async () => {
  const originalFetch = global.fetch
  let fetchCalled = false
  global.fetch = (async () => {
    fetchCalled = true
    return new Response("should not be fetched", { status: 200 })
  }) as any

  try {
    for (const badPath of [
      "/Resistor_SMD/R_0402_kicad_mod",
      "/Resistor_SMD/%E0%A4%A.kicad_mod",
      "/Resistor_SMD/../../secret.kicad_mod",
      "/Resistor_SMD/%2e%2e/secret.kicad_mod",
      "/Resistor_SMD/a%2Fb.kicad_mod",
    ]) {
      const res = await fetchFile(badPath)
      expect(res.status).toBe(400)
      expect(res.body).toBe("Invalid path parameter")
    }
    expect(fetchCalled).toBe(false)
  } finally {
    global.fetch = originalFetch
  }
})

test("replaces only the trailing .circuit.json suffix and normalizes missing leading slash", async () => {
  const originalFetch = global.fetch
  const requests: string[] = []

  global.fetch = (async (url: string | URL) => {
    requests.push(String(url))
    return new Response("(footprint R_0402)", { status: 200 })
  }) as any

  try {
    await fetchFile("My.circuit.json/R_0402.circuit.json")
    expect(requests[0]).toBe(
      "https://gitlab.com/kicad/libraries/kicad-footprints/-/raw/master/My.circuit.json.pretty/R_0402.kicad_mod?ref_type=heads",
    )
  } finally {
    global.fetch = originalFetch
  }
})

test("does not cache non-2xx error responses for 24 hours", async () => {
  const originalFetch = global.fetch
  global.fetch = (async () =>
    new Response("upstream failure", { status: 503 })) as any

  try {
    const res = await GET(
      new Request("http://localhost/Resistor_SMD/R_0402.kicad_mod"),
    )
    expect(res.status).toBe(503)
    expect(res.headers.get("Cache-Control")).toBe("no-store")
  } finally {
    global.fetch = originalFetch
  }
})

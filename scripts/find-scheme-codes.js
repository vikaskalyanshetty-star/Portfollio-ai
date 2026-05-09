async function search(q) {
  const res = await fetch(`https://api.mfapi.in/mf/search?q=${encodeURIComponent(q)}`)
  const data = await res.json()
  console.log(`\n--- Search: "${q}" ---`)
  for (const r of (data || []).slice(0, 6)) {
    // Fetch latest NAV for context
    try {
      const navRes = await fetch(`https://api.mfapi.in/mf/${r.schemeCode}`)
      const navData = await navRes.json()
      const nav = navData?.data?.[0]?.nav || '?'
      console.log(`  [${r.schemeCode}] ${r.schemeName} — NAV: ${nav}`)
    } catch {
      console.log(`  [${r.schemeCode}] ${r.schemeName}`)
    }
  }
}

async function main() {
  await search('mirae global artificial intelligence')
  await search('motilal oswal nasdaq 100 fund of fund')
}

main().catch(console.error)

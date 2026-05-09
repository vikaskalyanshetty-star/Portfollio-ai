const { Client } = require('pg')

async function main() {
  const client = new Client({ connectionString: 'postgresql://postgres:Coding*90@localhost:5432/portfolio_ai' })
  await client.connect()

  const { rows } = await client.query(
    `SELECT symbol, name, quantity, "avgBuyPrice" FROM "Holding" WHERE "assetType" = 'MUTUAL_FUND' ORDER BY quantity * "avgBuyPrice" DESC`
  )

  console.log('\n=== MF Holdings: Scheme Code vs Live NAV ===\n')
  console.log('Symbol(code)'.padEnd(12), 'Name'.padEnd(45), 'Avg NAV'.padEnd(10), 'Live NAV'.padEnd(10), 'Invested'.padEnd(14), 'PortfolioAI Value'.padEnd(18), 'Match?')
  console.log('-'.repeat(130))

  let totalInvested = 0, totalPortfolioValue = 0

  for (const row of rows) {
    const invested = row.quantity * row.avgBuyPrice
    totalInvested += invested

    let liveNav = null
    try {
      const res = await fetch(`https://api.mfapi.in/mf/${row.symbol}`)
      const data = await res.json()
      liveNav = parseFloat(data?.data?.[0]?.nav || '0')
    } catch {}

    const portfolioValue = liveNav ? liveNav * row.quantity : invested
    totalPortfolioValue += portfolioValue

    const diff = liveNav ? Math.abs(liveNav - row.avgBuyPrice) / row.avgBuyPrice : 1
    const match = diff < 0.5 ? '✅' : '❌ WRONG'

    console.log(
      String(row.symbol).padEnd(12),
      row.name.substring(0, 43).padEnd(45),
      String(row.avgBuyPrice.toFixed(2)).padEnd(10),
      String(liveNav ? liveNav.toFixed(3) : 'ERR').padEnd(10),
      String(Math.round(invested).toLocaleString('en-IN')).padEnd(14),
      String(Math.round(portfolioValue).toLocaleString('en-IN')).padEnd(18),
      match
    )
  }

  console.log('-'.repeat(130))
  console.log('TOTAL'.padEnd(12), ''.padEnd(45), ''.padEnd(10), ''.padEnd(10),
    String(Math.round(totalInvested).toLocaleString('en-IN')).padEnd(14),
    String(Math.round(totalPortfolioValue).toLocaleString('en-IN')).padEnd(18))
  console.log('\nZerodha MF value: ₹51,10,647')
  console.log(`PortfolioAI MF value: ₹${Math.round(totalPortfolioValue).toLocaleString('en-IN')}`)
  console.log(`Gap: ₹${Math.round(5110647 - totalPortfolioValue).toLocaleString('en-IN')}`)

  await client.end()
}

main().catch(console.error)

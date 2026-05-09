const { Client } = require('pg')

async function main() {
  const client = new Client({ connectionString: 'postgresql://postgres:Coding*90@localhost:5432/portfolio_ai' })
  await client.connect()

  // Fix Mirae Asset Global X AI ETF FoF → scheme 150597
  const r1 = await client.query(
    `UPDATE "Holding" SET symbol = '150597', "updatedAt" = NOW() WHERE symbol = 'MIRASSGLOART' RETURNING name, symbol`
  )
  console.log('Fixed Mirae:', r1.rows)

  // Fix Motilal Oswal Nasdaq 100 FoF → scheme 145552
  const r2 = await client.query(
    `UPDATE "Holding" SET symbol = '145552', "updatedAt" = NOW() WHERE symbol = 'MOTOSWNAS100' RETURNING name, symbol`
  )
  console.log('Fixed Motilal Nasdaq:', r2.rows)

  // Show what was updated
  const { rows } = await client.query(
    `SELECT symbol, name, quantity, "avgBuyPrice" FROM "Holding" WHERE symbol IN ('150597','145552')`
  )
  for (const h of rows) {
    const res = await fetch(`https://api.mfapi.in/mf/${h.symbol}`)
    const data = await res.json()
    const nav = parseFloat(data?.data?.[0]?.nav || '0')
    const newValue = nav * h.quantity
    const invested = h.avgBuyPrice * h.quantity
    console.log(`\n${h.name}`)
    console.log(`  Scheme: ${h.symbol}, Units: ${h.quantity}`)
    console.log(`  Avg NAV: ₹${h.avgBuyPrice} → Live NAV: ₹${nav}`)
    console.log(`  Invested: ₹${Math.round(invested).toLocaleString('en-IN')} → Value: ₹${Math.round(newValue).toLocaleString('en-IN')} (P&L: +₹${Math.round(newValue - invested).toLocaleString('en-IN')})`)
  }

  await client.end()
}

main().catch(console.error)

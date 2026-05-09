import { Quote, CandleData, SearchResult, AssetType } from '@/types'

const ALPHA_VANTAGE_KEY = process.env.ALPHA_VANTAGE_API_KEY
const TWELVE_DATA_KEY = process.env.TWELVE_DATA_API_KEY
const FINNHUB_KEY = process.env.FINNHUB_API_KEY

// In-memory cache with TTL
const cache = new Map<string, { data: unknown; expiry: number }>()

function getCache<T>(key: string): T | null {
  const entry = cache.get(key)
  if (!entry) return null
  if (Date.now() > entry.expiry) {
    cache.delete(key)
    return null
  }
  return entry.data as T
}

function setCache(key: string, data: unknown, ttlMs: number) {
  cache.set(key, { data, expiry: Date.now() + ttlMs })
}

// Fetch with retry and timeout
async function fetchWithRetry(url: string, retries = 2): Promise<Response> {
  for (let i = 0; i <= retries; i++) {
    try {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 10000)
      const res = await fetch(url, { signal: controller.signal, next: { revalidate: 60 } })
      clearTimeout(timeoutId)
      if (res.ok) return res
    } catch {
      if (i === retries) throw new Error(`Failed to fetch: ${url}`)
    }
  }
  throw new Error(`Failed after ${retries} retries: ${url}`)
}

// Yahoo Finance via yfinance-like public API (no key needed)
async function fetchYahooQuote(symbol: string): Promise<Quote | null> {
  const cacheKey = `yahoo_quote_${symbol}`
  const cached = getCache<Quote>(cacheKey)
  if (cached) return cached

  try {
    // Use Yahoo Finance v8 chart API
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=1d`
    const res = await fetchWithRetry(url)
    const json = await res.json()
    const result = json?.chart?.result?.[0]
    if (!result) return null

    const meta = result.meta
    const quote: Quote = {
      symbol: meta.symbol,
      name: meta.longName || meta.shortName || symbol,
      price: meta.regularMarketPrice,
      change: meta.regularMarketPrice - meta.previousClose,
      changePercent: ((meta.regularMarketPrice - meta.previousClose) / meta.previousClose) * 100,
      open: meta.regularMarketOpen,
      high: meta.regularMarketDayHigh,
      low: meta.regularMarketDayLow,
      previousClose: meta.previousClose,
      volume: meta.regularMarketVolume,
      marketCap: meta.marketCap,
      week52High: meta.fiftyTwoWeekHigh,
      week52Low: meta.fiftyTwoWeekLow,
      exchange: meta.exchangeName,
      currency: meta.currency,
      timestamp: Date.now(),
    }
    setCache(cacheKey, quote, 60_000) // 1 min TTL
    return quote
  } catch {
    return null
  }
}

// Twelve Data fallback
async function fetchTwelveDataQuote(symbol: string): Promise<Quote | null> {
  if (!TWELVE_DATA_KEY) return null
  const cacheKey = `td_quote_${symbol}`
  const cached = getCache<Quote>(cacheKey)
  if (cached) return cached

  try {
    const url = `https://api.twelvedata.com/price?symbol=${symbol}&apikey=${TWELVE_DATA_KEY}`
    const res = await fetchWithRetry(url)
    const json = await res.json()
    if (json.price) {
      const quote: Quote = {
        symbol,
        name: symbol,
        price: parseFloat(json.price),
        change: 0,
        changePercent: 0,
        open: 0,
        high: 0,
        low: 0,
        previousClose: 0,
        volume: 0,
        timestamp: Date.now(),
      }
      setCache(cacheKey, quote, 60_000)
      return quote
    }
    return null
  } catch {
    return null
  }
}

// Indian Mutual Fund NAV (mfapi.in — free, no key)
async function fetchMFNav(schemeCode: string): Promise<Quote | null> {
  const cacheKey = `mf_nav_${schemeCode}`
  const cached = getCache<Quote>(cacheKey)
  if (cached) return cached

  try {
    const url = `https://api.mfapi.in/mf/${schemeCode}`
    const res = await fetchWithRetry(url)
    const json = await res.json()
    const latest = json?.data?.[0]
    const prev = json?.data?.[1]
    if (!latest) return null

    const price = parseFloat(latest.nav)
    const prevPrice = prev ? parseFloat(prev.nav) : price
    const quote: Quote = {
      symbol: schemeCode,
      name: json.meta?.scheme_name || schemeCode,
      price,
      change: price - prevPrice,
      changePercent: prevPrice ? ((price - prevPrice) / prevPrice) * 100 : 0,
      open: price,
      high: price,
      low: price,
      previousClose: prevPrice,
      volume: 0,
      exchange: 'AMFI',
      currency: 'INR',
      timestamp: Date.now(),
    }
    setCache(cacheKey, quote, 3_600_000) // 1 hour for MF NAV
    return quote
  } catch {
    return null
  }
}

// NSE symbol resolver — add .NS suffix for Indian stocks
function toYahooSymbol(symbol: string, exchange?: string): string {
  if (symbol.includes('.')) return symbol
  const ex = (exchange || '').toUpperCase()
  if (ex === 'NSE' || ex === 'BSE') return `${symbol}.NS`
  return symbol
}

export async function getQuote(symbol: string, assetType?: AssetType, exchange?: string): Promise<Quote | null> {
  if (assetType === 'MUTUAL_FUND') {
    return fetchMFNav(symbol)
  }
  const yahooSym = toYahooSymbol(symbol, exchange)
  const quote = await fetchYahooQuote(yahooSym)
  if (quote) return quote
  return fetchTwelveDataQuote(symbol)
}

export async function getMultipleQuotes(symbols: { symbol: string; assetType?: AssetType; exchange?: string }[]): Promise<Map<string, Quote>> {
  const results = new Map<string, Quote>()
  // Batch in groups of 5
  const chunks: typeof symbols[] = []
  for (let i = 0; i < symbols.length; i += 5) {
    chunks.push(symbols.slice(i, i + 5))
  }
  for (const chunk of chunks) {
    const promises = chunk.map(({ symbol, assetType, exchange }) =>
      getQuote(symbol, assetType, exchange).then((q) => ({ symbol, quote: q }))
    )
    const resolved = await Promise.allSettled(promises)
    for (const r of resolved) {
      if (r.status === 'fulfilled' && r.value.quote) {
        results.set(r.value.symbol, r.value.quote)
      }
    }
  }
  return results
}

export async function getHistoricalData(symbol: string, range: '1mo' | '3mo' | '6mo' | '1y' | '2y' | '5y' = '1y', assetType?: AssetType, exchange?: string): Promise<CandleData[]> {
  const cacheKey = `hist_${symbol}_${range}`
  const cached = getCache<CandleData[]>(cacheKey)
  if (cached) return cached

  if (assetType === 'MUTUAL_FUND') {
    return fetchMFHistory(symbol, range)
  }

  try {
    const yahooSym = toYahooSymbol(symbol, exchange)
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yahooSym)}?interval=1d&range=${range}`
    const res = await fetchWithRetry(url)
    const json = await res.json()
    const result = json?.chart?.result?.[0]
    if (!result) return []

    const timestamps: number[] = result.timestamp || []
    const ohlcv = result.indicators?.quote?.[0] || {}
    const candles: CandleData[] = timestamps.map((t: number, i: number) => ({
      time: t * 1000,
      open: ohlcv.open?.[i] || 0,
      high: ohlcv.high?.[i] || 0,
      low: ohlcv.low?.[i] || 0,
      close: ohlcv.close?.[i] || 0,
      volume: ohlcv.volume?.[i] || 0,
    })).filter((c) => c.close > 0)

    setCache(cacheKey, candles, 3_600_000)
    return candles
  } catch {
    return []
  }
}

async function fetchMFHistory(schemeCode: string, range: string): Promise<CandleData[]> {
  const cacheKey = `mf_hist_${schemeCode}_${range}`
  const cached = getCache<CandleData[]>(cacheKey)
  if (cached) return cached

  try {
    const url = `https://api.mfapi.in/mf/${schemeCode}`
    const res = await fetchWithRetry(url)
    const json = await res.json()
    if (!json?.data) return []

    const days = range === '1mo' ? 30 : range === '3mo' ? 90 : range === '6mo' ? 180 : range === '1y' ? 365 : range === '2y' ? 730 : 1825
    const sliced = json.data.slice(0, days).reverse()

    const candles: CandleData[] = sliced.map((d: { date: string; nav: string }) => {
      const [day, month, year] = d.date.split('-')
      const time = new Date(`${year}-${month}-${day}`).getTime()
      const price = parseFloat(d.nav)
      return { time, open: price, high: price, low: price, close: price, volume: 0 }
    })

    setCache(cacheKey, candles, 3_600_000)
    return candles
  } catch {
    return []
  }
}

export async function searchAssets(query: string): Promise<SearchResult[]> {
  if (!query || query.length < 2) return []
  const cacheKey = `search_${query}`
  const cached = getCache<SearchResult[]>(cacheKey)
  if (cached) return cached

  const results: SearchResult[] = []

  // Yahoo Finance search
  try {
    const url = `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(query)}&lang=en-US&region=IN&quotesCount=10&newsCount=0`
    const res = await fetchWithRetry(url)
    const json = await res.json()
    const quotes = json?.quotes || []
    for (const q of quotes) {
      if (!q.symbol || !q.longname) continue
      results.push({
        symbol: q.symbol,
        name: q.longname || q.shortname || q.symbol,
        exchange: q.exchange || '',
        assetType: q.quoteType === 'MUTUALFUND' ? 'MUTUAL_FUND' : q.quoteType === 'ETF' ? 'ETF' : 'STOCK',
        sector: q.sector || '',
      })
    }
  } catch {
    // fallback silently
  }

  setCache(cacheKey, results, 300_000) // 5 min
  return results
}

export async function fetchStockSector(symbol: string, exchange?: string): Promise<string> {
  const cacheKey = `sector_${symbol}`
  const cached = getCache<string>(cacheKey)
  if (cached) return cached

  try {
    const yahooSym = toYahooSymbol(symbol, exchange)
    const url = `https://query1.finance.yahoo.com/v10/finance/quoteSummary/${encodeURIComponent(yahooSym)}?modules=summaryProfile`
    const res = await fetchWithRetry(url)
    const json = await res.json()
    const sector: string = json?.quoteSummary?.result?.[0]?.summaryProfile?.sector || 'Unknown'
    setCache(cacheKey, sector, 3_600_000 * 24) // 24h — sectors rarely change
    return sector
  } catch {
    return 'Unknown'
  }
}

export async function getFundamentals(symbol: string, exchange?: string): Promise<Record<string, unknown>> {
  const cacheKey = `fundamentals_${symbol}`
  const cached = getCache<Record<string, unknown>>(cacheKey)
  if (cached) return cached

  try {
    const yahooSym = toYahooSymbol(symbol, exchange)
    const url = `https://query1.finance.yahoo.com/v10/finance/quoteSummary/${encodeURIComponent(yahooSym)}?modules=summaryDetail,defaultKeyStatistics,financialData,incomeStatementHistory,balanceSheetHistory`
    const res = await fetchWithRetry(url)
    const json = await res.json()
    const data = json?.quoteSummary?.result?.[0] || {}
    setCache(cacheKey, data, 3_600_000 * 6) // 6h
    return data
  } catch {
    return {}
  }
}

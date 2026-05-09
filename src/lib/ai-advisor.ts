import Anthropic from '@anthropic-ai/sdk'
import { GoogleGenerativeAI } from '@google/generative-ai'
import Groq from 'groq-sdk'
import { FundamentalData, TechnicalData, AiRecommendation, RecommendationAction } from '@/types'

let _anthropic: Anthropic | null = null
function getAnthropic(): Anthropic | null {
  if (!process.env.ANTHROPIC_API_KEY) return null
  if (!_anthropic) _anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
  return _anthropic
}

let _gemini: GoogleGenerativeAI | null = null
function getGemini(): GoogleGenerativeAI | null {
  if (!process.env.GEMINI_API_KEY) return null
  if (!_gemini) _gemini = new GoogleGenerativeAI(process.env.GEMINI_API_KEY)
  return _gemini
}

let _groq: Groq | null = null
function getGroq(): Groq | null {
  if (!process.env.GROQ_API_KEY) return null
  if (!_groq) _groq = new Groq({ apiKey: process.env.GROQ_API_KEY })
  return _groq
}

const DISCLAIMER = 'This is an educational analysis for informational purposes only and does not constitute financial advice. Past performance is not indicative of future results. Always consult a SEBI-registered financial advisor before investing.'

export async function generateAiRecommendation(
  symbol: string,
  name: string,
  fundamental: FundamentalData | null,
  technical: TechnicalData | null,
  currentPrice: number,
  avgBuyPrice: number
): Promise<Omit<AiRecommendation, 'id' | 'userId' | 'generatedAt' | 'expiresAt'>> {
  const fundamentalSummary = fundamental
    ? `P/E: ${fundamental.pe?.toFixed(1) ?? 'N/A'}, P/B: ${fundamental.pb?.toFixed(2) ?? 'N/A'}, ROE: ${fundamental.roe?.toFixed(1) ?? 'N/A'}%, Revenue Growth: ${fundamental.revenueGrowth?.toFixed(1) ?? 'N/A'}%, Profit Growth: ${fundamental.profitGrowth?.toFixed(1) ?? 'N/A'}%, D/E: ${fundamental.debtToEquity?.toFixed(2) ?? 'N/A'}, Valuation: ${fundamental.valuationStatus ?? 'N/A'}, Intrinsic Value: ${fundamental.intrinsicValue?.toFixed(2) ?? 'N/A'}`
    : 'Fundamental data unavailable'

  const technicalSummary = technical
    ? `RSI: ${technical.rsi?.toFixed(1) ?? 'N/A'}, MACD: ${technical.macd?.toFixed(2) ?? 'N/A'}, Trend: ${technical.trend ?? 'N/A'}, Sentiment: ${technical.sentiment ?? 'N/A'}, SMA20: ${technical.sma20?.toFixed(2) ?? 'N/A'}, SMA50: ${technical.sma50?.toFixed(2) ?? 'N/A'}, Breakout: ${technical.breakout ? 'Yes' : 'No'}`
    : 'Technical data unavailable'

  const pnlPercent = avgBuyPrice > 0 ? ((currentPrice - avgBuyPrice) / avgBuyPrice * 100).toFixed(1) : '0'

  const prompt = `You are an expert equity research analyst. Analyze the following Indian stock/fund and provide a structured investment analysis.

Stock: ${name} (${symbol})
Current Price: ₹${currentPrice.toFixed(2)}
User's Average Buy Price: ₹${avgBuyPrice.toFixed(2)} (P&L: ${pnlPercent}%)

FUNDAMENTAL ANALYSIS:
${fundamentalSummary}

TECHNICAL ANALYSIS:
${technicalSummary}

Provide a JSON response with this exact structure:
{
  "action": "HOLD" | "BUY" | "SELL" | "PARTIAL_PROFIT" | "HIGH_RISK",
  "summary": "2-3 sentence overall summary",
  "strengths": ["strength1", "strength2", "strength3"],
  "risks": ["risk1", "risk2", "risk3"],
  "technicalOutlook": "1-2 sentences on technical position",
  "fundamentalOutlook": "1-2 sentences on fundamental health",
  "shortTermOutlook": "1-2 sentences for 1-3 months",
  "longTermOutlook": "1-2 sentences for 1-3 years",
  "confidenceScore": 0.0 to 1.0
}

Rules:
- Suggest PARTIAL_PROFIT if P&L > 50% and RSI > 70
- Suggest HIGH_RISK if D/E > 3 or momentum very negative
- Be cautious and educational, never absolute
- Add disclaimer in summary`

  // Try Claude first, then Gemini (free), then rule-based fallback
  const anthropic = getAnthropic()
  if (anthropic) {
    try {
      const response = await anthropic.messages.create({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 1024,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.3,
      })
      const content = response.content[0]?.type === 'text' ? response.content[0].text : null
      if (content) {
        const jsonMatch = content.match(/\{[\s\S]*\}/)
        const parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : null
        if (parsed) {
          return {
            symbol, name,
            action: parsed.action as RecommendationAction,
            summary: parsed.summary + ' ' + DISCLAIMER,
            strengths: parsed.strengths || [],
            risks: parsed.risks || [],
            technicalOutlook: parsed.technicalOutlook || '',
            fundamentalOutlook: parsed.fundamentalOutlook || '',
            shortTermOutlook: parsed.shortTermOutlook || '',
            longTermOutlook: parsed.longTermOutlook || '',
            confidenceScore: Math.min(1, Math.max(0, parsed.confidenceScore || 0.5)),
          }
        }
      }
    } catch { /* fall through */ }
  }

  const gemini = getGemini()
  if (gemini) {
    try {
      const model = gemini.getGenerativeModel({ model: 'models/gemini-2.0-flash-lite' })
      const result = await model.generateContent(prompt)
      const content = result.response.text()
      if (content) {
        const jsonMatch = content.match(/\{[\s\S]*\}/)
        const parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : null
        if (parsed) {
          return {
            symbol, name,
            action: parsed.action as RecommendationAction,
            summary: parsed.summary + ' ' + DISCLAIMER,
            strengths: parsed.strengths || [],
            risks: parsed.risks || [],
            technicalOutlook: parsed.technicalOutlook || '',
            fundamentalOutlook: parsed.fundamentalOutlook || '',
            shortTermOutlook: parsed.shortTermOutlook || '',
            longTermOutlook: parsed.longTermOutlook || '',
            confidenceScore: Math.min(1, Math.max(0, parsed.confidenceScore || 0.5)),
          }
        }
      }
    } catch { /* fall through */ }
  }

  const groq = getGroq()
  if (groq) {
    try {
      const response = await groq.chat.completions.create({
        model: 'llama-3.3-70b-versatile',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.3,
        max_tokens: 1024,
        response_format: { type: 'json_object' },
      })
      const content = response.choices[0]?.message?.content
      if (content) {
        const parsed = JSON.parse(content)
        return {
          symbol, name,
          action: parsed.action as RecommendationAction,
          summary: parsed.summary + ' ' + DISCLAIMER,
          strengths: parsed.strengths || [],
          risks: parsed.risks || [],
          technicalOutlook: parsed.technicalOutlook || '',
          fundamentalOutlook: parsed.fundamentalOutlook || '',
          shortTermOutlook: parsed.shortTermOutlook || '',
          longTermOutlook: parsed.longTermOutlook || '',
          confidenceScore: Math.min(1, Math.max(0, parsed.confidenceScore || 0.5)),
        }
      }
    } catch { /* fall through */ }
  }

  return generateRuleBasedRecommendation(symbol, name, fundamental, technical, currentPrice, avgBuyPrice)
}

function generateRuleBasedRecommendation(
  symbol: string,
  name: string,
  fundamental: FundamentalData | null,
  technical: TechnicalData | null,
  currentPrice: number,
  avgBuyPrice: number
): Omit<AiRecommendation, 'id' | 'userId' | 'generatedAt' | 'expiresAt'> {
  const pnlPercent = avgBuyPrice > 0 ? (currentPrice - avgBuyPrice) / avgBuyPrice * 100 : 0
  const rsi = technical?.rsi
  const trend = technical?.trend
  const sentiment = technical?.sentiment
  const valuation = fundamental?.valuationStatus
  const debtToEquity = fundamental?.debtToEquity

  let action: RecommendationAction = 'HOLD'
  let confidence = 0.5

  // Risk check
  if (debtToEquity && debtToEquity > 3) {
    action = 'HIGH_RISK'
    confidence = 0.7
  } else if (pnlPercent > 50 && rsi && rsi > 70) {
    action = 'PARTIAL_PROFIT'
    confidence = 0.65
  } else if (valuation === 'UNDERVALUED' && (trend === 'UP' || trend === 'STRONG_UP') && sentiment === 'BULLISH') {
    action = 'BUY'
    confidence = 0.7
  } else if (valuation === 'OVERVALUED' && pnlPercent > 20 && sentiment === 'BEARISH') {
    action = 'SELL'
    confidence = 0.6
  } else if (sentiment === 'BEARISH' && trend === 'STRONG_DOWN') {
    action = 'SELL'
    confidence = 0.55
  }

  const strengths: string[] = []
  const risks: string[] = []

  if (fundamental?.roe && fundamental.roe > 15) strengths.push(`Strong ROE of ${fundamental.roe.toFixed(1)}%`)
  if (fundamental?.revenueGrowth && fundamental.revenueGrowth > 10) strengths.push(`Revenue growing at ${fundamental.revenueGrowth.toFixed(1)}%`)
  if (fundamental?.profitGrowth && fundamental.profitGrowth > 10) strengths.push(`Profit growing at ${fundamental.profitGrowth.toFixed(1)}%`)
  if (technical?.trend === 'STRONG_UP' || technical?.trend === 'UP') strengths.push('Positive price trend')
  if (fundamental?.valuationStatus === 'UNDERVALUED') strengths.push('Trading below intrinsic value')
  if (strengths.length === 0) strengths.push('Monitor for improvement in fundamentals')

  if (debtToEquity && debtToEquity > 1) risks.push(`Elevated debt-to-equity ratio of ${debtToEquity.toFixed(2)}`)
  if (rsi && rsi > 70) risks.push('RSI in overbought territory — momentum may fade')
  if (rsi && rsi < 30) risks.push('RSI in oversold territory — watch for further downside')
  if (fundamental?.valuationStatus === 'OVERVALUED') risks.push('Trading above estimated fair value')
  if (technical?.trend === 'DOWN' || technical?.trend === 'STRONG_DOWN') risks.push('Price trend is negative')
  if (risks.length === 0) risks.push('General market volatility risk')

  return {
    symbol,
    name,
    action,
    summary: `${name} shows ${sentiment?.toLowerCase() ?? 'neutral'} technicals with ${valuation?.replace('_', ' ').toLowerCase() ?? 'average'} fundamentals. Current price is ${pnlPercent >= 0 ? '+' : ''}${pnlPercent.toFixed(1)}% from your buy price. ${DISCLAIMER}`,
    strengths,
    risks,
    technicalOutlook: `Trend is ${trend?.replace('_', ' ').toLowerCase() ?? 'neutral'} with RSI at ${rsi?.toFixed(1) ?? 'N/A'}. ${technical?.breakout ? 'A potential breakout is detected.' : ''}`,
    fundamentalOutlook: `Valuation appears ${valuation?.replace('_', ' ').toLowerCase() ?? 'average'}. ROE: ${fundamental?.roe?.toFixed(1) ?? 'N/A'}%, Revenue Growth: ${fundamental?.revenueGrowth?.toFixed(1) ?? 'N/A'}%.`,
    shortTermOutlook: `Short-term outlook is ${sentiment === 'BULLISH' ? 'cautiously positive' : sentiment === 'BEARISH' ? 'cautious' : 'neutral'}. Watch key support at ₹${technical?.support?.toFixed(2) ?? 'N/A'}.`,
    longTermOutlook: `Long-term thesis depends on ${fundamental?.revenueGrowth && fundamental.revenueGrowth > 0 ? 'sustained earnings growth' : 'recovery in business metrics'}. Maintain position sizing based on risk tolerance.`,
    confidenceScore: confidence,
  }
}

export function calcPortfolioHealthScore(holdings: { pnlPercent: number; assetType: string; sector?: string }[]): number {
  if (!holdings.length) return 0
  let score = 60
  // Diversification
  const sectors = new Set(holdings.map((h) => h.sector).filter(Boolean))
  if (sectors.size >= 5) score += 15
  else if (sectors.size >= 3) score += 8
  // Asset types
  const types = new Set(holdings.map((h) => h.assetType))
  if (types.size >= 3) score += 10
  else if (types.size >= 2) score += 5
  // Concentration risk — top holding weight
  // Avg P&L
  const avgPnl = holdings.reduce((s, h) => s + h.pnlPercent, 0) / holdings.length
  if (avgPnl > 20) score += 10
  else if (avgPnl < -20) score -= 15
  return Math.max(0, Math.min(100, score))
}

'use client'

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { listSchedules, pauseSchedule, resumeSchedule, triggerScheduleNow, getScheduleLogs, cronToHuman, type Schedule, type ExecutionLog } from '@/lib/scheduler'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import { HiOutlineSparkles, HiOutlineChartBar, HiOutlineChatBubbleLeftRight, HiOutlineRocketLaunch, HiOutlineBell, HiOutlineDocumentText, HiOutlineClock, HiOutlineCheck, HiOutlineXMark, HiOutlineArrowPath, HiOutlineChevronDown, HiOutlineChevronUp, HiOutlineMagnifyingGlass, HiOutlineGlobeAlt, HiOutlineEnvelope, HiOutlineCursorArrowRays, HiOutlineBanknotes, HiOutlineAdjustmentsHorizontal, HiOutlinePlayCircle, HiOutlineExclamationTriangle, HiOutlineArrowTrendingUp, HiOutlineShieldCheck, HiOutlinePaperAirplane, HiOutlineCalendarDays, HiOutlineCommandLine } from 'react-icons/hi2'
import { FiTarget, FiActivity, FiLayers, FiDownload, FiRefreshCw } from 'react-icons/fi'
import { RiRobot2Line } from 'react-icons/ri'

// ============================================================================
// AGENT IDS
// ============================================================================
const STUDIO_COORDINATOR_ID = "6999a5c28063d822f6fa9a1e"
const CHANNEL_COORDINATOR_ID = "6999a5c388f9f4bb6b8e223e"
const CHANGE_EXECUTION_ID = "6999a5e888f9f4bb6b8e225d"
const PREDICTIVE_FORECASTING_ID = "6999a5e888f9f4bb6b8e225f"
const REPORTING_ID = "6999a5e97516db2737c61fa8"

const SCHEDULE_CHANNEL_OPT = "6999a5f6399dfadeac37ed34"
const SCHEDULE_FORECASTING = "6999a5f7399dfadeac37ed35"
const SCHEDULE_REPORTING = "6999a5f7399dfadeac37ed36"

const ALL_AGENTS = [
  { id: STUDIO_COORDINATOR_ID, name: "Studio Insights Coordinator", type: "manager" },
  { id: "6999a53f3932d6fc00e7da78", name: "Market Intelligence", type: "sub-agent" },
  { id: "6999a5687516db2737c61f41", name: "CRM & Data Warehouse", type: "sub-agent" },
  { id: "6999a5688063d822f6fa9a00", name: "Performance Analytics", type: "sub-agent" },
  { id: "6999a5687516db2737c61f43", name: "Sentiment Analysis", type: "sub-agent" },
  { id: CHANNEL_COORDINATOR_ID, name: "Channel Optimization Coordinator", type: "manager" },
  { id: "6999a59f2654671e44099521", name: "Google Ads Optimizer", type: "sub-agent" },
  { id: "6999a59f011352491edebab1", name: "SEO & Content", type: "sub-agent" },
  { id: "6999a5a088f9f4bb6b8e2225", name: "Social Media", type: "sub-agent" },
  { id: "6999a5a05cfd67e7e7f804de", name: "Email Campaign", type: "sub-agent" },
  { id: "6999a5a088f9f4bb6b8e2227", name: "CRO & Landing Page", type: "sub-agent" },
  { id: "6999a5a0e13e4eb29dbddb90", name: "Budget Allocation", type: "sub-agent" },
  { id: CHANGE_EXECUTION_ID, name: "Change Execution", type: "independent" },
  { id: PREDICTIVE_FORECASTING_ID, name: "Predictive Forecasting", type: "independent" },
  { id: REPORTING_ID, name: "Reporting", type: "independent" },
]

// ============================================================================
// TYPES
// ============================================================================
interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
  data?: Record<string, any>
  timestamp: string
}

interface ApprovalItem {
  id: string
  channel: string
  title: string
  summary: string
  impact: string
  risk: string
  status: 'pending' | 'approved' | 'rejected'
}

// ============================================================================
// SAMPLE DATA
// ============================================================================
const SAMPLE_STUDIO_RESPONSE = {
  executive_summary: "**Overall Performance: Strong** - Marketing operations are performing above benchmark across most channels. Key highlights include a 23% increase in organic traffic, 15% improvement in email open rates, and a 12% reduction in CAC over the past 30 days.\n\n**Revenue Attribution:** Digital channels contributed $2.4M in pipeline value this quarter.",
  key_findings: "- **Organic search traffic** grew 23% MoM, driven by new blog content targeting long-tail keywords\n- **Google Ads ROAS** improved to 4.2x (up from 3.7x) after bid optimization\n- **Email campaign** click-through rates increased 15% with personalized subject lines\n- **Social media engagement** is down 8% on LinkedIn but up 19% on Twitter\n- **Landing page conversion** rates improved from 3.2% to 4.1% after A/B testing",
  data_highlights: "- Total website sessions: 847,000 (+18% MoM)\n- Marketing Qualified Leads: 2,340 (+12% MoM)\n- Customer Acquisition Cost: $142 (-12% MoM)\n- Average Deal Size: $18,500 (+5% MoM)\n- Pipeline Value: $8.2M (87% of quarterly target)",
  strategic_implications: "The positive trends in organic search and paid media suggest our content-led growth strategy is gaining traction. However, the decline in LinkedIn engagement warrants investigation -- this channel historically drives 35% of B2B leads. The improving CAC trend should be sustained by reallocating budget from underperforming social campaigns to high-performing search terms.",
  recommended_actions: "1. **Increase SEO content budget** by 20% to capitalize on organic growth momentum\n2. **Investigate LinkedIn engagement drop** -- review content format, posting schedule, and audience targeting\n3. **Scale Google Ads** -- increase budget for campaigns with ROAS > 5x\n4. **Expand email personalization** -- extend subject line testing to body content\n5. **Run additional CRO tests** on top 5 landing pages to push conversion above 5%",
  data_sources_used: "Google Analytics 4, Google Ads, Google Search Console, Salesforce CRM, Snowflake Data Warehouse, Social Media APIs",
  confidence_level: "High (85%) -- Based on 30-day data window with consistent data quality across all sources",
}

const SAMPLE_CHANNEL_RESPONSE = {
  optimization_cycle: "Cycle #847 - 2026-02-21T12:00:00Z",
  total_recommendations: "18",
  high_priority_count: "5",
  recommendations_by_channel: "Google Ads: 4, SEO: 3, Social: 3, Email: 3, CRO: 3, Budget: 2",
  priority_queue: "1. [HIGH] Google Ads: Increase bids on branded keywords by 15% -- projected +$45K pipeline\n2. [HIGH] SEO: Publish 5 comparison pages for competitor keywords -- projected +2,400 sessions\n3. [HIGH] Email: A/B test new subject line framework -- projected +3% open rate\n4. [HIGH] CRO: Redesign pricing page CTA -- projected +0.8% conversion\n5. [HIGH] Budget: Shift $5K from LinkedIn to Google Ads -- projected +$22K pipeline\n6. [MEDIUM] Social: Increase posting frequency on Twitter to 3x/day\n7. [MEDIUM] SEO: Fix 12 broken internal links\n8. [MEDIUM] Google Ads: Pause 3 low-ROAS ad groups",
  cross_channel_conflicts: "Budget reallocation from LinkedIn conflicts with social media engagement goals. Recommend phased approach: reduce LinkedIn spend by 30% (not 100%) and monitor impact over 2 weeks.",
  overall_health_score: "78/100 -- Good. Primary areas for improvement: Social Media engagement and Landing Page conversion rates.",
}

const SAMPLE_FORECAST_RESPONSE = {
  forecast_date: "2026-02-21",
  trend_forecasts: "**7-Day Forecast:**\n- Website traffic: 198K-205K sessions (stable)\n- Lead volume: 580-620 MQLs (slight increase)\n- Pipeline additions: $1.8M-$2.1M\n\n**30-Day Forecast:**\n- Organic traffic: +15-20% growth trajectory\n- Paid media ROAS: Expected to reach 4.5x\n- Email engagement: Stable with seasonal uptick expected\n\n**90-Day Forecast:**\n- Revenue target: $6.2M achievable at current trajectory\n- CAC: Expected to stabilize at $135-140\n- Market share: Potential to gain 2-3% in target segment",
  churn_predictions: "- **High Risk (Score > 80):** 12 enterprise accounts showing disengagement patterns\n- **Medium Risk (Score 50-80):** 34 mid-market accounts with declining usage\n- **Key Indicators:** Reduced login frequency, support ticket increase, feature adoption stall\n- **Estimated revenue at risk:** $840K ARR",
  market_alerts: "- **[CRITICAL] Competitor X launched new pricing** -- 20% undercut on mid-tier plan, may impact 15% of prospects\n- **[WARNING] Google algorithm update detected** -- monitoring for ranking impact, no changes yet\n- **[INFO] Industry report** predicts 12% growth in target market for Q2",
  growth_opportunities: "1. **Score: 92/100** -- Expand into vertical content strategy for healthcare segment ($2.1M TAM)\n2. **Score: 87/100** -- Launch webinar series leveraging high-performing blog topics\n3. **Score: 81/100** -- Partner integration marketplace to reduce churn in mid-market\n4. **Score: 76/100** -- International expansion into UK/EU markets",
  anomalies_detected: "- Sudden 40% spike in direct traffic on Feb 19 -- correlates with PR mention in TechCrunch\n- Email bounce rate increased 2.3% -- possible list hygiene issue\n- Google Ads CPC dropped 18% on brand terms -- competitor may have paused bidding",
  recommended_actions: "1. **Immediately:** Prepare competitive response to Competitor X pricing change\n2. **This week:** Run email list cleanup to address bounce rate spike\n3. **This month:** Launch healthcare vertical content calendar\n4. **Strategic:** Begin UK market entry research and localization planning",
  confidence_level: "Moderate-High (78%) -- Based on 90-day historical patterns with seasonal adjustments",
}

const SAMPLE_REPORT_RESPONSE = {
  report_title: "GrowthOS Weekly Strategic Report",
  report_period: "February 14-21, 2026",
  executive_summary: "This week saw continued positive momentum across digital channels. Total pipeline grew 8% to $8.2M, with organic search and paid media driving the majority of new MQLs. Key wins include a 23% increase in organic traffic and improved Google Ads ROAS. Areas requiring attention include declining LinkedIn engagement and an email bounce rate spike.",
  channel_performance: "**Google Ads:** ROAS 4.2x (up 13%), 847 conversions, $94K spend\n**SEO:** 245K organic sessions (up 23%), 42 keywords in top 3, 12 new ranking pages\n**Social Media:** 34K engagements (mixed), LinkedIn down 8%, Twitter up 19%\n**Email:** 28% open rate (up 3%), 4.2% CTR (up 1.1%), 145K sends\n**CRO:** 4.1% landing page conversion (up 0.9%), 3 A/B tests completed",
  competitive_analysis: "Competitor X launched aggressive pricing strategy targeting mid-market. Competitor Y increased content output by 40%. Our share of voice remains stable at 22% but requires proactive content investment to maintain position.",
  budget_efficiency: "Total marketing spend: $248K\nCost per MQL: $106 (down 8%)\nCost per SQL: $412 (down 5%)\nROI by channel: Google Ads 4.2x, SEO 6.8x, Email 8.1x, Social 2.3x",
  recommendations: "1. Increase SEO content budget by 20% to capitalize on organic momentum\n2. Address LinkedIn engagement decline with new content format testing\n3. Scale high-performing Google Ads campaigns\n4. Prepare competitive pricing response strategy\n5. Run email list hygiene campaign",
  data_freshness: "Last updated: 2026-02-21T14:30:00Z -- All data sources current within 4 hours",
}

// ============================================================================
// CHANNEL CONFIG
// ============================================================================
const CHANNEL_CONFIG = [
  { key: 'google_ads', name: 'Google Ads', icon: HiOutlineCursorArrowRays, color: 'text-blue-400' },
  { key: 'seo', name: 'SEO & Content', icon: HiOutlineMagnifyingGlass, color: 'text-emerald-400' },
  { key: 'social', name: 'Social Media', icon: HiOutlineGlobeAlt, color: 'text-purple-400' },
  { key: 'email', name: 'Email Campaigns', icon: HiOutlineEnvelope, color: 'text-amber-400' },
  { key: 'cro', name: 'CRO & Landing Pages', icon: FiTarget, color: 'text-rose-400' },
  { key: 'budget', name: 'Budget Allocation', icon: HiOutlineBanknotes, color: 'text-cyan-400' },
]

// ============================================================================
// HELPERS
// ============================================================================
function formatInline(text: string): React.ReactNode {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <strong key={i} className="font-semibold text-foreground">{part}</strong>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  )
}

function renderMarkdown(text: string): React.ReactNode {
  if (!text) return null
  return (
    <div className="space-y-1.5">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-semibold text-sm mt-3 mb-1 text-foreground">{line.slice(4)}</h4>
        if (line.startsWith('## '))
          return <h3 key={i} className="font-semibold text-base mt-3 mb-1 text-foreground">{line.slice(3)}</h3>
        if (line.startsWith('# '))
          return <h2 key={i} className="font-bold text-lg mt-4 mb-2 text-foreground">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm text-muted-foreground">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm text-muted-foreground">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm text-muted-foreground leading-relaxed">{formatInline(line)}</p>
      })}
    </div>
  )
}

function LoadingSpinner({ className }: { className?: string }) {
  return (
    <svg className={cn("animate-spin h-5 w-5", className)} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
    </svg>
  )
}

function PulseDot({ color }: { color: 'green' | 'yellow' | 'red' | 'blue' }) {
  const colors: Record<string, string> = {
    green: 'bg-emerald-500',
    yellow: 'bg-yellow-500',
    red: 'bg-red-500',
    blue: 'bg-blue-500',
  }
  return (
    <span className="relative flex h-2.5 w-2.5">
      <span className={cn("animate-ping absolute inline-flex h-full w-full rounded-full opacity-75", colors[color])} />
      <span className={cn("relative inline-flex rounded-full h-2.5 w-2.5", colors[color])} />
    </span>
  )
}

function parsePriorityQueue(text: string): ApprovalItem[] {
  if (!text) return []
  const lines = text.split('\n').filter(l => l.trim())
  return lines.map((line, idx) => {
    const priorityMatch = line.match(/\[(HIGH|MEDIUM|LOW)\]/i)
    const channelMatch = line.match(/\]\s*(\w[\w\s&]*?):/i)
    const contentParts = line.match(/:\s*(.+?)(?:\s*--\s*(.+))?$/)
    return {
      id: `rec-${idx}`,
      channel: channelMatch?.[1]?.trim() ?? 'General',
      title: contentParts?.[1]?.trim() ?? line.replace(/^\d+\.\s*/, '').trim(),
      summary: contentParts?.[2]?.trim() ?? '',
      impact: priorityMatch?.[1] ?? 'Medium',
      risk: priorityMatch?.[1] === 'HIGH' ? 'Low' : 'Medium',
      status: 'pending' as const,
    }
  })
}

// ============================================================================
// ERROR BOUNDARY
// ============================================================================
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ============================================================================
// STUDIO RESPONSE CARD
// ============================================================================
function StudioResponseCard({ data, fallbackText }: { data: Record<string, any>; fallbackText: string }) {
  const hasData = data && Object.keys(data).length > 0

  if (!hasData && fallbackText) {
    return (
      <Card className="bg-card border-border">
        <CardContent className="py-4">{renderMarkdown(fallbackText)}</CardContent>
      </Card>
    )
  }

  const sections = [
    { key: 'executive_summary', title: 'Executive Summary', icon: HiOutlineChartBar },
    { key: 'key_findings', title: 'Key Findings', icon: FiTarget },
    { key: 'data_highlights', title: 'Data Highlights', icon: FiActivity },
    { key: 'strategic_implications', title: 'Strategic Implications', icon: HiOutlineArrowTrendingUp },
    { key: 'recommended_actions', title: 'Recommended Actions', icon: HiOutlineRocketLaunch },
  ]

  return (
    <div className="space-y-3">
      {sections.map(s => {
        const val = data?.[s.key]
        if (!val) return null
        return (
          <Card key={s.key} className="bg-card border-border">
            <CardHeader className="pb-2 pt-4 px-4">
              <div className="flex items-center gap-2">
                <s.icon className="h-4 w-4" style={{ color: 'hsl(160, 70%, 40%)' }} />
                <CardTitle className="text-sm font-semibold text-foreground">{s.title}</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="px-4 pb-4">{renderMarkdown(String(val))}</CardContent>
          </Card>
        )
      })}
      <div className="flex flex-wrap gap-3">
        {data?.data_sources_used && (
          <Card className="bg-card border-border flex-1 min-w-[200px]">
            <CardContent className="py-3 px-4">
              <p className="text-xs font-medium text-muted-foreground mb-1">Data Sources</p>
              <p className="text-xs text-foreground">{String(data.data_sources_used)}</p>
            </CardContent>
          </Card>
        )}
        {data?.confidence_level && (
          <Card className="bg-card border-border min-w-[180px]">
            <CardContent className="py-3 px-4">
              <p className="text-xs font-medium text-muted-foreground mb-1">Confidence</p>
              <div className="flex items-center gap-2">
                <HiOutlineShieldCheck className="h-4 w-4 shrink-0" style={{ color: 'hsl(160, 70%, 40%)' }} />
                <p className="text-xs text-foreground">{String(data.confidence_level)}</p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}

// ============================================================================
// STUDIO INTERFACE
// ============================================================================
function StudioInterface({
  activeAgentId,
  setActiveAgentId,
  showSample,
}: {
  activeAgentId: string | null
  setActiveAgentId: (id: string | null) => void
  showSample: boolean
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const didInitSample = useRef(false)

  const suggestedQueries = [
    "How are we positioned vs competitors?",
    "What's our CAC trend over the last 90 days?",
    "Show me keyword gaps and SEO opportunities",
    "Brand sentiment analysis across channels",
    "Channel performance overview with ROAS",
    "What's the pipeline forecast for Q1?",
  ]

  useEffect(() => {
    if (showSample && !didInitSample.current) {
      didInitSample.current = true
      setMessages([
        { role: 'user', content: 'Give me a comprehensive marketing performance overview', timestamp: new Date().toISOString() },
        { role: 'assistant', content: '', data: SAMPLE_STUDIO_RESPONSE, timestamp: new Date().toISOString() },
      ])
    }
    if (!showSample && didInitSample.current) {
      didInitSample.current = false
      setMessages([])
    }
  }, [showSample])

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages])

  const handleSend = useCallback(
    async (messageText?: string) => {
      const msg = messageText ?? input.trim()
      if (!msg || loading) return
      setInput('')
      const userMsg: ChatMessage = { role: 'user', content: msg, timestamp: new Date().toISOString() }
      setMessages(prev => [...prev, userMsg])
      setLoading(true)
      setActiveAgentId(STUDIO_COORDINATOR_ID)

      try {
        const result = await callAIAgent(msg, STUDIO_COORDINATOR_ID)
        const assistantMsg: ChatMessage = {
          role: 'assistant',
          content: result?.response?.message ?? '',
          data: result?.response?.result ?? {},
          timestamp: new Date().toISOString(),
        }
        setMessages(prev => [...prev, assistantMsg])
      } catch {
        setMessages(prev => [
          ...prev,
          { role: 'assistant', content: 'An error occurred while processing your request. Please try again.', timestamp: new Date().toISOString() },
        ])
      }
      setLoading(false)
      setActiveAgentId(null)
    },
    [input, loading, setActiveAgentId]
  )

  return (
    <div className="flex flex-col h-full">
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {messages.length === 0 && !loading && (
          <div className="flex flex-col items-center justify-center h-full space-y-6 py-12">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-xl bg-secondary" style={{ boxShadow: '0 0 24px hsla(160, 70%, 40%, 0.15)' }}>
                <HiOutlineSparkles className="h-8 w-8" style={{ color: 'hsl(160, 70%, 40%)' }} />
              </div>
              <div>
                <h2 className="text-xl font-semibold tracking-tight text-foreground">GrowthOS Studio</h2>
                <p className="text-sm text-muted-foreground">Ask anything about your marketing performance</p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-w-2xl w-full">
              {suggestedQueries.map((q, i) => (
                <button
                  key={i}
                  onClick={() => handleSend(q)}
                  className="text-left text-sm px-4 py-3 rounded-xl bg-secondary hover:bg-muted border border-border transition-all duration-200 text-muted-foreground hover:text-foreground"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, idx) => (
          <div key={idx} className={cn("flex", msg.role === 'user' ? 'justify-end' : 'justify-start')}>
            {msg.role === 'user' ? (
              <div
                className="max-w-[75%] px-4 py-3 rounded-2xl rounded-br-md text-sm font-medium"
                style={{ background: 'hsl(160, 70%, 40%)', color: 'hsl(160, 20%, 4%)' }}
              >
                {msg.content}
              </div>
            ) : (
              <div className="max-w-[90%] w-full space-y-3">
                <StudioResponseCard data={msg.data ?? {}} fallbackText={msg.content} />
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <Card className="bg-card border-border">
              <CardContent className="py-4 flex items-center gap-3">
                <LoadingSpinner className="text-emerald-400" />
                <span className="text-sm text-muted-foreground">Analyzing across data sources...</span>
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      <div className="border-t border-border p-4 bg-card/50">
        <div className="flex gap-2 max-w-4xl mx-auto">
          <Input
            placeholder="Ask about marketing performance, competitive landscape, trends..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                handleSend()
              }
            }}
            disabled={loading}
            className="flex-1 bg-secondary border-border text-foreground placeholder:text-muted-foreground"
          />
          <Button
            onClick={() => handleSend()}
            disabled={loading || !input.trim()}
            className="px-4"
            style={{ background: 'hsl(160, 70%, 40%)', color: 'hsl(160, 20%, 4%)' }}
          >
            <HiOutlinePaperAirplane className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// GROWTH ENGINE INTERFACE
// ============================================================================
function GrowthEngineInterface({
  activeAgentId,
  setActiveAgentId,
  showSample,
}: {
  activeAgentId: string | null
  setActiveAgentId: (id: string | null) => void
  showSample: boolean
}) {
  const [engineTab, setEngineTab] = useState('overview')
  const [channelOptResult, setChannelOptResult] = useState<Record<string, any> | null>(null)
  const [approvalItems, setApprovalItems] = useState<ApprovalItem[]>([])
  const [optimizeLoading, setOptimizeLoading] = useState(false)
  const [executionResult, setExecutionResult] = useState<Record<string, any> | null>(null)
  const [executeLoading, setExecuteLoading] = useState(false)
  const [statusMsg, setStatusMsg] = useState('')
  const didInitSample = useRef(false)

  useEffect(() => {
    if (showSample && !didInitSample.current) {
      didInitSample.current = true
      setChannelOptResult(SAMPLE_CHANNEL_RESPONSE)
      setApprovalItems(parsePriorityQueue(SAMPLE_CHANNEL_RESPONSE.priority_queue))
    }
    if (!showSample && didInitSample.current) {
      didInitSample.current = false
      setChannelOptResult(null)
      setApprovalItems([])
      setExecutionResult(null)
    }
  }, [showSample])

  const runOptimization = async () => {
    setOptimizeLoading(true)
    setStatusMsg('')
    setActiveAgentId(CHANNEL_COORDINATOR_ID)
    try {
      const result = await callAIAgent(
        "Run a full optimization cycle across all marketing channels. Analyze Google Ads, SEO, Social Media, Email, CRO, and Budget allocation. Return prioritized recommendations with impact scores and risk assessments.",
        CHANNEL_COORDINATOR_ID
      )
      if (result?.success) {
        const data = result?.response?.result ?? {}
        setChannelOptResult(data)
        const items = parsePriorityQueue(String(data?.priority_queue ?? ''))
        setApprovalItems(items)
        setEngineTab('queue')
        setStatusMsg(`Found ${items.length} recommendations`)
      } else {
        setStatusMsg(result?.response?.message ?? 'Optimization cycle failed')
      }
    } catch {
      setStatusMsg('Error running optimization cycle')
    }
    setOptimizeLoading(false)
    setActiveAgentId(null)
  }

  const handleApproval = (id: string, status: 'approved' | 'rejected') => {
    setApprovalItems(prev => prev.map(item => (item.id === id ? { ...item, status } : item)))
  }

  const executeApproved = async () => {
    const approved = approvalItems.filter(i => i.status === 'approved')
    if (approved.length === 0) {
      setStatusMsg('No approved items to execute')
      return
    }
    setExecuteLoading(true)
    setActiveAgentId(CHANGE_EXECUTION_ID)
    try {
      const msg = `Execute the following approved optimization changes:\n${approved.map(a => `- [${a.channel}] ${a.title}${a.summary ? ': ' + a.summary : ''}`).join('\n')}`
      const result = await callAIAgent(msg, CHANGE_EXECUTION_ID)
      if (result?.success) {
        setExecutionResult(result?.response?.result ?? {})
        setStatusMsg('Changes executed successfully')
      } else {
        setStatusMsg(result?.response?.message ?? 'Execution failed')
      }
    } catch {
      setStatusMsg('Error executing changes')
    }
    setExecuteLoading(false)
    setActiveAgentId(null)
  }

  const approvedCount = approvalItems.filter(i => i.status === 'approved').length
  const rejectedCount = approvalItems.filter(i => i.status === 'rejected').length
  const pendingCount = approvalItems.filter(i => i.status === 'pending').length

  return (
    <div className="flex flex-col h-full">
      <Tabs value={engineTab} onValueChange={setEngineTab} className="flex flex-col h-full">
        <div className="px-4 pt-3 border-b border-border">
          <TabsList className="bg-secondary">
            <TabsTrigger value="overview" className="data-[state=active]:bg-muted text-sm">
              Channel Overview
            </TabsTrigger>
            <TabsTrigger value="queue" className="data-[state=active]:bg-muted text-sm relative">
              Approval Queue
              {approvalItems.length > 0 && (
                <span
                  className="ml-2 inline-flex items-center justify-center h-5 min-w-[20px] px-1.5 rounded-full text-xs font-medium"
                  style={{ background: 'hsl(160, 70%, 40%)', color: 'hsl(160, 20%, 4%)' }}
                >
                  {approvalItems.length}
                </span>
              )}
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="overview" className="flex-1 overflow-y-auto p-4 mt-0">
          <div className="space-y-4">
            {channelOptResult?.overall_health_score && (
              <Card className="bg-card border-border">
                <CardContent className="py-4 flex items-center justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wider">Overall Health Score</p>
                    <p className="text-2xl font-bold text-foreground mt-1">{String(channelOptResult.overall_health_score)}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-secondary">
                    <FiActivity className="h-7 w-7" style={{ color: 'hsl(160, 70%, 40%)' }} />
                  </div>
                </CardContent>
              </Card>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {CHANNEL_CONFIG.map(ch => (
                <Card key={ch.key} className="bg-card border-border hover:border-muted transition-all duration-200">
                  <CardContent className="py-4 px-4">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2.5">
                        <div className="p-2 rounded-lg bg-secondary">
                          <ch.icon className={cn("h-5 w-5", ch.color)} />
                        </div>
                        <span className="text-sm font-medium text-foreground">{ch.name}</span>
                      </div>
                      <PulseDot color="green" />
                    </div>
                    <p className="text-xs text-muted-foreground">Monitoring active</p>
                  </CardContent>
                </Card>
              ))}
            </div>

            <Card className="bg-card border-border" style={{ boxShadow: '0 0 30px hsla(160, 70%, 40%, 0.06)' }}>
              <CardContent className="py-6 flex flex-col items-center gap-4">
                <div className="text-center">
                  <h3 className="text-lg font-semibold text-foreground mb-1">Run Optimization Cycle</h3>
                  <p className="text-sm text-muted-foreground">Analyze all channels and generate prioritized recommendations</p>
                </div>
                <Button
                  onClick={runOptimization}
                  disabled={optimizeLoading}
                  className="px-8 py-5 text-sm font-medium"
                  style={{ background: 'hsl(160, 70%, 40%)', color: 'hsl(160, 20%, 4%)' }}
                >
                  {optimizeLoading ? (
                    <>
                      <LoadingSpinner className="h-4 w-4 mr-2" /> Analyzing all channels...
                    </>
                  ) : (
                    <>
                      <HiOutlineArrowPath className="h-4 w-4 mr-2" /> Run Full Cycle
                    </>
                  )}
                </Button>
                {statusMsg && <p className="text-xs text-muted-foreground">{statusMsg}</p>}
              </CardContent>
            </Card>

            {channelOptResult && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <Card className="bg-card border-border">
                    <CardContent className="py-3 px-4">
                      <p className="text-xs text-muted-foreground">Total Recommendations</p>
                      <p className="text-xl font-bold text-foreground">{String(channelOptResult?.total_recommendations ?? '0')}</p>
                    </CardContent>
                  </Card>
                  <Card className="bg-card border-border">
                    <CardContent className="py-3 px-4">
                      <p className="text-xs text-muted-foreground">High Priority</p>
                      <p className="text-xl font-bold text-red-400">{String(channelOptResult?.high_priority_count ?? '0')}</p>
                    </CardContent>
                  </Card>
                  <Card className="bg-card border-border">
                    <CardContent className="py-3 px-4">
                      <p className="text-xs text-muted-foreground">By Channel</p>
                      <p className="text-xs text-foreground mt-1">{String(channelOptResult?.recommendations_by_channel ?? '--')}</p>
                    </CardContent>
                  </Card>
                </div>

                {channelOptResult?.cross_channel_conflicts && (
                  <Card className="bg-card border-yellow-900/30">
                    <CardHeader className="pb-2 pt-3 px-4">
                      <div className="flex items-center gap-2">
                        <HiOutlineExclamationTriangle className="h-4 w-4 text-yellow-500" />
                        <CardTitle className="text-sm font-semibold text-yellow-400">Cross-Channel Conflicts</CardTitle>
                      </div>
                    </CardHeader>
                    <CardContent className="px-4 pb-3">{renderMarkdown(String(channelOptResult.cross_channel_conflicts))}</CardContent>
                  </Card>
                )}

                {channelOptResult?.optimization_cycle && (
                  <p className="text-xs text-muted-foreground text-center">{String(channelOptResult.optimization_cycle)}</p>
                )}
              </>
            )}
          </div>
        </TabsContent>

        <TabsContent value="queue" className="flex-1 overflow-y-auto p-4 mt-0">
          <div className="space-y-4">
            <div className="flex items-center gap-3 flex-wrap">
              <Badge variant="outline" className="border-border text-muted-foreground">{pendingCount} Pending</Badge>
              <Badge className="bg-emerald-900/50 text-emerald-400 border-emerald-800">{approvedCount} Approved</Badge>
              <Badge className="bg-red-900/50 text-red-400 border-red-800">{rejectedCount} Rejected</Badge>
            </div>

            {approvalItems.length === 0 && (
              <Card className="bg-card border-border">
                <CardContent className="py-10 text-center">
                  <HiOutlineAdjustmentsHorizontal className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground mb-1">No recommendations yet</p>
                  <p className="text-xs text-muted-foreground">Run an optimization cycle from the Channel Overview tab</p>
                </CardContent>
              </Card>
            )}

            {approvalItems.map(item => (
              <Card
                key={item.id}
                className={cn(
                  "bg-card border-border transition-all duration-200",
                  item.status === 'approved' && "border-emerald-900/50",
                  item.status === 'rejected' && "border-red-900/50 opacity-60"
                )}
              >
                <CardContent className="py-4 px-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 space-y-2 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge variant="outline" className="text-xs border-border text-muted-foreground">{item.channel}</Badge>
                        <Badge
                          className={cn(
                            "text-xs",
                            item.impact === 'HIGH'
                              ? 'bg-red-900/40 text-red-400 border-red-800'
                              : item.impact === 'MEDIUM'
                                ? 'bg-yellow-900/40 text-yellow-400 border-yellow-800'
                                : 'bg-blue-900/40 text-blue-400 border-blue-800'
                          )}
                        >
                          {item.impact} Impact
                        </Badge>
                        {item.status !== 'pending' && (
                          <Badge className={cn("text-xs", item.status === 'approved' ? 'bg-emerald-900/40 text-emerald-400' : 'bg-red-900/40 text-red-400')}>
                            {item.status === 'approved' ? 'Approved' : 'Rejected'}
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm font-medium text-foreground">{item.title}</p>
                      {item.summary && <p className="text-xs text-muted-foreground">{item.summary}</p>}
                    </div>
                    {item.status === 'pending' && (
                      <div className="flex gap-1.5 shrink-0">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleApproval(item.id, 'approved')}
                          className="h-8 px-3 border-emerald-800 text-emerald-400 hover:bg-emerald-900/30"
                        >
                          <HiOutlineCheck className="h-3.5 w-3.5 mr-1" /> Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleApproval(item.id, 'rejected')}
                          className="h-8 px-3 border-red-800 text-red-400 hover:bg-red-900/30"
                        >
                          <HiOutlineXMark className="h-3.5 w-3.5 mr-1" /> Reject
                        </Button>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}

            {approvedCount > 0 && (
              <Card className="bg-card border-border" style={{ boxShadow: '0 0 20px hsla(160, 70%, 40%, 0.08)' }}>
                <CardContent className="py-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      {approvedCount} change{approvedCount > 1 ? 's' : ''} ready to execute
                    </p>
                    <p className="text-xs text-muted-foreground">Changes will be applied to live channels</p>
                  </div>
                  <Button
                    onClick={executeApproved}
                    disabled={executeLoading}
                    style={{ background: 'hsl(160, 70%, 40%)', color: 'hsl(160, 20%, 4%)' }}
                  >
                    {executeLoading ? (
                      <>
                        <LoadingSpinner className="h-4 w-4 mr-2" /> Executing...
                      </>
                    ) : (
                      <>
                        <HiOutlineRocketLaunch className="h-4 w-4 mr-2" /> Apply Changes
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>
            )}

            {executionResult && (
              <Card className="bg-card border-emerald-900/40">
                <CardHeader className="pb-2 pt-3 px-4">
                  <div className="flex items-center gap-2">
                    <HiOutlineCommandLine className="h-4 w-4" style={{ color: 'hsl(160, 70%, 40%)' }} />
                    <CardTitle className="text-sm font-semibold text-foreground">Execution Results</CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="px-4 pb-4 space-y-3">
                  {executionResult?.execution_batch_id && (
                    <p className="text-xs text-muted-foreground font-mono">Batch: {String(executionResult.execution_batch_id)}</p>
                  )}
                  <div className="grid grid-cols-3 gap-2">
                    <div className="text-center p-2.5 rounded-lg bg-secondary">
                      <p className="text-lg font-bold text-foreground">{String(executionResult?.total_changes ?? '0')}</p>
                      <p className="text-xs text-muted-foreground">Total</p>
                    </div>
                    <div className="text-center p-2.5 rounded-lg bg-secondary">
                      <p className="text-lg font-bold text-emerald-400">{String(executionResult?.successful ?? '0')}</p>
                      <p className="text-xs text-muted-foreground">Success</p>
                    </div>
                    <div className="text-center p-2.5 rounded-lg bg-secondary">
                      <p className="text-lg font-bold text-red-400">{String(executionResult?.failed ?? '0')}</p>
                      <p className="text-xs text-muted-foreground">Failed</p>
                    </div>
                  </div>
                  {executionResult?.execution_log && <div>{renderMarkdown(String(executionResult.execution_log))}</div>}
                  {executionResult?.verification_results && <div>{renderMarkdown(String(executionResult.verification_results))}</div>}
                  {executionResult?.manual_intervention_needed && (
                    <div className="p-3 rounded-lg bg-yellow-900/15 border border-yellow-900/30">
                      <p className="text-xs font-medium text-yellow-400 mb-1.5">Manual Intervention Needed</p>
                      {renderMarkdown(String(executionResult.manual_intervention_needed))}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}

// ============================================================================
// FORECASTS & ALERTS INTERFACE
// ============================================================================
function ForecastsInterface({
  activeAgentId,
  setActiveAgentId,
  showSample,
}: {
  activeAgentId: string | null
  setActiveAgentId: (id: string | null) => void
  showSample: boolean
}) {
  const [forecastData, setForecastData] = useState<Record<string, any> | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const didInitSample = useRef(false)

  useEffect(() => {
    if (showSample && !didInitSample.current) {
      didInitSample.current = true
      setForecastData(SAMPLE_FORECAST_RESPONSE)
    }
    if (!showSample && didInitSample.current) {
      didInitSample.current = false
      setForecastData(null)
    }
  }, [showSample])

  const runForecast = async () => {
    setLoading(true)
    setError('')
    setActiveAgentId(PREDICTIVE_FORECASTING_ID)
    try {
      const result = await callAIAgent(
        "Run comprehensive predictive analysis: trend forecasts (7-day, 30-day, 90-day), churn predictions with risk scores, market alerts with severity levels, growth opportunities with scores, anomaly detection, and recommended actions. Include confidence levels.",
        PREDICTIVE_FORECASTING_ID
      )
      if (result?.success) {
        setForecastData(result?.response?.result ?? {})
      } else {
        setError(result?.response?.message ?? 'Forecast analysis failed')
      }
    } catch {
      setError('Error running forecast analysis')
    }
    setLoading(false)
    setActiveAgentId(null)
  }

  const sections = [
    { key: 'trend_forecasts', title: 'Trend Forecasts', icon: HiOutlineArrowTrendingUp, accent: 'text-emerald-400' },
    { key: 'churn_predictions', title: 'Churn Predictions', icon: HiOutlineExclamationTriangle, accent: 'text-red-400' },
    { key: 'market_alerts', title: 'Market Alerts', icon: HiOutlineBell, accent: 'text-yellow-400' },
    { key: 'growth_opportunities', title: 'Growth Opportunities', icon: HiOutlineRocketLaunch, accent: 'text-blue-400' },
    { key: 'anomalies_detected', title: 'Anomalies Detected', icon: FiActivity, accent: 'text-purple-400' },
    { key: 'recommended_actions', title: 'Recommended Actions', icon: HiOutlineCheck, accent: 'text-cyan-400' },
  ]

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="p-4 space-y-4">
        <Card className="bg-card border-border">
          <CardContent className="py-5 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-semibold text-foreground">Predictive Forecasting</h3>
              <p className="text-sm text-muted-foreground">Generate trend forecasts, churn predictions, and market alerts</p>
            </div>
            <Button
              onClick={runForecast}
              disabled={loading}
              className="px-6"
              style={{ background: 'hsl(160, 70%, 40%)', color: 'hsl(160, 20%, 4%)' }}
            >
              {loading ? (
                <>
                  <LoadingSpinner className="h-4 w-4 mr-2" /> Analyzing...
                </>
              ) : (
                <>
                  <HiOutlineArrowTrendingUp className="h-4 w-4 mr-2" /> Run Forecast
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {error && (
          <Card className="bg-red-900/20 border-red-900/40">
            <CardContent className="py-3 text-sm text-red-400">{error}</CardContent>
          </Card>
        )}

        {!forecastData && !loading && !error && (
          <Card className="bg-card border-border">
            <CardContent className="py-16 text-center">
              <div className="p-4 rounded-2xl bg-secondary inline-block mb-4">
                <HiOutlineArrowTrendingUp className="h-10 w-10 text-muted-foreground" />
              </div>
              <p className="text-sm text-muted-foreground mb-1">No forecast data yet</p>
              <p className="text-xs text-muted-foreground">Click "Run Forecast" to generate predictions and alerts</p>
            </CardContent>
          </Card>
        )}

        {forecastData && (
          <>
            <div className="flex items-center gap-3 flex-wrap">
              {forecastData?.forecast_date && (
                <Badge variant="outline" className="border-border text-muted-foreground">
                  <HiOutlineCalendarDays className="h-3 w-3 mr-1" /> {String(forecastData.forecast_date)}
                </Badge>
              )}
              {forecastData?.confidence_level && (
                <Badge variant="outline" className="border-border text-muted-foreground">
                  <HiOutlineShieldCheck className="h-3 w-3 mr-1" /> {String(forecastData.confidence_level)}
                </Badge>
              )}
            </div>

            {sections.map(s => {
              const val = forecastData?.[s.key]
              if (!val) return null
              return (
                <Card key={s.key} className="bg-card border-border">
                  <CardHeader className="pb-2 pt-4 px-4">
                    <div className="flex items-center gap-2">
                      <s.icon className={cn("h-4 w-4", s.accent)} />
                      <CardTitle className="text-sm font-semibold text-foreground">{s.title}</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent className="px-4 pb-4">{renderMarkdown(String(val))}</CardContent>
                </Card>
              )
            })}
          </>
        )}
      </div>
    </div>
  )
}

// ============================================================================
// REPORTS INTERFACE
// ============================================================================
function ReportsInterface({
  activeAgentId,
  setActiveAgentId,
  showSample,
}: {
  activeAgentId: string | null
  setActiveAgentId: (id: string | null) => void
  showSample: boolean
}) {
  const [reportData, setReportData] = useState<Record<string, any> | null>(null)
  const [artifactFiles, setArtifactFiles] = useState<Array<{ file_url?: string; name?: string; format_type?: string }>>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [reportConfig, setReportConfig] = useState({ dateRange: 'last_7_days', customPrompt: '' })
  const [channelSelections, setChannelSelections] = useState({
    google_ads: true,
    seo: true,
    social: true,
    email: true,
    cro: true,
    budget: true,
  })
  const didInitSample = useRef(false)

  useEffect(() => {
    if (showSample && !didInitSample.current) {
      didInitSample.current = true
      setReportData(SAMPLE_REPORT_RESPONSE)
      setArtifactFiles([{ file_url: 'https://example.com/report.pdf', name: 'GrowthOS_Weekly_Report.pdf', format_type: 'pdf' }])
    }
    if (!showSample && didInitSample.current) {
      didInitSample.current = false
      setReportData(null)
      setArtifactFiles([])
    }
  }, [showSample])

  const generateReport = async () => {
    setLoading(true)
    setError('')
    setActiveAgentId(REPORTING_ID)
    const selectedChannels = Object.entries(channelSelections)
      .filter(([, v]) => v)
      .map(([k]) => k)
      .join(', ')
    const prompt =
      reportConfig.customPrompt ||
      `Generate a comprehensive marketing performance report for the ${reportConfig.dateRange.replace(/_/g, ' ')}. Cover these channels: ${selectedChannels}. Include executive summary, channel performance, competitive analysis, budget efficiency, and recommendations.`
    try {
      const result = await callAIAgent(prompt, REPORTING_ID)
      if (result?.success) {
        setReportData(result?.response?.result ?? {})
        const files = Array.isArray(result?.module_outputs?.artifact_files) ? result.module_outputs!.artifact_files : []
        setArtifactFiles(files)
      } else {
        setError(result?.response?.message ?? 'Report generation failed')
      }
    } catch {
      setError('Error generating report')
    }
    setLoading(false)
    setActiveAgentId(null)
  }

  const reportSections = [
    { key: 'executive_summary', title: 'Executive Summary' },
    { key: 'channel_performance', title: 'Channel Performance' },
    { key: 'competitive_analysis', title: 'Competitive Analysis' },
    { key: 'budget_efficiency', title: 'Budget Efficiency' },
    { key: 'recommendations', title: 'Recommendations' },
  ]

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="p-4 space-y-4">
        <Card className="bg-card border-border">
          <CardHeader className="pb-2 pt-4 px-4">
            <CardTitle className="text-sm font-semibold text-foreground">Report Configuration</CardTitle>
            <CardDescription className="text-xs text-muted-foreground">Configure and generate marketing performance reports</CardDescription>
          </CardHeader>
          <CardContent className="px-4 pb-4 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label className="text-xs text-muted-foreground mb-2 block">Date Range</Label>
                <div className="flex flex-wrap gap-1.5">
                  {['last_7_days', 'last_30_days', 'last_90_days', 'quarter'].map(range => (
                    <Button
                      key={range}
                      size="sm"
                      variant={reportConfig.dateRange === range ? 'default' : 'outline'}
                      onClick={() => setReportConfig(prev => ({ ...prev, dateRange: range }))}
                      className={cn("text-xs h-7", reportConfig.dateRange !== range && 'border-border text-muted-foreground')}
                      style={reportConfig.dateRange === range ? { background: 'hsl(160, 70%, 40%)', color: 'hsl(160, 20%, 4%)' } : {}}
                    >
                      {range
                        .replace(/_/g, ' ')
                        .replace(/\b\w/g, c => c.toUpperCase())}
                    </Button>
                  ))}
                </div>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground mb-2 block">Channels</Label>
                <div className="flex flex-wrap gap-x-4 gap-y-2">
                  {CHANNEL_CONFIG.map(ch => (
                    <label key={ch.key} className="flex items-center gap-1.5 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={channelSelections[ch.key as keyof typeof channelSelections] ?? false}
                        onChange={e =>
                          setChannelSelections(prev => ({
                            ...prev,
                            [ch.key]: e.target.checked,
                          }))
                        }
                        className="rounded border-border accent-emerald-500"
                      />
                      <span className="text-muted-foreground">{ch.name}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground mb-2 block">Custom Instructions (optional)</Label>
              <Textarea
                placeholder="E.g., Focus on competitor analysis and include YoY comparisons..."
                value={reportConfig.customPrompt}
                onChange={e => setReportConfig(prev => ({ ...prev, customPrompt: e.target.value }))}
                rows={2}
                className="bg-secondary border-border text-foreground placeholder:text-muted-foreground text-sm"
              />
            </div>
            <Button
              onClick={generateReport}
              disabled={loading}
              className="w-full sm:w-auto"
              style={{ background: 'hsl(160, 70%, 40%)', color: 'hsl(160, 20%, 4%)' }}
            >
              {loading ? (
                <>
                  <LoadingSpinner className="h-4 w-4 mr-2" /> Generating...
                </>
              ) : (
                <>
                  <HiOutlineDocumentText className="h-4 w-4 mr-2" /> Generate Report
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {error && (
          <Card className="bg-red-900/20 border-red-900/40">
            <CardContent className="py-3 text-sm text-red-400">{error}</CardContent>
          </Card>
        )}

        {!reportData && !loading && !error && (
          <Card className="bg-card border-border">
            <CardContent className="py-16 text-center">
              <div className="p-4 rounded-2xl bg-secondary inline-block mb-4">
                <HiOutlineDocumentText className="h-10 w-10 text-muted-foreground" />
              </div>
              <p className="text-sm text-muted-foreground mb-1">No reports generated yet</p>
              <p className="text-xs text-muted-foreground">Configure options above and click Generate Report</p>
            </CardContent>
          </Card>
        )}

        {reportData && (
          <>
            <Card className="bg-card border-border">
              <CardContent className="py-4 px-4">
                <div className="flex items-start justify-between flex-wrap gap-2">
                  <div>
                    <h3 className="text-lg font-semibold text-foreground">{String(reportData?.report_title ?? 'Marketing Report')}</h3>
                    <p className="text-xs text-muted-foreground mt-1">{String(reportData?.report_period ?? '')}</p>
                  </div>
                  {reportData?.data_freshness && (
                    <Badge variant="outline" className="border-border text-muted-foreground text-xs shrink-0">
                      <HiOutlineClock className="h-3 w-3 mr-1" /> {String(reportData.data_freshness)}
                    </Badge>
                  )}
                </div>
              </CardContent>
            </Card>

            {reportSections.map(s => {
              const val = reportData?.[s.key]
              if (!val) return null
              return (
                <Card key={s.key} className="bg-card border-border">
                  <CardHeader className="pb-2 pt-4 px-4">
                    <CardTitle className="text-sm font-semibold text-foreground">{s.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="px-4 pb-4">{renderMarkdown(String(val))}</CardContent>
                </Card>
              )
            })}

            {artifactFiles.length > 0 && (
              <Card className="bg-card border-border">
                <CardHeader className="pb-2 pt-4 px-4">
                  <CardTitle className="text-sm font-semibold text-foreground">Download Report Files</CardTitle>
                </CardHeader>
                <CardContent className="px-4 pb-4 space-y-2">
                  {artifactFiles.map((file, idx) => (
                    <a
                      key={idx}
                      href={file?.file_url ?? '#'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-secondary hover:bg-muted transition-colors border border-border"
                    >
                      <FiDownload className="h-4 w-4 shrink-0" style={{ color: 'hsl(160, 70%, 40%)' }} />
                      <span className="text-sm text-foreground truncate">{file?.name ?? `Report File ${idx + 1}`}</span>
                      {file?.format_type && (
                        <Badge variant="outline" className="text-xs border-border text-muted-foreground ml-auto shrink-0">
                          {String(file.format_type).toUpperCase()}
                        </Badge>
                      )}
                    </a>
                  ))}
                </CardContent>
              </Card>
            )}
          </>
        )}
      </div>
    </div>
  )
}

// ============================================================================
// SCHEDULES INTERFACE
// ============================================================================
function SchedulesInterface({
  setActiveAgentId,
}: {
  activeAgentId: string | null
  setActiveAgentId: (id: string | null) => void
}) {
  const [schedules, setSchedules] = useState<Schedule[]>([])
  const [schedulesLoading, setSchedulesLoading] = useState(false)
  const [schedulesError, setSchedulesError] = useState('')
  const [expandedLogs, setExpandedLogs] = useState<Record<string, boolean>>({})
  const [logs, setLogs] = useState<Record<string, ExecutionLog[]>>({})
  const [logsLoading, setLogsLoading] = useState<Record<string, boolean>>({})
  const [actionLoading, setActionLoading] = useState<Record<string, boolean>>({})
  const [actionStatus, setActionStatus] = useState<Record<string, string>>({})

  const KNOWN_SCHEDULES = [
    { id: SCHEDULE_CHANNEL_OPT, name: 'Channel Optimization Coordinator', cron: '0 */6 * * *', desc: 'Every 6 hours', agentId: CHANNEL_COORDINATOR_ID },
    { id: SCHEDULE_FORECASTING, name: 'Predictive Forecasting Agent', cron: '0 6 * * *', desc: 'Daily at 6:00 AM UTC', agentId: PREDICTIVE_FORECASTING_ID },
    { id: SCHEDULE_REPORTING, name: 'Reporting Agent', cron: '0 8 * * 1', desc: 'Weekly Monday 8:00 AM UTC', agentId: REPORTING_ID },
  ]

  const loadAllSchedules = useCallback(async () => {
    setSchedulesLoading(true)
    setSchedulesError('')
    try {
      const result = await listSchedules()
      if (result.success) {
        setSchedules(result.schedules)
      } else {
        setSchedulesError(result.error ?? 'Failed to load schedules')
      }
    } catch {
      setSchedulesError('Network error loading schedules')
    }
    setSchedulesLoading(false)
  }, [])

  useEffect(() => {
    loadAllSchedules()
  }, [loadAllSchedules])

  const getScheduleData = (knownId: string): Schedule | undefined => {
    return schedules.find(s => s.id === knownId)
  }

  const handleToggle = async (scheduleId: string, currentlyActive: boolean) => {
    setActionLoading(prev => ({ ...prev, [scheduleId]: true }))
    setActionStatus(prev => ({ ...prev, [scheduleId]: '' }))
    try {
      const result = currentlyActive ? await pauseSchedule(scheduleId) : await resumeSchedule(scheduleId)
      if (result.success) {
        setActionStatus(prev => ({ ...prev, [scheduleId]: currentlyActive ? 'Paused' : 'Resumed' }))
      } else {
        setActionStatus(prev => ({ ...prev, [scheduleId]: result.error ?? 'Action failed' }))
      }
      await loadAllSchedules()
    } catch {
      setActionStatus(prev => ({ ...prev, [scheduleId]: 'Error toggling schedule' }))
    }
    setActionLoading(prev => ({ ...prev, [scheduleId]: false }))
  }

  const handleTrigger = async (scheduleId: string) => {
    setActionLoading(prev => ({ ...prev, [`trigger-${scheduleId}`]: true }))
    setActionStatus(prev => ({ ...prev, [scheduleId]: '' }))
    try {
      const result = await triggerScheduleNow(scheduleId)
      if (result.success) {
        setActionStatus(prev => ({ ...prev, [scheduleId]: 'Triggered successfully' }))
      } else {
        setActionStatus(prev => ({ ...prev, [scheduleId]: result.error ?? 'Trigger failed' }))
      }
    } catch {
      setActionStatus(prev => ({ ...prev, [scheduleId]: 'Trigger error' }))
    }
    setActionLoading(prev => ({ ...prev, [`trigger-${scheduleId}`]: false }))
  }

  const toggleLogs = async (scheduleId: string) => {
    const isExpanded = expandedLogs[scheduleId] ?? false
    setExpandedLogs(prev => ({ ...prev, [scheduleId]: !isExpanded }))
    if (!isExpanded && !logs[scheduleId]) {
      setLogsLoading(prev => ({ ...prev, [scheduleId]: true }))
      try {
        const result = await getScheduleLogs(scheduleId, { limit: 10 })
        if (result.success) {
          setLogs(prev => ({ ...prev, [scheduleId]: result.executions }))
        }
      } catch {
        /* silently handle */
      }
      setLogsLoading(prev => ({ ...prev, [scheduleId]: false }))
    }
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="p-4 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-foreground">Scheduled Agents</h3>
            <p className="text-sm text-muted-foreground">Automated agent runs on configured schedules</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={loadAllSchedules}
            disabled={schedulesLoading}
            className="border-border text-muted-foreground"
          >
            <FiRefreshCw className={cn("h-3.5 w-3.5 mr-1.5", schedulesLoading && "animate-spin")} />
            Refresh
          </Button>
        </div>

        {schedulesError && (
          <Card className="bg-red-900/20 border-red-900/40">
            <CardContent className="py-3 text-sm text-red-400">{schedulesError}</CardContent>
          </Card>
        )}

        {KNOWN_SCHEDULES.map(ks => {
          const live = getScheduleData(ks.id)
          const isActive = live?.is_active ?? true
          const isToggling = actionLoading[ks.id] ?? false
          const isTriggering = actionLoading[`trigger-${ks.id}`] ?? false
          const status = actionStatus[ks.id] ?? ''
          const isLogsExpanded = expandedLogs[ks.id] ?? false
          const scheduleLogs = logs[ks.id]
          const isLogsLoadingNow = logsLoading[ks.id] ?? false

          return (
            <Card key={ks.id} className="bg-card border-border">
              <CardContent className="py-4 px-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="p-2.5 rounded-lg bg-secondary mt-0.5">
                      <HiOutlineClock className="h-5 w-5" style={{ color: 'hsl(160, 70%, 40%)' }} />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">{ks.name}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {live?.cron_expression ? cronToHuman(live.cron_expression) : ks.desc}
                      </p>
                      <p className="text-xs text-muted-foreground font-mono mt-0.5">{live?.cron_expression ?? ks.cron}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className={cn("text-xs", isActive ? 'text-emerald-400' : 'text-muted-foreground')}>
                      {isActive ? 'Active' : 'Paused'}
                    </span>
                    <Switch checked={isActive} disabled={isToggling} onCheckedChange={() => handleToggle(ks.id, isActive)} />
                  </div>
                </div>

                <div className="flex items-center gap-4 flex-wrap text-xs text-muted-foreground">
                  {live?.next_run_time && (
                    <span className="flex items-center gap-1">
                      <HiOutlineCalendarDays className="h-3 w-3" />
                      Next: {new Date(live.next_run_time).toLocaleString()}
                    </span>
                  )}
                  {live?.last_run_at && (
                    <span className="flex items-center gap-1">
                      <HiOutlineClock className="h-3 w-3" />
                      Last: {new Date(live.last_run_at).toLocaleString()}
                      {live.last_run_success !== null &&
                        (live.last_run_success ? (
                          <HiOutlineCheck className="h-3 w-3 text-emerald-400" />
                        ) : (
                          <HiOutlineXMark className="h-3 w-3 text-red-400" />
                        ))}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleTrigger(ks.id)}
                    disabled={isTriggering}
                    className="h-7 text-xs border-border text-muted-foreground hover:text-foreground"
                  >
                    {isTriggering ? <LoadingSpinner className="h-3 w-3 mr-1" /> : <HiOutlinePlayCircle className="h-3.5 w-3.5 mr-1" />}
                    Run Now
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => toggleLogs(ks.id)}
                    className="h-7 text-xs text-muted-foreground hover:text-foreground"
                  >
                    {isLogsExpanded ? (
                      <HiOutlineChevronUp className="h-3.5 w-3.5 mr-1" />
                    ) : (
                      <HiOutlineChevronDown className="h-3.5 w-3.5 mr-1" />
                    )}
                    Execution History
                  </Button>
                  {status && (
                    <span className="text-xs text-muted-foreground ml-auto">{status}</span>
                  )}
                </div>

                {isLogsExpanded && (
                  <div className="border-t border-border pt-3 mt-1">
                    {isLogsLoadingNow && (
                      <div className="flex items-center gap-2 py-2">
                        <LoadingSpinner className="h-4 w-4 text-muted-foreground" />
                        <span className="text-xs text-muted-foreground">Loading execution history...</span>
                      </div>
                    )}
                    {Array.isArray(scheduleLogs) && scheduleLogs.length === 0 && !isLogsLoadingNow && (
                      <p className="text-xs text-muted-foreground py-2">No execution history yet</p>
                    )}
                    {Array.isArray(scheduleLogs) && scheduleLogs.length > 0 && (
                      <div className="space-y-1.5 max-h-52 overflow-y-auto">
                        {scheduleLogs.map((log, li) => (
                          <div key={log?.id ?? li} className="flex items-center gap-2 text-xs py-1.5 px-2.5 rounded-lg bg-secondary">
                            {log?.success ? (
                              <HiOutlineCheck className="h-3 w-3 text-emerald-400 shrink-0" />
                            ) : (
                              <HiOutlineXMark className="h-3 w-3 text-red-400 shrink-0" />
                            )}
                            <span className="text-muted-foreground font-mono">
                              {log?.executed_at ? new Date(log.executed_at).toLocaleString() : '--'}
                            </span>
                            <span className="text-muted-foreground truncate ml-auto">{log?.error_message ?? 'OK'}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}

// ============================================================================
// MAIN PAGE
// ============================================================================
export default function Page() {
  const [activeTab, setActiveTab] = useState('studio')
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [showSample, setShowSample] = useState(false)
  const [showAgentPanel, setShowAgentPanel] = useState(false)

  const navItems = [
    { key: 'studio', label: 'Studio', icon: HiOutlineChatBubbleLeftRight },
    { key: 'engine', label: 'Growth Engine', icon: HiOutlineRocketLaunch },
    { key: 'forecasts', label: 'Forecasts & Alerts', icon: HiOutlineArrowTrendingUp },
    { key: 'reports', label: 'Reports', icon: HiOutlineDocumentText },
    { key: 'schedules', label: 'Schedules', icon: HiOutlineClock },
  ]

  return (
    <ErrorBoundary>
      <div className="min-h-screen h-screen bg-background text-foreground flex flex-col">
        {/* Top Navigation */}
        <header className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-50">
          <div className="flex items-center justify-between px-4 h-14">
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 rounded-lg" style={{ background: 'hsla(160, 70%, 40%, 0.15)' }}>
                <FiLayers className="h-5 w-5" style={{ color: 'hsl(160, 70%, 40%)' }} />
              </div>
              <span className="text-lg font-bold tracking-tight text-foreground">
                Growth<span style={{ color: 'hsl(160, 70%, 40%)' }}>OS</span>
              </span>
            </div>

            <nav className="hidden md:flex items-center gap-1">
              {navItems.map(item => (
                <button
                  key={item.key}
                  onClick={() => setActiveTab(item.key)}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm transition-all duration-200",
                    activeTab === item.key ? 'text-foreground font-medium' : 'text-muted-foreground hover:text-foreground'
                  )}
                  style={
                    activeTab === item.key
                      ? { background: 'hsla(160, 70%, 40%, 0.12)', boxShadow: '0 0 12px hsla(160, 70%, 40%, 0.1)' }
                      : {}
                  }
                >
                  <item.icon className="h-4 w-4" style={activeTab === item.key ? { color: 'hsl(160, 70%, 40%)' } : {}} />
                  {item.label}
                </button>
              ))}
            </nav>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">
                  Sample Data
                </Label>
                <Switch id="sample-toggle" checked={showSample} onCheckedChange={setShowSample} />
              </div>
              <button
                onClick={() => setShowAgentPanel(!showAgentPanel)}
                className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors px-2 py-1.5 rounded-lg hover:bg-secondary"
              >
                <RiRobot2Line className="h-4 w-4" />
                <span className="hidden sm:inline">Agents</span>
                {activeAgentId && <PulseDot color="green" />}
              </button>
            </div>
          </div>

          {/* Mobile nav */}
          <div className="flex md:hidden items-center gap-1 px-2 pb-2 overflow-x-auto">
            {navItems.map(item => (
              <button
                key={item.key}
                onClick={() => setActiveTab(item.key)}
                className={cn(
                  "flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs whitespace-nowrap transition-all",
                  activeTab === item.key ? 'text-foreground font-medium' : 'text-muted-foreground'
                )}
                style={activeTab === item.key ? { background: 'hsla(160, 70%, 40%, 0.12)' } : {}}
              >
                <item.icon className="h-3.5 w-3.5" style={activeTab === item.key ? { color: 'hsl(160, 70%, 40%)' } : {}} />
                {item.label}
              </button>
            ))}
          </div>
        </header>

        {/* Main Content Area */}
        <div className="flex-1 flex overflow-hidden relative">
          <main className="flex-1 flex flex-col overflow-hidden">
            {activeTab === 'studio' && (
              <StudioInterface activeAgentId={activeAgentId} setActiveAgentId={setActiveAgentId} showSample={showSample} />
            )}
            {activeTab === 'engine' && (
              <GrowthEngineInterface activeAgentId={activeAgentId} setActiveAgentId={setActiveAgentId} showSample={showSample} />
            )}
            {activeTab === 'forecasts' && (
              <ForecastsInterface activeAgentId={activeAgentId} setActiveAgentId={setActiveAgentId} showSample={showSample} />
            )}
            {activeTab === 'reports' && (
              <ReportsInterface activeAgentId={activeAgentId} setActiveAgentId={setActiveAgentId} showSample={showSample} />
            )}
            {activeTab === 'schedules' && (
              <SchedulesInterface activeAgentId={activeAgentId} setActiveAgentId={setActiveAgentId} />
            )}
          </main>

          {/* Agent Status Side Panel */}
          {showAgentPanel && (
            <aside className="w-72 border-l border-border bg-card overflow-y-auto shrink-0">
              <div className="p-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-semibold text-foreground">Agent Network</h3>
                  <button onClick={() => setShowAgentPanel(false)} className="text-muted-foreground hover:text-foreground transition-colors">
                    <HiOutlineXMark className="h-4 w-4" />
                  </button>
                </div>
                <div className="space-y-0.5">
                  {ALL_AGENTS.map(agent => (
                    <div
                      key={agent.id}
                      className={cn(
                        "flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs transition-all",
                        activeAgentId === agent.id && 'bg-secondary'
                      )}
                    >
                      <PulseDot color={activeAgentId === agent.id ? 'green' : 'blue'} />
                      <span className={cn("truncate flex-1", activeAgentId === agent.id ? 'text-foreground font-medium' : 'text-muted-foreground')}>
                        {agent.name}
                      </span>
                      <Badge variant="outline" className="text-[10px] px-1 py-0 border-border text-muted-foreground shrink-0">
                        {agent.type === 'manager' ? 'MGR' : agent.type === 'independent' ? 'IND' : 'SUB'}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            </aside>
          )}
        </div>
      </div>
    </ErrorBoundary>
  )
}

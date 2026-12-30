import React, { useEffect, useState, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  Layers,
  RefreshCw,
  Zap,
  CheckCircle2,
  Server,
  ShieldCheck,
  TrendingUp,
  ArrowRight,
  Activity,
  BrainCircuit,
  Clock,
  ExternalLink,
  Target,
  Flame,
  Eye,
} from 'lucide-react'
import { postureApi } from '../../api/postureApi'
import { findingsApi } from '../../api/findingsApi'
import { scansApi } from '../../api/scansApi'
import { aiApi } from '../../api/aiApi'
import { ScoreGauge } from '../../components/ScoreGauge'
import { SeverityBadge, StatusBadge } from '../../components/Badge'
import { LoadingSkeleton } from '../../components/LoadingSkeleton'
import { Card, CardHeader, CardBody, PageHeader, Button } from '../../components/ui'
import type { PostureResponse } from '../../types/posture'
import type { Finding } from '../../types/findings'
import type { ScanSummary } from '../../types/scans'
import type { AIAgentRun } from '../../types/ai'

/* ── Quick-stat mini card ── */
const StatCard: React.FC<{
  label: string
  value: string | number
  sub?: string
  color?: string
  icon: React.ReactNode
  to?: string
}> = ({ label, value, sub, color = '#38bdf8', icon, to }) => {
  const content = (
    <div style={{
      padding: '16px 18px',
      background: 'var(--surface-elevated)',
      border: '1px solid var(--border-subtle)',
      borderRadius: 12,
      display: 'flex',
      alignItems: 'center',
      gap: 14,
      position: 'relative',
      overflow: 'hidden',
      transition: 'all 0.2s ease',
      cursor: to ? 'pointer' : 'default',
      textDecoration: 'none',
    }}
    onMouseEnter={(e) => {
      if (to) {
        (e.currentTarget as HTMLElement).style.borderColor = `${color}40`
        ;(e.currentTarget as HTMLElement).style.transform = 'translateY(-1px)'
        ;(e.currentTarget as HTMLElement).style.boxShadow = `0 8px 24px rgba(0,0,0,0.4)`
      }
    }}
    onMouseLeave={(e) => {
      if (to) {
        (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-subtle)'
        ;(e.currentTarget as HTMLElement).style.transform = 'none'
        ;(e.currentTarget as HTMLElement).style.boxShadow = 'none'
      }
    }}
    >
      {/* Shimmer line at top */}
      <div style={{
        position: 'absolute',
        top: 0, left: 0, right: 0,
        height: 1,
        background: `linear-gradient(90deg, transparent, ${color}30, transparent)`,
      }} />

      {/* Icon */}
      <div style={{
        width: 42,
        height: 42,
        borderRadius: 10,
        background: `${color}12`,
        border: `1px solid ${color}25`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color,
        flexShrink: 0,
      }}>
        {icon}
      </div>

      {/* Content */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
          {label}
        </div>
        <div style={{ fontSize: 22, fontWeight: 800, color: '#ffffff', fontFamily: 'var(--font-mono)', lineHeight: 1.2, marginTop: 3 }}>
          {value}
        </div>
        {sub && (
          <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2 }}>
            {sub}
          </div>
        )}
      </div>

      {to && (
        <ArrowRight size={14} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
      )}
    </div>
  )

  if (to) return <Link to={to} style={{ textDecoration: 'none' }}>{content}</Link>
  return <>{content}</>
}

/* ── Severity distribution bar ── */
const SeverityBar: React.FC<{
  critical: number
  high: number
  medium: number
  low: number
  total: number
}> = ({ critical, high, medium, low, total }) => {
  if (total === 0) return (
    <div style={{ height: 8, borderRadius: 4, background: 'var(--surface-overlay)' }} />
  )
  const pct = (n: number) => `${Math.round((n / total) * 100)}%`

  return (
    <div style={{ display: 'flex', gap: 2, height: 8, borderRadius: 4, overflow: 'hidden' }}>
      {critical > 0 && <div style={{ width: pct(critical), background: '#f84558', borderRadius: '4px 0 0 4px', transition: 'width 0.5s ease' }} title={`Critical: ${critical}`} />}
      {high > 0 && <div style={{ width: pct(high), background: '#fb923c', transition: 'width 0.5s ease' }} title={`High: ${high}`} />}
      {medium > 0 && <div style={{ width: pct(medium), background: '#fbbf24', transition: 'width 0.5s ease' }} title={`Medium: ${medium}`} />}
      {low > 0 && <div style={{ width: pct(low), background: '#38bdf8', borderRadius: '0 4px 4px 0', transition: 'width 0.5s ease' }} title={`Low: ${low}`} />}
    </div>
  )
}

/* ═══════════════════════════════════════════════
   Main Overview / Dashboard Page
═══════════════════════════════════════════════ */
export const OverviewPage: React.FC = () => {
  const navigate = useNavigate()
  const [posture, setPosture] = useState<PostureResponse | null>(null)
  const [topFindings, setTopFindings] = useState<Finding[]>([])
  const [latestScans, setLatestScans] = useState<ScanSummary[]>([])
  const [agentRuns, setAgentRuns] = useState<AIAgentRun[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isScanning, setIsScanning] = useState(false)

  const loadData = useCallback(async () => {
    setIsLoading(true)
    try {
      const [posRes, findRes, scanRes, aiRes] = await Promise.all([
        postureApi.getPosture().catch(() => null),
        findingsApi.listFindings({ limit: 6 }).catch(() => ({ items: [] })),
        scansApi.listScans({ limit: 4 }).catch(() => ({ items: [] })),
        aiApi.listRuns({ limit: 4 }).catch(() => []),
      ])
      setPosture(posRes)
      const sorted = [...(findRes.items || [])].sort((a, b) => b.risk_score - a.risk_score)
      setTopFindings(sorted.slice(0, 6))
      setLatestScans(scanRes.items || [])
      setAgentRuns(aiRes || [])
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  const handleTriggerQuickScan = async () => {
    setIsScanning(true)
    try {
      await scansApi.runScan({ scenario: 'default', enrich_with_ai: true })
      await loadData()
    } catch {
      // Graceful fallback
    } finally {
      setIsScanning(false)
    }
  }

  // Severity breakdown from posture
  const critCount = posture?.critical_findings ?? 0
  const highCount = posture?.high_findings ?? 0
  const medCount = posture?.medium_findings ?? 0
  const lowCount = posture?.low_findings ?? 0
  const totalFindings = posture?.total_findings ?? 0

  const score = posture?.posture_score ?? 100
  const scoreColor = score >= 80 ? '#10b981' : score >= 60 ? '#f59e0b' : '#f84558'

  return (
    <div className="cg-page-container">
      {/* ── Page Header ── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
        <span style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: '2px 8px',
          borderRadius: 6,
          background: 'rgba(99, 102, 241, 0.12)',
          border: '1px solid rgba(99, 102, 241, 0.28)',
          color: '#818cf8',
          fontSize: 10,
          fontWeight: 700,
          letterSpacing: '0.08em',
          fontFamily: 'var(--font-mono)',
        }}>
          COMMAND ENCLAVE
        </span>
      </div>
      <PageHeader
        title="Security Dashboard"
        subtitle="AI-Powered Cloud Misconfiguration Detection — Continuous posture monitoring with auto-remediation"
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={loadData}
              disabled={isLoading}
            >
              <RefreshCw size={13} className={isLoading ? 'spin' : ''} />
              Refresh
            </Button>
            <Button
              variant="primary"
              size="sm"
              isLoading={isScanning}
              onClick={handleTriggerQuickScan}
            >
              <Zap size={13} />
              {isScanning ? 'Scanning...' : 'Trigger Scan'}
            </Button>
          </>
        }
      />

      {/* ── Row 1: Stat Cards ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}>
        {isLoading ? (
          <>
            {[1, 2, 3, 4].map(i => (
              <div key={i} style={{ height: 90, borderRadius: 12, background: 'var(--surface-elevated)', border: '1px solid var(--border-subtle)' }} />
            ))}
          </>
        ) : (
          <>
            <StatCard
              label="Security Score"
              value={`${score}`}
              sub={`RISK LEVEL: ${(posture?.risk_level || 'Minimal').toUpperCase()}`}
              color={scoreColor}
              icon={<ShieldCheck size={18} />}
              to="/posture"
            />
            <StatCard
              label="Active Threats"
              value={totalFindings}
              sub={critCount > 0 ? `${critCount} critical` : 'None critical'}
              color={totalFindings > 0 ? '#f84558' : '#10b981'}
              icon={<AlertTriangle size={18} />}
              to="/findings"
            />
            <StatCard
              label="Cloud Resources"
              value={posture?.total_resources ?? 0}
              sub="Monitored assets"
              color="#6366f1"
              icon={<Layers size={18} />}
              to="/assets"
            />
            <StatCard
              label="AI Agent Runs"
              value={agentRuns.length}
              sub="Analysis sessions"
              color="#a78bfa"
              icon={<BrainCircuit size={18} />}
              to="/agent-runs"
            />
          </>
        )}
      </div>

      {/* ── Row 2: Posture Gauge + Severity Distribution ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: 14 }}>
        {/* Score Gauge */}
        <Card variant="elevated">
          <CardHeader
            title={<span style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Posture Score</span>}
          />
          <CardBody style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '20px 16px' }}>
            {isLoading ? (
              <div style={{ width: 160, height: 160, borderRadius: '50%', background: 'var(--surface-overlay)' }} />
            ) : (
              <ScoreGauge
                score={score}
                size={155}
                strokeWidth={11}
                label="POSTURE"
                subtitle={posture?.risk_level || 'MINIMAL'}
              />
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, width: '100%', marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--border-subtle)' }}>
              {[
                { label: 'Resources', value: posture?.total_resources ?? 0 },
                { label: 'Open Threats', value: totalFindings },
              ].map(({ label, value }) => (
                <div key={label} style={{ textAlign: 'center', padding: '8px 6px', background: 'var(--surface-overlay)', borderRadius: 8 }}>
                  <div style={{ fontSize: 9, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</div>
                  <div style={{ fontSize: 17, fontWeight: 800, color: '#ffffff', marginTop: 3, fontFamily: 'var(--font-mono)' }}>{value}</div>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>

        {/* Severity Distribution */}
        <Card variant="elevated">
          <CardHeader
            title="Threat Severity Distribution"
            subtitle="Real-time breakdown from deterministic rule engine"
            action={
              <Link to="/findings" style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: '#38bdf8', textDecoration: 'none', fontWeight: 600, fontFamily: 'var(--font-mono)' }}>
                VIEW ALL <ArrowRight size={11} />
              </Link>
            }
          />
          <CardBody style={{ padding: '20px' }}>
            {isLoading ? (
              <LoadingSkeleton variant="card" count={4} height="48px" />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {/* Overall Bar */}
                <SeverityBar critical={critCount} high={highCount} medium={medCount} low={lowCount} total={totalFindings} />

                {/* Breakdown rows */}
                {[
                  { label: 'CRITICAL', count: critCount, color: '#f84558', bg: 'rgba(248,68,90,0.1)', border: 'rgba(248,68,90,0.25)', icon: <Flame size={13} /> },
                  { label: 'HIGH', count: highCount, color: '#fb923c', bg: 'rgba(251,146,60,0.1)', border: 'rgba(251,146,60,0.25)', icon: <AlertTriangle size={13} /> },
                  { label: 'MEDIUM', count: medCount, color: '#fbbf24', bg: 'rgba(251,191,36,0.1)', border: 'rgba(251,191,36,0.25)', icon: <Eye size={13} /> },
                  { label: 'LOW', count: lowCount, color: '#38bdf8', bg: 'rgba(56,189,248,0.1)', border: 'rgba(56,189,248,0.25)', icon: <Target size={13} /> },
                ].map(({ label, count, color, bg, border, icon }) => (
                  <div
                    key={label}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      padding: '10px 14px',
                      background: bg,
                      border: `1px solid ${border}`,
                      borderRadius: 9,
                      cursor: count > 0 ? 'pointer' : 'default',
                      transition: 'all 0.15s ease',
                    }}
                    onClick={() => count > 0 && navigate(`/findings?severity=${label}`)}
                    onMouseEnter={(e) => {
                      if (count > 0) (e.currentTarget as HTMLElement).style.transform = 'translateX(3px)'
                    }}
                    onMouseLeave={(e) => {
                      (e.currentTarget as HTMLElement).style.transform = 'none'
                    }}
                  >
                    <span style={{ color, display: 'flex' }}>{icon}</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 700, color, flex: 1, letterSpacing: '0.05em' }}>{label}</span>
                    <span style={{
                      fontSize: 18,
                      fontWeight: 800,
                      color: count > 0 ? color : 'var(--text-muted)',
                      fontFamily: 'var(--font-mono)',
                    }}>
                      {count}
                    </span>
                    {totalFindings > 0 && (
                      <span style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', minWidth: 32, textAlign: 'right' }}>
                        {Math.round((count / totalFindings) * 100)}%
                      </span>
                    )}
                  </div>
                ))}

                {totalFindings === 0 && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '16px', background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: 10 }}>
                    <CheckCircle2 size={18} style={{ color: '#10b981' }} />
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: '#10b981' }}>All Clear</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>No active security findings detected</div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </CardBody>
        </Card>
      </div>

      {/* ── Row 3: Top Findings + Recent Scans ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: 14 }}>
        {/* Top Findings */}
        <Card variant="elevated">
          <CardHeader
            title="Top Priority Findings"
            subtitle="Highest risk-scored threats requiring immediate attention"
            action={
              <Link to="/findings" style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: '#38bdf8', textDecoration: 'none', fontWeight: 600, fontFamily: 'var(--font-mono)' }}>
                ALL FINDINGS <ArrowRight size={11} />
              </Link>
            }
          />
          <CardBody style={{ padding: 0 }}>
            {isLoading ? (
              <div style={{ padding: 16 }}>
                <LoadingSkeleton variant="card" count={4} height="54px" />
              </div>
            ) : topFindings.length === 0 ? (
              <div style={{ padding: '40px 20px', textAlign: 'center' }}>
                <CheckCircle2 size={32} style={{ color: '#10b981', marginBottom: 10 }} />
                <div style={{ fontSize: 14, fontWeight: 600, color: '#10b981' }}>No Active Threats</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>All cloud resources are secure</div>
              </div>
            ) : (
              <div>
                {topFindings.map((finding, idx) => (
                  <div
                    key={finding.finding_id}
                    onClick={() => navigate(`/findings/${finding.finding_id}`)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 14,
                      padding: '12px 20px',
                      borderBottom: idx < topFindings.length - 1 ? '1px solid var(--border-subtle)' : 'none',
                      cursor: 'pointer',
                      transition: 'background 0.15s ease',
                    }}
                    onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = 'var(--bg-surface-hover)' }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = 'transparent' }}
                  >
                    {/* Rank */}
                    <span style={{
                      width: 22,
                      height: 22,
                      borderRadius: 6,
                      background: idx < 3 ? 'rgba(248,68,90,0.12)' : 'var(--surface-overlay)',
                      border: `1px solid ${idx < 3 ? 'rgba(248,68,90,0.25)' : 'var(--border-subtle)'}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 10,
                      fontWeight: 700,
                      color: idx < 3 ? '#f84558' : 'var(--text-muted)',
                      fontFamily: 'var(--font-mono)',
                      flexShrink: 0,
                    }}>
                      {idx + 1}
                    </span>

                    {/* Info */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {finding.title}
                      </div>
                      <div style={{ display: 'flex', gap: 8, fontSize: 10, color: 'var(--text-muted)', marginTop: 3, fontFamily: 'var(--font-mono)' }}>
                        <span style={{ textTransform: 'uppercase' }}>{finding.service}</span>
                        <span>•</span>
                        <span>{finding.resource_name || finding.resource_id}</span>
                      </div>
                    </div>

                    {/* Badges */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                      <SeverityBadge severity={finding.severity} />
                      <span style={{
                        fontSize: 11,
                        fontWeight: 700,
                        color: finding.risk_score >= 70 ? '#f84558' : finding.risk_score >= 40 ? '#f59e0b' : '#94a3b8',
                        fontFamily: 'var(--font-mono)',
                        minWidth: 30,
                        textAlign: 'right',
                      }}>
                        {finding.risk_score}
                      </span>
                      <ExternalLink size={12} style={{ color: 'var(--text-muted)' }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardBody>
        </Card>

        {/* Recent Scans */}
        <Card variant="elevated">
          <CardHeader
            title="Recent Scans"
            action={
              <Link to="/scans" style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: '#38bdf8', textDecoration: 'none', fontWeight: 600, fontFamily: 'var(--font-mono)' }}>
                ALL <ArrowRight size={11} />
              </Link>
            }
          />
          <CardBody style={{ padding: 0 }}>
            {isLoading ? (
              <div style={{ padding: 16 }}>
                <LoadingSkeleton variant="card" count={3} height="60px" />
              </div>
            ) : latestScans.length === 0 ? (
              <div style={{ padding: '32px 20px', textAlign: 'center' }}>
                <Server size={28} style={{ color: 'var(--text-muted)', marginBottom: 8 }} />
                <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>No scans yet</div>
              </div>
            ) : (
              <div>
                {latestScans.map((scan, idx) => (
                  <div
                    key={scan.scan_id}
                    style={{
                      padding: '12px 18px',
                      borderBottom: idx < latestScans.length - 1 ? '1px solid var(--border-subtle)' : 'none',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                      <div>
                        <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>
                          {scan.scan_id.slice(0, 16)}…
                        </span>
                        <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2, fontFamily: 'var(--font-mono)', textTransform: 'uppercase' }}>
                          {scan.scenario || 'default'}
                        </div>
                      </div>
                      <StatusBadge status={scan.status} />
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{
                        flex: 1,
                        height: 4,
                        borderRadius: 2,
                        background: 'var(--surface-overlay)',
                        overflow: 'hidden',
                      }}>
                        <div style={{
                          height: '100%',
                          width: scan.status === 'completed' ? '100%' : scan.status === 'running' ? '60%' : '20%',
                          background: scan.status === 'completed' ? '#10b981' : scan.status === 'failed' ? '#f84558' : '#38bdf8',
                          borderRadius: 2,
                          transition: 'width 0.5s ease',
                        }} />
                      </div>
                      <span style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', flexShrink: 0 }}>
                        {scan.finding_count ?? scan.findings_count ?? 0} findings
                      </span>
                    </div>

                    {scan.started_at && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 10, color: 'var(--text-muted)', marginTop: 5, fontFamily: 'var(--font-mono)' }}>
                        <Clock size={10} />
                        {new Date(scan.started_at).toLocaleString()}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardBody>
        </Card>
      </div>

      {/* ── Row 4: AI Agent Runs ── */}
      <Card variant="elevated">
        <CardHeader
          title="AI Security Agent Runs"
          subtitle="Recent autonomous investigation and analysis sessions"
          action={
            <Link to="/agent-runs" style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: '#38bdf8', textDecoration: 'none', fontWeight: 600, fontFamily: 'var(--font-mono)' }}>
              ALL RUNS <ArrowRight size={11} />
            </Link>
          }
        />
        <CardBody style={{ padding: 0 }}>
          {isLoading ? (
            <div style={{ padding: 16 }}>
              <LoadingSkeleton variant="card" count={2} height="54px" />
            </div>
          ) : agentRuns.length === 0 ? (
            <div style={{ padding: '32px 20px', display: 'flex', alignItems: 'center', gap: 14 }}>
              <BrainCircuit size={26} style={{ color: 'var(--text-muted)' }} />
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-muted)' }}>No Agent Runs</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>AI analysis sessions will appear here after triggering a scan</div>
              </div>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))' }}>
              {agentRuns.map((run, idx) => (
                <div
                  key={run.run_id}
                  style={{
                    padding: '14px 20px',
                    borderRight: '1px solid var(--border-subtle)',
                    borderBottom: '1px solid var(--border-subtle)',
                    display: 'flex',
                    gap: 12,
                    alignItems: 'flex-start',
                  }}
                >
                  <div style={{
                    width: 32,
                    height: 32,
                    borderRadius: 8,
                    background: 'rgba(167, 139, 250, 0.1)',
                    border: '1px solid rgba(167, 139, 250, 0.2)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#a78bfa',
                    flexShrink: 0,
                  }}>
                    <BrainCircuit size={15} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-primary)' }}>
                      {run.agent_name || 'AI Security Analyst'}
                    </div>
                    <div style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginTop: 2 }}>
                      Finding: {run.finding_id?.slice(0, 14)}…
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6 }}>
                      <StatusBadge status={run.status} />
                      {run.duration_ms && (
                        <span style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                          {run.duration_ms}ms
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardBody>
      </Card>

      {/* ── Row 5: Quick Actions ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
        {[
          { label: 'View All Findings', to: '/findings', color: '#f84558', icon: <AlertTriangle size={16} />, desc: 'Explore threat inventory' },
          { label: 'Remediation Center', to: '/remediation', color: '#10b981', icon: <CheckCircle2 size={16} />, desc: 'Manage auto-remediation' },
          { label: 'Security Posture', to: '/posture', color: '#38bdf8', icon: <TrendingUp size={16} />, desc: 'Detailed posture analysis' },
          { label: 'AI Analyst', to: '/ai-analyst', color: '#a78bfa', icon: <BrainCircuit size={16} />, desc: 'AI-powered investigation' },
        ].map(({ label, to, color, icon, desc }) => (
          <Link
            key={to}
            to={to}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '13px 16px',
              background: 'var(--surface-elevated)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 11,
              textDecoration: 'none',
              transition: 'all 0.2s ease',
            }}
            onMouseEnter={(e) => {
              const el = e.currentTarget as HTMLElement
              el.style.borderColor = `${color}40`
              el.style.background = `${color}08`
              el.style.transform = 'translateY(-1px)'
            }}
            onMouseLeave={(e) => {
              const el = e.currentTarget as HTMLElement
              el.style.borderColor = 'var(--border-subtle)'
              el.style.background = 'var(--surface-elevated)'
              el.style.transform = 'none'
            }}
          >
            <div style={{
              width: 36,
              height: 36,
              borderRadius: 9,
              background: `${color}12`,
              border: `1px solid ${color}25`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color,
              flexShrink: 0,
            }}>
              {icon}
            </div>
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#ffffff' }}>{label}</div>
              <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2 }}>{desc}</div>
            </div>
            <ArrowRight size={13} style={{ color: 'var(--text-muted)', marginLeft: 'auto' }} />
          </Link>
        ))}
      </div>
    </div>
  )
}

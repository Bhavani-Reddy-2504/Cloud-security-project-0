import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  User,
  CheckCircle,
  Server,
  Shield,
  Activity,
  Cpu,
  Wrench,
  ChevronRight,
} from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { systemApi } from '../../api/systemApi'
import { mcpApi } from '../../api/mcpApi'
import { LoadingSkeleton } from '../../components/LoadingSkeleton'
import { EmptyState } from '../../components/EmptyState'
import { PageHeader } from '../../components/ui/PageHeader'
import { Card, CardBody, CardHeader } from '../../components/ui/Card'
import type { MCPServer } from '../../types/mcp'

type SettingsTab = 'profile' | 'system' | 'mcp'

const TAB_CONFIG: { id: SettingsTab; label: string; icon: React.ReactNode }[] = [
  { id: 'profile', label: 'Identity & Access', icon: <User size={14} /> },
  { id: 'system', label: 'System Runtime', icon: <Activity size={14} /> },
  { id: 'mcp', label: 'MCP Integrations', icon: <Cpu size={14} /> },
]

/* ─────────────────────────── Status chip helper ─────────────────────────── */
const StatusChip: React.FC<{ value: string }> = ({ value }) => {
  const v = value?.toUpperCase()
  const isOk = v === 'ACTIVE' || v === 'HEALTHY' || v === 'CONNECTED' || v === 'ONLINE'
  const isWarn = v === 'INACTIVE' || v === 'DEGRADED' || v === 'IDLE'
  const isError = v === 'ERROR' || v === 'OFFLINE' || v === 'FAILED'

  const color = isOk ? '#10b981' : isWarn ? '#f59e0b' : isError ? '#f84558' : '#94a3b8'
  const bg = isOk ? 'rgba(16,185,129,0.1)' : isWarn ? 'rgba(245,158,11,0.1)' : isError ? 'rgba(248,68,90,0.1)' : 'rgba(148,163,184,0.1)'
  const border = isOk ? 'rgba(16,185,129,0.3)' : isWarn ? 'rgba(245,158,11,0.3)' : isError ? 'rgba(248,68,90,0.3)' : 'rgba(148,163,184,0.2)'

  return (
    <span style={{
      padding: '2px 8px',
      borderRadius: 6,
      fontSize: 10,
      fontWeight: 700,
      fontFamily: 'var(--font-mono)',
      color,
      background: bg,
      border: `1px solid ${border}`,
      textTransform: 'uppercase',
      letterSpacing: '0.04em',
    }}>
      {value}
    </span>
  )
}

/* ─────────────────────── MCP Server row ─────────────────────── */
const MCPServerRow: React.FC<{ server: MCPServer }> = ({ server }) => {
  const [expanded, setExpanded] = useState(false)
  const { data: tools, isLoading: loadingTools } = useQuery({
    queryKey: ['mcp', 'server', server.server_id, 'tools'],
    queryFn: () => mcpApi.getServerTools(server.server_id),
    enabled: expanded,
  })

  const statusColor =
    server.status?.toLowerCase() === 'active' || server.status?.toLowerCase() === 'healthy' ? '#10b981'
    : server.status?.toLowerCase() === 'inactive' || server.status?.toLowerCase() === 'disabled' ? '#94a3b8'
    : '#f84558'

  return (
    <div style={{
      border: '1px solid var(--border-subtle)',
      borderRadius: 10,
      overflow: 'hidden',
      background: 'var(--surface-elevated)',
      transition: 'border-color 0.2s ease',
    }}>
      {/* Server header row */}
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          padding: '14px 18px',
          background: 'transparent',
          border: 'none',
          cursor: 'pointer',
          textAlign: 'left',
          transition: 'background 0.15s ease',
        }}
        onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.025)' }}
        onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent' }}
      >
        {/* Status dot */}
        <div style={{
          width: 8,
          height: 8,
          borderRadius: '50%',
          background: statusColor,
          flexShrink: 0,
          boxShadow: `0 0 8px ${statusColor}60`,
        }} />

        {/* Server icon */}
        <div style={{
          width: 36,
          height: 36,
          borderRadius: 8,
          background: 'rgba(56, 189, 248, 0.08)',
          border: '1px solid rgba(56, 189, 248, 0.2)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#38bdf8',
          flexShrink: 0,
        }}>
          <Server size={17} />
        </div>

        {/* Server info */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
            {server.server_name}
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2, fontFamily: 'var(--font-mono)' }}>
            {server.server_id}
          </div>
        </div>

        {/* Meta */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
          {server.server_type && (
            <span style={{
              fontSize: 10,
              padding: '2px 7px',
              borderRadius: 5,
              border: '1px solid rgba(255,255,255,0.08)',
              background: 'rgba(255,255,255,0.04)',
              color: 'var(--text-muted)',
              fontFamily: 'var(--font-mono)',
              textTransform: 'uppercase',
            }}>
              {server.server_type}
            </span>
          )}
          <StatusChip value={server.status} />
          <span style={{
            fontSize: 11,
            color: 'var(--text-muted)',
            fontFamily: 'var(--font-mono)',
          }}>
            {server.tool_count ?? 0} tools
          </span>
          <ChevronRight
            size={14}
            style={{
              color: 'var(--text-muted)',
              transform: expanded ? 'rotate(90deg)' : 'rotate(0deg)',
              transition: 'transform 0.2s ease',
            }}
          />
        </div>
      </button>

      {/* Expanded Tools List */}
      {expanded && (
        <div style={{
          borderTop: '1px solid var(--border-subtle)',
          background: 'rgba(0,0,0,0.2)',
          padding: '14px 18px',
        }}>
          <div style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 10 }}>
            Registered Tools
          </div>
          {loadingTools ? (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {[1, 2, 3].map(i => (
                <div key={i} style={{ height: 28, width: 100, borderRadius: 6, background: 'var(--surface-overlay)' }} />
              ))}
            </div>
          ) : !tools || tools.length === 0 ? (
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>No tools registered.</span>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {tools.map((tool) => (
                <div
                  key={tool.tool_id || tool.tool_name}
                  title={tool.description}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    padding: '3px 10px',
                    borderRadius: 6,
                    background: 'rgba(56, 189, 248, 0.06)',
                    border: '1px solid rgba(56, 189, 248, 0.15)',
                    fontSize: 11,
                    color: '#38bdf8',
                    fontFamily: 'var(--font-mono)',
                  }}
                >
                  <Wrench size={10} />
                  {tool.tool_name}
                </div>
              ))}
            </div>
          )}

          {server.description && (
            <p style={{ marginTop: 10, fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.6 }}>
              {server.description}
            </p>
          )}
        </div>
      )}
    </div>
  )
}

/* ═══════════════════════════════════════════════════════════
   Main Settings Page
═══════════════════════════════════════════════════════════ */
export const SettingsPage: React.FC = () => {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState<SettingsTab>('profile')

  const { data: health, isLoading: loadingHealth } = useQuery({
    queryKey: ['system', 'health'],
    queryFn: () => systemApi.getHealth(),
  })

  const { data: mode, isLoading: loadingMode } = useQuery({
    queryKey: ['system', 'mode'],
    queryFn: () => systemApi.getMode(),
  })

  const { data: mcpServers, isLoading: loadingMcp } = useQuery({
    queryKey: ['mcp', 'servers'],
    queryFn: () => mcpApi.listServers(),
    enabled: activeTab === 'mcp',
  })

  const isLive = mode?.mode !== 'demo'
  const activeServers = (mcpServers || []).filter(s => s.status === 'active').length

  return (
    <div className="cg-page-container">
      {/* Header */}
      <PageHeader
        title="Settings & Configuration"
        subtitle="System identity, runtime telemetry, and AI tool integrations."
      />

      {/* Tab Bar */}
      <div style={{
        display: 'flex',
        gap: 4,
        padding: '4px',
        background: 'var(--surface-elevated)',
        borderRadius: 12,
        border: '1px solid var(--border-subtle)',
        width: 'fit-content',
      }}>
        {TAB_CONFIG.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 7,
              padding: '7px 16px',
              borderRadius: 9,
              border: 'none',
              cursor: 'pointer',
              fontSize: 12,
              fontWeight: activeTab === tab.id ? 600 : 400,
              color: activeTab === tab.id ? '#ffffff' : 'var(--text-muted)',
              background: activeTab === tab.id
                ? 'linear-gradient(135deg, rgba(56, 189, 248, 0.15) 0%, rgba(99, 102, 241, 0.12) 100%)'
                : 'transparent',
              boxShadow: activeTab === tab.id ? '0 1px 0 rgba(56,189,248,0.15)' : 'none',
              transition: 'all 0.15s ease',
            }}
          >
            <span style={{ color: activeTab === tab.id ? '#38bdf8' : 'var(--text-muted)', display: 'flex' }}>
              {tab.icon}
            </span>
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── PROFILE TAB ── */}
      {activeTab === 'profile' && (
        <>
          {/* Operator Card */}
          <Card variant="elevated">
            <CardBody style={{ padding: 'var(--space-5)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20 }}>
                {/* Avatar */}
                <div style={{
                  width: 52,
                  height: 52,
                  borderRadius: 14,
                  background: 'linear-gradient(135deg, rgba(56, 189, 248, 0.15) 0%, rgba(99, 102, 241, 0.1) 100%)',
                  border: '1px solid rgba(56, 189, 248, 0.25)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 20,
                  fontWeight: 800,
                  color: '#38bdf8',
                  fontFamily: 'var(--font-mono)',
                  flexShrink: 0,
                }}>
                  {(user?.username || 'U')[0].toUpperCase()}
                </div>

                <div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: '#ffffff' }}>
                    {user?.username || 'Authenticated Operator'}
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 5 }}>
                    <span style={{
                      fontSize: 10,
                      fontWeight: 700,
                      padding: '2px 9px',
                      borderRadius: 6,
                      background: 'rgba(56, 189, 248, 0.1)',
                      color: '#38bdf8',
                      border: '1px solid rgba(56, 189, 248, 0.25)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                      fontFamily: 'var(--font-mono)',
                    }}>
                      {user?.role}
                    </span>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                      ID: {user?.user_id?.slice(0, 16)}…
                    </span>
                  </div>
                </div>

                <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 7 }}>
                  <CheckCircle size={16} style={{ color: '#10b981' }} />
                  <span style={{ fontSize: 12, color: '#10b981', fontWeight: 600 }}>Session Active</span>
                </div>
              </div>

              {/* Permissions */}
              <div>
                <div style={{
                  fontSize: 10,
                  fontWeight: 700,
                  color: 'var(--text-muted)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.07em',
                  marginBottom: 10,
                  fontFamily: 'var(--font-mono)',
                }}>
                  Granted RBAC Permissions ({user?.permissions?.length || 0})
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {user?.permissions?.map((p) => (
                    <span
                      key={p}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        padding: '3px 9px',
                        background: 'var(--surface-overlay)',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: 6,
                        fontSize: 11,
                        color: 'var(--text-secondary)',
                        fontFamily: 'var(--font-mono)',
                      }}
                    >
                      <Shield size={10} style={{ color: '#38bdf8' }} />
                      {p}
                    </span>
                  ))}
                </div>
              </div>
            </CardBody>
          </Card>
        </>
      )}

      {/* ── SYSTEM TAB ── */}
      {activeTab === 'system' && (
        <>
          <Card variant="elevated">
            <CardHeader title="Backend Runtime Telemetry" />
            <CardBody style={{ padding: 'var(--space-4)' }}>
              {loadingHealth || loadingMode ? (
                <LoadingSkeleton variant="card" count={3} height="60px" />
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
                  {[
                    { label: 'API Status', value: health?.status?.toUpperCase() || 'UNKNOWN', icon: <Activity size={14} style={{ color: '#10b981' }} /> },
                    { label: 'Database', value: 'SQLite (Local)', icon: <Server size={14} style={{ color: '#38bdf8' }} /> },
                    { label: 'Provider Mode', value: isLive ? 'LIVE AWS' : 'DEMO ENCLAVE', icon: <Shield size={14} style={{ color: isLive ? '#10b981' : '#f59e0b' }} /> },
                  ].map(({ label, value, icon }) => (
                    <div
                      key={label}
                      style={{
                        padding: '14px 16px',
                        background: 'var(--surface-overlay)',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: 10,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                        {icon}
                        <span style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', fontFamily: 'var(--font-mono)' }}>
                          {label}
                        </span>
                      </div>
                      <StatusChip value={value} />
                    </div>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>

          {health && (
            <Card variant="elevated">
              <CardHeader
                title="System Configuration"
                subtitle="Current operational parameters"
              />
              <CardBody style={{ padding: 'var(--space-4)' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
                  {Object.entries({
                    'API Version': health.version || '1.0.0',
                    'CloudGuard Mode': health.mode?.toUpperCase() || 'DEMO',
                    'Uptime': health.uptime_seconds ? `${Math.floor(health.uptime_seconds / 60)}m ${Math.floor(health.uptime_seconds % 60)}s` : 'N/A',
                    'AI Engine': health.ai_enabled ? 'Claude (Anthropic)' : 'Template Fallback',
                  }).map(([key, val]) => (
                    <div
                      key={key}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '10px 14px',
                        background: 'var(--surface-overlay)',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: 8,
                      }}
                    >
                      <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                        {key}
                      </span>
                      <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>
                        {String(val)}
                      </span>
                    </div>
                  ))}
                </div>
              </CardBody>
            </Card>
          )}
        </>
      )}

      {/* ── MCP TAB ── */}
      {activeTab === 'mcp' && (
        <>
          {/* MCP Summary Bar */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14 }}>
            {[
              { label: 'Total Servers', value: mcpServers?.length ?? '–', color: '#38bdf8' },
              { label: 'Active', value: activeServers, color: '#10b981' },
              { label: 'Protocol', value: 'MCP v1', color: '#a78bfa' },
            ].map(({ label, value, color }) => (
              <div
                key={label}
                style={{
                  padding: '16px 18px',
                  background: 'var(--surface-elevated)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 12,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <span style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  {label}
                </span>
                <span style={{ fontSize: 22, fontWeight: 800, color, fontFamily: 'var(--font-mono)' }}>
                  {value}
                </span>
              </div>
            ))}
          </div>

          {/* MCP Servers List */}
          <Card variant="elevated">
            <CardHeader
              title="MCP Protocol Servers"
              subtitle="Model Context Protocol AI tool integrations"
              action={
                <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                  {mcpServers?.length ?? 0} registered
                </span>
              }
            />
            <CardBody style={{ padding: 'var(--space-4)' }}>
              {loadingMcp ? (
                <LoadingSkeleton variant="card" count={3} height="70px" />
              ) : !mcpServers || mcpServers.length === 0 ? (
                <EmptyState
                  icon={Cpu}
                  title="No MCP Servers Configured"
                  description="MCP protocol servers will appear here once configured."
                />
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {mcpServers.map((server) => (
                    <MCPServerRow key={server.server_id} server={server} />
                  ))}
                </div>
              )}
            </CardBody>
          </Card>
        </>
      )}
    </div>
  )
}

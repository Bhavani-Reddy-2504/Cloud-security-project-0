import React, { useEffect, useState, useCallback } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { PageBackground } from '../components/brand/PageBackground'
import { CloudGuardLogo } from '../components/brand/CloudGuardLogo'
import {
  LayoutDashboard,
  Activity,
  Layers,
  Cloud,
  AlertTriangle,
  BookOpen,
  TrendingUp,
  BrainCircuit,
  PlaySquare,
  Wrench,
  CheckSquare,
  CheckCircle2,
  Scan,
  Sliders,
  Settings,
  Search,
  Power,
  LogOut,
  Radio,
  Sparkles,
  Menu,
  X,
  ShieldCheck,
  ChevronRight,
} from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { automationApi } from '../api/automationApi'
import { systemApi } from '../api/systemApi'
import { CommandPalette } from '../components/CommandPalette'
import { Modal } from '../components/Modal'
import type { KillSwitchStatus } from '../types/automation'
import type { HealthResponse } from '../types/system'

export const AppLayout: React.FC = () => {
  const { user, logout, hasRole } = useAuth()
  const location = useLocation()
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false)
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false)
  const [killSwitch, setKillSwitch] = useState<KillSwitchStatus>({ enabled: false, active: false })
  const [health, setHealth] = useState<HealthResponse | null>(null)
  const [isKillSwitchModalOpen, setIsKillSwitchModalOpen] = useState(false)
  const [killSwitchReason, setKillSwitchReason] = useState('')
  const [isUpdatingKillSwitch, setIsUpdatingKillSwitch] = useState(false)
  const [killSwitchError, setKillSwitchError] = useState<string | null>(null)
  const [currentTime, setCurrentTime] = useState(new Date())

  // Clock update
  useEffect(() => {
    const t = setInterval(() => setCurrentTime(new Date()), 1000)
    return () => clearInterval(t)
  }, [])

  // Close mobile nav on route change
  useEffect(() => {
    setIsMobileNavOpen(false)
  }, [location.pathname])

  // Listen for Ctrl+K / Cmd+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault()
        setIsCommandPaletteOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  // Poll system telemetry
  const fetchStatus = useCallback(async () => {
    try {
      const [h, ks] = await Promise.all([
        systemApi.getHealth().catch(() => null),
        automationApi.getKillSwitchStatus().catch(() => ({ enabled: false, active: false })),
      ])
      if (h) setHealth(h)
      setKillSwitch(ks)
    } catch {
      // Graceful fallback
    }
  }, [])

  useEffect(() => {
    fetchStatus()
    const interval = setInterval(fetchStatus, 30000)
    return () => clearInterval(interval)
  }, [fetchStatus])

  const handleToggleKillSwitch = async () => {
    if (!killSwitchReason.trim()) {
      setKillSwitchError('Operational justification is required.')
      return
    }
    setIsUpdatingKillSwitch(true)
    setKillSwitchError(null)
    try {
      if (killSwitch.active) {
        const res = await automationApi.disableKillSwitch(killSwitchReason)
        setKillSwitch(res)
      } else {
        const res = await automationApi.enableKillSwitch(killSwitchReason)
        setKillSwitch(res)
      }
      setIsKillSwitchModalOpen(false)
      setKillSwitchReason('')
    } catch (err) {
      setKillSwitchError(err instanceof Error ? err.message : 'Action failed')
    } finally {
      setIsUpdatingKillSwitch(false)
    }
  }

  const isAdmin = hasRole('ADMIN')

  const getRoleColor = (role?: string) => {
    switch (role?.toUpperCase()) {
      case 'ADMIN': return '#818cf8'
      case 'SECURITY_ANALYST': return '#38bdf8'
      case 'OPERATOR': return '#34d399'
      default: return '#94a3b8'
    }
  }

  const roleColor = getRoleColor(user?.role)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', width: '100vw', overflow: 'hidden', position: 'relative' }}>
      {/* Animated Background */}
      <PageBackground />

      {/* ── Top Header Bar ── */}
      <header style={{
        height: 58,
        background: 'rgba(6, 9, 17, 0.92)',
        backdropFilter: 'blur(24px)',
        WebkitBackdropFilter: 'blur(24px)',
        borderBottom: '1px solid rgba(255, 255, 255, 0.07)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 18px',
        zIndex: 200,
        flexShrink: 0,
        boxShadow: '0 1px 0 rgba(56, 189, 248, 0.04)',
      }}>
        {/* Left: Brand */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {/* Mobile Nav Toggle */}
          <button
            type="button"
            className="mobile-nav-toggle"
            onClick={() => setIsMobileNavOpen((prev) => !prev)}
            aria-label="Toggle navigation"
            style={{
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              borderRadius: 8,
              color: 'var(--text-secondary)',
              padding: '6px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.15s ease',
            }}
          >
            {isMobileNavOpen ? <X size={17} /> : <Menu size={17} />}
          </button>

          <Link to="/overview" style={{ display: 'flex', alignItems: 'center', gap: 9, textDecoration: 'none' }}>
            <CloudGuardLogo variant="full" size={32} />
          </Link>

          <div style={{ width: 1, height: 22, background: 'rgba(255,255,255,0.08)', margin: '0 4px' }} />

          {/* Mode Badge */}
          <span style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            padding: '3px 10px',
            borderRadius: 6,
            background: 'rgba(56, 189, 248, 0.08)',
            border: '1px solid rgba(56, 189, 248, 0.2)',
            color: '#38bdf8',
            fontSize: 10,
            fontFamily: 'var(--font-mono)',
            fontWeight: 600,
            letterSpacing: '0.04em',
          }}>
            <span className="pulse" style={{ width: 5, height: 5, borderRadius: '50%', background: '#10b981', display: 'block' }} />
            {health?.mode?.toUpperCase() === 'DEMO' || !health?.mode ? 'DEMO MODE' : `${health.mode.toUpperCase()} MODE`}
          </span>

          <span style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            padding: '3px 9px',
            borderRadius: 6,
            background: 'rgba(255, 255, 255, 0.04)',
            border: '1px solid rgba(255, 255, 255, 0.07)',
            color: 'var(--text-muted)',
            fontSize: 10,
            fontFamily: 'var(--font-mono)',
          }}>
            <Radio size={10} />
            AWS US-EAST-1
          </span>
        </div>

        {/* Center: Search */}
        <button
          type="button"
          onClick={() => setIsCommandPaletteOpen(true)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '7px 16px',
            background: 'rgba(15, 22, 40, 0.8)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            borderRadius: 10,
            color: 'var(--text-muted)',
            cursor: 'pointer',
            minWidth: 280,
            transition: 'all 0.2s ease',
            fontSize: 12,
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = 'rgba(56, 189, 248, 0.35)'
            e.currentTarget.style.boxShadow = '0 0 18px rgba(56, 189, 248, 0.1)'
            e.currentTarget.style.background = 'rgba(20, 30, 55, 0.85)'
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.1)'
            e.currentTarget.style.boxShadow = 'none'
            e.currentTarget.style.background = 'rgba(15, 22, 40, 0.8)'
          }}
        >
          <Search size={13} color="#38bdf8" />
          <span style={{ flex: 1, textAlign: 'left' }}>Search rules, findings, assets...</span>
          <kbd style={{
            padding: '2px 6px',
            background: 'rgba(255, 255, 255, 0.07)',
            borderRadius: 5,
            border: '1px solid rgba(255, 255, 255, 0.1)',
            fontSize: 9,
            fontFamily: 'var(--font-mono)',
            color: 'var(--text-muted)',
          }}>⌘K</kbd>
        </button>

        {/* Right: Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {/* Kill Switch */}
          <button
            type="button"
            onClick={() => {
              if (isAdmin) {
                setKillSwitchError(null)
                setKillSwitchReason('')
                setIsKillSwitchModalOpen(true)
              }
            }}
            title={isAdmin ? 'Toggle Kill Switch' : 'Admin required'}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '5px 12px',
              borderRadius: 8,
              border: `1px solid ${killSwitch.active ? 'rgba(248, 68, 90, 0.45)' : 'rgba(16, 185, 129, 0.35)'}`,
              background: killSwitch.active
                ? 'rgba(248, 68, 90, 0.12)'
                : 'rgba(16, 185, 129, 0.08)',
              color: killSwitch.active ? '#f84558' : '#10b981',
              cursor: isAdmin ? 'pointer' : 'default',
              fontSize: 10,
              fontWeight: 700,
              fontFamily: 'var(--font-mono)',
              letterSpacing: '0.04em',
              transition: 'all 0.2s ease',
              boxShadow: killSwitch.active ? '0 0 12px rgba(248, 68, 90, 0.2)' : 'none',
            }}
          >
            <Power size={12} />
            KILL SWITCH: {killSwitch.active ? 'HALTED' : 'ARMED'}
          </button>

          {/* User Profile */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 9,
            padding: '4px 10px 4px 5px',
            borderRadius: 999,
            background: 'rgba(255, 255, 255, 0.04)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
          }}>
            <div style={{
              width: 27,
              height: 27,
              borderRadius: '50%',
              background: `${roleColor}1a`,
              border: `1px solid ${roleColor}60`,
              color: roleColor,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 700,
              fontSize: 11,
              fontFamily: 'var(--font-mono)',
            }}>
              {(user?.username || 'U')[0].toUpperCase()}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: '#ffffff' }}>
                {user?.username || 'Commander'}
              </span>
              <span style={{ fontSize: 9, fontFamily: 'var(--font-mono)', color: roleColor, fontWeight: 600, letterSpacing: '0.03em', marginTop: 2 }}>
                {user?.role || 'VIEWER'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => logout()}
              title="Sign Out"
              style={{
                background: 'rgba(255, 255, 255, 0.06)',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                padding: '5px 6px',
                marginLeft: 1,
                borderRadius: 7,
                display: 'flex',
                alignItems: 'center',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = '#f84558'
                e.currentTarget.style.background = 'rgba(248, 68, 90, 0.12)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = 'var(--text-muted)'
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.06)'
              }}
            >
              <LogOut size={13} />
            </button>
          </div>
        </div>
      </header>

      {/* ── Main Container ── */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden', position: 'relative', zIndex: 1 }}>
        {/* Mobile backdrop */}
        {isMobileNavOpen && (
          <div
            className="enclave-sidebar-backdrop"
            onClick={() => setIsMobileNavOpen(false)}
            aria-hidden="true"
          />
        )}

        {/* ── Sidebar Navigation ── */}
        <aside
          className={`enclave-sidebar ${isMobileNavOpen ? 'open' : ''}`}
          style={{
            width: 220,
            background: 'rgba(6, 9, 17, 0.97)',
            backdropFilter: 'blur(24px)',
            WebkitBackdropFilter: 'blur(24px)',
            borderRight: '1px solid rgba(255, 255, 255, 0.06)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            overflowY: 'auto',
            padding: '14px 8px',
          }}
        >
          <nav>
            {/* COMMAND CENTER */}
            <NavSection label="Command Center">
              <NavItem to="/overview" icon={<LayoutDashboard size={14} />} label="Security Dashboard" color="#6366f1" />
              <NavItem to="/posture" icon={<ShieldCheck size={14} />} label="Security Posture" color="#38bdf8" />
            </NavSection>

            {/* CLOUD INVENTORY */}
            <NavSection label="Cloud Inventory">
              <NavItem to="/assets" icon={<Layers size={14} />} label="Asset Inventory" color="#a78bfa" />
            </NavSection>

            {/* DETECTION & INTEL */}
            <NavSection label="Detection & Intel">
              <NavItem to="/findings" icon={<AlertTriangle size={14} />} label="Threat Findings" color="#f84558" />
              <NavItem to="/rules" icon={<BookOpen size={14} />} label="Detection Rules" color="#f59e0b" />
            </NavSection>

            {/* AUTONOMOUS DEFENSE */}
            <NavSection label="Autonomous Defense">
              <NavItem to="/ai-analyst" icon={<BrainCircuit size={14} />} label="AI Analyst" color="#c084fc" />
              <NavItem to="/remediation" icon={<Wrench size={14} />} label="Remediation Center" color="#34d399" />
            </NavSection>

            {/* OPERATIONS & SYSTEM */}
            <NavSection label="Operations & System">
              <NavItem to="/scans" icon={<Scan size={14} />} label="Scan Engine" color="#06b6d4" />
              <NavItem to="/settings" icon={<Settings size={14} />} label="System Settings" color="#94a3b8" />
            </NavSection>
          </nav>

          {/* Sidebar Status Card */}
          <div style={{
            marginTop: 12,
            padding: '12px 12px',
            borderRadius: 12,
            background: 'linear-gradient(145deg, rgba(56, 189, 248, 0.07) 0%, rgba(99, 102, 241, 0.05) 100%)',
            border: '1px solid rgba(56, 189, 248, 0.15)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 5 }}>
              <Sparkles size={13} style={{ color: '#38bdf8' }} />
              <span style={{ fontSize: 11, fontWeight: 700, color: '#ffffff' }}>System Status</span>
            </div>
            <div style={{ fontSize: 10, color: 'var(--text-muted)', lineHeight: 1.5 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <span className="status-dot healthy" />
                <span>API: {health?.status === 'healthy' ? 'Online' : 'Standby'}</span>
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 3 }}>
                <span className="status-dot" style={{ background: killSwitch.active ? '#f84558' : '#10b981' }} />
                <span>Remediation: {killSwitch.active ? 'Halted' : 'Armed'}</span>
              </span>
            </div>
          </div>
        </aside>

        {/* ── Main Content Viewport ── */}
        <main style={{
          flex: 1,
          overflowY: 'auto',
          background: 'transparent',
          display: 'flex',
          flexDirection: 'column',
        }}>
          <div style={{ flex: 1, padding: '22px 26px', maxWidth: 1600, width: '100%', margin: '0 auto' }}>
            <Outlet />
          </div>

          {/* ── Status Bar ── */}
          <footer style={{
            height: 30,
            background: 'rgba(6, 9, 17, 0.95)',
            borderTop: '1px solid rgba(255, 255, 255, 0.06)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 18px',
            fontSize: 10,
            fontFamily: 'var(--font-mono)',
            color: 'var(--text-muted)',
            flexShrink: 0,
            letterSpacing: '0.02em',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <span style={{
                  width: 5,
                  height: 5,
                  borderRadius: '50%',
                  background: health?.status === 'healthy' ? '#10b981' : '#f59e0b',
                  display: 'block',
                  ...(health?.status === 'healthy' ? {} : {}),
                }} />
                SQLITE: {health?.status === 'healthy' ? 'CONNECTED' : 'STANDBY'}
              </span>
              <span>POLICY ENGINE: ACTIVE</span>
              <span>ENCLAVE: ISOLATED</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
              <span>ROLE: {user?.role || 'VIEWER'}</span>
              <span>
                KILL SWITCH:{' '}
                <strong style={{ color: killSwitch.active ? '#f84558' : '#10b981' }}>
                  {killSwitch.active ? 'HALTED' : 'READY'}
                </strong>
              </span>
              <span>{currentTime.toLocaleTimeString('en-US', { hour12: false })}</span>
            </div>
          </footer>
        </main>
      </div>

      {/* Command Palette */}
      <CommandPalette isOpen={isCommandPaletteOpen} onClose={() => setIsCommandPaletteOpen(false)} />

      {/* Kill Switch Modal */}
      <Modal
        isOpen={isKillSwitchModalOpen}
        onClose={() => setIsKillSwitchModalOpen(false)}
        title={killSwitch.active ? 'RESTORE AUTO-REMEDIATION' : 'EMERGENCY HALT — ACTIVATE KILL SWITCH'}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13, lineHeight: 1.6 }}>
            {killSwitch.active
              ? 'Deactivating the kill switch restores automated remediation and policy execution across all cloud environments.'
              : 'CRITICAL: Activating the kill switch immediately halts all automated remediation, plan approvals, and policy execution.'}
          </p>

          <div>
            <label style={{ display: 'block', fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Operational Justification (required)
            </label>
            <textarea
              rows={3}
              value={killSwitchReason}
              onChange={(e) => setKillSwitchReason(e.target.value)}
              placeholder="Provide reason for audit trail recording..."
              style={{
                width: '100%',
                padding: '10px 12px',
                borderRadius: 8,
                border: `1px solid ${killSwitchError ? 'rgba(248, 68, 90, 0.5)' : 'rgba(255, 255, 255, 0.12)'}`,
                backgroundColor: 'rgba(8, 12, 22, 0.9)',
                color: '#ffffff',
                fontSize: 13,
                outline: 'none',
                resize: 'vertical',
                fontFamily: 'var(--font-sans)',
              }}
            />
          </div>

          {killSwitchError && (
            <div style={{
              padding: '8px 12px',
              borderRadius: 7,
              background: 'rgba(248, 68, 90, 0.12)',
              border: '1px solid rgba(248, 68, 90, 0.35)',
              color: '#f84558',
              fontSize: 12,
            }}>
              {killSwitchError}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 4 }}>
            <button
              type="button"
              onClick={() => setIsKillSwitchModalOpen(false)}
              style={{
                padding: '8px 16px',
                borderRadius: 8,
                border: '1px solid rgba(255, 255, 255, 0.12)',
                background: 'transparent',
                color: 'var(--text-secondary)',
                cursor: 'pointer',
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleToggleKillSwitch}
              disabled={isUpdatingKillSwitch}
              style={{
                padding: '8px 18px',
                borderRadius: 8,
                border: 'none',
                background: killSwitch.active
                  ? 'linear-gradient(135deg, #059669 0%, #10b981 100%)'
                  : 'linear-gradient(135deg, #e11d48 0%, #f84558 100%)',
                color: '#ffffff',
                cursor: isUpdatingKillSwitch ? 'wait' : 'pointer',
                fontSize: 12,
                fontWeight: 700,
                fontFamily: 'var(--font-mono)',
                opacity: isUpdatingKillSwitch ? 0.7 : 1,
                letterSpacing: '0.03em',
              }}
            >
              {isUpdatingKillSwitch ? 'Updating...' : killSwitch.active ? 'RESTORE AUTOMATION' : 'ACTIVATE EMERGENCY HALT'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

/* ── NavSection Component ── */
const NavSection: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div style={{ marginBottom: 18 }}>
    <div style={{
      fontSize: 9,
      fontWeight: 700,
      letterSpacing: '0.1em',
      padding: '4px 10px 5px',
      color: 'rgba(100, 116, 139, 0.8)',
      fontFamily: 'var(--font-mono)',
      textTransform: 'uppercase',
    }}>
      {label}
    </div>
    <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>{children}</div>
  </div>
)

/* ── NavItem Component ── */
const NavItem: React.FC<{
  to: string
  icon: React.ReactNode
  label: string
  color?: string
}> = ({ to, icon, label, color = 'var(--text-muted)' }) => (
  <NavLink
    to={to}
    style={({ isActive }) => ({
      display: 'flex',
      alignItems: 'center',
      gap: 9,
      padding: '7px 10px',
      borderRadius: 8,
      textDecoration: 'none',
      fontSize: 12,
      fontWeight: isActive ? 600 : 400,
      color: isActive ? '#ffffff' : 'var(--text-secondary)',
      background: isActive
        ? 'rgba(56, 189, 248, 0.09)'
        : 'transparent',
      border: isActive
        ? '1px solid rgba(56, 189, 248, 0.18)'
        : '1px solid transparent',
      transition: 'all 0.15s ease',
      position: 'relative',
    })}
    onMouseEnter={(e) => {
      const el = e.currentTarget
      if (!el.getAttribute('aria-current')) {
        el.style.background = 'rgba(255, 255, 255, 0.04)'
        el.style.color = '#ffffff'
      }
    }}
    onMouseLeave={(e) => {
      const el = e.currentTarget
      if (!el.getAttribute('aria-current')) {
        el.style.background = 'transparent'
        el.style.color = 'var(--text-secondary)'
      }
    }}
  >
    {({ isActive }) => (
      <>
        <span style={{
          color: isActive ? (color || '#38bdf8') : color,
          display: 'flex',
          alignItems: 'center',
          opacity: isActive ? 1 : 0.7,
          transition: 'opacity 0.15s ease',
          flexShrink: 0,
        }}>
          {icon}
        </span>
        <span style={{ flex: 1, letterSpacing: '-0.01em' }}>{label}</span>
        {isActive && (
          <span style={{
            width: 4,
            height: 4,
            borderRadius: '50%',
            background: '#38bdf8',
            flexShrink: 0,
          }} />
        )}
      </>
    )}
  </NavLink>
)

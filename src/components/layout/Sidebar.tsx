'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Inbox,
  FlaskConical,
  ScrollText,
  SlidersHorizontal,
  type LucideIcon,
} from 'lucide-react';

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

const sections: NavSection[] = [
  {
    title: 'Operations',
    items: [
      { href: '/', label: 'KPIs', icon: LayoutDashboard },
      { href: '/queue', label: 'Queue', icon: Inbox },
    ],
  },
  {
    title: 'Analysis',
    items: [
      { href: '/simulation', label: 'Simulation', icon: FlaskConical },
    ],
  },
  {
    title: 'Governance',
    items: [
      { href: '/audit', label: 'Audit Log', icon: ScrollText },
      { href: '/policy', label: 'Policy', icon: SlidersHorizontal },
    ],
  },
];

const ROLES = ['OPS_ADMIN', 'OPS_USER', 'VIEWER', 'AUDITOR'];

function readCookie(name: string) {
  if (typeof document === 'undefined') return null;
  const m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
  return m ? decodeURIComponent(m[1]) : null;
}

export default function Sidebar() {
  const pathname = usePathname();
  const [role, setRole] = useState('OPS_ADMIN');

  useEffect(() => {
    const r = readCookie('role');
    if (r && ROLES.includes(r)) setRole(r);
  }, []);

  function handleRoleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const v = e.target.value;
    setRole(v);
    document.cookie = `role=${encodeURIComponent(v)}; path=/; max-age=2592000`;
  }

  return (
    <aside
      style={{
        width: 220,
        flexShrink: 0,
        background: 'linear-gradient(180deg, #0a0a1e 0%, #0d0d28 100%)',
        borderRight: '1px solid var(--border)',
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        position: 'sticky',
        top: 0,
      }}
    >
      {/* Logo + Agent Active */}
      <div style={{ padding: '18px 16px 14px', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              background: 'linear-gradient(135deg, #3b82f6, #6366f1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 14,
              fontWeight: 800,
              color: 'white',
              letterSpacing: '-0.04em',
              flexShrink: 0,
              boxShadow: '0 0 0 1px rgba(99,102,241,0.4), 0 4px 12px rgba(99,102,241,0.3)',
            }}
          >
            B
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--navy)', letterSpacing: '-0.02em', lineHeight: 1.2 }}>
              boots
            </div>
            <div style={{ fontSize: 10, color: 'var(--text-muted)', letterSpacing: '0.03em' }}>
              Ireland · Ops Console
            </div>
          </div>
        </div>

        {/* Agent Active indicator */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          padding: '5px 8px',
          borderRadius: 6,
          background: 'rgba(16,185,129,0.1)',
          border: '1px solid rgba(16,185,129,0.2)',
        }}>
          <span style={{
            display: 'inline-block',
            width: 7,
            height: 7,
            borderRadius: '50%',
            background: '#10b981',
            animation: 'pulse-dot 2s ease infinite',
            boxShadow: '0 0 6px #10b981',
            flexShrink: 0,
          }} />
          <span style={{ fontSize: 10, fontWeight: 700, color: '#6ee7b7', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
            Agent Active
          </span>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: '12px 10px', overflowY: 'auto' }}>
        {sections.map((section) => (
          <div key={section.title} style={{ marginBottom: 20 }}>
            <div style={{
              fontSize: 9,
              fontWeight: 700,
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              color: 'var(--text-muted)',
              padding: '0 10px',
              marginBottom: 4,
            }}>
              {section.title}
            </div>

            {section.items.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === '/'
                  ? pathname === '/'
                  : pathname === item.href || pathname.startsWith(item.href + '/');

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '8px 10px',
                    borderRadius: 8,
                    marginBottom: 1,
                    background: isActive ? 'rgba(59,130,246,0.15)' : 'transparent',
                    border: `1px solid ${isActive ? 'rgba(59,130,246,0.3)' : 'transparent'}`,
                    color: isActive ? '#93c5fd' : 'var(--muted)',
                    fontSize: 13,
                    fontWeight: isActive ? 600 : 500,
                    textDecoration: 'none',
                    transition: 'all 0.15s ease',
                  }}
                  onMouseEnter={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.background = 'rgba(255,255,255,0.04)';
                      e.currentTarget.style.color = 'var(--navy)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.background = 'transparent';
                      e.currentTarget.style.color = 'var(--muted)';
                    }
                  }}
                >
                  <Icon size={15} style={{ opacity: isActive ? 1 : 0.55, flexShrink: 0 }} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Role selector */}
      <div style={{ padding: '12px 14px', borderTop: '1px solid var(--border)' }}>
        <div style={{
          fontSize: 9,
          fontWeight: 700,
          letterSpacing: '0.1em',
          textTransform: 'uppercase',
          color: 'var(--text-muted)',
          marginBottom: 6,
        }}>
          Active Role
        </div>
        <select
          value={role}
          onChange={handleRoleChange}
          style={{
            width: '100%',
            padding: '6px 10px',
            borderRadius: 6,
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid var(--border2)',
            color: 'var(--muted)',
            fontSize: 12,
            fontWeight: 500,
            cursor: 'pointer',
            fontFamily: 'var(--font)',
            outline: 'none',
          }}
        >
          {ROLES.map((r) => (
            <option key={r} value={r} style={{ background: '#181836' }}>
              {r.replace('_', ' ')}
            </option>
          ))}
        </select>
      </div>
    </aside>
  );
}

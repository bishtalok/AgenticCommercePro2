'use client';

import { useEffect, useState } from 'react';
import type { Role } from '@/lib/types';

const ROLES: Role[] = ['OPS_ADMIN', 'OPS_USER', 'VIEWER', 'AUDITOR'];

function readCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
  return match ? decodeURIComponent(match[1]) : null;
}

function writeCookie(name: string, value: string) {
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=2592000`;
}

export default function RoleSelector() {
  const [role, setRole] = useState<Role>('OPS_ADMIN');

  useEffect(() => {
    const r = readCookie('role') as Role | null;
    if (r && ROLES.includes(r)) setRole(r);
  }, []);

  function handleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const v = e.target.value as Role;
    setRole(v);
    writeCookie('role', v);
  }

  return (
    <select
      value={role}
      onChange={handleChange}
      aria-label="Active role"
      className="px-2.5 py-1 text-[12px] font-medium bg-white border outline-none cursor-pointer transition"
      style={{
        borderColor: 'var(--border)',
        borderRadius: 'var(--radius)',
        color: 'var(--navy)',
      }}
    >
      {ROLES.map((r) => (
        <option key={r} value={r}>
          {r.replace('_', ' ')}
        </option>
      ))}
    </select>
  );
}

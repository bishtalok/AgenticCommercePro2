import './globals.css';
import type { Metadata } from 'next';
import Sidebar from '@/components/layout/Sidebar';
import TopBar from '@/components/layout/TopBar';
import TickerBar from '@/components/layout/TickerBar';

export const metadata: Metadata = {
  title: 'Boots ROI Ops Console',
  description: 'Agent-Driven Substitution & Fulfilment Decisioning',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: 'var(--bg)', color: 'var(--navy)' }}>
        <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
          <Sidebar />
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <TopBar />
            <TickerBar />
            <main style={{ flex: 1, overflowY: 'auto', padding: '28px 32px' }}>
              {children}
            </main>
          </div>
        </div>
      </body>
    </html>
  );
}

'use client';

import { cn } from '@/lib/cn';

export interface Column<T> {
  key: string;
  header: string;
  align?: 'left' | 'right' | 'center';
  width?: string;
  render: (row: T) => React.ReactNode;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  emptyState?: React.ReactNode;
}

export default function DataTable<T>({
  columns,
  rows,
  rowKey,
  onRowClick,
  emptyState,
}: DataTableProps<T>) {
  if (rows.length === 0 && emptyState) {
    return <>{emptyState}</>;
  }

  return (
    <div
      style={{
        background: 'var(--surface2)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius-lg)',
        overflow: 'hidden',
      }}
    >
      <table className="w-full">
        <thead>
          <tr style={{ background: 'var(--surface)' }}>
            {columns.map((col) => (
              <th
                key={col.key}
                className="uppercase-label px-4 py-3 text-left"
                style={{
                  textAlign: col.align ?? 'left',
                  width: col.width,
                  borderBottom: `1px solid var(--border)`,
                }}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr
              key={rowKey(row)}
              onClick={() => onRowClick?.(row)}
              className={cn(
                'transition-colors',
                onRowClick && 'cursor-pointer hover:bg-[var(--sky)]',
              )}
              style={{
                borderBottom:
                  i === rows.length - 1 ? 'none' : `1px solid var(--border)`,
              }}
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  className="px-4 py-[13px] text-[13px]"
                  style={{ textAlign: col.align ?? 'left', color: 'var(--navy)' }}
                >
                  {col.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

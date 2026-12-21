import type { ReactNode } from 'react';

export interface Column<Row> {
  key: string;
  label: string;
  /** Numbers, money and counts align right with tabular figures so digits line up. */
  align?: 'left' | 'right';
  render: (row: Row) => ReactNode;
}

/**
 * One table for every list. Phones: each row is a labelled box (no sideways scroll).
 * From `sm` up: a real table, columns aligned the same in header and cells. Styles: `.data-table` in global.css.
 */
export function DataTable<Row>({ caption, columns, rows, rowKey, empty }: {
  caption: string; columns: Column<Row>[]; rows: Row[]; rowKey: (row: Row) => string | number; empty: ReactNode;
}) {
  return (
    <table className="data-table">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr>{columns.map((c) => <th key={c.key} scope="col" data-align={c.align ?? 'left'}>{c.label}</th>)}</tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={rowKey(row)}>
            {columns.map((c) => <td key={c.key} data-label={c.label} data-align={c.align ?? 'left'}>{c.render(row)}</td>)}
          </tr>
        ))}
        {rows.length === 0 && <tr><td colSpan={columns.length} data-empty="">{empty}</td></tr>}
      </tbody>
    </table>
  );
}

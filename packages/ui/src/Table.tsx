import React from 'react';

export interface TableProps extends React.TableHTMLAttributes<HTMLTableElement> {}

export const Table: React.FC<TableProps> = ({ className, style, children, ...rest }) => {
  return (
    <div style={{ width: '100%', overflowX: 'auto' }}>
      <table
        className={className}
        style={{
          width: '100%',
          borderCollapse: 'collapse',
          fontFamily: 'var(--jobinn-font-sans)',
          fontSize: '0.875rem',
          color: 'var(--jobinn-color-fg)',
          ...style,
        }}
        {...rest}
      >
        {children}
      </table>
    </div>
  );
};

export interface TableHeaderProps extends React.HTMLAttributes<HTMLTableSectionElement> {}

export const TableHeader: React.FC<TableHeaderProps> = ({
  className,
  style,
  children,
  ...rest
}) => {
  return (
    <thead
      className={className}
      style={{
        borderBottom: '1px solid var(--jobinn-color-border)',
        ...style,
      }}
      {...rest}
    >
      {children}
    </thead>
  );
};

export interface TableBodyProps extends React.HTMLAttributes<HTMLTableSectionElement> {}

export const TableBody: React.FC<TableBodyProps> = ({
  className,
  style,
  children,
  ...rest
}) => {
  return (
    <tbody className={className} style={style} {...rest}>
      {children}
    </tbody>
  );
};

export interface TableRowProps extends React.HTMLAttributes<HTMLTableRowElement> {}

export const TableRow: React.FC<TableRowProps> = ({
  className,
  style,
  children,
  ...rest
}) => {
  return (
    <tr
      className={className}
      style={{
        borderBottom: '1px solid var(--jobinn-color-border)',
        ...style,
      }}
      {...rest}
    >
      {children}
    </tr>
  );
};

export interface TableHeadProps extends React.ThHTMLAttributes<HTMLTableCellElement> {}

export const TableHead: React.FC<TableHeadProps> = ({
  className,
  style,
  children,
  ...rest
}) => {
  return (
    <th
      className={className}
      style={{
        height: 'var(--jobinn-space-10)',
        padding: 'var(--jobinn-space-3) var(--jobinn-space-4)',
        textAlign: 'left',
        verticalAlign: 'middle',
        fontSize: '0.75rem',
        fontWeight: 500,
        letterSpacing: '0.04em',
        textTransform: 'uppercase',
        color: 'var(--jobinn-color-fg-muted)',
        whiteSpace: 'nowrap',
        ...style,
      }}
      {...rest}
    >
      {children}
    </th>
  );
};

export interface TableCellProps extends React.TdHTMLAttributes<HTMLTableCellElement> {}

export const TableCell: React.FC<TableCellProps> = ({
  className,
  style,
  children,
  ...rest
}) => {
  return (
    <td
      className={className}
      style={{
        padding: 'var(--jobinn-space-3) var(--jobinn-space-4)',
        verticalAlign: 'middle',
        color: 'var(--jobinn-color-fg)',
        ...style,
      }}
      {...rest}
    >
      {children}
    </td>
  );
};

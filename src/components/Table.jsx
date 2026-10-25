export function Table({ children, className = '' }) {
  return (
    <div
      className={`w-full overflow-x-auto rounded-xl border border-line bg-surface shadow-sm ${className}`}
    >
      <table className="w-full min-w-[640px] border-collapse text-left text-sm">
        {children}
      </table>
    </div>
  )
}

export function THead({ children }) {
  return <thead className="bg-surface-2">{children}</thead>
}

export function TBody({ children }) {
  return <tbody className="divide-y divide-line-soft">{children}</tbody>
}

export function TR({ children, className = '' }) {
  return <tr className={`transition-colors hover:bg-surface-2/70 ${className}`}>{children}</tr>
}

export function TH({ children, className = '' }) {
  return (
    <th
      className={`whitespace-nowrap px-4 py-3 text-xs font-semibold uppercase tracking-wide text-ink-3 ${className}`}
    >
      {children}
    </th>
  )
}

export function TD({ children, className = '' }) {
  return <td className={`px-4 py-3.5 align-middle text-ink-2 ${className}`}>{children}</td>
}

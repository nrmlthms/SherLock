'use client'

import { ReactNode } from 'react'

interface PanelProps {
  title: string
  subtitle?: string
  icon?: ReactNode
  actions?: ReactNode
  children: ReactNode
  className?: string
}

export default function Panel({ title, subtitle, icon, actions, children, className = '' }: PanelProps) {
  return (
    <div className={`bg-surface border border-borderSubtle rounded-lg overflow-hidden ${className}`}>
      <div className="border-b border-borderSubtle bg-background/40 px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          {icon && <span className="text-textSecondary">{icon}</span>}
          <h3 className="text-sm font-semibold text-textPrimary">{title}</h3>
          {subtitle && (
            <span className="text-xs text-textSecondary">{subtitle}</span>
          )}
        </div>
        {actions && <div>{actions}</div>}
      </div>
      <div className="p-3">
        {children}
      </div>
    </div>
  )
}

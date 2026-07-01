import { cn } from '@renderer/utils'
import { ComponentProps } from 'react'

export type MarkdownViewMode = 'edit' | 'preview'

type MarkdownViewModeToggleProps = Omit<ComponentProps<'div'>, 'onChange'> & {
  value: MarkdownViewMode
  onChange: (mode: MarkdownViewMode) => void
}

const modes: Array<{ label: string; value: MarkdownViewMode }> = [
  { label: 'Edit', value: 'edit' },
  { label: 'Preview', value: 'preview' }
]

export const MarkdownViewModeToggle = ({
  value,
  onChange,
  className,
  ...props
}: MarkdownViewModeToggleProps) => {
  return (
    <div
      role="group"
      aria-label="Markdown view mode"
      className={cn(
        'sticky top-0 z-10 flex justify-end border-b border-white/10 bg-zinc-900/95 px-4 py-2 backdrop-blur',
        className
      )}
      {...props}
    >
      <div className="inline-flex rounded-md border border-zinc-400/40 bg-zinc-950/50 p-0.5">
        {modes.map((mode) => (
          <button
            key={mode.value}
            type="button"
            aria-pressed={value === mode.value}
            onClick={() => onChange(mode.value)}
            className={cn(
              'h-7 px-3 text-xs font-medium text-zinc-300 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-500/80',
              {
                'bg-zinc-200 text-zinc-950': value === mode.value,
                'hover:bg-zinc-700/70': value !== mode.value
              }
            )}
          >
            {mode.label}
          </button>
        ))}
      </div>
    </div>
  )
}

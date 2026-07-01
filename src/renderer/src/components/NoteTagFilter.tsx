import { NoteTag } from './NoteTag'

type NoteTagFilterProps = {
  tags: string[]
  selectedTag: string | null
  onSelect: (tag: string | null) => void
}

export const NoteTagFilter = ({ tags, selectedTag, onSelect }: NoteTagFilterProps) => {
  if (!tags.length) return null

  return (
    <div className="mt-3 flex flex-wrap gap-1.5" aria-label="Filter notes by tag">
      <button
        type="button"
        onClick={() => onSelect(null)}
        aria-pressed={selectedTag == null}
        className="rounded-sm border border-zinc-500/50 px-1.5 py-0.5 text-xs text-zinc-300 transition-colors hover:bg-zinc-700/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-500/80"
      >
        All
      </button>
      {tags.map((tag) => (
        <button
          key={tag}
          type="button"
          onClick={() => onSelect(selectedTag === tag ? null : tag)}
          aria-pressed={selectedTag === tag}
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-500/80"
        >
          <NoteTag
            tag={tag}
            className={
              selectedTag === tag ? 'border-yellow-300 bg-yellow-400/20 text-yellow-100' : ''
            }
          />
        </button>
      ))}
    </div>
  )
}

import { cn } from '@renderer/utils'
import { ComponentProps } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

type MarkdownPreviewProps = ComponentProps<'article'> & {
  markdown: string
}

const isSafeLink = (href: string) => {
  try {
    const url = new URL(href)

    return ['http:', 'https:', 'mailto:'].includes(url.protocol)
  } catch {
    return href.startsWith('#') || href.startsWith('/')
  }
}

export const MarkdownPreview = ({ markdown, className, ...props }: MarkdownPreviewProps) => {
  return (
    <article
      className={cn(
        'min-h-screen max-w-none px-8 py-5 text-lg prose prose-invert prose-p:my-3 prose-p:leading-relaxed prose-headings:my-4 prose-blockquote:my-4 prose-ul:my-2 prose-ol:my-2 prose-li:my-0 prose-code:px-1 prose-code:text-red-500 prose-code:before:content-[""] prose-code:after:content-[""] prose-pre:border prose-pre:border-zinc-700 prose-pre:bg-zinc-950/60',
        className
      )}
      {...props}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href = '', children, ...linkProps }) => {
            const safeHref = isSafeLink(href) ? href : undefined

            return (
              <a
                href={safeHref}
                rel="noreferrer"
                target={safeHref ? '_blank' : undefined}
                {...linkProps}
              >
                {children}
              </a>
            )
          }
        }}
      >
        {markdown}
      </ReactMarkdown>
    </article>
  )
}

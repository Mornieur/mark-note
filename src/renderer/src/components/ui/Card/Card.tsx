import { cn } from '@renderer/utils'
import { ComponentProps, ElementType } from 'react'

export type CardProps<TElement extends ElementType = 'div'> = {
  as?: TElement
} & ComponentProps<TElement>

export const Card = <TElement extends ElementType = 'div'>({
  as,
  className,
  ...props
}: CardProps<TElement>) => {
  const Component = as ?? 'div'

  return (
    <Component className={cn('rounded-md transition-colors duration-75', className)} {...props} />
  )
}

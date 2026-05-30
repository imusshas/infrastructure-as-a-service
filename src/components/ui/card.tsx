import * as React from 'react'

const CardRoot = React.forwardRef<
  HTMLElement,
  React.HTMLAttributes<HTMLElement>
>(({ className = '', ...props }, ref) => (
  <article
    ref={ref}
    className={`border-border bg-surface focus-within:ring-primary focus-within:border-primary relative flex flex-col rounded-2xl border shadow-sm focus-within:ring-2 ${className}`.trim()}
    {...props}
  />
))
CardRoot.displayName = 'Card'

const CardHeader = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className = '', ...props }, ref) => (
  <div
    ref={ref}
    className={`flex flex-col space-y-1.5 p-6 pb-4 ${className}`.trim()}
    {...props}
  />
))
CardHeader.displayName = 'Card.Header'

const CardTitle = React.forwardRef<
  HTMLHeadingElement,
  React.HTMLAttributes<HTMLHeadingElement>
>(({ className = '', ...props }, ref) => (
  <h3
    ref={ref}
    className={`text-xl leading-none font-semibold tracking-tight [&>a]:before:absolute [&>a]:before:inset-0 [&>a]:focus:outline-none ${className}`.trim()}
    {...props}
  />
))
CardTitle.displayName = 'Card.Title'

const CardDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className = '', ...props }, ref) => (
  <p
    ref={ref}
    className={`text-foreground-secondary text-sm ${className}`.trim()}
    {...props}
  />
))
CardDescription.displayName = 'Card.Description'

const CardContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className = '', ...props }, ref) => (
  <div
    ref={ref}
    className={`flex-1 p-6 pt-0 ${className}`.trim()}
    {...props}
  />
))
CardContent.displayName = 'Card.Content'

const CardFooter = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className = '', ...props }, ref) => (
  <div
    ref={ref}
    className={`relative z-10 flex items-center p-6 pt-0 ${className}`.trim()}
    {...props}
  />
))
CardFooter.displayName = 'Card.Footer'

type CardComponent = typeof CardRoot & {
  Header: typeof CardHeader
  Title: typeof CardTitle
  Description: typeof CardDescription
  Content: typeof CardContent
  Footer: typeof CardFooter
}

const Card = CardRoot as CardComponent

Card.Header = CardHeader
Card.Title = CardTitle
Card.Description = CardDescription
Card.Content = CardContent
Card.Footer = CardFooter

export { Card }

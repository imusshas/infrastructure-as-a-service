'use client'

import * as DialogPrimitive from '@radix-ui/react-dialog'
import * as React from 'react'

const Drawer = ({
  children,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Root>) => (
  <DialogPrimitive.Root {...props}>
    <style
      dangerouslySetInnerHTML={{
        __html: `
      @keyframes drawerIn {
        from { transform: translateX(100%); }
        to { transform: translateX(0); }
      }
      @keyframes drawerOut {
        from { transform: translateX(0); }
        to { transform: translateX(100%); }
      }
      @keyframes fadeIn {
        from { opacity: 0; }
        to { opacity: 1; }
      }
      @keyframes fadeOut {
        from { opacity: 1; }
        to { opacity: 0; }
      }
      
      .drawer-overlay[data-state="open"] { animation: fadeIn 0.4s ease forwards; }
      .drawer-overlay[data-state="closed"] { animation: fadeOut 0.4s ease forwards; }
      .drawer-content[data-state="open"] { animation: drawerIn 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
      .drawer-content[data-state="closed"] { animation: drawerOut 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
    `,
      }}
    />
    {children}
  </DialogPrimitive.Root>
)

const DrawerTrigger = DialogPrimitive.Trigger
const DrawerPortal = DialogPrimitive.Portal
const DrawerClose = DialogPrimitive.Close

const DrawerOverlay = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className = '', ...props }, ref) => (
  <DialogPrimitive.Overlay
    ref={ref}
    className={`drawer-overlay fixed inset-0 z-50 bg-black/40 backdrop-blur-sm ${className}`.trim()}
    {...props}
  />
))
DrawerOverlay.displayName = DialogPrimitive.Overlay.displayName

const DrawerContent = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content>
>(({ className = '', children, ...props }, ref) => (
  <DrawerPortal>
    <DrawerOverlay />
    <DialogPrimitive.Content
      ref={ref}
      className={`drawer-content bg-surface border-border fixed inset-y-0 right-0 z-50 flex w-full max-w-sm flex-col border-l p-6 shadow-2xl focus:outline-none ${className}`.trim()}
      {...props}>
      {children}
    </DialogPrimitive.Content>
  </DrawerPortal>
))
DrawerContent.displayName = DialogPrimitive.Content.displayName

const DrawerHeader = ({
  className = '',
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={`mb-6 flex items-center justify-between ${className}`.trim()}
    {...props}
  />
)
DrawerHeader.displayName = 'DrawerHeader'

const DrawerFooter = ({
  className = '',
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={`mt-auto flex justify-end gap-3 ${className}`.trim()}
    {...props}
  />
)
DrawerFooter.displayName = 'DrawerFooter'

const DrawerTitle = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className = '', ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={`text-foreground text-lg font-semibold ${className}`.trim()}
    {...props}
  />
))
DrawerTitle.displayName = DialogPrimitive.Title.displayName

const DrawerDescription = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className = '', ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={`text-foreground-secondary mb-4 text-sm ${className}`.trim()}
    {...props}
  />
))
DrawerDescription.displayName = DialogPrimitive.Description.displayName

export {
  Drawer,
  DrawerPortal,
  DrawerOverlay,
  DrawerTrigger,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerFooter,
  DrawerTitle,
  DrawerDescription,
}

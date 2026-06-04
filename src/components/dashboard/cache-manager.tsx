'use client'

import { useState } from 'react'

import { deleteCacheFiles } from '@/actions/compute'
import { CacheFile } from '@/components/dashboard/types'
import { Button } from '@/components/ui/button'
import {
  Drawer,
  DrawerTrigger,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerClose,
  DrawerDescription,
  DrawerFooter,
} from '@/components/ui/drawer'

export type CacheManagerProps = {
  disabled: boolean
}

export const CacheManager = ({ disabled }: CacheManagerProps) => {
  const [open, setOpen] = useState(false)
  const [cacheFiles, setCacheFiles] = useState<CacheFile[]>([])
  const [selectedCache, setSelectedCache] = useState<Set<string>>(new Set())

  const handleOpenCache = (isOpen: boolean) => {
    if (isOpen) {
      fetch('/api/cache')
        .then((res) => res.json())
        .then((files) => {
          setCacheFiles(files)
          setSelectedCache(new Set())
        })
        .catch(() => {
          return
        })
    }
    setOpen(isOpen)
  }

  const executeDeleteCache = async () => {
    if (selectedCache.size === 0) {
      return
    }
    if (
      window.confirm(
        `Delete ${selectedCache.size} selected file(s)? This cannot be undone.`,
      )
    ) {
      await deleteCacheFiles(Array.from(selectedCache))
      setSelectedCache(new Set())
      setOpen(false)
    }
  }

  return (
    <Drawer
      open={open}
      onOpenChange={handleOpenCache}>
      <DrawerTrigger asChild>
        <Button
          variant="glass"
          shape="capsule"
          disabled={disabled}>
          Manage AMIs
        </Button>
      </DrawerTrigger>
      <DrawerContent
        onOpenAutoFocus={(e) => e.preventDefault()}
        onCloseAutoFocus={(e) => e.preventDefault()}>
        <DrawerHeader>
          <DrawerTitle>Manage Cached AMIs</DrawerTitle>
          <DrawerClose asChild>
            <Button
              variant="glass"
              size="icon"
              shape="rounded"
              aria-label="Close menu">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </Button>
          </DrawerClose>
        </DrawerHeader>

        <DrawerDescription>Select AMI files to delete:</DrawerDescription>

        <div className="bg-surface-inset border-border/50 mb-6 flex-1 overflow-y-auto rounded-xl border p-4">
          {cacheFiles.length === 0 ? (
            <p className="text-foreground-secondary text-sm">
              No cached AMIs found on disk.
            </p>
          ) : (
            cacheFiles.map((f) => (
              <label
                key={f.name}
                className="mb-3 flex cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  className="accent-error bg-surface border-border h-5 w-5 shrink-0 rounded"
                  checked={selectedCache.has(f.name)}
                  onChange={(e) => {
                    const newSet = new Set(selectedCache)
                    if (e.target.checked) {
                      newSet.add(f.name)
                    } else {
                      newSet.delete(f.name)
                    }
                    setSelectedCache(newSet)
                  }}
                />
                <span className="text-foreground font-mono text-xs break-all">
                  {f.name} ({f.sizeMb} MB)
                </span>
              </label>
            ))
          )}
        </div>

        <DrawerFooter>
          <DrawerClose asChild>
            <Button
              variant="secondary"
              shape="capsule">
              Cancel
            </Button>
          </DrawerClose>
          <Button
            intent="error"
            shape="capsule"
            onClick={executeDeleteCache}
            disabled={selectedCache.size === 0}>
            Delete Selected
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  )
}

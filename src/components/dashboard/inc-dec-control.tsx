'use client'

import { Dispatch, SetStateAction } from 'react'

import { Button } from '@/components/ui/button'

export type CartControlProps = {
  label: string
  minMaxLabel: string
  value: number
  setter: Dispatch<SetStateAction<number>>
  min: number
  max: number
  step: number
  format: (val: number) => string | number
  isLocked: boolean
}

export const IncDecControl = ({
  label,
  minMaxLabel,
  value,
  setter,
  min,
  max,
  step,
  format,
  isLocked,
}: CartControlProps) => {
  const decrement = () =>
    setter((prev: number) => {
      let n = Math.max(min, prev - step)
      if (step === 4) {
        n = Math.round(n / 4) * 4
      }
      return n
    })

  const increment = () =>
    setter((prev: number) => {
      let n = Math.min(max, prev + step)
      if (step === 4) {
        n = Math.round(n / 4) * 4
      }
      return n
    })

  return (
    <article className="flex w-full flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
      <div className="flex flex-col gap-0.5">
        <span className="text-foreground text-sm font-medium">{label}</span>
        <span className="text-foreground-secondary text-xs">{minMaxLabel}</span>
      </div>
      <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-start">
        <Button
          size="icon"
          shape="circle"
          variant="glass-clear"
          onClick={decrement}
          disabled={isLocked || value <= min}
          aria-label="Decrease value">
          －
        </Button>
        <div className="bg-surface-raised border-border text-foreground flex h-10 w-full flex-1 items-center justify-center rounded-full border text-sm font-semibold sm:w-24">
          {format(value)}
        </div>
        <Button
          size="icon"
          shape="circle"
          variant="glass-clear"
          onClick={increment}
          disabled={isLocked || value >= max}
          aria-label="Increase value">
          ＋
        </Button>
      </div>
    </article>
  )
}

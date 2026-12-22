import * as TooltipPrimitive from '@radix-ui/react-tooltip'
import type { ReactNode } from 'react'

export const TooltipProvider = TooltipPrimitive.Provider
export function Tip({ label, children }: { label: string; children: ReactNode }) {
  return <TooltipPrimitive.Root>
    <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
    <TooltipPrimitive.Portal><TooltipPrimitive.Content sideOffset={7} className="z-[100] rounded-md bg-[#20251f] px-2.5 py-1.5 text-xs font-medium text-white shadow-lg">{label}<TooltipPrimitive.Arrow className="fill-[#20251f]" /></TooltipPrimitive.Content></TooltipPrimitive.Portal>
  </TooltipPrimitive.Root>
}

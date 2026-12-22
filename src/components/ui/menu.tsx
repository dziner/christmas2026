import * as Dropdown from '@radix-ui/react-dropdown-menu'
import type { ReactNode } from 'react'
import { cn } from '../../lib/utils'
export const Menu = Dropdown.Root
export const MenuTrigger = Dropdown.Trigger
export function MenuContent({ children, className, align = 'end' }: { children: ReactNode; className?: string; align?: 'start'|'center'|'end' }) {
  return <Dropdown.Portal><Dropdown.Content align={align} sideOffset={6} className={cn('z-[100] min-w-[180px] rounded-xl border border-border bg-background p-1.5 text-foreground shadow-xl', className)}>{children}</Dropdown.Content></Dropdown.Portal>
}
export function MenuItem({ children, ...props }: React.ComponentProps<typeof Dropdown.Item>) {
  return <Dropdown.Item {...props} className={cn('flex cursor-pointer select-none items-center gap-3 rounded-lg px-3 py-2.5 text-sm outline-none data-[highlighted]:bg-muted data-[disabled]:opacity-40 [&_svg]:size-[17px]',props.className)}>{children}</Dropdown.Item>
}
export const MenuSeparator = () => <Dropdown.Separator className="my-1 h-px bg-border" />

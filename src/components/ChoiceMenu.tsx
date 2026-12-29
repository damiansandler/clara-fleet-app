import { Check } from 'lucide-react'
import { DropdownMenu } from 'radix-ui'
import type { ReactNode } from 'react'

export interface Choice {
  value: string
  name: string
  lang?: string
  about?: string
  /** Why it can't be chosen */
  off?: string
}

/** A button that opens a short list to choose one. `children` is the button. */
export function ChoiceMenu(props: { children: ReactNode; value: string; choices: Choice[]; onChoose: (value: string) => void }) {
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild>{props.children}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={4}
          collisionPadding={12}
          className="z-50 min-w-60 rounded-lg border border-border-strong bg-popover p-1.5 text-popover-foreground shadow-menu"
        >
          <DropdownMenu.RadioGroup value={props.value} onValueChange={props.onChoose}>
            {props.choices.map((c) => (
              <DropdownMenu.RadioItem
                key={c.value}
                value={c.value}
                disabled={!!c.off}
                className="flex min-h-11 cursor-pointer items-center gap-3 rounded-sm px-2.5 py-1 outline-none data-disabled:cursor-default data-disabled:text-subtle-foreground data-highlighted:bg-accent"
              >
                <span className="min-w-0 flex-1" lang={c.lang}>
                  <span className={c.about && 'block font-semibold'}>{c.name}</span>
                  {c.about && <span className="block text-[13px] text-subtle-foreground">{c.about}</span>}
                </span>
                {c.off && <span className="text-[13px]">{c.off}</span>}
                <DropdownMenu.ItemIndicator>
                  <Check className="size-4" aria-hidden />
                </DropdownMenu.ItemIndicator>
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}

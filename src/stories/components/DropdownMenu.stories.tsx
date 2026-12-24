import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  ArrowRight01Icon,
  Copy01Icon,
  Delete02Icon,
  Edit02Icon,
  Folder01Icon,
  InformationSquareIcon,
} from '@hugeicons/core-free-icons'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuGroupTitle,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { IconWrapper } from '@/components/ui/icon-wrapper'
import { InlineLink } from '@/components/ui/inline-link'
import { DropdownMenuExample } from '../shadcnExamples'

type PlaygroundArgs = {
  side: 'bottom' | 'top' | 'left' | 'right'
  align: 'start' | 'center' | 'end'
  showShortcuts: boolean
  showGroupTitleAction: boolean
  bottomSheet: boolean
}

const meta = {
  title: 'Components/Dropdown Menu',
  tags: ['autodocs'],
  argTypes: {
    side: {
      control: 'select',
      options: ['bottom', 'top', 'left', 'right'],
    },
    align: {
      control: 'select',
      options: ['start', 'center', 'end'],
    },
    showShortcuts: { control: 'boolean' },
    showGroupTitleAction: { control: 'boolean' },
    bottomSheet: { control: 'boolean' },
  },
  args: {
    side: 'bottom',
    align: 'start',
    showShortcuts: true,
    showGroupTitleAction: true,
    bottomSheet: false,
  },
} satisfies Meta<PlaygroundArgs>

export default meta
type Story = StoryObj<PlaygroundArgs>

export const Playground: Story = {
  render: ({ side, align, showShortcuts, showGroupTitleAction, bottomSheet }) => (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline">Open menu</Button>} />
      <DropdownMenuContent
        className="w-[280px]"
        side={side}
        align={align}
        bottomSheet={bottomSheet}
      >
        <DropdownMenuGroup>
          <DropdownMenuGroupTitle
            trailingAction={
              showGroupTitleAction ? (
                <InlineLink size="sm" href="#actions">
                  Link label
                </InlineLink>
              ) : undefined
            }
          >
            Menu title
          </DropdownMenuGroupTitle>
          <DropdownMenuItem
            leadingIcon={<HugeiconsIcon icon={Edit02Icon} strokeWidth={1.75} />}
            trailingContent={
              <>
                {showShortcuts && <DropdownMenuShortcut>⌘R</DropdownMenuShortcut>}
                <IconWrapper size="16">
                  <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={1.75} />
                </IconWrapper>
              </>
            }
          >
            Rename
          </DropdownMenuItem>
          <DropdownMenuItem
            leadingIcon={<HugeiconsIcon icon={Copy01Icon} strokeWidth={1.75} />}
            caption="Creates a copy in the same folder"
            trailingContent={showShortcuts ? <DropdownMenuShortcut>⌘D</DropdownMenuShortcut> : undefined}
          >
            Duplicate
          </DropdownMenuItem>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              <IconWrapper size="20">
                <HugeiconsIcon icon={Folder01Icon} strokeWidth={1.75} />
              </IconWrapper>
              <span className="min-w-0 flex-1 truncate">Move to folder</span>
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuItem>Work</DropdownMenuItem>
              <DropdownMenuItem>Personal</DropdownMenuItem>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
          <DropdownMenuItem disabled>Export (disabled)</DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          leadingIcon={<HugeiconsIcon icon={Delete02Icon} strokeWidth={1.75} />}
          trailingContent={showShortcuts ? <DropdownMenuShortcut>⌫</DropdownMenuShortcut> : undefined}
        >
          Move to trash
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  ),
}

export const GroupTitle: StoryObj<{
  title: string
  leadingIcon: boolean
  trailingAction: boolean
}> = {
  argTypes: {
    title: { control: 'text' },
    leadingIcon: { control: 'boolean' },
    trailingAction: { control: 'boolean' },
  },
  args: {
    title: 'Menu title',
    leadingIcon: false,
    trailingAction: true,
  },
  render: ({ title, leadingIcon, trailingAction }) => (
    <div className="w-[216px] rounded-[var(--token-dimension-radius-12)] border border-[var(--token-overlay-border-primary)] bg-[var(--token-overlay-background-primary)] p-[var(--token-dimension-spacing-4)]">
      <DropdownMenuGroupTitle
        leadingIcon={leadingIcon ? <HugeiconsIcon icon={InformationSquareIcon} strokeWidth={1.75} /> : undefined}
        trailingAction={
          trailingAction ? (
            <InlineLink size="sm" href="#link">
              Link label
            </InlineLink>
          ) : undefined
        }
      >
        {title}
      </DropdownMenuGroupTitle>
    </div>
  ),
}

export const ItemControls: StoryObj<{
  label: string
  caption: string
  showCaption: boolean
  showLeading: boolean
  showShortcut: boolean
  showTrailing: boolean
  selectionState: 'Default' | 'Single select' | 'Multiselect'
  variant: 'Default' | 'Destructive'
  disabled: boolean
}> = {
  argTypes: {
    label: { control: 'text' },
    caption: { control: 'text' },
    showCaption: { control: 'boolean' },
    showLeading: { control: 'boolean' },
    showShortcut: { control: 'boolean' },
    showTrailing: { control: 'boolean' },
    selectionState: {
      control: 'select',
      options: ['Default', 'Single select', 'Multiselect'],
    },
    variant: {
      control: 'select',
      options: ['Default', 'Destructive'],
    },
    disabled: { control: 'boolean' },
  },
  args: {
    label: 'Label',
    caption: 'Caption goes here',
    showCaption: false,
    showLeading: true,
    showShortcut: true,
    showTrailing: true,
    selectionState: 'Default',
    variant: 'Default',
    disabled: false,
  },
  render: function ItemControlsStory(args) {
    const [checked, setChecked] = useState(true)
    const [radio, setRadio] = useState('selected')
    const leading = args.showLeading ? <HugeiconsIcon icon={Edit02Icon} strokeWidth={1.75} /> : undefined
    const trailing = (
      <>
        {args.showShortcut && <DropdownMenuShortcut>⌘C</DropdownMenuShortcut>}
        {args.showTrailing && (
          <IconWrapper size="16">
            <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={1.75} />
          </IconWrapper>
        )}
      </>
    )

    return (
      <DropdownMenu defaultOpen>
        <DropdownMenuTrigger render={<Button variant="outline">Dropdown item</Button>} />
        <DropdownMenuContent className="w-[220px]" align="start">
          {args.selectionState === 'Multiselect' ? (
            <DropdownMenuCheckboxItem
              checked={checked}
              onCheckedChange={setChecked}
              disabled={args.disabled}
              leadingIcon={leading}
              trailingContent={trailing}
            >
              {args.label}
            </DropdownMenuCheckboxItem>
          ) : args.selectionState === 'Single select' ? (
            <DropdownMenuRadioGroup value={radio} onValueChange={setRadio}>
              <DropdownMenuRadioItem
                value="selected"
                disabled={args.disabled}
                leadingIcon={leading}
                trailingContent={trailing}
              >
                {args.label}
              </DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          ) : (
            <DropdownMenuItem
              variant={args.variant === 'Destructive' ? 'destructive' : 'default'}
              disabled={args.disabled}
              leadingIcon={leading}
              caption={args.showCaption ? args.caption : undefined}
              trailingContent={trailing}
            >
              {args.label}
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    )
  },
}

export const Default: Story = {
  render: () => <DropdownMenuExample />,
}

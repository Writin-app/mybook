import { ArrowReloadHorizontalIcon, Search01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { SliderExample } from '../shadcnExamples'

const meta = {
  title: 'Components/Slider',
  component: Slider,
  tags: ['autodocs'],
  argTypes: {
    size: {
      control: 'select',
      options: ['sm', 'md', 'lg'],
    },
    min: { control: 'number' },
    max: { control: 'number' },
    step: { control: 'number' },
    showTicks: { control: 'boolean' },
    showIndicator: { control: 'boolean' },
    showThumb: { control: 'boolean' },
    showValueTooltip: { control: 'boolean' },
    disabled: { control: 'boolean' },
  },
  args: {
    size: 'md',
    min: 0,
    max: 100,
    step: 1,
    defaultValue: [50],
    showTicks: false,
    showIndicator: true,
    showThumb: true,
    showValueTooltip: true,
    disabled: false,
  },
} satisfies Meta<typeof Slider>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {
  render: (args) => (
    <div className="max-w-sm pt-8 pb-2">
      <Slider aria-label="Playground slider" {...args} />
    </div>
  ),
}

export const Default: Story = {
  render: () => (
    <div className="pt-6">
      <SliderExample />
    </div>
  ),
}

export const Sizes: Story = {
  render: () => (
    <div className="grid max-w-sm gap-6 pt-6">
      {(['sm', 'md', 'lg'] as const).map((size) => (
        <div key={size} className="grid gap-1.5">
          <span className="text-xs font-medium uppercase text-muted-foreground">{size}</span>
          <Slider size={size} defaultValue={[55]} aria-label={`${size} slider`} />
        </div>
      ))}
    </div>
  ),
}

export const SteppedWithTicks: Story = {
  name: 'Stepped with Ticks',
  render: () => (
    <div className="grid max-w-sm gap-6 pt-6">
      <Slider
        aria-label="Stepped slider"
        defaultValue={[50]}
        min={0}
        max={100}
        step={25}
        showTicks
        showIndicator={false}
      />
    </div>
  ),
}

export const Range: Story = {
  render: () => (
    <div className="max-w-sm pt-8 pb-2">
      <Slider aria-label="Range slider" defaultValue={[25, 65]} min={0} max={100} step={1} />
    </div>
  ),
}

export const Thumbless: Story = {
  render: () => (
    <div className="max-w-sm py-2">
      <Slider aria-label="Track-only slider" defaultValue={[35]} showThumb={false} />
    </div>
  ),
}

export const WithFormattedDragTooltip: Story = {
  name: 'Drag Value Tooltip',
  render: () => (
    <div className="grid max-w-sm gap-6 pt-8">
      <div className="grid gap-1.5">
        <span className="text-xs text-muted-foreground">Drag thumb to see formatted value pill</span>
        <Slider
          aria-label="Font size"
          defaultValue={[22]}
          min={12}
          max={36}
          step={1}
          formatValue={(v) => `${v}px`}
        />
      </div>
      <div className="grid gap-1.5">
        <span className="text-xs text-muted-foreground">With tooltip hidden (showValueTooltip=false)</span>
        <Slider aria-label="Hidden tooltip" defaultValue={[45]} showValueTooltip={false} />
      </div>
    </div>
  ),
}

export const Disabled: Story = {
  render: () => (
    <div className="grid max-w-sm gap-5 py-2">
      <Slider aria-label="Disabled slider" defaultValue={[40]} disabled />
      <Slider aria-label="Disabled range slider" defaultValue={[20, 70]} disabled />
    </div>
  ),
}

export const Vertical: Story = {
  render: () => (
    <div className="flex h-44 items-center gap-8 pl-6">
      <Slider orientation="vertical" defaultValue={[60]} aria-label="Vertical slider" />
      <Slider orientation="vertical" defaultValue={[25, 75]} aria-label="Vertical range slider" />
    </div>
  ),
}

function ViewerZoomStory() {
  const [zoom, setZoom] = useState(75)

  return (
    <div className="flex w-72 items-center gap-2.5 rounded-xl border border-border bg-popover px-3 py-2 text-sm text-popover-foreground shadow-sm">
      <HugeiconsIcon icon={Search01Icon} strokeWidth={1.75} className="size-4 shrink-0 text-muted-foreground" />
      <span className="shrink-0">Zoom</span>
      <Slider
        size="sm"
        aria-label="Zoom"
        min={75}
        max={150}
        step={5}
        value={[zoom]}
        showValueTooltip={false}
        onValueChange={(next) => setZoom(Array.isArray(next) ? (next[0] ?? 100) : next)}
        className="flex-1"
      />
      <div className="flex shrink-0 items-center gap-1">
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label="Reset zoom to 100%"
                disabled={zoom === 100}
                onClick={() => setZoom(100)}
              >
                <HugeiconsIcon icon={ArrowReloadHorizontalIcon} strokeWidth={1.75} className="size-3.5" />
              </Button>
            }
          />
          <TooltipContent>Reset to 100%</TooltipContent>
        </Tooltip>
        <span className="w-9 text-right text-xs tabular-nums text-muted-foreground">{zoom}%</span>
      </div>
    </div>
  )
}

export const ViewerZoom: Story = {
  render: () => <ViewerZoomStory />,
}

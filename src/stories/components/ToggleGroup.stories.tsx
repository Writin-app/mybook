import { useEffect, useState } from "react"
import type { Meta, StoryObj } from "@storybook/react-vite"
import {
  TextAlignCenterIcon,
  TextAlignLeftIcon,
  TextAlignRightIcon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { IconWrapper } from "@/components/ui/icon-wrapper"
import type { ToggleSelectionStyle, ToggleSize, ToggleVariant } from "@/components/ui/toggle"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

import { ToggleGroupExample } from "../shadcnExamples"

type ToggleGroupPlaygroundArgs = {
  variant: ToggleVariant
  selectionStyle: ToggleSelectionStyle
  size: ToggleSize
  orientation: "horizontal" | "vertical"
  spacing: number
  iconOnly: boolean
  showSelectedTick: boolean
  dismissible: boolean
  multiple: boolean
  disabled: boolean
}

function ToggleGroupPlayground({
  variant,
  selectionStyle,
  size,
  orientation,
  spacing,
  iconOnly,
  showSelectedTick,
  dismissible,
  multiple,
  disabled,
}: ToggleGroupPlaygroundArgs) {
  const [value, setValue] = useState<string[]>(["left"])
  const [items, setItems] = useState(["left", "center", "right"])
  const iconWrapperSize = size === "xs" ? "16" : size === "lg" ? "24" : "20"

  useEffect(() => {
    setValue(["left"])
    setItems(["left", "center", "right"])
  }, [multiple, dismissible])

  const allItems = [
    { value: "left", label: "Left", ariaLabel: "Align left", icon: TextAlignLeftIcon },
    { value: "center", label: "Center", ariaLabel: "Align center", icon: TextAlignCenterIcon },
    { value: "right", label: "Right", ariaLabel: "Align right", icon: TextAlignRightIcon },
  ].filter((item) => items.includes(item.value))

  return (
    <ToggleGroup
      variant={variant}
      selectionStyle={selectionStyle}
      size={size}
      orientation={orientation}
      spacing={spacing}
      iconOnly={iconOnly}
      multiple={multiple}
      disabled={disabled}
      value={value}
      onValueChange={setValue}
      aria-label="Text alignment"
    >
      {allItems.map((item) => (
        <ToggleGroupItem
          key={item.value}
          value={item.value}
          aria-label={item.ariaLabel}
          showSelectedTick={showSelectedTick}
          onDismiss={
            dismissible
              ? () => setItems((prev) => prev.filter((id) => id !== item.value))
              : undefined
          }
        >
          <IconWrapper size={iconWrapperSize}>
            <HugeiconsIcon aria-hidden="true" icon={item.icon} strokeWidth={1.75} />
          </IconWrapper>
          {!iconOnly && <span className="px-[var(--token-dimension-spacing-2)]">{item.label}</span>}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}

const meta = {
  title: "Components/Toggle Group",
  component: ToggleGroupPlayground,
  args: {
    variant: "default",
    selectionStyle: "selected",
    size: "md",
    orientation: "horizontal",
    spacing: 2,
    iconOnly: false,
    showSelectedTick: false,
    dismissible: false,
    multiple: false,
    disabled: false,
  },
  argTypes: {
    variant: {
      control: "inline-radio",
      options: ["default", "outline", "ghost"],
    },
    selectionStyle: {
      control: "inline-radio",
      options: ["selected", "pressed"],
    },
    size: {
      control: "inline-radio",
      options: ["xs", "sm", "md", "lg"],
    },
    orientation: {
      control: "inline-radio",
      options: ["horizontal", "vertical"],
    },
    spacing: {
      control: { type: "number", min: 0, max: 6, step: 1 },
    },
    iconOnly: { control: "boolean" },
    showSelectedTick: { control: "boolean" },
    dismissible: { control: "boolean" },
    multiple: { control: "boolean" },
    disabled: { control: "boolean" },
  },
} satisfies Meta<ToggleGroupPlaygroundArgs>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const Default: Story = {
  render: () => <ToggleGroupExample />,
}

export const Sizes: Story = {
  render: () => (
    <div className="grid gap-4">
      {(["xs", "sm", "md", "lg"] as const).map((size) => (
        <ToggleGroup key={size} size={size} defaultValue={["a"]}>
          <ToggleGroupItem value="a">All ({size})</ToggleGroupItem>
          <ToggleGroupItem value="b">Unread</ToggleGroupItem>
          <ToggleGroupItem value="c">Starred</ToggleGroupItem>
        </ToggleGroup>
      ))}
    </div>
  ),
}

export const Vertical: Story = {
  render: () => (
    <ToggleGroup orientation="vertical" variant="outline" size="sm" defaultValue={["draft"]}>
      <ToggleGroupItem value="draft">Drafts</ToggleGroupItem>
      <ToggleGroupItem value="published">Published</ToggleGroupItem>
      <ToggleGroupItem value="archived">Archived</ToggleGroupItem>
    </ToggleGroup>
  ),
}

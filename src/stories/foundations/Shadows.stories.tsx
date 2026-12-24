import type { Meta, StoryObj } from '@storybook/react-vite'

type ShadowCategory = 'button' | 'resting' | 'floating'
type ShadowOption =
  | 'button/primary'
  | 'button/secondary'
  | 'button/success'
  | 'button/warning'
  | 'button/destructive'
  | 'resting/xs'
  | 'resting/sm'
  | 'resting/md'
  | 'floating/sm'
  | 'floating/md'
  | 'floating/lg'
  | 'floating/xl'

type ShadowSpec = {
  id: ShadowOption
  category: ShadowCategory
  label: string
  token: string
  surfaceClass: string
  usage: string
}

const SHADOW_SPECS: ShadowSpec[] = [
  {
    id: 'button/primary',
    category: 'button',
    label: 'primary',
    token: '--token-shadow-button-primary',
    surfaceClass: 'bg-[var(--token-actions-primary-background)] text-[var(--token-actions-primary-foreground)]',
    usage: 'Primary CTA buttons & active segmented controls',
  },
  {
    id: 'button/secondary',
    category: 'button',
    label: 'secondary',
    token: '--token-shadow-button-secondary',
    surfaceClass: 'border border-[var(--token-actions-outline-border)] bg-[var(--token-actions-outline-background)] text-[var(--token-actions-outline-foreground)]',
    usage: 'Outline & secondary tactile buttons',
  },
  {
    id: 'button/success',
    category: 'button',
    label: 'success',
    token: '--token-shadow-button-success',
    surfaceClass: 'bg-[var(--token-colors-background-success-strong,#108043)] text-white',
    usage: 'Success / confirm action buttons',
  },
  {
    id: 'button/warning',
    category: 'button',
    label: 'warning',
    token: '--token-shadow-button-warning',
    surfaceClass: 'bg-[var(--token-colors-background-warning-strong,#b46900)] text-white',
    usage: 'Warning / caution action buttons',
  },
  {
    id: 'button/destructive',
    category: 'button',
    label: 'destructive',
    token: '--token-shadow-button-destructive',
    surfaceClass: 'bg-[var(--token-actions-destructive-background)] text-[var(--token-actions-destructive-foreground)]',
    usage: 'Destructive / delete action buttons',
  },
  {
    id: 'resting/xs',
    category: 'resting',
    label: 'xs',
    token: '--token-shadow-resting-xs',
    surfaceClass: 'border border-[var(--token-colors-border-subtle)] bg-[var(--token-colors-background-canvas)] text-[var(--token-colors-foreground-primary)]',
    usage: 'Inputs, textareas, kbd keys, subtle resting pills',
  },
  {
    id: 'resting/sm',
    category: 'resting',
    label: 'sm',
    token: '--token-shadow-resting-sm',
    surfaceClass: 'border border-[var(--token-colors-border-subtle)] bg-[var(--token-colors-background-canvas)] text-[var(--token-colors-foreground-primary)]',
    usage: 'Segmented control active thumb, cards, file/folder tiles',
  },
  {
    id: 'resting/md',
    category: 'resting',
    label: 'md',
    token: '--token-shadow-resting-md',
    surfaceClass: 'border border-[var(--token-colors-border-subtle)] bg-[var(--token-colors-background-canvas)] text-[var(--token-colors-foreground-primary)]',
    usage: 'Elevated cards, sticky toolbars, hovered resting surfaces',
  },
  {
    id: 'floating/sm',
    category: 'floating',
    label: 'sm',
    token: '--token-shadow-floating-sm',
    surfaceClass: 'border border-[var(--token-overlay-border-primary)] bg-[var(--token-overlay-background-primary)] text-[var(--token-overlay-foreground-primary)]',
    usage: 'Tooltips, dropdown menus, context menus, select lists',
  },
  {
    id: 'floating/md',
    category: 'floating',
    label: 'md',
    token: '--token-shadow-floating-md',
    surfaceClass: 'border border-[var(--token-overlay-border-primary)] bg-[var(--token-overlay-background-primary)] text-[var(--token-overlay-foreground-primary)]',
    usage: 'Popovers, hover cards, alerts, toasts, slash command menu',
  },
  {
    id: 'floating/lg',
    category: 'floating',
    label: 'lg',
    token: '--token-shadow-floating-lg',
    surfaceClass: 'border border-[var(--token-overlay-border-primary)] bg-[var(--token-overlay-background-primary)] text-[var(--token-overlay-foreground-primary)]',
    usage: 'Dialogs, alert dialogs, command palette, drawers/sheets',
  },
  {
    id: 'floating/xl',
    category: 'floating',
    label: 'xl',
    token: '--token-shadow-floating-xl',
    surfaceClass: 'border border-[var(--token-overlay-border-primary)] bg-[var(--token-overlay-background-primary)] text-[var(--token-overlay-foreground-primary)]',
    usage: 'Full-focus spotlight overlays & top-level modal sheets',
  },
]

function ShadowTile({ spec }: { spec: ShadowSpec }) {
  return (
    <div className="flex flex-col gap-3 rounded-[var(--token-dimension-radius-12)] border border-[var(--token-colors-border-subtle)] bg-[var(--token-colors-background-subtle)]/40 p-4">
      <div className="flex min-h-24 items-center justify-center rounded-[var(--token-dimension-radius-8)] bg-[var(--token-colors-background-canvas)] p-6">
        <div
          className={`flex h-12 min-w-32 items-center justify-center rounded-[var(--token-dimension-radius-10)] px-4 font-[family-name:var(--token-typography-font-family-primary)] text-[length:var(--token-typography-font-size-14)] font-semibold ${spec.surfaceClass}`}
          style={{ boxShadow: `var(${spec.token})` }}
        >
          {spec.category} / {spec.label}
        </div>
      </div>
      <div className="space-y-1">
        <p className="font-mono text-xs text-[var(--token-colors-foreground-primary)]">
          {spec.token}
        </p>
        <p className="text-xs text-[var(--token-colors-foreground-tertiary)]">
          {spec.usage}
        </p>
      </div>
    </div>
  )
}

const meta = {
  title: 'Foundations/Shadows',
  tags: ['autodocs'],
  argTypes: {
    shadow: {
      control: 'select',
      options: SHADOW_SPECS.map((s) => s.id),
    },
  },
  args: {
    shadow: 'floating/sm' as ShadowOption,
  },
} satisfies Meta<{ shadow: ShadowOption }>

export default meta
type Story = StoryObj<{ shadow: ShadowOption }>

export const Playground: Story = {
  render: ({ shadow }) => {
    const spec = SHADOW_SPECS.find((s) => s.id === shadow) ?? SHADOW_SPECS[0]
    if (!spec) return <></>
    return (
      <div className="max-w-md">
        <ShadowTile spec={spec} />
      </div>
    )
  },
}

export const AllShadows: Story = {
  render: () => {
    const groups: ShadowCategory[] = ['button', 'resting', 'floating']
    return (
      <div className="space-y-8">
        {groups.map((category) => (
          <section key={category} className="space-y-3">
            <h3 className="font-[family-name:var(--token-typography-font-family-primary)] text-sm font-semibold capitalize text-[var(--token-colors-foreground-primary)]">
              {category}
            </h3>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {SHADOW_SPECS.filter((s) => s.category === category).map((spec) => (
                <ShadowTile key={spec.id} spec={spec} />
              ))}
            </div>
          </section>
        ))}
      </div>
    )
  },
}

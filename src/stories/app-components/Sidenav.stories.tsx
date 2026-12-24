import { useState } from "react"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  ArrowDown01Icon,
  Bug01Icon,
  CloudIcon,
  CommandIcon,
  ComputerPhoneSyncIcon,
  Copy02Icon,
  Delete03Icon,
  Download01Icon,
  FilterHorizontalIcon,
  HelpSquareIcon,
  InformationSquareIcon,
  LibraryIcon,
  LogoutSquare01Icon,
  Moon02Icon,
  PaintBoardIcon,
  PencilEdit02Icon,
  PlusSignIcon,
  Search01Icon,
  Settings02Icon,
  StarsIcon,
  Sun01Icon,
  UnfoldMoreIcon,
  UserIcon,
} from "@hugeicons/core-free-icons"

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarProvider,
  useSidebar,
} from "@/components/ui/sidebar"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { SegmentedControl, SegmentedControlButton } from "@/components/ui/segmented-control"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { FolderIllustration } from "@/components/ui/folder-illustration"
import { IconWrapper } from "@/components/ui/icon-wrapper"
import { inputGroupVariants } from "@/components/ui/input-group"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { WritinDocument } from "@/components/ui/writin-document"
import {
  NavGroup,
  NavItem,
  TrailingContent,
} from "@/components/layout/sidenav/SidenavPrimitives"

const FAVORITE_ITEMS: Array<{
  label: string
  kind: "file" | "folder"
  folderStyle?: "grey" | "green"
  variant?: "subtle" | "strong"
}> = [
  { label: "Project spec", kind: "file" },
  { label: "Design mockup", kind: "file" },
  { label: "User flow", kind: "file" },
  { label: "Style guide", kind: "file" },
  { label: "Prototype", kind: "file" },
  { label: "User testing", kind: "file" },
  { label: "Final presentation", kind: "file" },
  { label: "Feedback report", kind: "file" },
  { label: "Development handoff", kind: "folder", folderStyle: "green", variant: "strong" },
  { label: "Design tokens", kind: "folder", folderStyle: "grey", variant: "subtle" },
  { label: "Iteration notes", kind: "file" },
]

const VAULTS = [
  { id: "writin", name: "Writin", type: "cloud" as const },
  { id: "mohsin", name: "Mohsin", type: "local" as const },
]

function PinnedSidebarToggle() {
  const { state, toggleSidebar } = useSidebar()
  const isCollapsed = state === "collapsed"
  const label = isCollapsed ? "Open" : "Close"

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={label}
            onClick={toggleSidebar}
            className="fixed top-3 left-3 z-[45] hidden size-8 shrink-0 rounded-full text-[var(--token-colors-foreground-tertiary)] md:inline-flex"
          >
            <span
              aria-hidden="true"
              className="size-5 bg-current [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain]"
              style={{
                maskImage: `url(${isCollapsed ? "/icons/sidebar-left-collapsed.svg" : "/icons/sidebar-left-expanded.svg"})`,
                WebkitMaskImage: `url(${isCollapsed ? "/icons/sidebar-left-collapsed.svg" : "/icons/sidebar-left-expanded.svg"})`,
              }}
            />
          </Button>
        }
      />
      <TooltipContent side="right">{label}</TooltipContent>
    </Tooltip>
  )
}

function SidebarStoryComposition() {
  const [activeVaultId, setActiveVaultId] = useState("writin")
  const [themePreference, setThemePreference] = useState("system")
  const activeVault = VAULTS.find((v) => v.id === activeVaultId) ?? VAULTS[0]

  return (
    <SidebarProvider className="h-screen min-h-0 overflow-hidden bg-background text-foreground">
      <PinnedSidebarToggle />
      <Sidebar
        side="left"
        collapsible="offcanvas"
        className="border-r border-[var(--token-colors-border-subtle)] [&_[data-slot=sidebar-inner]]:gap-[var(--token-dimension-spacing-16,16px)] [&_[data-slot=sidebar-inner]]:bg-[var(--token-overlay-backdrop-overlay-backdrop-light,rgba(108,113,128,0.05))] [&_[data-slot=sidebar-inner]]:p-[var(--token-dimension-spacing-12,12px)] [&_[data-slot=sidebar-inner]]:backdrop-blur-[20px]"
      >
        <SidebarHeader className="shrink-0 gap-[var(--token-dimension-spacing-16,16px)] p-0">
          {/* Top row: sidebar toggle spacer + inline vault dropdown + quick-create */}
          <div className="flex w-full items-center gap-[var(--token-dimension-spacing-6,6px)]">
            <div className="hidden size-8 shrink-0 md:block" aria-hidden="true" />
            <div className="flex min-w-0 flex-1 items-center">
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label={`Select vault, current vault ${activeVault?.name ?? "Writin"}`}
                      className="min-w-0 max-w-full gap-[var(--token-dimension-spacing-6,6px)] rounded-[var(--token-dimension-radius-8,8px)] px-[var(--token-dimension-spacing-6,6px)] text-left text-[var(--token-colors-foreground-secondary)]"
                    />
                  }
                >
                  <span className="truncate font-[family-name:var(--token-typography-font-family-primary)] text-[length:var(--token-typography-font-size-14,14px)] font-[number:var(--token-typography-font-weight-semibold,600)] leading-[18px] antialiased">
                    {activeVault?.name ?? "Writin"}
                  </span>
                  <IconWrapper size="20" className="shrink-0">
                    <HugeiconsIcon
                      icon={activeVault?.type === "local" ? ComputerPhoneSyncIcon : CloudIcon}
                      strokeWidth={1.75}
                    />
                  </IconWrapper>
                  <IconWrapper size="20" className="shrink-0">
                    <HugeiconsIcon icon={ArrowDown01Icon} strokeWidth={1.75} />
                  </IconWrapper>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-[280px]">
                  <DropdownMenuGroup>
                    <DropdownMenuLabel>Vaults</DropdownMenuLabel>
                    <DropdownMenuRadioGroup value={activeVaultId} onValueChange={setActiveVaultId}>
                      {VAULTS.map((vault) => (
                        <DropdownMenuRadioItem
                          key={vault.id}
                          value={vault.id}
                          trailingContent={
                            <span className="inline-flex items-center gap-[var(--token-dimension-spacing-4,4px)] font-[family-name:var(--token-typography-font-family-primary)] text-[length:var(--token-typography-font-size-12)] leading-[var(--token-typography-line-height-16)] font-normal text-[var(--token-colors-foreground-tertiary)]">
                              <IconWrapper size="16" className="shrink-0">
                                <HugeiconsIcon
                                  icon={vault.type === "cloud" ? CloudIcon : ComputerPhoneSyncIcon}
                                  strokeWidth={2.25}
                                />
                              </IconWrapper>
                              <span>{vault.type === "cloud" ? "On cloud" : "On local"}</span>
                            </span>
                          }
                        >
                          {vault.name}
                        </DropdownMenuRadioItem>
                      ))}
                    </DropdownMenuRadioGroup>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    leadingIcon={<HugeiconsIcon icon={PlusSignIcon} strokeWidth={1.75} className="text-[var(--token-colors-foreground-secondary)]" />}
                  >
                    Create vault
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    leadingIcon={<HugeiconsIcon icon={Copy02Icon} strokeWidth={1.75} className="text-[var(--token-colors-foreground-secondary)]" />}
                  >
                    Mirror to local device
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    leadingIcon={<HugeiconsIcon icon={Download01Icon} strokeWidth={1.75} className="text-[var(--token-colors-foreground-secondary)]" />}
                  >
                    Export vault
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Create or import"
                    className="size-8 shrink-0 rounded-full text-[var(--token-colors-foreground-tertiary)]"
                  >
                    <HugeiconsIcon icon={PencilEdit02Icon} strokeWidth={1.75} className="size-5" />
                  </Button>
                }
              />
              <TooltipContent side="bottom">Create or import</TooltipContent>
            </Tooltip>
          </div>

          {/* Search trigger */}
          <button
            type="button"
            aria-label="Open search"
            className={inputGroupVariants({
              size: "md",
              className:
                "cursor-pointer gap-[var(--token-dimension-spacing-8)] px-[var(--token-dimension-spacing-10)] text-left focus-visible:border-[var(--token-colors-border-informative)] focus-visible:bg-[var(--token-colors-background-canvas)] focus-visible:shadow-[0_0_0_2px_var(--token-colors-background-canvas),0_0_0_4px_var(--token-colors-background-accent)]",
            })}
          >
            <IconWrapper size="20" className="text-[var(--token-colors-foreground-tertiary)]">
              <HugeiconsIcon icon={Search01Icon} strokeWidth={1.75} />
            </IconWrapper>
            <span className="min-w-0 flex-1 font-[family-name:var(--token-typography-font-family-primary)] text-[length:var(--token-typography-font-size-14,14px)] font-[number:var(--token-typography-font-weight-regular,400)] leading-[18px] text-[var(--token-colors-foreground-muted)] antialiased">
              Search
            </span>
            <TrailingContent type="kbd" size="sm" label="⌘K" />
          </button>

          {/* Primary nav items */}
          <div className="flex w-full flex-col gap-[var(--token-dimension-spacing-4,4px)]">
            <NavItem
              to="#all-files"
              label="All files"
              active
              icon={
                <span
                  aria-hidden="true"
                  className="size-4 bg-current [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain]"
                  style={{
                    maskImage: "url(/icons/writin-docs-icon.svg)",
                    WebkitMaskImage: "url(/icons/writin-docs-icon.svg)",
                  }}
                />
              }
            />
            <NavItem
              to="#library"
              label="Library"
              icon={<HugeiconsIcon icon={LibraryIcon} strokeWidth={1.75} />}
            />
          </div>
        </SidebarHeader>

        <SidebarContent className="-mx-1 min-h-0 flex-1 gap-0 overflow-y-auto px-1 py-1">
          <NavGroup
            title="Your favorites"
            actionLabel="See all"
            onActionClick={() => {}}
            showSeparator={false}
          >
            {FAVORITE_ITEMS.map((item, idx) => (
              <NavItem
                key={`${item.label}-${idx}`}
                to={`#fav-${idx}`}
                label={item.label}
                icon={
                  item.kind === "folder" ? (
                    <FolderIllustration
                      size="xs"
                      folderStyle={item.folderStyle ?? "grey"}
                      variant={item.variant ?? "subtle"}
                      aria-hidden="true"
                    />
                  ) : (
                    <WritinDocument size="sm" variant="filled" style={{ width: 20, height: 20 }} aria-hidden="true" />
                  )
                }
              />
            ))}
          </NavGroup>
        </SidebarContent>

        <SidebarFooter className="shrink-0 gap-[var(--token-dimension-spacing-16,16px)] p-0">
          <div className="flex w-full flex-col gap-[var(--token-dimension-spacing-4,4px)]">
            <NavItem
              to="#trash"
              label="Trash"
              icon={<HugeiconsIcon icon={Delete03Icon} strokeWidth={1.75} />}
            />
            <NavItem
              to="#support"
              label="Support & help"
              icon={<HugeiconsIcon icon={HelpSquareIcon} strokeWidth={1.75} />}
            />
          </div>

          {/* Account card */}
          <DropdownMenu>
            <DropdownMenuTrigger
              render={<button type="button" />}
              aria-label="Open account menu"
              className="flex h-[46px] w-full items-center gap-[var(--token-dimension-spacing-8,8px)] rounded-[var(--token-dimension-radius-12,12px)] border border-[var(--token-colors-border-default)] bg-[var(--token-colors-background-canvas)] px-[var(--token-dimension-spacing-8,8px)] py-[var(--token-dimension-spacing-6,6px)] text-left transition-colors hover:bg-[var(--token-colors-background-subtle)] focus-visible:outline-none focus-visible:shadow-[0_0_0_2px_var(--token-colors-background-canvas),0_0_0_4px_var(--token-colors-background-accent)]"
            >
              <Avatar size="sm" className="size-[32px] shrink-0">
                <AvatarFallback size="sm" initials="MS" />
              </Avatar>

              <div className="flex min-w-0 flex-1 flex-col gap-[var(--token-dimension-spacing-2,2px)]">
                <span className="truncate font-[family-name:var(--token-typography-font-family-primary)] text-[length:var(--token-typography-font-size-12,12px)] font-[number:var(--token-typography-font-weight-medium,500)] leading-[var(--token-typography-line-height-16,16px)] text-[var(--token-colors-foreground-primary)] antialiased">
                  Mohsin Ali Sayyed
                </span>
                <span className="truncate font-[family-name:var(--token-typography-font-family-primary)] text-[length:var(--token-typography-font-size-10,10px)] font-[number:var(--token-typography-font-weight-regular,400)] leading-[14px] text-[var(--token-colors-foreground-secondary)] antialiased">
                  mohsin@writin.app
                </span>
              </div>

              <span className="flex size-8 shrink-0 items-center justify-center text-[var(--token-colors-foreground-secondary)]">
                <HugeiconsIcon icon={UnfoldMoreIcon} size={16} strokeWidth={1.75} />
              </span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" side="top" sideOffset={8} className="w-[260px]">
              <DropdownMenuGroup>
                <DropdownMenuLabel>App actions</DropdownMenuLabel>
                <DropdownMenuItem
                  leadingIcon={<IconWrapper size="20"><HugeiconsIcon icon={UserIcon} strokeWidth={1.75} /></IconWrapper>}
                >
                  Profile
                </DropdownMenuItem>
                <div className="flex h-8 items-center gap-[var(--token-dimension-spacing-8)] rounded-[var(--token-dimension-radius-8)] px-[var(--token-dimension-spacing-8)] py-[var(--token-dimension-spacing-6)] text-[length:var(--token-typography-font-size-14)] leading-[18px] text-[var(--token-colors-foreground-primary)]">
                  <IconWrapper size="20">
                    <HugeiconsIcon icon={PaintBoardIcon} strokeWidth={1.75} />
                  </IconWrapper>
                  <span className="min-w-0 flex-1 truncate">Appearance</span>
                  <SegmentedControl
                    size="xs"
                    iconOnly
                    value={themePreference}
                    onValueChange={setThemePreference}
                    aria-label="Appearance theme"
                  >
                    <SegmentedControlButton value="system" aria-label="Use system theme">
                      <IconWrapper size="16">
                        <HugeiconsIcon icon={Settings02Icon} strokeWidth={1.75} />
                      </IconWrapper>
                    </SegmentedControlButton>
                    <SegmentedControlButton value="light" aria-label="Use light theme">
                      <IconWrapper size="16">
                        <HugeiconsIcon icon={Sun01Icon} strokeWidth={1.75} />
                      </IconWrapper>
                    </SegmentedControlButton>
                    <SegmentedControlButton value="dark" aria-label="Use dark theme">
                      <IconWrapper size="16">
                        <HugeiconsIcon icon={Moon02Icon} strokeWidth={1.75} />
                      </IconWrapper>
                    </SegmentedControlButton>
                  </SegmentedControl>
                </div>
                <DropdownMenuItem
                  leadingIcon={<IconWrapper size="20"><HugeiconsIcon icon={CommandIcon} strokeWidth={1.75} /></IconWrapper>}
                >
                  Shortcuts
                </DropdownMenuItem>
                <DropdownMenuItem
                  leadingIcon={<IconWrapper size="20"><HugeiconsIcon icon={FilterHorizontalIcon} strokeWidth={1.75} /></IconWrapper>}
                >
                  Settings
                </DropdownMenuItem>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuLabel>Links</DropdownMenuLabel>
                <DropdownMenuItem
                  leadingIcon={<IconWrapper size="20"><HugeiconsIcon icon={InformationSquareIcon} strokeWidth={1.75} /></IconWrapper>}
                >
                  About Writin
                </DropdownMenuItem>
                <DropdownMenuItem
                  leadingIcon={<IconWrapper size="20"><HugeiconsIcon icon={StarsIcon} strokeWidth={1.75} /></IconWrapper>}
                >
                  What’s new
                </DropdownMenuItem>
                <DropdownMenuItem
                  leadingIcon={<IconWrapper size="20"><HugeiconsIcon icon={Bug01Icon} strokeWidth={1.75} /></IconWrapper>}
                >
                  Report an issue
                </DropdownMenuItem>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                leadingIcon={<IconWrapper size="20"><HugeiconsIcon icon={LogoutSquare01Icon} strokeWidth={1.75} /></IconWrapper>}
              >
                Logout
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarFooter>
      </Sidebar>

      <SidebarInset className="min-w-0 flex-1 bg-background px-6 py-4 md:pl-[4.25rem]">
        <h1 className="font-[family-name:var(--token-typography-font-family-primary)] text-2xl font-semibold text-[var(--token-colors-foreground-primary)]">
          Sidebar composition
        </h1>
        <p className="mt-2 font-[family-name:var(--token-typography-font-family-primary)] text-sm text-[var(--token-colors-foreground-secondary)]">
          Full Writin sidebar composed with pinned toggle, vault selector menu, quick-create, NavGroup, NavItem, TrailingContent, FolderIllustration, and Avatar.
        </p>
      </SidebarInset>
    </SidebarProvider>
  )
}

const meta = {
  title: "Components/Sidenav/Sidebar",
  parameters: {
    layout: "fullscreen",
    fullWidth: true,
  },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => <SidebarStoryComposition />,
}

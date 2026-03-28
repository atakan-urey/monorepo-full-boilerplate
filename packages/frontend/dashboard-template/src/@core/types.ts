// TODO: Move these types to @boilerplate/types when customizing this template

// React Imports
import type { ReactNode } from 'react'

// Re-export shared types with dashboard aliases
import type { ThemeMode, LayoutType, ContentWidth } from '@boilerplate/types'

export type Mode = ThemeMode
export type Layout = LayoutType
export type LayoutComponentWidth = ContentWidth
export type SystemMode = 'light' | 'dark'

export type { Skin, Direction } from '@boilerplate/types'

// Template-specific types (not in shared)
export type LayoutComponentPosition = 'fixed' | 'static'

export type ChildrenType = {
  children: ReactNode
}

export type ThemeColor = 'primary' | 'secondary' | 'error' | 'warning' | 'info' | 'success'

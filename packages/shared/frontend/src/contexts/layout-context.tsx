'use client';

import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';

import type { LayoutType, ContentWidth } from '@boilerplate/types';

export interface LayoutContextType {
  layoutType: LayoutType;
  isCollapsed: boolean;
  contentWidth: ContentWidth;
  setLayoutType: (layout: LayoutType) => void;
  toggleCollapse: () => void;
  setContentWidth: (width: ContentWidth) => void;
}

export interface LayoutProviderProps {
  children: React.ReactNode;
  defaultLayout?: LayoutType;
  defaultContentWidth?: ContentWidth;
}

export const LayoutContext = createContext<LayoutContextType | null>(null);

export function LayoutProvider({
  children,
  defaultLayout = 'vertical',
  defaultContentWidth = 'compact',
}: LayoutProviderProps) {
  const [layoutType, setLayoutType] = useState<LayoutType>(defaultLayout);
  const [contentWidth, setContentWidth] = useState<ContentWidth>(defaultContentWidth);

  const isCollapsed = layoutType === 'collapsed';

  const toggleCollapse = useCallback(() => {
    setLayoutType((prev) => (prev === 'collapsed' ? 'vertical' : 'collapsed'));
  }, []);

  const value = useMemo<LayoutContextType>(
    () => ({
      layoutType,
      isCollapsed,
      contentWidth,
      setLayoutType,
      toggleCollapse,
      setContentWidth,
    }),
    [layoutType, isCollapsed, contentWidth, toggleCollapse],
  );

  return <LayoutContext.Provider value={value}>{children}</LayoutContext.Provider>;
}

export function useLayout(): LayoutContextType {
  const context = useContext(LayoutContext);
  if (!context) {
    throw new Error('useLayout must be used within a LayoutProvider');
  }
  return context;
}

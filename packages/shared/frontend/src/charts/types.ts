// ============================================
// Chart Data Types
// ============================================

export interface ChartDataPoint {
  [key: string]: string | number | null | undefined;
}

export interface ChartSeries {
  dataKey: string;
  name?: string;
  color?: string;
  strokeWidth?: number;
  fillOpacity?: number;
}

// ============================================
// Chart Configuration Types
// ============================================

export interface ChartConfig {
  /** Chart width (default: 100%) */
  width?: number | string;
  /** Chart height (default: 300) */
  height?: number;
  /** Margin around chart */
  margin?: {
    top?: number;
    right?: number;
    bottom?: number;
    left?: number;
  };
}

export interface AxisConfig {
  /** Data key for axis */
  dataKey?: string;
  /** Axis label */
  label?: string;
  /** Tick formatter */
  tickFormatter?: (value: unknown) => string;
  /** Show axis (default: true) */
  hide?: boolean;
  /** Tick count */
  tickCount?: number;
  /** Custom domain */
  domain?: [
    number | string | 'auto' | 'dataMin' | 'dataMax',
    number | string | 'auto' | 'dataMin' | 'dataMax',
  ];
}

export interface TooltipConfig {
  /** Show tooltip (default: true) */
  show?: boolean;
  /** Custom tooltip formatter */
  formatter?: (value: unknown, name: string) => [string, string];
  /** Custom label formatter */
  labelFormatter?: (label: string) => string;
}

export interface LegendConfig {
  /** Show legend (default: true) */
  show?: boolean;
  /** Legend position */
  position?: 'top' | 'bottom' | 'left' | 'right';
  /** Legend alignment */
  align?: 'left' | 'center' | 'right';
}

export interface GridConfig {
  /** Show grid (default: true) */
  show?: boolean;
  /** Horizontal grid lines */
  horizontal?: boolean;
  /** Vertical grid lines */
  vertical?: boolean;
  /** Grid line style */
  strokeDasharray?: string;
}

// ============================================
// Common Chart Props
// ============================================

export interface BaseChartProps<T extends ChartDataPoint = ChartDataPoint> {
  /** Chart data */
  data: T[];
  /** Chart configuration */
  config?: ChartConfig;
  /** X-axis configuration */
  xAxis?: AxisConfig;
  /** Y-axis configuration */
  yAxis?: AxisConfig;
  /** Tooltip configuration */
  tooltip?: TooltipConfig;
  /** Legend configuration */
  legend?: LegendConfig;
  /** Grid configuration */
  grid?: GridConfig;
  /** Additional CSS class */
  className?: string;
}

// ============================================
// Color Palette
// ============================================

export const chartColors = {
  primary: '#3b82f6', // blue-500
  secondary: '#8b5cf6', // violet-500
  success: '#22c55e', // green-500
  warning: '#f59e0b', // amber-500
  danger: '#ef4444', // red-500
  info: '#06b6d4', // cyan-500
  muted: '#6b7280', // gray-500
} as const;

export const chartColorPalette = [
  chartColors.primary,
  chartColors.secondary,
  chartColors.success,
  chartColors.warning,
  chartColors.danger,
  chartColors.info,
  '#ec4899', // pink-500
  '#f97316', // orange-500
  '#14b8a6', // teal-500
  '#6366f1', // indigo-500
];

/**
 * Get color from palette by index
 */
export function getChartColor(index: number): string {
  return chartColorPalette[index % chartColorPalette.length] ?? '#3b82f6';
}

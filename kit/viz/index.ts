// Glass Kit viz: charts, widget contracts and page patterns for clean, chart-first dashboards.
export * from './scale'
export { ChartTip, Legend, SrTable, useSize, type TipRow } from './frame'
export * from './charts'
export * from './widgets'
export * from './patterns'
export { TimeGrid, layoutDay, type TimedEvent, type TimeGridProps } from './calendar'
export { inferColumns, suggestTiles, labelOf, type Column, type ColumnType, type Table, type TileKind, type TileSuggestion } from './schema'
export { tilesFromData, bucketByTime, groupBy, formatFor, type FromDataOptions } from './from-data'

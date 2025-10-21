import { format } from 'date-fns'

/**
 * Get today's date in YYYY-MM-DD format
 */
export const getTodayString = () => format(new Date(), 'yyyy-MM-dd')

/**
 * Calculate progress for a list of tasks
 */
export const calculateProgress = (tasks) => {
  if (tasks.length === 0) return null

  const completedCount = tasks.filter(t => t.completed).length
  const totalCount = tasks.length
  const completedWeight = tasks.filter(t => t.completed).reduce((sum, t) => sum + (t.weight || 1), 0)
  const totalWeight = tasks.reduce((sum, t) => sum + (t.weight || 1), 0)

  return {
    completedCount,
    totalCount,
    unweightedPercent: Math.round((completedCount / totalCount) * 100),
    weightedPercent: totalWeight > 0 ? Math.round((completedWeight / totalWeight) * 100) : 0
  }
}

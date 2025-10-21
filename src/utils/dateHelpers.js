import { format, addDays, subDays, addWeeks, subWeeks, parseISO, eachDayOfInterval, startOfWeek, endOfWeek } from 'date-fns'
import { getTodayString } from './taskHelpers'

/**
 * Date navigation functions
 */
export const goToPreviousDay = (currentDate) => {
  const prevDay = subDays(parseISO(currentDate), 1)
  return format(prevDay, 'yyyy-MM-dd')
}

export const goToNextDay = (currentDate) => {
  const nextDay = addDays(parseISO(currentDate), 1)
  return format(nextDay, 'yyyy-MM-dd')
}

export const goToPreviousWeek = (currentDate) => {
  const prevWeek = subWeeks(parseISO(currentDate), 1)
  return format(prevWeek, 'yyyy-MM-dd')
}

export const goToNextWeek = (currentDate) => {
  const nextWeek = addWeeks(parseISO(currentDate), 1)
  return format(nextWeek, 'yyyy-MM-dd')
}

export const goToToday = () => {
  return getTodayString()
}

/**
 * Get the week containing currentDate
 */
export const getCurrentWeekDays = (currentDate) => {
  const date = parseISO(currentDate)
  const weekStart = startOfWeek(date)
  const weekEnd = endOfWeek(date)
  return eachDayOfInterval({ start: weekStart, end: weekEnd })
}

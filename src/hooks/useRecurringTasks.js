import { useState } from 'react'
import { format, parseISO, eachDayOfInterval, getDay } from 'date-fns'

/**
 * Custom hook for managing recurring task creation and configuration
 */
export function useRecurringTasks(allTasks, setAllTasks, currentDate, createRecurringTasksInDB = null) {
  const [isRecurring, setIsRecurring] = useState(false)
  const [recurrenceFrequency, setRecurrenceFrequency] = useState('daily')
  const [selectedDaysOfWeek, setSelectedDaysOfWeek] = useState([])
  const [recurrenceEndDate, setRecurrenceEndDate] = useState('')
  const [showRecurringModal, setShowRecurringModal] = useState(false)
  const [showRecurringCalendar, setShowRecurringCalendar] = useState(false)

  const resetRecurringForm = () => {
    setIsRecurring(false)
    setRecurrenceFrequency('daily')
    setSelectedDaysOfWeek([])
    setRecurrenceEndDate('')
  }

  const generateRecurringInstances = (baseTask, pattern, recurringId) => {
    const instances = []
    const startDate = parseISO(currentDate)
    const endDate = parseISO(pattern.endDate)

    const allDates = eachDayOfInterval({ start: startDate, end: endDate })

    allDates.forEach(date => {
      const dayOfWeek = getDay(date)
      const shouldInclude = pattern.frequency === 'daily' || pattern.daysOfWeek.includes(dayOfWeek)

      if (shouldInclude) {
        const dateString = format(date, 'yyyy-MM-dd')

        // Copy subtasks and reset their completion status
        const copiedSubTasks = (baseTask.subtasks || []).map(st => ({
          ...st,
          id: crypto.randomUUID(),
          completed: false,
          completedAt: null,
          createdAt: new Date().toISOString()
        }))

        const instance = {
          ...baseTask,
          id: crypto.randomUUID(),
          date: dateString,
          recurringId: recurringId,
          subtasks: copiedSubTasks
        }
        instances.push({ date: dateString, task: instance })
      }
    })

    return instances
  }

  const addRecurringTask = async (baseTask) => {
    if (!isRecurring || !recurrenceEndDate) return false

    const pattern = {
      frequency: recurrenceFrequency,
      daysOfWeek: selectedDaysOfWeek,
      endDate: recurrenceEndDate
    }

    const recurringId = crypto.randomUUID()
    const instances = generateRecurringInstances(
      {
        ...baseTask,
        isRecurring: true,
        recurrencePattern: pattern,
      },
      pattern,
      recurringId
    )

    if (createRecurringTasksInDB) {
      // Save to database
      const taskInstances = instances.map(({ task }) => ({
        title: task.title,
        description: task.description,
        weight: task.weight,
        date: task.date,
        subtasks: task.subtasks,
        recurrenceFrequency: recurrenceFrequency,
        recurrenceEndDate: recurrenceEndDate,
        selectedDaysOfWeek: selectedDaysOfWeek
      }))

      await createRecurringTasksInDB(taskInstances)
      resetRecurringForm()
      return true
    } else {
      // Fallback: local state only
      const updatedAllTasks = { ...allTasks }
      instances.forEach(({ date, task }) => {
        if (!updatedAllTasks[date]) {
          updatedAllTasks[date] = []
        }
        updatedAllTasks[date] = [
          ...updatedAllTasks[date],
          { ...task, order: updatedAllTasks[date].length }
        ]
      })

      setAllTasks(updatedAllTasks)
      resetRecurringForm()
      return true
    }
  }

  const handleRecurringDateSelect = (dateString) => {
    setRecurrenceEndDate(dateString)
    setShowRecurringCalendar(false)
  }

  return {
    // State
    isRecurring,
    setIsRecurring,
    recurrenceFrequency,
    setRecurrenceFrequency,
    selectedDaysOfWeek,
    setSelectedDaysOfWeek,
    recurrenceEndDate,
    setRecurrenceEndDate,
    showRecurringModal,
    setShowRecurringModal,
    showRecurringCalendar,
    setShowRecurringCalendar,

    // Operations
    resetRecurringForm,
    generateRecurringInstances,
    addRecurringTask,
    handleRecurringDateSelect,
  }
}

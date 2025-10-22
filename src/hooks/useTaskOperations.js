import { useState } from 'react'
import { format, parseISO } from 'date-fns'

/**
 * Custom hook for task CRUD operations (add, edit, delete, toggle, reschedule)
 */
export function useTaskOperations(allTasks, setAllTasks) {
  const [editingTaskId, setEditingTaskId] = useState(null)
  const [editTitle, setEditTitle] = useState('')
  const [editDescription, setEditDescription] = useState('')
  const [editWeight, setEditWeight] = useState(1)
  const [selectedTask, setSelectedTask] = useState(null)

  // Reschedule state
  const [showRescheduleModal, setShowRescheduleModal] = useState(false)
  const [showRescheduleRecurringModal, setShowRescheduleRecurringModal] = useState(false)
  const [reschedulingTask, setReschedulingTask] = useState(null)
  const [rescheduleMode, setRescheduleMode] = useState('move')
  const [rescheduleDate, setRescheduleDate] = useState('')

  const resetEditForm = () => {
    setEditingTaskId(null)
    setEditTitle('')
    setEditDescription('')
    setEditWeight(1)
  }

  const toggleTask = (currentDate, id) => {
    const tasks = allTasks[currentDate] || []
    const updatedTasks = tasks.map(task =>
      task.id === id
        ? {
            ...task,
            completed: !task.completed,
            completedAt: !task.completed ? new Date().toISOString() : null
          }
        : task
    )
    setAllTasks({
      ...allTasks,
      [currentDate]: updatedTasks
    })
  }

  const deleteTaskInstance = (currentDate, id) => {
    const tasks = allTasks[currentDate] || []
    const updatedTasks = tasks.filter(task => task.id !== id)
    setAllTasks({
      ...allTasks,
      [currentDate]: updatedTasks
    })
  }

  const deleteThisAndFuture = (task) => {
    const updatedAllTasks = { ...allTasks }

    Object.keys(updatedAllTasks).forEach(date => {
      if (date >= task.date) {
        updatedAllTasks[date] = updatedAllTasks[date].filter(
          t => t.recurringId !== task.recurringId
        )
      }
    })

    setAllTasks(updatedAllTasks)
  }

  const startEditingTask = (task) => {
    setEditingTaskId(task.id)
    setEditTitle(task.title)
    setEditDescription(task.description || '')
    setEditWeight(task.weight || 1)
  }

  const saveEdit = (currentDate) => {
    if (editTitle.trim() === '') return

    const tasks = allTasks[currentDate] || []
    const taskBeingEdited = tasks.find(t => t.id === editingTaskId)

    // Check if we're editing a recurring task series
    if (selectedTask && selectedTask.recurringId && taskBeingEdited.recurringId === selectedTask.recurringId) {
      // Edit this and all future instances
      const updatedAllTasks = { ...allTasks }

      Object.keys(updatedAllTasks).forEach(date => {
        if (date >= taskBeingEdited.date) {
          updatedAllTasks[date] = updatedAllTasks[date].map(t =>
            t.recurringId === taskBeingEdited.recurringId
              ? { ...t, title: editTitle, description: editDescription, weight: editWeight }
              : t
          )
        }
      })

      setAllTasks(updatedAllTasks)
      setSelectedTask(null)
    } else {
      // Edit only this instance
      const updatedTasks = tasks.map(task =>
        task.id === editingTaskId
          ? { ...task, title: editTitle, description: editDescription, weight: editWeight }
          : task
      )
      setAllTasks({
        ...allTasks,
        [currentDate]: updatedTasks
      })
    }

    resetEditForm()
  }

  const handleRescheduleClick = (task) => {
    if (task.recurringId) {
      setReschedulingTask(task)
      setShowRescheduleRecurringModal(true)
    } else {
      setReschedulingTask(task)
      setShowRescheduleModal(true)
    }
  }

  const rescheduleTaskInstance = (task, targetDate, mode) => {
    const updatedAllTasks = { ...allTasks }

    if (mode === 'move') {
      // Remove from current date
      updatedAllTasks[task.date] = updatedAllTasks[task.date].filter(t => t.id !== task.id)

      // Add to target date with updated date field
      if (!updatedAllTasks[targetDate]) {
        updatedAllTasks[targetDate] = []
      }
      const movedTask = { ...task, date: targetDate, order: updatedAllTasks[targetDate].length }
      updatedAllTasks[targetDate] = [...updatedAllTasks[targetDate], movedTask]
    } else {
      // Copy mode - create new task at target date
      if (!updatedAllTasks[targetDate]) {
        updatedAllTasks[targetDate] = []
      }

      // Copy subtasks and reset completion
      const copiedSubTasks = (task.subtasks || []).map(st => ({
        ...st,
        id: crypto.randomUUID(),
        completed: false,
        completedAt: null,
        createdAt: new Date().toISOString()
      }))

      const copiedTask = {
        ...task,
        id: crypto.randomUUID(),
        date: targetDate,
        order: updatedAllTasks[targetDate].length,
        recurringId: null,
        isRecurring: false,
        recurrencePattern: null,
        subtasks: copiedSubTasks
      }
      updatedAllTasks[targetDate] = [...updatedAllTasks[targetDate], copiedTask]
    }

    setAllTasks(updatedAllTasks)
  }

  const rescheduleThisAndFuture = (task, targetDate, mode) => {
    const updatedAllTasks = { ...allTasks }
    const dateDiff = parseISO(targetDate).getTime() - parseISO(task.date).getTime()

    Object.keys(updatedAllTasks).forEach(date => {
      if (date >= task.date) {
        const tasksOnDate = updatedAllTasks[date]
        const recurringInstances = tasksOnDate.filter(t => t.recurringId === task.recurringId)

        recurringInstances.forEach(instance => {
          if (mode === 'move') {
            const originalDate = parseISO(instance.date)
            const newDate = new Date(originalDate.getTime() + dateDiff)
            const newDateString = format(newDate, 'yyyy-MM-dd')

            updatedAllTasks[date] = updatedAllTasks[date].filter(t => t.id !== instance.id)

            if (!updatedAllTasks[newDateString]) {
              updatedAllTasks[newDateString] = []
            }
            const movedTask = { ...instance, date: newDateString, order: updatedAllTasks[newDateString].length }
            updatedAllTasks[newDateString] = [...updatedAllTasks[newDateString], movedTask]
          } else {
            const originalDate = parseISO(instance.date)
            const newDate = new Date(originalDate.getTime() + dateDiff)
            const newDateString = format(newDate, 'yyyy-MM-dd')

            if (!updatedAllTasks[newDateString]) {
              updatedAllTasks[newDateString] = []
            }

            // Copy subtasks and reset completion
            const copiedSubTasks = (instance.subtasks || []).map(st => ({
              ...st,
              id: crypto.randomUUID(),
              completed: false,
              completedAt: null,
              createdAt: new Date().toISOString()
            }))

            const copiedTask = {
              ...instance,
              id: crypto.randomUUID(),
              date: newDateString,
              order: updatedAllTasks[newDateString].length,
              recurringId: null,
              isRecurring: false,
              recurrencePattern: null,
              subtasks: copiedSubTasks
            }
            updatedAllTasks[newDateString] = [...updatedAllTasks[newDateString], copiedTask]
          }
        })
      }
    })

    setAllTasks(updatedAllTasks)
  }

  const confirmReschedule = () => {
    if (!reschedulingTask || !rescheduleDate) return

    rescheduleTaskInstance(reschedulingTask, rescheduleDate, rescheduleMode)

    setShowRescheduleModal(false)
    setReschedulingTask(null)
    setRescheduleDate('')
    setRescheduleMode('move')
  }

  const handleRescheduleDateSelect = (dateString) => {
    setRescheduleDate(dateString)
  }

  // Sub-task operations
  const addSubTask = (currentDate, taskId, subTaskTitle) => {
    const tasks = allTasks[currentDate] || []
    const updatedTasks = tasks.map(task => {
      if (task.id === taskId) {
        const newSubTask = {
          id: crypto.randomUUID(),
          title: subTaskTitle,
          completed: false,
          createdAt: new Date().toISOString(),
          completedAt: null
        }
        return {
          ...task,
          subtasks: [...(task.subtasks || []), newSubTask]
        }
      }
      return task
    })
    setAllTasks({
      ...allTasks,
      [currentDate]: updatedTasks
    })
  }

  const toggleSubTask = (currentDate, taskId, subTaskId) => {
    const tasks = allTasks[currentDate] || []
    const updatedTasks = tasks.map(task => {
      if (task.id === taskId) {
        const updatedSubTasks = (task.subtasks || []).map(st =>
          st.id === subTaskId
            ? {
                ...st,
                completed: !st.completed,
                completedAt: !st.completed ? new Date().toISOString() : null
              }
            : st
        )
        return {
          ...task,
          subtasks: updatedSubTasks
        }
      }
      return task
    })
    setAllTasks({
      ...allTasks,
      [currentDate]: updatedTasks
    })
  }

  const deleteSubTask = (currentDate, taskId, subTaskId) => {
    const tasks = allTasks[currentDate] || []
    const updatedTasks = tasks.map(task => {
      if (task.id === taskId) {
        const updatedSubTasks = (task.subtasks || []).filter(st => st.id !== subTaskId)
        return {
          ...task,
          subtasks: updatedSubTasks
        }
      }
      return task
    })
    setAllTasks({
      ...allTasks,
      [currentDate]: updatedTasks
    })
  }

  const editSubTask = (currentDate, taskId, subTaskId, newTitle) => {
    const tasks = allTasks[currentDate] || []
    const updatedTasks = tasks.map(task => {
      if (task.id === taskId) {
        const updatedSubTasks = (task.subtasks || []).map(st =>
          st.id === subTaskId
            ? { ...st, title: newTitle }
            : st
        )
        return {
          ...task,
          subtasks: updatedSubTasks
        }
      }
      return task
    })
    setAllTasks({
      ...allTasks,
      [currentDate]: updatedTasks
    })
  }

  return {
    // Edit state
    editingTaskId,
    setEditingTaskId,
    editTitle,
    setEditTitle,
    editDescription,
    setEditDescription,
    editWeight,
    setEditWeight,
    selectedTask,
    setSelectedTask,

    // Reschedule state
    showRescheduleModal,
    setShowRescheduleModal,
    showRescheduleRecurringModal,
    setShowRescheduleRecurringModal,
    reschedulingTask,
    setReschedulingTask,
    rescheduleMode,
    setRescheduleMode,
    rescheduleDate,
    setRescheduleDate,

    // Operations
    resetEditForm,
    toggleTask,
    deleteTaskInstance,
    deleteThisAndFuture,
    startEditingTask,
    saveEdit,
    handleRescheduleClick,
    rescheduleTaskInstance,
    rescheduleThisAndFuture,
    confirmReschedule,
    handleRescheduleDateSelect,

    // Sub-task operations
    addSubTask,
    toggleSubTask,
    deleteSubTask,
    editSubTask,
  }
}

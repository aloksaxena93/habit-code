import { useState } from 'react'
import { format, parseISO } from 'date-fns'
import {
  updateTaskInDate,
  deleteTaskFromDate,
  updateRecurringTasks,
  deleteRecurringTasks
} from '../utils/taskOperations'

/**
 * Custom hook for task CRUD operations (add, edit, delete, toggle, reschedule)
 * @param {Object} allTasks - All tasks by date
 * @param {Function} setAllTasks - Function to update all tasks
 * @param {Function} updateTaskInDB - Function to persist updates to database
 * @param {Function} rescheduleTaskInDB - Function to reschedule task in database
 * @param {Function} updateRecurringTaskSeriesInDB - Function to update recurring series
 */
export function useTaskOperations(allTasks, setAllTasks, updateTaskInDB = null, rescheduleTaskInDB = null, updateRecurringTaskSeriesInDB = null) {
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

  // Add subtask state
  const [showAddSubTaskModal, setShowAddSubTaskModal] = useState(false)
  const [pendingSubTask, setPendingSubTask] = useState(null) // { taskId, title, task }

  const resetEditForm = () => {
    setEditingTaskId(null)
    setEditTitle('')
    setEditDescription('')
    setEditWeight(1)
  }

  const toggleTask = (currentDate, id) => {
    setAllTasks(updateTaskInDate(allTasks, currentDate, id, task => ({
      ...task,
      completed: !task.completed,
      completedAt: !task.completed ? new Date().toISOString() : null
    })))
  }

  const deleteTaskInstance = (currentDate, id) => {
    setAllTasks(deleteTaskFromDate(allTasks, currentDate, id))
  }

  const deleteThisAndFuture = (task) => {
    setAllTasks(deleteRecurringTasks(allTasks, task.recurringId, task.date))
  }

  const startEditingTask = (task) => {
    setEditingTaskId(task.id)
    setEditTitle(task.title)
    setEditDescription(task.description || '')
    setEditWeight(task.weight || 1)
  }

  const saveEdit = async (currentDate) => {
    if (editTitle.trim() === '') return

    const tasks = allTasks[currentDate] || []
    const taskBeingEdited = tasks.find(t => t.id === editingTaskId)

    const updates = {
      title: editTitle,
      description: editDescription,
      weight: editWeight
    }

    // Check if we're editing a recurring task series
    if (selectedTask && selectedTask.recurringId && taskBeingEdited.recurringId === selectedTask.recurringId) {
      // Edit this and all future instances
      if (updateRecurringTaskSeriesInDB) {
        await updateRecurringTaskSeriesInDB(taskBeingEdited.recurringId, taskBeingEdited.date, updates)
      } else {
        // Fallback to local state
        setAllTasks(updateRecurringTasks(
          allTasks,
          taskBeingEdited.recurringId,
          taskBeingEdited.date,
          updates
        ))
      }
      setSelectedTask(null)
    } else {
      // Edit only this instance
      if (updateTaskInDB) {
        // Database function handles optimistic update
        await updateTaskInDB(editingTaskId, updates)
      } else {
        // Fallback to local state only (for backwards compatibility)
        const updatedTasks = tasks.map(task =>
          task.id === editingTaskId
            ? { ...task, ...updates }
            : task
        )
        setAllTasks({
          ...allTasks,
          [currentDate]: updatedTasks
        })
      }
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

  const rescheduleTaskInstance = async (task, targetDate, mode) => {
    if (mode === 'move') {
      // Use database operation for move
      if (rescheduleTaskInDB) {
        await rescheduleTaskInDB(task.id, targetDate)
      } else {
        // Fallback to local state only
        const updatedAllTasks = { ...allTasks }
        updatedAllTasks[task.date] = updatedAllTasks[task.date].filter(t => t.id !== task.id)
        if (!updatedAllTasks[targetDate]) {
          updatedAllTasks[targetDate] = []
        }
        const movedTask = { ...task, date: targetDate, order: updatedAllTasks[targetDate].length }
        updatedAllTasks[targetDate] = [...updatedAllTasks[targetDate], movedTask]
        setAllTasks(updatedAllTasks)
      }
    } else {
      // Copy mode - create new task at target date (local only for now)
      const updatedAllTasks = { ...allTasks }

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
      setAllTasks(updatedAllTasks)
    }
  }

  const rescheduleThisAndFuture = (task, targetDate, mode) => {
    // NOTE: This handles recurring tasks which are not yet in database
    // Will need DB implementation when recurring tasks are migrated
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

  const confirmReschedule = async () => {
    if (!reschedulingTask || !rescheduleDate) return

    await rescheduleTaskInstance(reschedulingTask, rescheduleDate, rescheduleMode)

    setShowRescheduleModal(false)
    setReschedulingTask(null)
    setRescheduleDate('')
    setRescheduleMode('move')
  }

  const handleRescheduleDateSelect = (dateString) => {
    setRescheduleDate(dateString)
  }

  // Handler for adding subtask - checks if task is recurring
  const handleAddSubTask = (currentDate, taskId, title, addSubTaskToDBFn) => {
    const tasks = allTasks[currentDate] || []
    const task = tasks.find(t => t.id === taskId)

    if (!task) return

    if (task.recurringId) {
      // Show modal for recurring task
      setPendingSubTask({ taskId, title, task })
      setShowAddSubTaskModal(true)
    } else {
      // Add to this instance only
      if (addSubTaskToDBFn) {
        addSubTaskToDBFn(taskId, title)
      } else {
        addSubTask(currentDate, taskId, title)
      }
    }
  }

  // Sub-task operations
  const addSubTask = (currentDate, taskId, subTaskTitle) => {
    const newSubTask = {
      id: crypto.randomUUID(),
      title: subTaskTitle,
      completed: false,
      createdAt: new Date().toISOString(),
      completedAt: null
    }
    setAllTasks(updateTaskInDate(allTasks, currentDate, taskId, task => ({
      ...task,
      subtasks: [...(task.subtasks || []), newSubTask]
    })))
  }

  const toggleSubTask = (currentDate, taskId, subTaskId) => {
    setAllTasks(updateTaskInDate(allTasks, currentDate, taskId, task => ({
      ...task,
      subtasks: (task.subtasks || []).map(st =>
        st.id === subTaskId
          ? {
              ...st,
              completed: !st.completed,
              completedAt: !st.completed ? new Date().toISOString() : null
            }
          : st
      )
    })))
  }

  const deleteSubTask = (currentDate, taskId, subTaskId) => {
    setAllTasks(updateTaskInDate(allTasks, currentDate, taskId, task => ({
      ...task,
      subtasks: (task.subtasks || []).filter(st => st.id !== subTaskId)
    })))
  }

  const editSubTask = (currentDate, taskId, subTaskId, newTitle) => {
    setAllTasks(updateTaskInDate(allTasks, currentDate, taskId, task => ({
      ...task,
      subtasks: (task.subtasks || []).map(st =>
        st.id === subTaskId ? { ...st, title: newTitle } : st
      )
    })))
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

    // Add subtask state
    showAddSubTaskModal,
    setShowAddSubTaskModal,
    pendingSubTask,
    setPendingSubTask,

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
    handleAddSubTask,
    addSubTask,
    toggleSubTask,
    deleteSubTask,
    editSubTask,
  }
}

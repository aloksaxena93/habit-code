import { useState } from 'react'

/**
 * Custom hook for drag-and-drop task reordering
 * @param {Object} allTasks - All tasks by date
 * @param {Function} setAllTasks - Function to update all tasks
 * @param {Function} batchUpdateTaskOrdersFn - Function to persist order to database
 */
export function useDragAndDrop(allTasks, setAllTasks, batchUpdateTaskOrdersFn = null) {
  const [draggedTask, setDraggedTask] = useState(null)

  const handleDragStart = (e, task) => {
    setDraggedTask(task)
    e.dataTransfer.effectAllowed = 'move'
    e.currentTarget.style.opacity = '0.5'
  }

  const handleDragEnd = (e) => {
    e.currentTarget.style.opacity = '1'
    setDraggedTask(null)
  }

  const handleDragOver = (e) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
  }

  const handleDrop = async (e, targetTask, currentDate, tasks) => {
    e.preventDefault()

    if (!draggedTask || draggedTask.id === targetTask.id) return

    const draggedIndex = tasks.findIndex(t => t.id === draggedTask.id)
    const targetIndex = tasks.findIndex(t => t.id === targetTask.id)

    const newTasks = [...tasks]
    newTasks.splice(draggedIndex, 1)
    newTasks.splice(targetIndex, 0, draggedTask)

    // Update order field for all tasks
    const tasksWithOrder = newTasks.map((task, index) => ({
      ...task,
      order: index
    }))

    // Optimistic UI update
    setAllTasks({
      ...allTasks,
      [currentDate]: tasksWithOrder
    })

    // Persist to database
    if (batchUpdateTaskOrdersFn) {
      const updates = tasksWithOrder.map(task => ({
        id: task.id,
        task_order: task.order
      }))
      await batchUpdateTaskOrdersFn(updates)
    }
  }

  return {
    draggedTask,
    handleDragStart,
    handleDragEnd,
    handleDragOver,
    handleDrop,
  }
}

import { useState } from 'react'

/**
 * Custom hook for drag-and-drop task reordering
 */
export function useDragAndDrop(allTasks, setAllTasks) {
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

  const handleDrop = (e, targetTask, currentDate, tasks) => {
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

    setAllTasks({
      ...allTasks,
      [currentDate]: tasksWithOrder
    })
  }

  return {
    draggedTask,
    handleDragStart,
    handleDragEnd,
    handleDragOver,
    handleDrop,
  }
}

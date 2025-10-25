/**
 * useTaskData - Unified data layer for task management
 *
 * This abstraction allows easy switching between localStorage and Supabase
 * All task operations go through this single interface
 */

import { useSupabase } from './useSupabase'
// import { useLocalStorage } from './useLocalStorage'

// Toggle between storage backends here
const USE_SUPABASE = true

export function useTaskData() {
  // Single place to switch storage backend
  const supabaseData = useSupabase()
  // const localStorageData = useLocalStorage()

  const storage = USE_SUPABASE ? supabaseData : null // localStorageData

  return {
    // Core state
    context: storage.context,
    setContext: storage.setContext,
    allTasks: storage.allTasks,
    setAllTasks: storage.setAllTasks,
    isLoading: storage.isLoading || false,

    // Database operations (abstracted)
    operations: {
      createTask: storage.createTask,
      updateTask: storage.updateTask,
      deleteTask: storage.deleteTask,
      toggleTaskComplete: storage.toggleTaskComplete,
      rescheduleTask: storage.rescheduleTask,
      updateTaskOrder: storage.updateTaskOrder,
      batchUpdateTaskOrders: storage.batchUpdateTaskOrders,
      // Recurring tasks
      createRecurringTasks: storage.createRecurringTasks,
      deleteRecurringTaskSeries: storage.deleteRecurringTaskSeries,
      updateRecurringTaskSeries: storage.updateRecurringTaskSeries,
      // Subtasks
      createSubtask: storage.createSubtask,
      updateSubtask: storage.updateSubtask,
      deleteSubtask: storage.deleteSubtask,
      toggleSubtaskComplete: storage.toggleSubtaskComplete,
      addSubtaskToRecurringSeries: storage.addSubtaskToRecurringSeries,
      refetch: storage.refetch,
      // Undo/Redo
      undo: storage.undo,
      redo: storage.redo,
    },

    // Undo/Redo state
    canUndo: storage.canUndo || false,
    canRedo: storage.canRedo || false,

    // Metadata
    userId: storage.userId,
    supabase: storage.supabase, // For advanced operations
  }
}

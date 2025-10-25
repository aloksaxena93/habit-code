import { useState, useEffect } from 'react'
import { createClient } from '@supabase/supabase-js'
import { useOperationLog } from './useOperationLog'

// Initialize Supabase client from environment variables
const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
)

// Dev user ID from environment
const DEV_USER_ID = import.meta.env.VITE_DEV_USER_ID

/**
 * Custom hook to manage Supabase data
 * Replaces useLocalStorage for database-backed storage
 */
export function useSupabase() {
  const [context, setContext] = useState('personal')
  const [allTasks, setAllTasks] = useState({})
  const [isLoading, setIsLoading] = useState(true)

  // Operation log for undo/redo
  const operationLog = useOperationLog()

  // Fetch tasks from Supabase
  const fetchTasks = async () => {
    try {
      setIsLoading(true)

      const { data: tasks, error } = await supabase
        .from('tasks')
        .select(`
          *,
          subtasks (*)
        `)
        .eq('user_id', DEV_USER_ID)
        .eq('context', context)
        .order('date', { ascending: true })
        .order('task_order', { ascending: true })

      if (error) throw error

      // Transform tasks into the format the app expects
      // Group by date: { "2025-10-22": [...tasks], "2025-10-23": [...tasks] }
      const tasksByDate = {}

      tasks.forEach(task => {
        const dateKey = task.date
        if (!tasksByDate[dateKey]) {
          tasksByDate[dateKey] = []
        }

        // Transform subtasks to match app format
        const formattedSubtasks = (task.subtasks || [])
          .sort((a, b) => a.subtask_order - b.subtask_order)
          .map(st => ({
            id: st.id,
            title: st.title,
            completed: st.completed
          }))

        tasksByDate[dateKey].push({
          id: task.id,
          title: task.title,
          description: task.description || '',
          completed: task.completed,
          weight: task.weight,
          date: task.date,
          order: task.task_order,
          createdAt: task.created_at,
          completedAt: task.completed_at,
          subtasks: formattedSubtasks,
          isRecurring: task.is_recurring,
          recurringId: task.recurring_id,
          recurrenceFrequency: task.recurrence_frequency,
          recurrenceEndDate: task.recurrence_end_date,
          selectedDaysOfWeek: task.selected_days_of_week || [],
          isOverride: task.is_override
        })
      })

      setAllTasks(tasksByDate)
    } catch (error) {
      console.error('Error fetching tasks:', error)
    } finally {
      setIsLoading(false)
    }
  }

  // Fetch tasks when context changes
  useEffect(() => {
    fetchTasks()
  }, [context])

  // Subscribe to real-time changes
  useEffect(() => {
    const channel = supabase
      .channel('tasks-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tasks',
          filter: `user_id=eq.${DEV_USER_ID}`
        },
        (payload) => {
          console.log('Task changed:', payload)
          // Refetch tasks when something changes
          fetchTasks()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [context])

  // Update setAllTasks to sync with database
  const setAllTasksWithSync = async (newTasks) => {
    // For now, just update local state
    // Individual operations (add, edit, delete) will handle DB updates
    setAllTasks(newTasks)
  }

  // Database operation helpers
  const deleteTask = async (taskId) => {
    try {
      // Find the task before deleting (for undo)
      let deletedTask = null
      for (const date in allTasks) {
        const task = allTasks[date].find(t => t.id === taskId)
        if (task) {
          deletedTask = { ...task }
          break
        }
      }

      if (!deletedTask) return

      // Optimistic update - remove from UI immediately
      const updatedTasks = {}
      Object.keys(allTasks).forEach(date => {
        updatedTasks[date] = allTasks[date].filter(task => task.id !== taskId)
      })
      setAllTasks(updatedTasks)

      // Then update database in background
      const { error } = await supabase
        .from('tasks')
        .delete()
        .eq('id', taskId)
        .eq('user_id', DEV_USER_ID)

      if (error) {
        console.error('Error deleting task:', error)
        await fetchTasks()
        return
      }

      // Log operation for undo
      operationLog.logOperation({
        type: 'delete',
        taskId,
        task: deletedTask
      })
    } catch (error) {
      console.error('Error deleting task:', error)
      await fetchTasks()
    }
  }

  const updateTask = async (taskId, updates) => {
    try {
      // Find the task before updating (for undo)
      let oldTask = null
      for (const date in allTasks) {
        const task = allTasks[date].find(t => t.id === taskId)
        if (task) {
          oldTask = { ...task }
          break
        }
      }

      if (!oldTask) return

      // Optimistic update - update UI immediately
      const updatedTasks = {}
      Object.keys(allTasks).forEach(date => {
        updatedTasks[date] = allTasks[date].map(task =>
          task.id === taskId ? { ...task, ...updates } : task
        )
      })
      setAllTasks(updatedTasks)

      // Then update database in background
      const { error } = await supabase
        .from('tasks')
        .update(updates)
        .eq('id', taskId)
        .eq('user_id', DEV_USER_ID)

      if (error) {
        console.error('Error updating task:', error)
        await fetchTasks()
        return
      }

      // Log operation for undo
      operationLog.logOperation({
        type: 'update',
        taskId,
        updates,
        previousState: oldTask
      })
    } catch (error) {
      console.error('Error updating task:', error)
      await fetchTasks()
    }
  }

  const toggleTaskComplete = async (taskId, currentCompleted) => {
    await updateTask(taskId, {
      completed: !currentCompleted,
      completed_at: !currentCompleted ? new Date().toISOString() : null
    })
  }

  const updateTaskOrder = async (taskId, newOrder) => {
    try {
      const { error } = await supabase
        .from('tasks')
        .update({ task_order: newOrder })
        .eq('id', taskId)
        .eq('user_id', DEV_USER_ID)

      if (error) {
        console.error('Error updating task order:', error)
        await fetchTasks()
      }
    } catch (error) {
      console.error('Error updating task order:', error)
      await fetchTasks()
    }
  }

  const batchUpdateTaskOrders = async (updates) => {
    try {
      // updates is an array of { id, task_order }
      // Supabase doesn't support batch updates directly, so we'll do them in parallel
      const updatePromises = updates.map(({ id, task_order }) =>
        supabase
          .from('tasks')
          .update({ task_order })
          .eq('id', id)
          .eq('user_id', DEV_USER_ID)
      )

      const results = await Promise.all(updatePromises)

      // Check for errors
      const errors = results.filter(r => r.error)
      if (errors.length > 0) {
        console.error('Errors updating task orders:', errors)
        await fetchTasks()
      }
    } catch (error) {
      console.error('Error batch updating task orders:', error)
      await fetchTasks()
    }
  }

  const createTask = async (taskData) => {
    // Generate temporary ID for optimistic update
    const tempId = crypto.randomUUID()
    const dateKey = taskData.date

    try {
      // Optimistic update - add to UI immediately
      const existingTasksForDate = allTasks[dateKey] || []
      const nextOrder = existingTasksForDate.length

      const optimisticTask = {
        id: tempId,
        title: taskData.title,
        description: taskData.description || '',
        date: taskData.date,
        context: context,
        weight: taskData.weight || 1,
        task_order: nextOrder,
        completed: false,
        completed_at: null,
        created_at: new Date().toISOString(),
        is_recurring: taskData.isRecurring || false,
        recurring_id: taskData.recurringId || null,
        recurrence_frequency: taskData.recurrenceFrequency || null,
        recurrence_end_date: taskData.recurrenceEndDate || null,
        selected_days_of_week: taskData.selectedDaysOfWeek || null,
        subtasks: (taskData.subtasks || []).map((st, index) => ({
          id: crypto.randomUUID(),
          title: typeof st === 'string' ? st : st.title,
          completed: false,
          subtask_order: index
        }))
      }

      setAllTasks({
        ...allTasks,
        [dateKey]: [...existingTasksForDate, optimisticTask]
      })

      // Get max task_order for the date
      const { data: existingTasks } = await supabase
        .from('tasks')
        .select('task_order')
        .eq('user_id', DEV_USER_ID)
        .eq('date', taskData.date)
        .order('task_order', { ascending: false })
        .limit(1)

      const dbNextOrder = existingTasks?.length > 0 ? existingTasks[0].task_order + 1 : 0

      // Create the task in database
      const { data: newTask, error: createError } = await supabase
        .from('tasks')
        .insert({
          user_id: DEV_USER_ID,
          title: taskData.title,
          description: taskData.description || '',
          date: taskData.date,
          context: context,
          weight: taskData.weight || 1,
          task_order: dbNextOrder,
          completed: false,
          is_recurring: taskData.isRecurring || false,
          recurring_id: taskData.recurringId || null,
          recurrence_frequency: taskData.recurrenceFrequency || null,
          recurrence_end_date: taskData.recurrenceEndDate || null,
          selected_days_of_week: taskData.selectedDaysOfWeek || null
        })
        .select()
        .single()

      if (createError) throw createError

      // Create subtasks if provided
      let createdSubtasks = []
      if (taskData.subtasks && taskData.subtasks.length > 0) {
        const subtasksToInsert = taskData.subtasks.map((st, index) => ({
          task_id: newTask.id,
          title: typeof st === 'string' ? st : st.title,
          subtask_order: index,
          completed: false
        }))

        const { data: newSubtasks, error: subtasksError } = await supabase
          .from('subtasks')
          .insert(subtasksToInsert)
          .select()

        if (subtasksError) throw subtasksError
        createdSubtasks = newSubtasks || []
      }

      // Replace optimistic task with real task from DB
      setAllTasks(prev => ({
        ...prev,
        [dateKey]: prev[dateKey].map(task =>
          task.id === tempId ? { ...newTask, subtasks: createdSubtasks } : task
        )
      }))

      // Log operation for undo
      operationLog.logOperation({
        type: 'create',
        taskId: newTask.id,
        task: newTask
      })

      return newTask
    } catch (error) {
      console.error('Error creating task:', error)

      // Revert optimistic update on error
      setAllTasks(prev => ({
        ...prev,
        [dateKey]: (prev[dateKey] || []).filter(task => task.id !== tempId)
      }))

      throw error
    }
  }

  // Subtask operations
  const createSubtask = async (taskId, title) => {
    try {
      // Get current task's subtasks count for ordering
      const { data: existingSubtasks } = await supabase
        .from('subtasks')
        .select('subtask_order')
        .eq('task_id', taskId)
        .order('subtask_order', { ascending: false })
        .limit(1)

      const nextOrder = existingSubtasks?.length > 0 ? existingSubtasks[0].subtask_order + 1 : 0

      const { data: newSubtask, error } = await supabase
        .from('subtasks')
        .insert({
          task_id: taskId,
          title,
          subtask_order: nextOrder,
          completed: false
        })
        .select()
        .single()

      if (error) throw error

      // Optimistically add to UI
      const updatedTasks = {}
      Object.keys(allTasks).forEach(date => {
        updatedTasks[date] = allTasks[date].map(task =>
          task.id === taskId
            ? { ...task, subtasks: [...(task.subtasks || []), newSubtask] }
            : task
        )
      })
      setAllTasks(updatedTasks)

      return newSubtask
    } catch (error) {
      console.error('Error creating subtask:', error)
      throw error
    }
  }

  const updateSubtask = async (subtaskId, updates) => {
    try {
      const { error } = await supabase
        .from('subtasks')
        .update(updates)
        .eq('id', subtaskId)

      if (error) throw error

      // Optimistically update UI
      const updatedTasks = {}
      Object.keys(allTasks).forEach(date => {
        updatedTasks[date] = allTasks[date].map(task => ({
          ...task,
          subtasks: (task.subtasks || []).map(st =>
            st.id === subtaskId ? { ...st, ...updates } : st
          )
        }))
      })
      setAllTasks(updatedTasks)
    } catch (error) {
      console.error('Error updating subtask:', error)
      await fetchTasks() // Revert on error
    }
  }

  const deleteSubtask = async (subtaskId) => {
    try {
      // Optimistically remove from UI
      const updatedTasks = {}
      Object.keys(allTasks).forEach(date => {
        updatedTasks[date] = allTasks[date].map(task => ({
          ...task,
          subtasks: (task.subtasks || []).filter(st => st.id !== subtaskId)
        }))
      })
      setAllTasks(updatedTasks)

      const { error } = await supabase
        .from('subtasks')
        .delete()
        .eq('id', subtaskId)

      if (error) {
        console.error('Error deleting subtask:', error)
        await fetchTasks() // Revert on error
      }
    } catch (error) {
      console.error('Error deleting subtask:', error)
      await fetchTasks()
    }
  }

  const toggleSubtaskComplete = async (subtaskId, currentCompleted) => {
    await updateSubtask(subtaskId, {
      completed: !currentCompleted
    })
  }

  const addSubtaskToRecurringSeries = async (recurringId, startDate, subtaskTitle) => {
    try {
      // Get all recurring tasks from startDate forward
      const { data: recurringTasks, error: fetchError } = await supabase
        .from('tasks')
        .select('id, date')
        .eq('recurring_id', recurringId)
        .eq('user_id', DEV_USER_ID)
        .gte('date', startDate)
        .order('date', { ascending: true })

      if (fetchError) throw fetchError

      // For each task, get the max subtask order and add the new subtask
      const subtasksToInsert = []

      for (const task of recurringTasks) {
        // Get max subtask order for this task
        const { data: existingSubtasks } = await supabase
          .from('subtasks')
          .select('subtask_order')
          .eq('task_id', task.id)
          .order('subtask_order', { ascending: false })
          .limit(1)

        const nextOrder = existingSubtasks?.length > 0 ? existingSubtasks[0].subtask_order + 1 : 0

        subtasksToInsert.push({
          task_id: task.id,
          title: subtaskTitle,
          subtask_order: nextOrder,
          completed: false
        })
      }

      // Batch insert all subtasks
      const { error: insertError } = await supabase
        .from('subtasks')
        .insert(subtasksToInsert)

      if (insertError) throw insertError

      // Refetch tasks to update UI
      await fetchTasks()

      return { success: true }
    } catch (error) {
      console.error('Error adding subtask to recurring series:', error)
      throw error
    }
  }

  // Recurring task operations
  const createRecurringTasks = async (taskInstances) => {
    // taskInstances is array of task objects with all dates generated
    const recurringId = crypto.randomUUID()

    try {
      // Prepare all task instances for batch insert
      const tasksToInsert = []
      const subtasksToInsert = []

      // OPTIMIZATION: Get all unique dates and fetch max orders in a single query
      const uniqueDates = [...new Set(taskInstances.map(i => i.date))]

      const { data: existingTasks } = await supabase
        .from('tasks')
        .select('date, task_order')
        .eq('user_id', DEV_USER_ID)
        .in('date', uniqueDates)
        .order('task_order', { ascending: false })

      // Build a map of date -> max order
      const orderMap = {}
      existingTasks?.forEach(row => {
        if (!orderMap[row.date] || orderMap[row.date] < row.task_order) {
          orderMap[row.date] = row.task_order
        }
      })

      // Now build all tasks using the order map
      for (const instance of taskInstances) {
        const nextOrder = (orderMap[instance.date] ?? -1) + 1
        orderMap[instance.date] = nextOrder  // Increment for next task on same date

        const taskId = crypto.randomUUID()

        tasksToInsert.push({
          id: taskId,
          user_id: DEV_USER_ID,
          title: instance.title,
          description: instance.description || '',
          date: instance.date,
          context: context,
          weight: instance.weight || 1,
          task_order: nextOrder,
          completed: false,
          is_recurring: true,
          recurring_id: recurringId,
          recurrence_frequency: instance.recurrenceFrequency,
          recurrence_end_date: instance.recurrenceEndDate,
          selected_days_of_week: instance.selectedDaysOfWeek
        })

        // Prepare subtasks for this instance
        if (instance.subtasks && instance.subtasks.length > 0) {
          instance.subtasks.forEach((st, index) => {
            subtasksToInsert.push({
              task_id: taskId,
              title: typeof st === 'string' ? st : st.title,
              subtask_order: index,
              completed: false
            })
          })
        }
      }

      // Batch insert all tasks
      const { error: tasksError } = await supabase
        .from('tasks')
        .insert(tasksToInsert)

      if (tasksError) throw tasksError

      // Batch insert all subtasks
      if (subtasksToInsert.length > 0) {
        const { error: subtasksError } = await supabase
          .from('subtasks')
          .insert(subtasksToInsert)

        if (subtasksError) throw subtasksError
      }

      // Refetch to get all instances with proper formatting
      await fetchTasks()

      return { success: true, recurringId }
    } catch (error) {
      console.error('Error creating recurring tasks:', error)
      throw error
    }
  }

  const deleteRecurringTaskSeries = async (recurringId, startDate) => {
    try {
      // Delete all instances from startDate forward
      const { error } = await supabase
        .from('tasks')
        .delete()
        .eq('recurring_id', recurringId)
        .eq('user_id', DEV_USER_ID)
        .gte('date', startDate)

      if (error) throw error

      // Optimistically update UI
      const updatedTasks = {}
      Object.keys(allTasks).forEach(date => {
        if (date >= startDate) {
          updatedTasks[date] = allTasks[date].filter(t => t.recurringId !== recurringId)
        } else {
          updatedTasks[date] = allTasks[date]
        }
      })
      setAllTasks(updatedTasks)
    } catch (error) {
      console.error('Error deleting recurring task series:', error)
      await fetchTasks()
    }
  }

  const updateRecurringTaskSeries = async (recurringId, startDate, updates) => {
    try {
      // Update all instances from startDate forward
      const { error } = await supabase
        .from('tasks')
        .update(updates)
        .eq('recurring_id', recurringId)
        .eq('user_id', DEV_USER_ID)
        .gte('date', startDate)

      if (error) throw error

      // Optimistically update UI
      const updatedTasks = {}
      Object.keys(allTasks).forEach(date => {
        if (date >= startDate) {
          updatedTasks[date] = allTasks[date].map(task =>
            task.recurringId === recurringId ? { ...task, ...updates } : task
          )
        } else {
          updatedTasks[date] = allTasks[date]
        }
      })
      setAllTasks(updatedTasks)
    } catch (error) {
      console.error('Error updating recurring task series:', error)
      await fetchTasks()
    }
  }

  // Reschedule operations
  const rescheduleTask = async (taskId, newDate) => {
    try {
      // Find the task
      let task = null
      for (const date in allTasks) {
        const found = allTasks[date].find(t => t.id === taskId)
        if (found) {
          task = found
          break
        }
      }

      if (!task) return

      // Optimistically update UI
      const updatedTasks = {}
      Object.keys(allTasks).forEach(date => {
        if (date === task.date) {
          // Remove from old date
          updatedTasks[date] = allTasks[date].filter(t => t.id !== taskId)
        } else if (date === newDate) {
          // Add to new date
          updatedTasks[date] = [...(allTasks[date] || []), { ...task, date: newDate }]
        } else {
          updatedTasks[date] = allTasks[date]
        }
      })

      // Handle case where newDate doesn't exist yet
      if (!updatedTasks[newDate]) {
        updatedTasks[newDate] = [{ ...task, date: newDate }]
      }

      setAllTasks(updatedTasks)

      // Update database
      const { error } = await supabase
        .from('tasks')
        .update({ date: newDate })
        .eq('id', taskId)
        .eq('user_id', DEV_USER_ID)

      if (error) {
        console.error('Error rescheduling task:', error)
        await fetchTasks()
      }
    } catch (error) {
      console.error('Error rescheduling task:', error)
      await fetchTasks()
    }
  }

  // Undo/Redo operations
  const undo = async () => {
    const operation = operationLog.getUndoOperation()
    if (!operation) return

    try {
      if (operation.type === 'delete') {
        // Re-create the deleted task
        await createTaskDirect(operation.task)
      } else if (operation.type === 'create') {
        // Delete the created task
        await deleteTaskDirect(operation.taskId)
      } else if (operation.type === 'update') {
        // Restore previous state
        await updateTaskDirect(operation.taskId, operation.previousState)
      }

      operationLog.moveBackward()
    } catch (error) {
      console.error('Error during undo:', error)
    }
  }

  const redo = async () => {
    const operation = operationLog.getRedoOperation()
    if (!operation) return

    try {
      if (operation.type === 'delete') {
        // Re-delete the task
        await deleteTaskDirect(operation.taskId)
      } else if (operation.type === 'create') {
        // Re-create the task
        await createTaskDirect(operation.task)
      } else if (operation.type === 'update') {
        // Re-apply updates
        await updateTaskDirect(operation.taskId, operation.updates)
      }

      operationLog.moveForward()
    } catch (error) {
      console.error('Error during redo:', error)
    }
  }

  // Direct operations (without logging, used by undo/redo)
  const createTaskDirect = async (taskData) => {
    const dateKey = taskData.date
    const existingTasksForDate = allTasks[dateKey] || []

    setAllTasks({
      ...allTasks,
      [dateKey]: [...existingTasksForDate, taskData]
    })

    await supabase.from('tasks').insert({
      ...taskData,
      user_id: DEV_USER_ID,
      context
    })
  }

  const deleteTaskDirect = async (taskId) => {
    const updatedTasks = {}
    Object.keys(allTasks).forEach(date => {
      updatedTasks[date] = allTasks[date].filter(task => task.id !== taskId)
    })
    setAllTasks(updatedTasks)

    await supabase
      .from('tasks')
      .delete()
      .eq('id', taskId)
      .eq('user_id', DEV_USER_ID)
  }

  const updateTaskDirect = async (taskId, updates) => {
    const updatedTasks = {}
    Object.keys(allTasks).forEach(date => {
      updatedTasks[date] = allTasks[date].map(task =>
        task.id === taskId ? { ...task, ...updates } : task
      )
    })
    setAllTasks(updatedTasks)

    await supabase
      .from('tasks')
      .update(updates)
      .eq('id', taskId)
      .eq('user_id', DEV_USER_ID)
  }

  return {
    context,
    setContext,
    allTasks,
    setAllTasks: setAllTasksWithSync,
    isLoading,
    refetch: fetchTasks,
    supabase,
    userId: DEV_USER_ID,
    // Database operations
    deleteTask,
    updateTask,
    toggleTaskComplete,
    createTask,
    rescheduleTask,
    updateTaskOrder,
    batchUpdateTaskOrders,
    // Recurring task operations
    createRecurringTasks,
    deleteRecurringTaskSeries,
    updateRecurringTaskSeries,
    // Subtask operations
    createSubtask,
    updateSubtask,
    deleteSubtask,
    toggleSubtaskComplete,
    addSubtaskToRecurringSeries,
    // Undo/Redo
    undo,
    redo,
    canUndo: operationLog.canUndo,
    canRedo: operationLog.canRedo
  }
}

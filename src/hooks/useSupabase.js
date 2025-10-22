import { useState, useEffect } from 'react'
import { createClient } from '@supabase/supabase-js'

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
        // If error, revert by refetching
        console.error('Error deleting task:', error)
        await fetchTasks()
      }
    } catch (error) {
      console.error('Error deleting task:', error)
      await fetchTasks() // Revert on error
    }
  }

  const updateTask = async (taskId, updates) => {
    try {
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
        // If error, revert by refetching
        console.error('Error updating task:', error)
        await fetchTasks()
      }
    } catch (error) {
      console.error('Error updating task:', error)
      await fetchTasks() // Revert on error
    }
  }

  const toggleTaskComplete = async (taskId, currentCompleted) => {
    await updateTask(taskId, {
      completed: !currentCompleted,
      completed_at: !currentCompleted ? new Date().toISOString() : null
    })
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
      if (taskData.subtasks && taskData.subtasks.length > 0) {
        const subtasksToInsert = taskData.subtasks.map((st, index) => ({
          task_id: newTask.id,
          title: typeof st === 'string' ? st : st.title,
          subtask_order: index,
          completed: false
        }))

        const { error: subtasksError } = await supabase
          .from('subtasks')
          .insert(subtasksToInsert)

        if (subtasksError) throw subtasksError
      }

      // Replace optimistic task with real task from DB
      setAllTasks(prev => ({
        ...prev,
        [dateKey]: prev[dateKey].map(task =>
          task.id === tempId ? { ...newTask, subtasks: optimisticTask.subtasks } : task
        )
      }))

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
    // Subtask operations
    createSubtask,
    updateSubtask,
    deleteSubtask,
    toggleSubtaskComplete
  }
}

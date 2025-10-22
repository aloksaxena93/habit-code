import { useState, useEffect } from 'react'
import { createClient } from '@supabase/supabase-js'

// Initialize Supabase client
const supabase = createClient(
  'https://smnwqlxujrntfgfruodw.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNtbndxbHh1anJudGZnZnJ1b2R3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjEwODUyOTEsImV4cCI6MjA3NjY2MTI5MX0.RKSr3b_uIzHt2bBlDVJvJsXD3G0XM-yDPHJ-LJWY1iQ'
)

// Hardcoded dev user ID
const DEV_USER_ID = '00000000-0000-0000-0000-000000000001'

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

  return {
    context,
    setContext,
    allTasks,
    setAllTasks: setAllTasksWithSync,
    isLoading,
    refetch: fetchTasks,
    supabase,
    userId: DEV_USER_ID
  }
}

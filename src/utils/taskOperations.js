/**
 * Utility functions for task and subtask operations
 * These eliminate redundant patterns across the codebase
 */

/**
 * Update a specific task in a date's task list
 * @param {Object} allTasks - All tasks organized by date
 * @param {string} date - The date key (YYYY-MM-DD)
 * @param {string} taskId - The task ID to update
 * @param {Function|Object} updateFn - Update function or object with updates
 * @returns {Object} Updated allTasks object
 */
export const updateTaskInDate = (allTasks, date, taskId, updateFn) => {
  const updater = typeof updateFn === 'function'
    ? updateFn
    : (task) => ({ ...task, ...updateFn })

  return {
    ...allTasks,
    [date]: (allTasks[date] || []).map(task =>
      task.id === taskId ? updater(task) : task
    )
  }
}

/**
 * Update a task across all dates (searches all dates for the task)
 * @param {Object} allTasks - All tasks organized by date
 * @param {string} taskId - The task ID to update
 * @param {Function|Object} updateFn - Update function or object with updates
 * @returns {Object} Updated allTasks object
 */
export const updateTaskGlobally = (allTasks, taskId, updateFn) => {
  const updater = typeof updateFn === 'function'
    ? updateFn
    : (task) => ({ ...task, ...updateFn })

  const updated = {}
  Object.keys(allTasks).forEach(date => {
    updated[date] = allTasks[date].map(task =>
      task.id === taskId ? updater(task) : task
    )
  })
  return updated
}

/**
 * Delete a task from a specific date
 * @param {Object} allTasks - All tasks organized by date
 * @param {string} date - The date key (YYYY-MM-DD)
 * @param {string} taskId - The task ID to delete
 * @returns {Object} Updated allTasks object
 */
export const deleteTaskFromDate = (allTasks, date, taskId) => {
  return {
    ...allTasks,
    [date]: (allTasks[date] || []).filter(task => task.id !== taskId)
  }
}

/**
 * Delete a task from all dates (searches all dates)
 * @param {Object} allTasks - All tasks organized by date
 * @param {string} taskId - The task ID to delete
 * @returns {Object} Updated allTasks object
 */
export const deleteTaskGlobally = (allTasks, taskId) => {
  const updated = {}
  Object.keys(allTasks).forEach(date => {
    updated[date] = allTasks[date].filter(task => task.id !== taskId)
  })
  return updated
}

/**
 * Update recurring tasks (all instances from a start date forward)
 * @param {Object} allTasks - All tasks organized by date
 * @param {string} recurringId - The recurring task group ID
 * @param {string} startDate - Date to start updates from (YYYY-MM-DD)
 * @param {Function|Object} updateFn - Update function or object with updates
 * @returns {Object} Updated allTasks object
 */
export const updateRecurringTasks = (allTasks, recurringId, startDate, updateFn) => {
  const updater = typeof updateFn === 'function'
    ? updateFn
    : (task) => ({ ...task, ...updateFn })

  const updated = {}
  Object.keys(allTasks).forEach(date => {
    if (date >= startDate) {
      updated[date] = allTasks[date].map(task =>
        task.recurringId === recurringId ? updater(task) : task
      )
    } else {
      updated[date] = allTasks[date]
    }
  })
  return updated
}

/**
 * Delete recurring tasks (all instances from a start date forward)
 * @param {Object} allTasks - All tasks organized by date
 * @param {string} recurringId - The recurring task group ID
 * @param {string} startDate - Date to start deletions from (YYYY-MM-DD)
 * @returns {Object} Updated allTasks object
 */
export const deleteRecurringTasks = (allTasks, recurringId, startDate) => {
  const updated = {}
  Object.keys(allTasks).forEach(date => {
    if (date >= startDate) {
      updated[date] = allTasks[date].filter(
        task => task.recurringId !== recurringId
      )
    } else {
      updated[date] = allTasks[date]
    }
  })
  return updated
}

/**
 * Update a subtask within a task
 * @param {Object} task - The task containing the subtask
 * @param {string} subtaskId - The subtask ID to update
 * @param {Function|Object} updateFn - Update function or object with updates
 * @returns {Object} Updated task object
 */
export const updateSubtaskInTask = (task, subtaskId, updateFn) => {
  const updater = typeof updateFn === 'function'
    ? updateFn
    : (subtask) => ({ ...subtask, ...updateFn })

  return {
    ...task,
    subtasks: (task.subtasks || []).map(st =>
      st.id === subtaskId ? updater(st) : st
    )
  }
}

/**
 * Delete a subtask from a task
 * @param {Object} task - The task containing the subtask
 * @param {string} subtaskId - The subtask ID to delete
 * @returns {Object} Updated task object
 */
export const deleteSubtaskFromTask = (task, subtaskId) => {
  return {
    ...task,
    subtasks: (task.subtasks || []).filter(st => st.id !== subtaskId)
  }
}

/**
 * Add a subtask to a task
 * @param {Object} task - The task to add subtask to
 * @param {Object} subtask - The subtask to add
 * @returns {Object} Updated task object
 */
export const addSubtaskToTask = (task, subtask) => {
  return {
    ...task,
    subtasks: [...(task.subtasks || []), subtask]
  }
}

/**
 * Update a subtask across all tasks in all dates
 * Useful for global subtask updates when you don't know which task contains it
 * @param {Object} allTasks - All tasks organized by date
 * @param {string} subtaskId - The subtask ID to update
 * @param {Function|Object} updateFn - Update function or object with updates
 * @returns {Object} Updated allTasks object
 */
export const updateSubtaskGlobally = (allTasks, subtaskId, updateFn) => {
  const updated = {}
  Object.keys(allTasks).forEach(date => {
    updated[date] = allTasks[date].map(task =>
      updateSubtaskInTask(task, subtaskId, updateFn)
    )
  })
  return updated
}

/**
 * Delete a subtask from all tasks in all dates
 * @param {Object} allTasks - All tasks organized by date
 * @param {string} subtaskId - The subtask ID to delete
 * @returns {Object} Updated allTasks object
 */
export const deleteSubtaskGlobally = (allTasks, subtaskId) => {
  const updated = {}
  Object.keys(allTasks).forEach(date => {
    updated[date] = allTasks[date].map(task =>
      deleteSubtaskFromTask(task, subtaskId)
    )
  })
  return updated
}

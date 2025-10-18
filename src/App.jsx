import { useState, useEffect, useRef } from 'react'
import { format, addDays, subDays, parseISO, eachDayOfInterval, getDay, startOfMonth, endOfMonth, startOfWeek, endOfWeek, isSameDay, isSameMonth, isToday as isTodayFn, addWeeks, subWeeks } from 'date-fns'
import './App.css'

// Helper function to get today's date in YYYY-MM-DD format
const getTodayString = () => format(new Date(), 'yyyy-MM-dd')

function App() {
  const [currentDate, setCurrentDate] = useState(getTodayString())
  const [viewMode, setViewMode] = useState('day') // 'day' or 'week'
  const [allTasks, setAllTasks] = useState({}) // Tasks grouped by date
  const [newTaskTitle, setNewTaskTitle] = useState('')
  const [newTaskDescription, setNewTaskDescription] = useState('')
  const [newTaskWeight, setNewTaskWeight] = useState(1)
  const [expandedTaskId, setExpandedTaskId] = useState(null)
  const [editingTaskId, setEditingTaskId] = useState(null)
  const [editTitle, setEditTitle] = useState('')
  const [editDescription, setEditDescription] = useState('')
  const [editWeight, setEditWeight] = useState(1)
  const [draggedTask, setDraggedTask] = useState(null)
  const isFirstRender = useRef(true)

  // Recurring task state
  const [isRecurring, setIsRecurring] = useState(false)
  const [recurrenceFrequency, setRecurrenceFrequency] = useState('daily')
  const [selectedDaysOfWeek, setSelectedDaysOfWeek] = useState([])
  const [recurrenceEndDate, setRecurrenceEndDate] = useState('')

  // Modal state
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showRecurringModal, setShowRecurringModal] = useState(false)
  const [showDatePickerModal, setShowDatePickerModal] = useState(false)
  const [showRecurringCalendar, setShowRecurringCalendar] = useState(false)
  const [selectedTask, setSelectedTask] = useState(null)

  // Load data from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('habitEngineData')
    if (saved) {
      try {
        const data = JSON.parse(saved)
        setAllTasks(data.tasks || {})
        // Always start with today's date when app loads
        // (The saved currentDate is only useful for navigation within a session)
      } catch (error) {
        console.error('Failed to load data from localStorage:', error)
      }
    }
  }, [])

  // Save to localStorage whenever tasks or currentDate changes
  useEffect(() => {
    // Skip saving on the very first render to avoid overwriting loaded data
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }

    const dataToSave = {
      tasks: allTasks,
      settings: { currentDate }
    }
    localStorage.setItem('habitEngineData', JSON.stringify(dataToSave))
  }, [allTasks, currentDate])

  // Get tasks for the current date
  const tasks = allTasks[currentDate] || []

  // Generate recurring task instances
  const generateRecurringInstances = (baseTask, pattern, recurringId) => {
    const instances = []
    const startDate = parseISO(currentDate)
    const endDate = parseISO(pattern.endDate)

    const allDates = eachDayOfInterval({ start: startDate, end: endDate })

    allDates.forEach(date => {
      const dayOfWeek = getDay(date)
      let shouldInclude = false

      if (pattern.frequency === 'daily') {
        shouldInclude = true
      } else if (pattern.frequency === 'weekly') {
        shouldInclude = pattern.daysOfWeek.includes(dayOfWeek)
      } else if (pattern.frequency === 'custom') {
        shouldInclude = pattern.daysOfWeek.includes(dayOfWeek)
      }

      if (shouldInclude) {
        const dateString = format(date, 'yyyy-MM-dd')
        const instance = {
          ...baseTask,
          id: crypto.randomUUID(),
          date: dateString,
          instanceDate: dateString,
          recurringId: recurringId,
        }
        instances.push({ date: dateString, task: instance })
      }
    })

    return instances
  }

  const addTask = (e) => {
    e.preventDefault()
    if (newTaskTitle.trim() === '') return

    const baseTask = {
      title: newTaskTitle,
      description: newTaskDescription,
      completed: false,
      weight: newTaskWeight,
      createdAt: new Date().toISOString(),
      completedAt: null,
    }

    if (isRecurring && recurrenceEndDate) {
      // Generate recurring task instances
      const recurringId = crypto.randomUUID()
      const pattern = {
        frequency: recurrenceFrequency,
        daysOfWeek: selectedDaysOfWeek,
        endDate: recurrenceEndDate
      }

      const instances = generateRecurringInstances(
        {
          ...baseTask,
          isRecurring: true,
          recurrencePattern: pattern,
        },
        pattern,
        recurringId
      )

      // Group instances by date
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

      // Reset recurring form
      setIsRecurring(false)
      setRecurrenceFrequency('daily')
      setSelectedDaysOfWeek([])
      setRecurrenceEndDate('')
    } else {
      // Regular one-time task
      const task = {
        ...baseTask,
        id: crypto.randomUUID(),
        date: currentDate,
        order: tasks.length,
        isRecurring: false,
      }

      setAllTasks({
        ...allTasks,
        [currentDate]: [...tasks, task]
      })
    }

    setNewTaskTitle('')
    setNewTaskDescription('')
    setNewTaskWeight(1)
  }

  const toggleExpanded = (id) => {
    if (editingTaskId !== id) {
      setExpandedTaskId(expandedTaskId === id ? null : id)
    }
  }

  const toggleTask = (id) => {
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

  const handleDeleteClick = (task) => {
    if (task.recurringId) {
      // This is a recurring task - show modal
      setSelectedTask(task)
      setShowDeleteModal(true)
    } else {
      // Regular task - delete immediately
      deleteTaskInstance(task.id)
    }
  }

  const deleteTaskInstance = (id) => {
    const updatedTasks = tasks.filter(task => task.id !== id)
    setAllTasks({
      ...allTasks,
      [currentDate]: updatedTasks
    })
  }

  const deleteThisAndFuture = (task) => {
    const updatedAllTasks = { ...allTasks }

    // Find all tasks with the same recurringId and date >= currentTask.date
    Object.keys(updatedAllTasks).forEach(date => {
      if (date >= task.date) {
        updatedAllTasks[date] = updatedAllTasks[date].filter(
          t => t.recurringId !== task.recurringId
        )
      }
    })

    setAllTasks(updatedAllTasks)
    setShowDeleteModal(false)
    setSelectedTask(null)
  }

  const handleEditClick = (task) => {
    if (task.recurringId) {
      // This is a recurring task - show modal
      setSelectedTask(task)
      setShowEditModal(true)
    } else {
      // Regular task - edit immediately
      startEditingTask(task)
    }
  }

  const startEditingTask = (task) => {
    setEditingTaskId(task.id)
    setEditTitle(task.title)
    setEditDescription(task.description || '')
    setEditWeight(task.weight || 1)
    setExpandedTaskId(task.id)
  }

  const editThisAndFuture = (task) => {
    // Start editing and store that we're editing a series
    startEditingTask(task)
    setShowEditModal(false)
    setSelectedTask(task) // Store so we know to edit all future instances
  }

  const saveEdit = () => {
    if (editTitle.trim() === '') return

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

    setEditingTaskId(null)
    setEditTitle('')
    setEditDescription('')
    setEditWeight(1)
  }

  const cancelEdit = () => {
    setEditingTaskId(null)
    setEditTitle('')
    setEditDescription('')
    setEditWeight(1)
  }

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

  const handleDrop = (e, targetTask) => {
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

  // Date navigation functions
  const goToPreviousDay = () => {
    const prevDay = subDays(parseISO(currentDate), 1)
    setCurrentDate(format(prevDay, 'yyyy-MM-dd'))
  }

  const goToNextDay = () => {
    const nextDay = addDays(parseISO(currentDate), 1)
    setCurrentDate(format(nextDay, 'yyyy-MM-dd'))
  }

  const goToPreviousWeek = () => {
    const prevWeek = subWeeks(parseISO(currentDate), 1)
    setCurrentDate(format(prevWeek, 'yyyy-MM-dd'))
  }

  const goToNextWeek = () => {
    const nextWeek = addWeeks(parseISO(currentDate), 1)
    setCurrentDate(format(nextWeek, 'yyyy-MM-dd'))
  }

  const goToToday = () => {
    setCurrentDate(getTodayString())
  }

  // Get the week containing currentDate
  const getCurrentWeekDays = () => {
    const date = parseISO(currentDate)
    const weekStart = startOfWeek(date)
    const weekEnd = endOfWeek(date)
    return eachDayOfInterval({ start: weekStart, end: weekEnd })
  }

  const handleDayClick = (dateString) => {
    setCurrentDate(dateString)
    setViewMode('day')
  }

  const handleDateSelect = (newDate) => {
    setCurrentDate(newDate)
    setShowDatePickerModal(false)
  }

  // Calendar generation
  const [calendarMonth, setCalendarMonth] = useState(new Date())
  const [recurringCalendarMonth, setRecurringCalendarMonth] = useState(new Date())
  
  const generateCalendarDays = (monthDate) => {
    const monthStart = startOfMonth(monthDate)
    const monthEnd = endOfMonth(monthDate)
    const startDate = startOfWeek(monthStart)
    const endDate = endOfWeek(monthEnd)
    
    const days = eachDayOfInterval({ start: startDate, end: endDate })
    return days
  }

  const goToNextMonth = () => {
    setCalendarMonth(addDays(startOfMonth(calendarMonth), 32))
  }

  const goToPrevMonth = () => {
    setCalendarMonth(subDays(startOfMonth(calendarMonth), 1))
  }

  const goToRecurringNextMonth = () => {
    setRecurringCalendarMonth(addDays(startOfMonth(recurringCalendarMonth), 32))
  }

  const goToRecurringPrevMonth = () => {
    setRecurringCalendarMonth(subDays(startOfMonth(recurringCalendarMonth), 1))
  }

  const handleRecurringDateSelect = (dateString) => {
    setRecurrenceEndDate(dateString)
    setShowRecurringCalendar(false)
  }

  const isToday = currentDate === getTodayString()
  const weekDays = getCurrentWeekDays()
  const weekStart = weekDays[0]
  const weekEnd = weekDays[6]

  return (
    <div className={`app ${viewMode === 'week' ? 'week-mode' : ''}`}>
      <h1>Habit Engine</h1>
      <p className="subtitle">Alok Saxena</p>

      {/* View Toggle */}
      <div className="view-toggle">
        <button
          onClick={() => setViewMode('day')}
          className={`view-toggle-button ${viewMode === 'day' ? 'active' : ''}`}
        >
          Day
        </button>
        <button
          onClick={() => setViewMode('week')}
          className={`view-toggle-button ${viewMode === 'week' ? 'active' : ''}`}
        >
          Week
        </button>
      </div>

      {/* Date Navigation */}
      <div className="date-navigation">
        <button
          onClick={viewMode === 'day' ? goToPreviousDay : goToPreviousWeek}
          className="nav-button"
          title={viewMode === 'day' ? 'Previous day' : 'Previous week'}
        >
          ←
        </button>
        <div className="date-display">
          <span
            className="current-date clickable"
            onClick={() => setShowDatePickerModal(true)}
            title="Click to select a date"
          >
            {viewMode === 'day'
              ? format(parseISO(currentDate), 'EEEE, MMMM d, yyyy')
              : `${format(weekStart, 'MMM d')} - ${format(weekEnd, 'MMM d, yyyy')}`
            }
          </span>
          <button
            onClick={goToToday}
            className={`today-button ${isToday ? 'hidden' : ''}`}
            disabled={isToday}
          >
            Jump to Today
          </button>
        </div>
        <button
          onClick={viewMode === 'day' ? goToNextDay : goToNextWeek}
          className="nav-button"
          title={viewMode === 'day' ? 'Next day' : 'Next week'}
        >
          →
        </button>
      </div>

      <form onSubmit={addTask} className="task-form">
        <input
          type="text"
          id="task-title"
          name="task-title"
          value={newTaskTitle}
          onChange={(e) => setNewTaskTitle(e.target.value)}
          placeholder="What do you want to accomplish?"
          className="task-input"
        />
        <textarea
          id="task-description"
          name="task-description"
          value={newTaskDescription}
          onChange={(e) => setNewTaskDescription(e.target.value)}
          placeholder="Add a description (optional)"
          className="task-textarea"
          rows="3"
        />

        <div className="task-weight-input">
          <label htmlFor="new-task-weight">Weight:</label>
          <input
            id="new-task-weight"
            type="number"
            min="0.1"
            max="10"
            step="0.1"
            value={newTaskWeight}
            onChange={(e) => setNewTaskWeight(parseFloat(e.target.value) || 1)}
            className="weight-input"
          />
        </div>

        {/* Recurring Task Button */}
        <button
          type="button"
          onClick={() => setShowRecurringModal(true)}
          className="recurring-button"
        >
          {isRecurring ? '✓ Recurring Task Configured' : '+ Make Recurring'}
        </button>

        <button type="submit" className="add-button">Add Task</button>
      </form>

      <div className={`tasks-container ${viewMode === 'week' ? 'week-mode' : ''}`}>
        {viewMode === 'day' ? (
          /* Day View */
          <div className="task-list">
            <h2>
              {isToday ? 'Today\'s Tasks' : 'Tasks'}
              {!isToday && <span className="historical-indicator"> (Historical)</span>}
              {tasks.length > 0 && (() => {
                const completedCount = tasks.filter(t => t.completed).length
                const totalCount = tasks.length
                const unweightedPercent = Math.round((completedCount / totalCount) * 100)
                
                const completedWeight = tasks.filter(t => t.completed).reduce((sum, t) => sum + (t.weight || 1), 0)
                const totalWeight = tasks.reduce((sum, t) => sum + (t.weight || 1), 0)
                const weightedPercent = Math.round((completedWeight / totalWeight) * 100)
                
                return (
                  <span className="task-counter">
                    {unweightedPercent}% ({completedCount}/{totalCount}) · {weightedPercent}% weighted
                  </span>
                )
              })()}
            </h2>
            {tasks.length === 0 ? (
              <p className="empty-state">No tasks yet</p>
            ) : (
              tasks.map(task => (
                <div
                  key={task.id}
                  className={`task-item ${task.completed ? 'completed' : ''} ${expandedTaskId === task.id ? 'expanded' : ''} ${editingTaskId === task.id ? 'editing' : ''}`}
                  draggable={editingTaskId !== task.id}
                  onDragStart={(e) => handleDragStart(e, task)}
                  onDragEnd={handleDragEnd}
                  onDragOver={handleDragOver}
                  onDrop={(e) => handleDrop(e, task)}
                >
                  {editingTaskId === task.id ? (
                    <div className="task-edit-form">
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="task-edit-input"
                        placeholder="Task title"
                        autoFocus
                      />
                      <textarea
                        value={editDescription}
                        onChange={(e) => setEditDescription(e.target.value)}
                        className="task-edit-textarea"
                        placeholder="Description (optional)"
                        rows="3"
                      />
                      <div className="task-weight-input">
                        <label htmlFor="weight-input">Weight:</label>
                        <input
                          id="weight-input"
                          type="number"
                          min="0.1"
                          max="10"
                          step="0.1"
                          value={editWeight}
                          onChange={(e) => setEditWeight(parseFloat(e.target.value) || 1)}
                          className="weight-input"
                        />
                      </div>
                      <div className="task-edit-buttons">
                        <button onClick={saveEdit} className="save-button">Save</button>
                        <button onClick={cancelEdit} className="cancel-button">Cancel</button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="task-header" onClick={() => toggleExpanded(task.id)}>
                        <input
                          type="checkbox"
                          checked={task.completed}
                          onChange={(e) => {
                            e.stopPropagation()
                            toggleTask(task.id)
                          }}
                          onClick={(e) => e.stopPropagation()}
                        />
                        <span className="task-title">
                          {task.title}
                          {task.recurringId && (
                            <span className="recurring-badge" title="Recurring task">
                              ⟲
                            </span>
                          )}
                        </span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            handleEditClick(task)
                          }}
                          className="edit-button"
                        ></button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            handleDeleteClick(task)
                          }}
                          className="delete-button"
                        ></button>
                      </div>
                      {task.description && expandedTaskId === task.id && (
                        <div className="task-description">
                          {task.description}
                        </div>
                      )}
                    </>
                  )}
                </div>
              ))
            )}
          </div>
        ) : (
          /* Week View */
          <div className="week-view">
            <div className="week-grid">
              {weekDays.map((day) => {
                const dateString = format(day, 'yyyy-MM-dd')
                const dayTasks = allTasks[dateString] || []
                const isDayToday = dateString === getTodayString()
                const completedCount = dayTasks.filter(t => t.completed).length
                
                const completedWeight = dayTasks.filter(t => t.completed).reduce((sum, t) => sum + (t.weight || 1), 0)
                const totalWeight = dayTasks.reduce((sum, t) => sum + (t.weight || 1), 0)
                const weightedPercent = totalWeight > 0 ? Math.round((completedWeight / totalWeight) * 100) : 0

                return (
                  <div
                    key={dateString}
                    className={`week-day-box ${isDayToday ? 'today' : ''}`}
                    onClick={() => handleDayClick(dateString)}
                  >
                    <div className="week-day-header">
                      <div className="week-day-name">{format(day, 'EEE')}</div>
                      <div className="week-day-date">{format(day, 'd')}</div>
                    </div>
                    {dayTasks.length > 0 && (
                      <div className="week-day-progress">
                        {completedCount}/{dayTasks.length} · {weightedPercent}%
                      </div>
                    )}
                    <div className="week-day-tasks">
                      {dayTasks.length === 0 ? (
                        <div className="week-no-tasks">No tasks</div>
                      ) : (
                        dayTasks.map(task => (
                          <div key={task.id} className={`week-task-item ${task.completed ? 'completed' : ''}`}>
                            <span className="week-task-checkbox">{task.completed ? '✓' : '○'}</span>
                            <span className="week-task-title">{task.title}</span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && selectedTask && (
        <div className="modal-overlay" onClick={() => setShowDeleteModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>Delete Recurring Task</h3>
            <p>This is a recurring task. What would you like to delete?</p>
            <div className="modal-buttons">
              <button
                onClick={() => {
                  deleteTaskInstance(selectedTask.id)
                  setShowDeleteModal(false)
                  setSelectedTask(null)
                }}
                className="modal-button primary"
              >
                Delete This Instance Only
              </button>
              <button
                onClick={() => deleteThisAndFuture(selectedTask)}
                className="modal-button danger"
              >
                Delete This and Future Instances
              </button>
              <button
                onClick={() => {
                  setShowDeleteModal(false)
                  setSelectedTask(null)
                }}
                className="modal-button secondary"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Confirmation Modal */}
      {showEditModal && selectedTask && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>Edit Recurring Task</h3>
            <p>This is a recurring task. What would you like to edit?</p>
            <div className="modal-buttons">
              <button
                onClick={() => {
                  startEditingTask(selectedTask)
                  setShowEditModal(false)
                  setSelectedTask(null)
                }}
                className="modal-button primary"
              >
                Edit This Instance Only
              </button>
              <button
                onClick={() => {
                  editThisAndFuture(selectedTask)
                  setSelectedTask(null)
                }}
                className="modal-button warning"
              >
                Edit This and Future Instances
              </button>
              <button
                onClick={() => {
                  setShowEditModal(false)
                  setSelectedTask(null)
                }}
                className="modal-button secondary"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Recurring Task Configuration Modal */}
      {showRecurringModal && (
        <div className="modal-overlay" onClick={() => setShowRecurringModal(false)}>
          <div className="modal-content recurring-modal" onClick={(e) => e.stopPropagation()}>
            <h3>Configure Recurring Task</h3>
            <p>Set up how often this task should repeat</p>
            
            <div className="recurring-options">
              <div className="frequency-selector">
                <label>Frequency:</label>
                <select
                  value={recurrenceFrequency}
                  onChange={(e) => {
                    setRecurrenceFrequency(e.target.value)
                    if (e.target.value === 'daily') {
                      setSelectedDaysOfWeek([])
                    }
                  }}
                  className="frequency-select"
                >
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="custom">Custom Days</option>
                </select>
              </div>

              {recurrenceFrequency === 'weekly' && (
                <div className="day-selector">
                  <label>Day of week:</label>
                  <select
                    value={selectedDaysOfWeek[0] || ''}
                    onChange={(e) => setSelectedDaysOfWeek([parseInt(e.target.value)])}
                    className="day-select"
                  >
                    <option value="">Select a day</option>
                    <option value="0">Sunday</option>
                    <option value="1">Monday</option>
                    <option value="2">Tuesday</option>
                    <option value="3">Wednesday</option>
                    <option value="4">Thursday</option>
                    <option value="5">Friday</option>
                    <option value="6">Saturday</option>
                  </select>
                </div>
              )}

              {recurrenceFrequency === 'custom' && (
                <div className="days-selector">
                  <label>Days of week:</label>
                  <div className="days-checkboxes">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, index) => (
                      <label key={index} className="day-checkbox">
                        <input
                          type="checkbox"
                          checked={selectedDaysOfWeek.includes(index)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedDaysOfWeek([...selectedDaysOfWeek, index].sort())
                            } else {
                              setSelectedDaysOfWeek(selectedDaysOfWeek.filter(d => d !== index))
                            }
                          }}
                        />
                        <span>{day}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <div className="end-date-selector">
                <label>Populate until:</label>
                <button
                  type="button"
                  onClick={() => setShowRecurringCalendar(!showRecurringCalendar)}
                  className="date-select-button"
                >
                  {recurrenceEndDate 
                    ? format(parseISO(recurrenceEndDate), 'MMMM d, yyyy')
                    : 'Select end date'}
                </button>

                {showRecurringCalendar && (
                  <div className="inline-calendar">
                    {/* Calendar Header */}
                    <div className="calendar-header">
                      <button 
                        type="button"
                        onClick={goToRecurringPrevMonth} 
                        className="calendar-nav-btn"
                      >
                        ←
                      </button>
                      <h4 className="calendar-month-year">
                        {format(recurringCalendarMonth, 'MMMM yyyy')}
                      </h4>
                      <button 
                        type="button"
                        onClick={goToRecurringNextMonth} 
                        className="calendar-nav-btn"
                      >
                        →
                      </button>
                    </div>

                    {/* Calendar Days of Week */}
                    <div className="calendar-weekdays">
                      {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                        <div key={day} className="calendar-weekday">
                          {day}
                        </div>
                      ))}
                    </div>

                    {/* Calendar Days Grid */}
                    <div className="calendar-days">
                      {generateCalendarDays(recurringCalendarMonth).map((day, index) => {
                        const dateString = format(day, 'yyyy-MM-dd')
                        const isSelected = dateString === recurrenceEndDate
                        const isCurrentMonth = isSameMonth(day, recurringCalendarMonth)
                        const isTodayDay = isTodayFn(day)
                        const isBeforeToday = dateString < currentDate
                        
                        return (
                          <button
                            key={index}
                            type="button"
                            onClick={() => handleRecurringDateSelect(dateString)}
                            disabled={isBeforeToday}
                            className={`calendar-day 
                              ${isSelected ? 'selected' : ''} 
                              ${!isCurrentMonth ? 'other-month' : ''}
                              ${isTodayDay ? 'today' : ''}
                              ${isBeforeToday ? 'disabled' : ''}
                            `}
                          >
                            {format(day, 'd')}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="modal-buttons">
              <button
                onClick={() => {
                  if (recurrenceEndDate && (recurrenceFrequency === 'daily' || selectedDaysOfWeek.length > 0)) {
                    setIsRecurring(true)
                    setShowRecurringModal(false)
                  }
                }}
                className="modal-button primary"
                disabled={!recurrenceEndDate || (recurrenceFrequency !== 'daily' && selectedDaysOfWeek.length === 0)}
              >
                Save Recurrence
              </button>
              <button
                onClick={() => {
                  setIsRecurring(false)
                  setRecurrenceFrequency('daily')
                  setSelectedDaysOfWeek([])
                  setRecurrenceEndDate('')
                  setShowRecurringModal(false)
                }}
                className="modal-button secondary"
              >
                Clear & Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Date Picker Modal */}
      {showDatePickerModal && (
        <div className="modal-overlay" onClick={() => setShowDatePickerModal(false)}>
          <div className="modal-content date-picker-modal" onClick={(e) => e.stopPropagation()}>
            <h3>Select a Date</h3>
            
            <div className="calendar-container">
              {/* Calendar Header */}
              <div className="calendar-header">
                <button onClick={goToPrevMonth} className="calendar-nav-btn">
                  ←
                </button>
                <h4 className="calendar-month-year">
                  {format(calendarMonth, 'MMMM yyyy')}
                </h4>
                <button onClick={goToNextMonth} className="calendar-nav-btn">
                  →
                </button>
              </div>

              {/* Calendar Days of Week */}
              <div className="calendar-weekdays">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                  <div key={day} className="calendar-weekday">
                    {day}
                  </div>
                ))}
              </div>

              {/* Calendar Days Grid */}
              <div className="calendar-days">
                {generateCalendarDays(calendarMonth).map((day, index) => {
                  const dateString = format(day, 'yyyy-MM-dd')
                  const isSelected = dateString === currentDate
                  const isCurrentMonth = isSameMonth(day, calendarMonth)
                  const isTodayDay = isTodayFn(day)
                  
                  return (
                    <button
                      key={index}
                      onClick={() => handleDateSelect(dateString)}
                      className={`calendar-day 
                        ${isSelected ? 'selected' : ''} 
                        ${!isCurrentMonth ? 'other-month' : ''}
                        ${isTodayDay ? 'today' : ''}
                      `}
                    >
                      {format(day, 'd')}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="modal-buttons">
              <button
                onClick={() => {
                  handleDateSelect(getTodayString())
                }}
                className="modal-button primary"
              >
                Go to Today
              </button>
              <button
                onClick={() => setShowDatePickerModal(false)}
                className="modal-button secondary"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default App

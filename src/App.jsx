import { useState, useEffect } from 'react'
import Modal from './components/Modal'
import Calendar from './components/Calendar'
import DateNavigation from './components/DateNavigation'
import TaskForm from './components/TaskForm'
import DayView from './components/DayView'
import WeekView from './components/WeekView'
import RecurringModal from './components/modals/RecurringModal'
import RescheduleModals from './components/modals/RescheduleModals'
import AIChat from './components/AIChat'
import { useTaskData } from './hooks/useTaskData'
import { useTaskOperations } from './hooks/useTaskOperations'
import { useRecurringTasks } from './hooks/useRecurringTasks'
import { getTodayString } from './utils/taskHelpers'
import { getCurrentWeekDays, goToPreviousDay, goToNextDay, goToPreviousWeek, goToNextWeek, goToToday } from './utils/dateHelpers'
import './App.css'

function App() {
  // Core state
  const [currentDate, setCurrentDate] = useState(getTodayString())
  const [viewMode, setViewMode] = useState('day')
  const [expandedTaskId, setExpandedTaskId] = useState(null)

  // New task form state
  const [newTaskTitle, setNewTaskTitle] = useState('')
  const [newTaskDescription, setNewTaskDescription] = useState('')
  const [newTaskWeight, setNewTaskWeight] = useState(1)
  const [newTaskSubtasks, setNewTaskSubtasks] = useState([])

  // Modal state
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showDatePickerModal, setShowDatePickerModal] = useState(false)
  const [showAddTaskModal, setShowAddTaskModal] = useState(false)

  // Custom hooks - unified data layer
  const { context, setContext, allTasks, setAllTasks, isLoading, operations, canUndo, canRedo } = useTaskData()
  const {
    createTask, updateTask, deleteTask, toggleTaskComplete, rescheduleTask,
    createRecurringTasks, deleteRecurringTaskSeries, updateRecurringTaskSeries,
    createSubtask, updateSubtask, deleteSubtask, toggleSubtaskComplete,
    addSubtaskToRecurringSeries,
    updateTaskOrder, batchUpdateTaskOrders,
    undo, redo
  } = operations

  const taskOps = useTaskOperations(allTasks, setAllTasks, updateTask, rescheduleTask, updateRecurringTaskSeries)

  const recurringTasks = useRecurringTasks(allTasks, setAllTasks, currentDate, createRecurringTasks)

  // Get tasks for the current date
  const tasks = allTasks[currentDate] || []

  // Form reset functions
  const resetNewTaskForm = () => {
    setNewTaskTitle('')
    setNewTaskDescription('')
    setNewTaskWeight(1)
    setNewTaskSubtasks([])
  }

  // Add task handler
  const addTask = async (e) => {
    e.preventDefault()
    if (newTaskTitle.trim() === '') return

    const taskData = {
      title: newTaskTitle,
      description: newTaskDescription,
      weight: newTaskWeight,
      date: currentDate,
      subtasks: newTaskSubtasks,
    }

    if (recurringTasks.isRecurring && recurringTasks.recurrenceEndDate) {
      // Add recurring task - now saves to database
      await recurringTasks.addRecurringTask({
        ...taskData,
        completed: false,
        createdAt: new Date().toISOString(),
        completedAt: null,
      })
    } else {
      // Regular one-time task - save to database
      await createTask(taskData)
    }

    resetNewTaskForm()
    setShowAddTaskModal(false)
  }

  // Delete handlers
  const handleDeleteClick = (task) => {
    if (task.recurringId) {
      taskOps.setSelectedTask(task)
      setShowDeleteModal(true)
    } else {
      // Delete from database
      deleteTask(task.id)
    }
  }

  // Edit handlers
  const handleEditClick = (task) => {
    if (task.recurringId) {
      taskOps.setSelectedTask(task)
      setShowEditModal(true)
    } else {
      taskOps.startEditingTask(task)
      setExpandedTaskId(task.id)
    }
  }

  const editThisAndFuture = (task) => {
    taskOps.startEditingTask(task)
    setExpandedTaskId(task.id)
    setShowEditModal(false)
    taskOps.setSelectedTask(task)
  }

  // Date navigation
  const handlePrevious = () => {
    setCurrentDate(viewMode === 'day' ? goToPreviousDay(currentDate) : goToPreviousWeek(currentDate))
  }

  const handleNext = () => {
    setCurrentDate(viewMode === 'day' ? goToNextDay(currentDate) : goToNextWeek(currentDate))
  }

  const handleToday = () => {
    setCurrentDate(goToToday())
  }

  const handleDayClick = (dateString) => {
    setCurrentDate(dateString)
    setViewMode('day')
  }

  const handleDateSelect = (newDate) => {
    setCurrentDate(newDate)
    setShowDatePickerModal(false)
  }

  // Calculate values for rendering
  const isToday = currentDate === getTodayString()
  const weekDays = getCurrentWeekDays(currentDate)
  const weekStart = weekDays[0]
  const weekEnd = weekDays[6]

  // Keyboard shortcuts for undo/redo
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Ctrl+Z or Cmd+Z for undo
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault()
        if (canUndo) undo()
      }
      // Ctrl+Y or Cmd+Shift+Z for redo
      if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.shiftKey && e.key === 'z'))) {
        e.preventDefault()
        if (canRedo) redo()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [canUndo, canRedo, undo, redo])

  return (
    <div className={`app ${viewMode === 'week' ? 'week-mode' : ''} ${context === 'work' ? 'work-mode' : ''}`}>
      <h1>Habit Code</h1>
      <p className="subtitle">Alok Saxena</p>

      {/* Context Toggle */}
      <div className="context-toggle">
        <button
          onClick={() => setContext('personal')}
          className={`context-toggle-button ${context === 'personal' ? 'active' : ''}`}
        >
          🏠 Personal
        </button>
        <button
          onClick={() => setContext('work')}
          className={`context-toggle-button ${context === 'work' ? 'active' : ''}`}
        >
          💼 Work
        </button>
      </div>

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
      <DateNavigation
        viewMode={viewMode}
        currentDate={currentDate}
        weekStart={weekStart}
        weekEnd={weekEnd}
        isToday={isToday}
        onPrevious={handlePrevious}
        onNext={handleNext}
        onToday={handleToday}
        onDateClick={() => setShowDatePickerModal(true)}
      />

      {/* Tasks Container */}
      <div className={`tasks-container ${viewMode === 'week' ? 'week-mode' : ''}`}>
        {isLoading ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#666' }}>
            Loading tasks...
          </div>
        ) : (
          <>
            {/* Day View - Always mounted, visibility controlled by CSS */}
            <div className={`view-wrapper ${viewMode === 'day' ? 'active' : 'inactive'}`}>
              <DayView
            tasks={tasks}
            currentDate={currentDate}
            allTasks={allTasks}
            setAllTasks={setAllTasks}
            expandedTaskId={expandedTaskId}
            setExpandedTaskId={setExpandedTaskId}
            editingTaskId={taskOps.editingTaskId}
            editTitle={taskOps.editTitle}
            setEditTitle={taskOps.setEditTitle}
            editDescription={taskOps.editDescription}
            setEditDescription={taskOps.setEditDescription}
            editWeight={taskOps.editWeight}
            setEditWeight={taskOps.setEditWeight}
            onToggleTask={(id) => {
              const task = tasks.find(t => t.id === id)
              if (task) toggleTaskComplete(id, task.completed)
            }}
            onEditClick={handleEditClick}
            onDeleteClick={handleDeleteClick}
            onSaveEdit={() => taskOps.saveEdit(currentDate)}
            onCancelEdit={taskOps.resetEditForm}
            onRescheduleClick={taskOps.handleRescheduleClick}
            onBatchUpdateOrders={batchUpdateTaskOrders}
            onAddSubTask={(taskId, title) => taskOps.handleAddSubTask(currentDate, taskId, title, createSubtask)}
            onToggleSubTask={(taskId, subTaskId) => {
              const task = tasks.find(t => t.id === taskId)
              const subtask = task?.subtasks?.find(st => st.id === subTaskId)
              if (subtask) toggleSubtaskComplete(subTaskId, subtask.completed)
            }}
            onDeleteSubTask={(taskId, subTaskId) => deleteSubtask(subTaskId)}
            onEditSubTask={(taskId, subTaskId, newTitle) => updateSubtask(subTaskId, { title: newTitle })}
            onAddTaskClick={() => setShowAddTaskModal(true)}
          />
        </div>

        {/* Week View - Always mounted, visibility controlled by CSS */}
            <div className={`view-wrapper ${viewMode === 'week' ? 'active' : 'inactive'}`}>
              <WeekView
                weekDays={weekDays}
                allTasks={allTasks}
                onDayClick={handleDayClick}
              />
            </div>
          </>
        )}
      </div>

      {/* Add Task Modal */}
      <Modal
        show={showAddTaskModal}
        title="Add New Task"
        className="add-task-modal"
        onCancel={() => {
          setShowAddTaskModal(false)
          resetNewTaskForm()
        }}
      >
        <TaskForm
          newTaskTitle={newTaskTitle}
          setNewTaskTitle={setNewTaskTitle}
          newTaskDescription={newTaskDescription}
          setNewTaskDescription={setNewTaskDescription}
          newTaskWeight={newTaskWeight}
          setNewTaskWeight={setNewTaskWeight}
          isRecurring={recurringTasks.isRecurring}
          onSubmit={addTask}
          onRecurringClick={() => recurringTasks.setShowRecurringModal(true)}
          newTaskSubtasks={newTaskSubtasks}
          setNewTaskSubtasks={setNewTaskSubtasks}
        />
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        show={showDeleteModal && taskOps.selectedTask}
        title="Delete Recurring Task"
        message="This is a recurring task. What would you like to delete?"
        options={taskOps.selectedTask ? [
          {
            label: 'Delete This Instance Only',
            onClick: () => {
              deleteTask(taskOps.selectedTask.id)
              setShowDeleteModal(false)
              taskOps.setSelectedTask(null)
            },
            variant: 'primary'
          },
          {
            label: 'Delete This and Future Instances',
            onClick: () => {
              deleteRecurringTaskSeries(taskOps.selectedTask.recurringId, taskOps.selectedTask.date)
              setShowDeleteModal(false)
              taskOps.setSelectedTask(null)
            },
            variant: 'danger'
          }
        ] : []}
        onCancel={() => {
          setShowDeleteModal(false)
          taskOps.setSelectedTask(null)
        }}
      />

      {/* Edit Confirmation Modal */}
      <Modal
        show={showEditModal && taskOps.selectedTask}
        title="Edit Recurring Task"
        message="This is a recurring task. What would you like to edit?"
        options={taskOps.selectedTask ? [
          {
            label: 'Edit This Instance Only',
            onClick: () => {
              taskOps.startEditingTask(taskOps.selectedTask)
              setExpandedTaskId(taskOps.selectedTask.id)
              setShowEditModal(false)
              taskOps.setSelectedTask(null)
            },
            variant: 'primary'
          },
          {
            label: 'Edit This and Future Instances',
            onClick: () => {
              editThisAndFuture(taskOps.selectedTask)
              // Don't clear selectedTask here - it's needed in saveEdit to know we're editing the series
            },
            variant: 'warning'
          }
        ] : []}
        onCancel={() => {
          setShowEditModal(false)
          taskOps.setSelectedTask(null)
        }}
      />

      {/* Recurring Task Configuration Modal */}
      <RecurringModal
        show={recurringTasks.showRecurringModal}
        recurrenceFrequency={recurringTasks.recurrenceFrequency}
        setRecurrenceFrequency={recurringTasks.setRecurrenceFrequency}
        selectedDaysOfWeek={recurringTasks.selectedDaysOfWeek}
        setSelectedDaysOfWeek={recurringTasks.setSelectedDaysOfWeek}
        recurrenceEndDate={recurringTasks.recurrenceEndDate}
        showRecurringCalendar={recurringTasks.showRecurringCalendar}
        setShowRecurringCalendar={recurringTasks.setShowRecurringCalendar}
        currentDate={currentDate}
        onDateSelect={recurringTasks.handleRecurringDateSelect}
        onSave={() => {
          if (recurringTasks.recurrenceEndDate &&
              (recurringTasks.recurrenceFrequency === 'daily' || recurringTasks.selectedDaysOfWeek.length > 0)) {
            recurringTasks.setIsRecurring(true)
            recurringTasks.setShowRecurringModal(false)
          }
        }}
        onClearAndClose={() => {
          recurringTasks.resetRecurringForm()
          recurringTasks.setShowRecurringModal(false)
        }}
      />

      {/* Date Picker Modal */}
      <Modal
        show={showDatePickerModal}
        title="Select a Date"
        className="date-picker-modal"
        options={[
          {
            label: 'Go to Today',
            onClick: () => handleDateSelect(getTodayString()),
            variant: 'primary'
          }
        ]}
        onCancel={() => setShowDatePickerModal(false)}
      >
        <Calendar
          selectedDate={currentDate}
          onSelect={handleDateSelect}
        />
      </Modal>

      {/* Reschedule Modals */}
      <RescheduleModals
        showRescheduleRecurringModal={taskOps.showRescheduleRecurringModal}
        showRescheduleModal={taskOps.showRescheduleModal}
        reschedulingTask={taskOps.reschedulingTask}
        rescheduleDate={taskOps.rescheduleDate}
        rescheduleMode={taskOps.rescheduleMode}
        selectedTask={taskOps.selectedTask}
        setShowRescheduleRecurringModal={taskOps.setShowRescheduleRecurringModal}
        setShowRescheduleModal={taskOps.setShowRescheduleModal}
        setReschedulingTask={taskOps.setReschedulingTask}
        setRescheduleDate={taskOps.setRescheduleDate}
        setRescheduleMode={taskOps.setRescheduleMode}
        setSelectedTask={taskOps.setSelectedTask}
        onDateSelect={taskOps.handleRescheduleDateSelect}
        onConfirmReschedule={taskOps.confirmReschedule}
        onRescheduleThisAndFuture={taskOps.rescheduleThisAndFuture}
      />

      {/* Add Subtask to Recurring Task Modal */}
      <Modal
        show={taskOps.showAddSubTaskModal && taskOps.pendingSubTask}
        title="Add Subtask to Recurring Task"
        message="This is a recurring task. Where would you like to add this subtask?"
        options={taskOps.pendingSubTask ? [
          {
            label: 'Add to This Instance Only',
            onClick: () => {
              createSubtask(taskOps.pendingSubTask.taskId, taskOps.pendingSubTask.title)
              taskOps.setShowAddSubTaskModal(false)
              taskOps.setPendingSubTask(null)
            },
            variant: 'primary'
          },
          {
            label: 'Add to This and Future Instances',
            onClick: async () => {
              await addSubtaskToRecurringSeries(
                taskOps.pendingSubTask.task.recurringId,
                taskOps.pendingSubTask.task.date,
                taskOps.pendingSubTask.title
              )
              taskOps.setShowAddSubTaskModal(false)
              taskOps.setPendingSubTask(null)
            },
            variant: 'warning'
          }
        ] : []}
        onCancel={() => {
          taskOps.setShowAddSubTaskModal(false)
          taskOps.setPendingSubTask(null)
        }}
      />

      {/* AI Chat Assistant */}
      <AIChat />
    </div>
  )
}

export default App

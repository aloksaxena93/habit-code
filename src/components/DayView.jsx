import { useMemo } from 'react'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import TaskItem from './TaskItem'
import { calculateProgress, getTodayString } from '../utils/taskHelpers'

function DayView({
  tasks,
  currentDate,
  allTasks,
  setAllTasks,
  expandedTaskId,
  setExpandedTaskId,
  editingTaskId,
  editTitle,
  setEditTitle,
  editDescription,
  setEditDescription,
  editWeight,
  setEditWeight,
  onToggleTask,
  onEditClick,
  onDeleteClick,
  onSaveEdit,
  onCancelEdit,
  onRescheduleClick,
  onBatchUpdateOrders,
  onAddSubTask,
  onToggleSubTask,
  onDeleteSubTask,
  onEditSubTask,
  onAddTaskClick
}) {
  const progress = calculateProgress(tasks)
  const isToday = currentDate === getTodayString()
  const isFuture = currentDate > getTodayString()
  const isPast = currentDate < getTodayString()

  // Configure sensors for drag detection
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8, // Require 8px movement before drag starts
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  // Get task IDs for SortableContext
  const taskIds = useMemo(() => tasks.map(task => task.id), [tasks])

  const handleDragEnd = async (event) => {
    const { active, over } = event

    if (over && active.id !== over.id) {
      const oldIndex = tasks.findIndex(task => task.id === active.id)
      const newIndex = tasks.findIndex(task => task.id === over.id)

      // Reorder the tasks array
      const reorderedTasks = arrayMove(tasks, oldIndex, newIndex)

      // Update order field for all tasks
      const tasksWithOrder = reorderedTasks.map((task, index) => ({
        ...task,
        order: index
      }))

      // Optimistically update UI
      setAllTasks({
        ...allTasks,
        [currentDate]: tasksWithOrder
      })

      // Persist to database
      if (onBatchUpdateOrders) {
        const updates = tasksWithOrder.map(task => ({
          id: task.id,
          task_order: task.order
        }))
        await onBatchUpdateOrders(updates)
      }
    }
  }

  return (
    <div className="task-list">
      <h2>
        {isToday ? 'Today\'s Tasks' : 'Tasks'}
        {isPast && <span className="historical-indicator"> (Historical)</span>}
        {isFuture && <span className="historical-indicator"> (Future)</span>}
        {progress && (
          <span className="task-counter">
            {progress.unweightedPercent}% ({progress.completedCount}/{progress.totalCount}) · {progress.weightedPercent}% weighted
          </span>
        )}
      </h2>
      {tasks.length === 0 ? (
        <p className="empty-state">No tasks yet</p>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext items={taskIds} strategy={verticalListSortingStrategy}>
            {tasks.map(task => (
              <TaskItem
                key={task.id}
                task={task}
                isExpanded={expandedTaskId === task.id}
                isEditing={editingTaskId === task.id}
                editTitle={editTitle}
                setEditTitle={setEditTitle}
                editDescription={editDescription}
                setEditDescription={setEditDescription}
                editWeight={editWeight}
                setEditWeight={setEditWeight}
                onToggle={() => onToggleTask(task.id)}
                onExpand={() => {
                  if (editingTaskId !== task.id) {
                    setExpandedTaskId(expandedTaskId === task.id ? null : task.id)
                  }
                }}
                onEdit={() => onEditClick(task)}
                onDelete={() => onDeleteClick(task)}
                onSaveEdit={onSaveEdit}
                onCancelEdit={onCancelEdit}
                onReschedule={() => onRescheduleClick(task)}
                onAddSubTask={onAddSubTask}
                onToggleSubTask={onToggleSubTask}
                onDeleteSubTask={onDeleteSubTask}
                onEditSubTask={onEditSubTask}
              />
            ))}
          </SortableContext>
        </DndContext>
      )}

      {/* Add Task Button */}
      <div className="add-task-bar" onClick={onAddTaskClick}>
        <span className="add-task-text">+ Add Task</span>
      </div>
    </div>
  )
}

export default DayView

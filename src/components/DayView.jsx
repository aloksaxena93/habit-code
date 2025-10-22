import TaskItem from './TaskItem'
import { calculateProgress, getTodayString } from '../utils/taskHelpers'

function DayView({
  tasks,
  currentDate,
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
  onDragStart,
  onDragEnd,
  onDragOver,
  onDrop,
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
        tasks.map(task => (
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
            onDragStart={onDragStart}
            onDragEnd={onDragEnd}
            onDragOver={onDragOver}
            onDrop={onDrop}
            onAddSubTask={onAddSubTask}
            onToggleSubTask={onToggleSubTask}
            onDeleteSubTask={onDeleteSubTask}
            onEditSubTask={onEditSubTask}
          />
        ))
      )}

      {/* Add Task Button */}
      <div className="add-task-bar" onClick={onAddTaskClick}>
        <span className="add-task-text">+ Add Task</span>
      </div>
    </div>
  )
}

export default DayView

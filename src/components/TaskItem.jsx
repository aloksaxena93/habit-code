function TaskItem({
  task,
  isExpanded,
  isEditing,
  editTitle,
  setEditTitle,
  editDescription,
  setEditDescription,
  editWeight,
  setEditWeight,
  onToggle,
  onExpand,
  onEdit,
  onDelete,
  onSaveEdit,
  onCancelEdit,
  onReschedule,
  onDragStart,
  onDragEnd,
  onDragOver,
  onDrop
}) {
  return (
    <div
      className={`task-item ${task.completed ? 'completed' : ''} ${isExpanded ? 'expanded' : ''} ${isEditing ? 'editing' : ''}`}
      draggable={!isEditing}
      onDragStart={(e) => onDragStart(e, task)}
      onDragEnd={onDragEnd}
      onDragOver={onDragOver}
      onDrop={(e) => onDrop(e, task)}
    >
      {isEditing ? (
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
            <button onClick={onSaveEdit} className="save-button">Save</button>
            <button onClick={onCancelEdit} className="cancel-button">Cancel</button>
          </div>
        </div>
      ) : (
        <>
          <div className="task-header" onClick={onExpand}>
            <input
              type="checkbox"
              checked={task.completed}
              onChange={(e) => {
                e.stopPropagation()
                onToggle()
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
                onEdit()
              }}
              className="edit-button"
            ></button>
            <button
              onClick={(e) => {
                e.stopPropagation()
                onDelete()
              }}
              className="delete-button"
            ></button>
          </div>
          {isExpanded && (
            <div className="task-expanded-content">
              {task.description && (
                <div className="task-description">
                  {task.description}
                </div>
              )}
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  onReschedule()
                }}
                className="reschedule-button"
              >
                📅 Reschedule
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default TaskItem

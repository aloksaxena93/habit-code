import { useState } from 'react'

function SubTaskList({ subtasks = [], onAddSubTask, onToggleSubTask, onDeleteSubTask, onEditSubTask }) {
  const [newSubTaskTitle, setNewSubTaskTitle] = useState('')
  const [editingSubTaskId, setEditingSubTaskId] = useState(null)
  const [editSubTaskTitle, setEditSubTaskTitle] = useState('')

  const handleAddSubTask = (e) => {
    e.preventDefault()
    if (newSubTaskTitle.trim() === '') return

    onAddSubTask(newSubTaskTitle)
    setNewSubTaskTitle('')
  }

  const startEditing = (subtask) => {
    setEditingSubTaskId(subtask.id)
    setEditSubTaskTitle(subtask.title)
  }

  const saveEdit = (subTaskId) => {
    if (editSubTaskTitle.trim() === '') return
    onEditSubTask(subTaskId, editSubTaskTitle)
    setEditingSubTaskId(null)
    setEditSubTaskTitle('')
  }

  const cancelEdit = () => {
    setEditingSubTaskId(null)
    setEditSubTaskTitle('')
  }

  const completedCount = subtasks.filter(st => st.completed).length
  const totalCount = subtasks.length

  return (
    <div className="subtask-container">
      <div className="subtask-header">
        <h4>Sub-tasks</h4>
        {totalCount > 0 && (
          <span className="subtask-progress">
            {completedCount}/{totalCount} completed
          </span>
        )}
      </div>

      <form onSubmit={handleAddSubTask} className="subtask-form">
        <input
          type="text"
          value={newSubTaskTitle}
          onChange={(e) => setNewSubTaskTitle(e.target.value)}
          placeholder="Add a sub-task..."
          className="subtask-input"
        />
        <button type="submit" className="subtask-add-button">+</button>
      </form>

      {subtasks.length > 0 && (
        <ul className="subtask-list">
          {subtasks.map((subtask) => (
            <li key={subtask.id} className={`subtask-item ${subtask.completed ? 'completed' : ''} ${editingSubTaskId === subtask.id ? 'editing' : ''}`}>
              {editingSubTaskId === subtask.id ? (
                <>
                  <input
                    type="text"
                    value={editSubTaskTitle}
                    onChange={(e) => setEditSubTaskTitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        saveEdit(subtask.id)
                      } else if (e.key === 'Escape') {
                        cancelEdit()
                      }
                    }}
                    className="subtask-edit-input"
                    autoFocus
                  />
                  <button
                    onClick={() => saveEdit(subtask.id)}
                    className="subtask-save-button"
                    aria-label="Save sub-task"
                  >
                    ✓
                  </button>
                  <button
                    onClick={cancelEdit}
                    className="subtask-cancel-button"
                    aria-label="Cancel edit"
                  >
                    ×
                  </button>
                </>
              ) : (
                <>
                  <input
                    type="checkbox"
                    checked={subtask.completed}
                    onChange={() => onToggleSubTask(subtask.id)}
                    className="subtask-checkbox"
                  />
                  <span
                    className="subtask-title"
                    onClick={() => startEditing(subtask)}
                  >
                    {subtask.title}
                  </span>
                  <button
                    onClick={() => onDeleteSubTask(subtask.id)}
                    className="subtask-delete-button"
                    aria-label="Delete sub-task"
                  >
                    ×
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default SubTaskList

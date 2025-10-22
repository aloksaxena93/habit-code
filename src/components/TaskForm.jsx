import { useState } from 'react'
import { useAutoResizeTextarea } from '../hooks/useAutoResizeTextarea'

function TaskForm({
  newTaskTitle,
  setNewTaskTitle,
  newTaskDescription,
  setNewTaskDescription,
  newTaskWeight,
  setNewTaskWeight,
  isRecurring,
  onSubmit,
  onRecurringClick,
  newTaskSubtasks,
  setNewTaskSubtasks
}) {
  const descriptionRef = useAutoResizeTextarea(newTaskDescription, 300)
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('')

  const handleAddSubtask = (e) => {
    e.preventDefault()
    if (newSubtaskTitle.trim() === '') return

    const newSubtask = {
      id: crypto.randomUUID(),
      title: newSubtaskTitle,
      completed: false,
      createdAt: new Date().toISOString(),
      completedAt: null
    }

    setNewTaskSubtasks([...newTaskSubtasks, newSubtask])
    setNewSubtaskTitle('')
  }

  const handleDeleteSubtask = (id) => {
    setNewTaskSubtasks(newTaskSubtasks.filter(st => st.id !== id))
  }

  return (
    <form onSubmit={onSubmit} className="task-form">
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
        ref={descriptionRef}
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

      {/* Subtasks Section */}
      <div className="new-task-subtasks">
        <h4>Sub-tasks</h4>
        <div className="new-subtask-form">
          <input
            type="text"
            value={newSubtaskTitle}
            onChange={(e) => setNewSubtaskTitle(e.target.value)}
            placeholder="Add a sub-task..."
            className="new-subtask-input"
          />
          <button
            type="button"
            onClick={handleAddSubtask}
            className="new-subtask-add-button"
          >
            +
          </button>
        </div>

        {newTaskSubtasks.length > 0 && (
          <ul className="new-subtask-list">
            {newTaskSubtasks.map((subtask) => (
              <li key={subtask.id} className="new-subtask-item">
                <span className="new-subtask-title">{subtask.title}</span>
                <button
                  type="button"
                  onClick={() => handleDeleteSubtask(subtask.id)}
                  className="new-subtask-delete-button"
                  aria-label="Delete sub-task"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <button
        type="button"
        onClick={onRecurringClick}
        className="recurring-button"
      >
        {isRecurring ? '✓ Recurring Task Configured' : '+ Make Recurring'}
      </button>

      <button type="submit" className="add-button">Add Task</button>
    </form>
  )
}

export default TaskForm

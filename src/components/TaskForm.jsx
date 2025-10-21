function TaskForm({
  newTaskTitle,
  setNewTaskTitle,
  newTaskDescription,
  setNewTaskDescription,
  newTaskWeight,
  setNewTaskWeight,
  isRecurring,
  onSubmit,
  onRecurringClick
}) {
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

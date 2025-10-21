import { format } from 'date-fns'
import { calculateProgress, getTodayString } from '../utils/taskHelpers'

function WeekView({ weekDays, allTasks, onDayClick }) {
  return (
    <div className="week-view">
      <div className="week-grid">
        {weekDays.map((day) => {
          const dateString = format(day, 'yyyy-MM-dd')
          const dayTasks = allTasks[dateString] || []
          const isDayToday = dateString === getTodayString()
          const progress = calculateProgress(dayTasks)

          return (
            <div
              key={dateString}
              className={`week-day-box ${isDayToday ? 'today' : ''}`}
              onClick={() => onDayClick(dateString)}
            >
              <div className="week-day-header">
                <div className="week-day-name">{format(day, 'EEE')}</div>
                <div className="week-day-date">{format(day, 'd')}</div>
              </div>
              {progress && (
                <div className="week-day-progress">
                  {progress.completedCount}/{progress.totalCount} · {progress.weightedPercent}%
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
  )
}

export default WeekView

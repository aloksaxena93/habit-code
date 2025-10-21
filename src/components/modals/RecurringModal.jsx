import { format, parseISO } from 'date-fns'
import Calendar from '../Calendar'

function RecurringModal({
  show,
  recurrenceFrequency,
  setRecurrenceFrequency,
  selectedDaysOfWeek,
  setSelectedDaysOfWeek,
  recurrenceEndDate,
  showRecurringCalendar,
  setShowRecurringCalendar,
  currentDate,
  onDateSelect,
  onSave,
  onClearAndClose
}) {
  if (!show) return null

  return (
    <div className="modal-overlay" onClick={onClearAndClose}>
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
                <Calendar
                  selectedDate={recurrenceEndDate}
                  onSelect={onDateSelect}
                  minDate={currentDate}
                />
              </div>
            )}
          </div>
        </div>

        <div className="modal-buttons">
          <button
            onClick={onSave}
            className="modal-button primary"
            disabled={!recurrenceEndDate || (recurrenceFrequency !== 'daily' && selectedDaysOfWeek.length === 0)}
          >
            Save Recurrence
          </button>
          <button
            onClick={onClearAndClose}
            className="modal-button secondary"
          >
            Clear & Close
          </button>
        </div>
      </div>
    </div>
  )
}

export default RecurringModal

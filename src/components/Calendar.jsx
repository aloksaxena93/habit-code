import { useState } from 'react'
import { format, addDays, subDays, parseISO, eachDayOfInterval, startOfMonth, endOfMonth, startOfWeek, endOfWeek, isSameMonth, isToday as isTodayFn } from 'date-fns'

function Calendar({ selectedDate, onSelect, minDate = null }) {
  const [currentMonth, setCurrentMonth] = useState(new Date())

  const generateCalendarDays = () => {
    const monthStart = startOfMonth(currentMonth)
    const monthEnd = endOfMonth(currentMonth)
    const startDate = startOfWeek(monthStart)
    const endDate = endOfWeek(monthEnd)

    return eachDayOfInterval({ start: startDate, end: endDate })
  }

  const goToNextMonth = () => {
    setCurrentMonth(addDays(startOfMonth(currentMonth), 32))
  }

  const goToPrevMonth = () => {
    setCurrentMonth(subDays(startOfMonth(currentMonth), 1))
  }

  const days = generateCalendarDays()

  return (
    <div className="calendar-container">
      {/* Calendar Header */}
      <div className="calendar-header">
        <button
          type="button"
          onClick={goToPrevMonth}
          className="calendar-nav-btn"
        >
          ←
        </button>
        <h4 className="calendar-month-year">
          {format(currentMonth, 'MMMM yyyy')}
        </h4>
        <button
          type="button"
          onClick={goToNextMonth}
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
        {days.map((day, index) => {
          const dateString = format(day, 'yyyy-MM-dd')
          const isSelected = dateString === selectedDate
          const isCurrentMonth = isSameMonth(day, currentMonth)
          const isTodayDay = isTodayFn(day)
          const isBeforeMin = minDate && dateString < minDate

          return (
            <button
              key={index}
              type="button"
              onClick={() => onSelect(dateString)}
              disabled={isBeforeMin}
              className={`calendar-day
                ${isSelected ? 'selected' : ''}
                ${!isCurrentMonth ? 'other-month' : ''}
                ${isTodayDay ? 'today' : ''}
                ${isBeforeMin ? 'disabled' : ''}
              `}
            >
              {format(day, 'd')}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export default Calendar

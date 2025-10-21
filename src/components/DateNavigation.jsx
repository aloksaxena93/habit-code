import { format, parseISO } from 'date-fns'

function DateNavigation({
  viewMode,
  currentDate,
  weekStart,
  weekEnd,
  isToday,
  onPrevious,
  onNext,
  onToday,
  onDateClick
}) {
  return (
    <div className="date-navigation">
      <button
        onClick={onPrevious}
        className="nav-button"
        title={viewMode === 'day' ? 'Previous day' : 'Previous week'}
      >
        ←
      </button>
      <div className="date-display">
        <span
          className="current-date clickable"
          onClick={onDateClick}
          title="Click to select a date"
        >
          {viewMode === 'day'
            ? format(parseISO(currentDate), 'EEEE, MMMM d, yyyy')
            : `${format(weekStart, 'MMM d')} - ${format(weekEnd, 'MMM d, yyyy')}`
          }
        </span>
        <button
          onClick={onToday}
          className={`today-button ${isToday ? 'hidden' : ''}`}
          disabled={isToday}
        >
          Jump to Today
        </button>
      </div>
      <button
        onClick={onNext}
        className="nav-button"
        title={viewMode === 'day' ? 'Next day' : 'Next week'}
      >
        →
      </button>
    </div>
  )
}

export default DateNavigation

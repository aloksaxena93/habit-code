import Modal from '../Modal'
import Calendar from '../Calendar'

function RescheduleModals({
  showRescheduleRecurringModal,
  showRescheduleModal,
  reschedulingTask,
  rescheduleDate,
  rescheduleMode,
  selectedTask,
  setShowRescheduleRecurringModal,
  setShowRescheduleModal,
  setReschedulingTask,
  setRescheduleDate,
  setRescheduleMode,
  setSelectedTask,
  onDateSelect,
  onConfirmReschedule,
  onRescheduleThisAndFuture
}) {
  return (
    <>
      {/* Reschedule Recurring Task Modal */}
      <Modal
        show={showRescheduleRecurringModal && reschedulingTask}
        title="Reschedule Recurring Task"
        message="This is a recurring task. What would you like to reschedule?"
        options={reschedulingTask ? [
          {
            label: 'Reschedule This Instance Only',
            onClick: () => {
              setShowRescheduleRecurringModal(false)
              setShowRescheduleModal(true)
            },
            variant: 'primary'
          },
          {
            label: 'Reschedule This and Future Instances',
            onClick: () => {
              setShowRescheduleRecurringModal(false)
              setShowRescheduleModal(true)
              setSelectedTask(reschedulingTask)
            },
            variant: 'warning'
          }
        ] : []}
        onCancel={() => {
          setShowRescheduleRecurringModal(false)
          setReschedulingTask(null)
        }}
      />

      {/* Reschedule Modal */}
      <Modal
        show={showRescheduleModal && reschedulingTask}
        title="Reschedule Task"
        message={`Reschedule "${reschedulingTask?.title}" to:`}
        className="reschedule-modal"
        onCancel={() => {
          setShowRescheduleModal(false)
          setReschedulingTask(null)
          setRescheduleDate('')
          setRescheduleMode('move')
          setSelectedTask(null)
        }}
      >
        <Calendar
          selectedDate={rescheduleDate}
          onSelect={onDateSelect}
        />

        <div className="reschedule-mode-selector">
          <label>
            <input
              type="radio"
              value="move"
              checked={rescheduleMode === 'move'}
              onChange={() => setRescheduleMode('move')}
            />
            <span>Move (remove from current date)</span>
          </label>
          <label>
            <input
              type="radio"
              value="copy"
              checked={rescheduleMode === 'copy'}
              onChange={() => setRescheduleMode('copy')}
            />
            <span>Copy (keep on current date too)</span>
          </label>
        </div>

        <div className="modal-buttons">
          <button
            onClick={() => {
              if (selectedTask && selectedTask.recurringId) {
                onRescheduleThisAndFuture(reschedulingTask, rescheduleDate, rescheduleMode)
                setShowRescheduleModal(false)
                setReschedulingTask(null)
                setRescheduleDate('')
                setRescheduleMode('move')
                setSelectedTask(null)
              } else {
                onConfirmReschedule()
              }
            }}
            className="modal-button primary"
            disabled={!rescheduleDate}
          >
            {rescheduleMode === 'move' ? 'Move Task' : 'Copy Task'}
          </button>
        </div>
      </Modal>
    </>
  )
}

export default RescheduleModals

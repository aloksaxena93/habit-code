function Modal({ show, title, message, options, onCancel, children, className = '' }) {
  if (!show) return null

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className={`modal-content ${className}`} onClick={(e) => e.stopPropagation()}>
        {title && <h3>{title}</h3>}
        {message && <p>{message}</p>}

        {children}

        {options && (
          <div className="modal-buttons">
            {options.map((option, index) => (
              <button
                key={index}
                onClick={option.onClick}
                className={`modal-button ${option.variant || 'primary'}`}
                disabled={option.disabled}
              >
                {option.label}
              </button>
            ))}
            {onCancel && (
              <button
                onClick={onCancel}
                className="modal-button secondary"
              >
                Cancel
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default Modal

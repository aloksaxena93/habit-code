import { useEffect, useRef } from 'react'

/**
 * Custom hook to automatically resize a textarea based on its content
 * @param {string} value - The current value of the textarea
 * @param {number} maxHeight - Maximum height in pixels (default: 300)
 */
export function useAutoResizeTextarea(value, maxHeight = 300) {
  const textareaRef = useRef(null)

  useEffect(() => {
    const textarea = textareaRef.current
    if (!textarea) return

    // Reset height to auto to get the correct scrollHeight
    textarea.style.height = 'auto'

    // Calculate the new height
    const newHeight = Math.min(textarea.scrollHeight, maxHeight)

    // Set the new height
    textarea.style.height = `${newHeight}px`

    // Set overflow based on whether we've hit the max height
    textarea.style.overflowY = textarea.scrollHeight > maxHeight ? 'auto' : 'hidden'
  }, [value, maxHeight])

  return textareaRef
}

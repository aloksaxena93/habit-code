import { useState, useCallback } from 'react'

/**
 * Simple operation log for undo/redo functionality
 * Keeps track of operations and allows reverting them
 */
export function useOperationLog() {
  const [history, setHistory] = useState([])
  const [currentIndex, setCurrentIndex] = useState(-1)

  const canUndo = currentIndex >= 0
  const canRedo = currentIndex < history.length - 1

  // Log an operation (called after successful execution)
  const logOperation = useCallback((operation) => {
    setHistory(prev => {
      // Clear any "future" operations if we're in the middle of history
      const newHistory = prev.slice(0, currentIndex + 1)
      return [...newHistory, operation]
    })
    setCurrentIndex(prev => prev + 1)
  }, [currentIndex])

  // Get the reverse operation to undo
  const getUndoOperation = useCallback(() => {
    if (!canUndo) return null
    return history[currentIndex]
  }, [canUndo, history, currentIndex])

  // Get the operation to redo
  const getRedoOperation = useCallback(() => {
    if (!canRedo) return null
    return history[currentIndex + 1]
  }, [canRedo, history, currentIndex])

  // Move pointer back (caller executes the reverse)
  const moveBackward = useCallback(() => {
    if (canUndo) {
      setCurrentIndex(prev => prev - 1)
    }
  }, [canUndo])

  // Move pointer forward (caller executes the operation)
  const moveForward = useCallback(() => {
    if (canRedo) {
      setCurrentIndex(prev => prev + 1)
    }
  }, [canRedo])

  // Clear history
  const clearHistory = useCallback(() => {
    setHistory([])
    setCurrentIndex(-1)
  }, [])

  return {
    logOperation,
    getUndoOperation,
    getRedoOperation,
    moveBackward,
    moveForward,
    canUndo,
    canRedo,
    clearHistory,
    historySize: history.length
  }
}

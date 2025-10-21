import { useState, useEffect, useRef } from 'react'

/**
 * Custom hook to manage localStorage sync for habit engine data
 * Handles loading, saving, and context switching
 */
export function useLocalStorage() {
  const [context, setContext] = useState('personal')
  const [allTasks, setAllTasks] = useState({})
  const isFirstRender = useRef(true)
  const isContextSwitching = useRef(false)
  const hasInitiallyLoaded = useRef(false)
  const currentContextRef = useRef('personal')

  // Keep currentContextRef in sync with context
  useEffect(() => {
    currentContextRef.current = context
  }, [context])

  // Load data from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('habitEngineData')
    if (saved) {
      try {
        const data = JSON.parse(saved)

        // Load context preference
        const activeContext = data.activeContext || 'personal'
        setContext(activeContext)
        currentContextRef.current = activeContext

        // Load tasks for the active context
        const contextData = data[activeContext] || {}
        setAllTasks(contextData.tasks || {})
      } catch (error) {
        console.error('Failed to load data from localStorage:', error)
      }
    }
    hasInitiallyLoaded.current = true
  }, [])

  // Save to localStorage whenever tasks change
  useEffect(() => {
    // Skip saving on the very first render to avoid overwriting loaded data
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }

    // Skip saving during context switch to avoid overwriting with empty data
    if (isContextSwitching.current) {
      return
    }

    // Load existing data from localStorage
    const saved = localStorage.getItem('habitEngineData')
    let existingData = {}
    if (saved) {
      try {
        existingData = JSON.parse(saved)
      } catch (error) {
        console.error('Failed to parse existing data:', error)
      }
    }

    // Update the current context's data using the ref to get the latest context
    const dataToSave = {
      ...existingData,
      activeContext: currentContextRef.current,
      [currentContextRef.current]: {
        tasks: allTasks,
      }
    }
    localStorage.setItem('habitEngineData', JSON.stringify(dataToSave))
  }, [allTasks])

  // Handle context switching - load tasks for the new context
  useEffect(() => {
    // Skip this effect on initial load - let the mount effect handle it
    if (!hasInitiallyLoaded.current) {
      return
    }

    // Mark that we're switching contexts so save doesn't trigger
    isContextSwitching.current = true

    const saved = localStorage.getItem('habitEngineData')
    if (saved) {
      try {
        const data = JSON.parse(saved)
        const contextData = data[context] || {}
        setAllTasks(contextData.tasks || {})

        // Also update activeContext in localStorage
        const updatedData = { ...data, activeContext: context }
        localStorage.setItem('habitEngineData', JSON.stringify(updatedData))
      } catch (error) {
        console.error('Failed to load context data:', error)
      }
    } else {
      // No saved data, reset to empty
      setAllTasks({})
    }

    // Reset the flag after a brief delay to ensure state has settled
    setTimeout(() => {
      isContextSwitching.current = false
    }, 0)
  }, [context])

  return {
    context,
    setContext,
    allTasks,
    setAllTasks,
  }
}

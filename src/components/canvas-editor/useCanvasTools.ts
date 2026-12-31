import { useCallback, useEffect, useRef, useState } from 'react'

import type { CanvasShapeKind, CanvasStampId, CanvasTool } from '../../types/canvas'
import { isEditableTarget } from './canvasUtils'

export interface UseCanvasToolsOptions {
  isEditingText: boolean
}

export function useCanvasTools({ isEditingText }: UseCanvasToolsOptions) {
  const [selectedTool, setSelectedTool] = useState<CanvasTool>('select')
  const [temporaryTool, setTemporaryTool] = useState<CanvasTool | null>(null)
  const [activeShape, setActiveShape] = useState<CanvasShapeKind>('rectangle')
  const [pencilColor, setPencilColor] = useState<string>('#1e293b')
  const [pencilWidth, setPencilWidth] = useState<number>(3)
  const [stickyColor, setStickyColor] = useState<string>('#fde68a')
  const [activeStamp, setActiveStamp] = useState<CanvasStampId>('check')

  const isSpaceHeldRef = useRef(false)
  const isEditingTextRef = useRef(isEditingText)
  isEditingTextRef.current = isEditingText

  const effectiveTool: CanvasTool = temporaryTool ?? selectedTool

  const selectTool = useCallback((tool: CanvasTool) => {
    setSelectedTool(tool)
  }, [])

  const clearTemporaryTool = useCallback(() => {
    isSpaceHeldRef.current = false
    setTemporaryTool(null)
  }, [])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.code !== 'Space') return
      if (isEditingTextRef.current || isEditableTarget(event.target)) return
      event.preventDefault()
      if (event.repeat || isSpaceHeldRef.current) return
      isSpaceHeldRef.current = true
      setTemporaryTool('hand')
    }

    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.code !== 'Space') return
      if (!isSpaceHeldRef.current) return
      isSpaceHeldRef.current = false
      setTemporaryTool(null)
    }

    const handleBlurOrHide = () => {
      if (isSpaceHeldRef.current) {
        isSpaceHeldRef.current = false
        setTemporaryTool(null)
      }
    }

    const handleVisibilityChange = () => {
      if (document.hidden) handleBlurOrHide()
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    window.addEventListener('blur', handleBlurOrHide)
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
      window.removeEventListener('blur', handleBlurOrHide)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [])

  return {
    selectedTool,
    temporaryTool,
    effectiveTool,
    selectTool,
    clearTemporaryTool,
    activeShape,
    setActiveShape,
    pencilColor,
    setPencilColor,
    pencilWidth,
    setPencilWidth,
    stickyColor,
    setStickyColor,
    activeStamp,
    setActiveStamp,
  }
}

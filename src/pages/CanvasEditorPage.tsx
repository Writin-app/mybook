import { useParams } from 'react-router-dom'

import { WritinCanvasEditor } from '../components/canvas-editor/WritinCanvasEditor'

export function CanvasEditorPage() {
  const { canvasId } = useParams()
  return canvasId ? <WritinCanvasEditor fileId={canvasId} /> : null
}

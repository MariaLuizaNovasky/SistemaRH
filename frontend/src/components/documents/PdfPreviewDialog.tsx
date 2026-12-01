import { useEffect, useRef, useState } from 'react'
import { GlobalWorkerOptions, getDocument } from 'pdfjs-dist'
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import Button from '../ui/Button'
import Dialog from '../ui/Dialog'
import { printPdfBytes } from '../../services/pdfDocumentService'

GlobalWorkerOptions.workerSrc = workerUrl

interface PdfPreviewDialogProps {
  open: boolean
  bytes: Uint8Array | null
  filename: string
  onClose: () => void
}

function PdfPreviewDialog({ open, bytes, filename, onClose }: PdfPreviewDialogProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [document, setDocument] = useState<PDFDocumentProxy | null>(null)
  const [page, setPage] = useState(1)
  const [zoom, setZoom] = useState(1)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open || !bytes) {
      setDocument(null)
      setPage(1)
      setError('')
      return
    }

    let active = true
    const loadingTask = getDocument({ data: new Uint8Array(bytes) })
    loadingTask.promise.then((loadedDocument) => {
      if (active) setDocument(loadedDocument)
    }).catch((loadError: unknown) => {
      if (active) setError(loadError instanceof Error ? loadError.message : 'Não foi possível abrir o documento PDF.')
    })

    return () => {
      active = false
      void loadingTask.destroy().catch(() => undefined)
    }
  }, [bytes, open])

  useEffect(() => {
    if (!document || !canvasRef.current) return
    let active = true
    let renderTask: RenderTask | undefined

    document.getPage(page).then((pdfPage) => {
      if (!active || !canvasRef.current) return
      const viewport = pdfPage.getViewport({ scale: zoom })
      const canvas = canvasRef.current
      const context = canvas.getContext('2d')
      if (!context) {
        setError('O navegador não disponibilizou o canvas para a pré-visualização.')
        return
      }
      canvas.width = Math.ceil(viewport.width)
      canvas.height = Math.ceil(viewport.height)
      renderTask = pdfPage.render({ canvas, canvasContext: context, viewport })
      return renderTask.promise
    }).catch((renderError: unknown) => {
      if (active && !(renderError instanceof Error && renderError.name === 'RenderingCancelledException')) {
        setError(renderError instanceof Error ? renderError.message : 'Não foi possível renderizar esta página.')
      }
    })

    return () => {
      active = false
      renderTask?.cancel()
    }
  }, [document, page, zoom])

  function print() {
    if (!bytes) return
    try {
      printPdfBytes(bytes)
      setError('')
    } catch (printError) {
      setError(printError instanceof Error ? printError.message : 'Não foi possível abrir a impressão.')
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Pré-visualização do documento"
      description={filename}
      className="pdf-preview-dialog"
      footer={(
        <div className="pdf-preview-controls">
          <div className="pdf-preview-group">
            <Button variant="secondary" size="sm" icon="bi-chevron-left" aria-label="Página anterior" disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))} />
            <span aria-live="polite">{document ? `${page} / ${document.numPages}` : '— / —'}</span>
            <Button variant="secondary" size="sm" icon="bi-chevron-right" aria-label="Próxima página" disabled={!document || page >= document.numPages} onClick={() => setPage((value) => Math.min(document?.numPages ?? value, value + 1))} />
          </div>
          <div className="pdf-preview-group">
            <Button variant="secondary" size="sm" icon="bi-dash" aria-label="Reduzir zoom" disabled={zoom <= 0.6} onClick={() => setZoom((value) => Math.max(0.6, +(value - 0.2).toFixed(1)))} />
            <span>{Math.round(zoom * 100)}%</span>
            <Button variant="secondary" size="sm" icon="bi-plus" aria-label="Aumentar zoom" disabled={zoom >= 2} onClick={() => setZoom((value) => Math.min(2, +(value + 0.2).toFixed(1)))} />
          </div>
          <Button variant="primary" icon="bi-printer" onClick={print}>Imprimir</Button>
        </div>
      )}
    >
      <div className="pdf-preview-body">
        {error && <div className="module-error" role="alert">{error}</div>}
        {!document && !error && <p role="status">Carregando pré-visualização…</p>}
        <canvas ref={canvasRef} aria-label={`Página ${page} do documento PDF`} />
      </div>
    </Dialog>
  )
}

export default PdfPreviewDialog

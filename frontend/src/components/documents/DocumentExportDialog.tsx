import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import Button from '../ui/Button'
import Dialog from '../ui/Dialog'
import { DateField, SelectField, TextField } from '../ui/FormControls'
import { downloadPdf, generateCombinedPayslipsPdf, generateCombinedTimeSheetsPdf, generateConsolidatedPayrollPdf, generatePayslipPdf, generateTimeSheetPdf, payrollPdfFilename, printPdfBytes, timeSheetPdfFilename } from '../../services/pdfDocumentService'
import type { DemoData } from '../../types/demoData'
import type { EmployeeRecord } from '../../types/employee'

const PdfPreviewDialog = lazy(() => import('./PdfPreviewDialog'))

type DocumentArea = 'payroll' | 'time'
type PayrollType = 'payslip' | 'consolidated'
type BatchFormat = 'single' | 'zip'

interface DocumentExportDialogProps {
  open: boolean
  area: DocumentArea
  data: DemoData
  defaultEmployeeId?: string
  defaultCompetence: string
  onClose: () => void
  onNotice: (message: string) => void
}

function periodEnd(competence: string) {
  const [year, month] = competence.split('-').map(Number)
  const lastDay = new Date(year, month, 0).getDate()
  return `${competence}-${String(lastDay).padStart(2, '0')}`
}

function safePeriod(competence: string) {
  return /^\d{4}-\d{2}$/.test(competence) ? competence : new Date().toISOString().slice(0, 7)
}

function employeeDocumentName(area: DocumentArea, employee: EmployeeRecord, competence: string) {
  return area === 'payroll' ? payrollPdfFilename(employee, competence) : timeSheetPdfFilename(employee, competence)
}

function DocumentExportDialog({
  open,
  area,
  data,
  defaultEmployeeId = '',
  defaultCompetence,
  onClose,
  onNotice,
}: DocumentExportDialogProps) {
  const initialCompetence = safePeriod(defaultCompetence)
  const [competence, setCompetence] = useState(initialCompetence)
  const [from, setFrom] = useState(`${initialCompetence}-01`)
  const [to, setTo] = useState(periodEnd(initialCompetence))
  const [department, setDepartment] = useState('')
  const [branch, setBranch] = useState('')
  const [payrollType, setPayrollType] = useState<PayrollType>('payslip')
  const [selection, setSelection] = useState<string[]>(defaultEmployeeId ? [defaultEmployeeId] : [])
  const [format, setFormat] = useState<BatchFormat>('single')
  const [working, setWorking] = useState(false)
  const [error, setError] = useState('')
  const [preview, setPreview] = useState<{ bytes: Uint8Array; filename: string } | null>(null)

  useEffect(() => {
    if (!open) return
    const value = safePeriod(defaultCompetence)
    setCompetence(value)
    setFrom(`${value}-01`)
    setTo(periodEnd(value))
    setDepartment('')
    setBranch('')
    setPayrollType('payslip')
    setSelection(defaultEmployeeId ? [defaultEmployeeId] : [])
    setFormat('single')
    setError('')
    setPreview(null)
  }, [open, defaultCompetence, defaultEmployeeId, data.settings.company.branches])

  const departments = useMemo(() => [...new Set(data.employees.map((employee) => employee.department).filter(Boolean))].sort(), [data.employees])
  const employees = useMemo(() => data.employees
    .filter((employee) => !department || employee.department === department)
    .filter((employee) => area === 'time' || data.payroll.some((record) => record.employeeId === employee.id && record.competence === competence))
    .sort((left, right) => left.name.localeCompare(right.name)), [area, competence, data.employees, data.payroll, department])
  const selectedIds = selection.filter((id) => employees.some((employee) => employee.id === id))

  useEffect(() => {
    setSelection((current) => current.filter((id) => employees.some((employee) => employee.id === id)))
  }, [employees])

  function selectVisible(checked: boolean) {
    setSelection((current) => checked
      ? [...new Set([...current, ...employees.map((employee) => employee.id)])]
      : current.filter((id) => !employees.some((employee) => employee.id === id)))
  }

  function getEmployee(id: string) {
    const employee = data.employees.find((item) => item.id === id)
    if (!employee) throw new Error('O colaborador selecionado não está mais disponível.')
    return employee
  }

  function makeSelectedPdf(ids: string[]) {
    if (!ids.length) throw new Error('Selecione pelo menos um colaborador.')
    if (area === 'payroll') {
      if (payrollType === 'consolidated') {
        return {
          bytes: generateConsolidatedPayrollPdf(data, competence, ids, department, branch),
          filename: `FolhaPagamento_Geral_${competence}.pdf`,
        }
      }
      const filename = ids.length === 1
        ? payrollPdfFilename(getEmployee(ids[0]), competence)
        : `Holerites_${competence}.pdf`
      return {
        bytes: generateCombinedPayslipsPdf(data, ids, competence, branch),
        filename,
      }
    }
    if (!from || !to || from > to) throw new Error('Informe um período válido para o espelho de ponto.')
    const period = from.slice(0, 7) === to.slice(0, 7) ? from.slice(0, 7) : `${from}_${to}`
    const filename = ids.length === 1
      ? timeSheetPdfFilename(getEmployee(ids[0]), period)
      : `EspelhosPonto_${period}.pdf`
    return {
      bytes: generateCombinedTimeSheetsPdf(data, ids, from, to, branch),
      filename,
    }
  }

  function previewDocument() {
    try {
      setError('')
      setPreview(makeSelectedPdf(selectedIds))
    } catch (generationError) {
      setError(generationError instanceof Error ? generationError.message : 'Não foi possível gerar o documento.')
    }
  }

  function downloadSelected() {
    try {
      setError('')
      const result = makeSelectedPdf(selectedIds)
      downloadPdf(result.filename, result.bytes)
      onNotice(`${result.filename} gerado com dados demonstrativos.`)
    } catch (generationError) {
      setError(generationError instanceof Error ? generationError.message : 'Não foi possível gerar o documento.')
    }
  }

  async function exportBatch(all: boolean) {
    setWorking(true)
    setError('')
    try {
      const ids = all ? employees.map((employee) => employee.id) : selectedIds
      if (!ids.length) throw new Error('Selecione pelo menos um colaborador.')
      if (format === 'single' || (area === 'payroll' && payrollType === 'consolidated')) {
        const result = makeSelectedPdf(ids)
        downloadPdf(result.filename, result.bytes)
      } else {
        if (area === 'time' && (!from || !to || from > to)) throw new Error('Informe um período válido para o espelho de ponto.')
        const { default: JSZip } = await import('jszip')
        const zip = new JSZip()
        for (const id of ids) {
          const employee = data.employees.find((item) => item.id === id)
          if (!employee) continue
          const bytes = area === 'payroll'
            ? generatePayslipPdf(data, id, competence, branch)
            : generateTimeSheetPdf(data, id, from, to, branch)
          const period = area === 'payroll' ? competence : from.slice(0, 7) === to.slice(0, 7) ? from.slice(0, 7) : `${from}_${to}`
          zip.file(employeeDocumentName(area, employee, period), bytes)
        }
        const archive = await zip.generateAsync({ type: 'uint8array' })
        const archiveUrl = URL.createObjectURL(new Blob([archive], { type: 'application/zip' }))
        const link = document.createElement('a')
        link.href = archiveUrl
        link.download = `${area === 'payroll' ? 'Holerites' : 'EspelhosPonto'}_${area === 'payroll' ? competence : `${from}_${to}`}.zip`
        document.body.append(link)
        link.click()
        link.remove()
        window.setTimeout(() => URL.revokeObjectURL(archiveUrl), 60_000)
      }
      onNotice(`${all ? 'Exportação de todos os documentos' : 'Exportação selecionada'} concluída com dados demonstrativos.`)
    } catch (generationError) {
      setError(generationError instanceof Error ? generationError.message : 'Não foi possível concluir a exportação.')
    } finally {
      setWorking(false)
    }
  }

  return (
    <>
      <Dialog
        open={open && !preview}
        onClose={onClose}
        title={area === 'payroll' ? 'Exportar documentos da folha' : 'Exportar espelhos de ponto'}
        description="Os arquivos são demonstrativos e utilizam somente os dados fictícios cadastrados no sistema."
        className="module-form-dialog document-export-dialog"
        footer={(
          <div className="document-export-actions">
            <Button variant="secondary" onClick={onClose}>Fechar</Button>
            <Button variant="secondary" icon="bi-eye" disabled={!selectedIds.length || working} onClick={previewDocument}>Visualizar documento</Button>
            <Button variant="secondary" icon="bi-download" disabled={!selectedIds.length || working} onClick={downloadSelected}>Baixar PDF</Button>
            <Button variant="secondary" icon="bi-printer" disabled={!selectedIds.length || working} onClick={() => {
              try {
                const result = makeSelectedPdf(selectedIds)
                printPdfBytes(result.bytes)
              } catch (printError) {
                setError(printError instanceof Error ? printError.message : 'Não foi possível imprimir o documento.')
              }
            }}>Imprimir documento</Button>
            <Button variant="primary" icon="bi-archive" disabled={working || !selectedIds.length} onClick={() => void exportBatch(false)}>{working ? 'Gerando…' : 'Exportar selecionados'}</Button>
            <Button variant="quiet" icon="bi-download" disabled={working || !employees.length} onClick={() => void exportBatch(true)}>Exportar todos</Button>
          </div>
        )}
      >
        <div className="document-export-content">
          {error && <div className="module-error" role="alert"><i className="bi bi-exclamation-circle" aria-hidden="true" />{error}</div>}
          <div className="module-form-grid">
            {area === 'payroll'
              ? <TextField label="Competência" type="month" value={competence} onChange={(event) => {
                setCompetence(event.target.value)
                setSelection([])
              }} />
              : <TextField label="Competência de referência" type="month" value={competence} onChange={(event) => {
                const value = event.target.value
                setCompetence(value)
                if (/^\d{4}-\d{2}$/.test(value)) {
                  setFrom(`${value}-01`)
                  setTo(periodEnd(value))
                }
              }} />}
            {area === 'time' && <><DateField label="Período inicial" value={from} onChange={(event) => setFrom(event.target.value)} /><DateField label="Período final" value={to} onChange={(event) => setTo(event.target.value)} /></>}
            <SelectField label="Departamento" value={department} onChange={(event) => setDepartment(event.target.value)} options={[{ value: '', label: 'Todos os departamentos' }, ...departments.map((item) => ({ value: item, label: item }))]} />
            <SelectField label="Filial / unidade · referência" value={branch} onChange={(event) => setBranch(event.target.value)} options={[{ value: '', label: 'Empresa / não especificada' }, ...data.settings.company.branches.map((item) => ({ value: item, label: item }))]} />
            {area === 'payroll' && <SelectField label="Tipo de documento" value={payrollType} onChange={(event) => setPayrollType(event.target.value as PayrollType)} options={[{ value: 'payslip', label: 'Holerite individual' }, { value: 'consolidated', label: 'Folha consolidada' }]} />}
            <SelectField label="Formato em lote" value={format} onChange={(event) => setFormat(event.target.value as BatchFormat)} options={[{ value: 'single', label: 'PDF único' }, { value: 'zip', label: 'ZIP com PDFs individuais' }]} />
          </div>
          <section className="document-export-selection" aria-labelledby="document-selection-heading">
            <div className="document-export-selection-heading">
              <div><h3 id="document-selection-heading">Colaboradores</h3><span>{selectedIds.length} selecionado(s) de {employees.length}</span></div>
              <label className="module-toggle"><input type="checkbox" checked={employees.length > 0 && employees.every((employee) => selectedIds.includes(employee.id))} onChange={(event) => selectVisible(event.target.checked)} /><span>Selecionar todos os resultados</span></label>
            </div>
            <div className="document-export-employee-list">
              {employees.map((employee) => (
                <label key={employee.id} className="document-export-employee">
                  <input type="checkbox" checked={selectedIds.includes(employee.id)} onChange={(event) => setSelection((current) => event.target.checked ? [...new Set([...current, employee.id])] : current.filter((id) => id !== employee.id))} />
                  <span><strong>{employee.name}</strong><small>{employee.registration} · {employee.department}</small></span>
                </label>
              ))}
              {!employees.length && <p className="module-empty">Nenhum colaborador possui dados para os filtros selecionados.</p>}
            </div>
          </section>
          <div className="module-demo-note" role="note"><i className="bi bi-info-circle" aria-hidden="true" />Informações não disponíveis são identificadas no documento. Nenhum cálculo trabalhista é efetuado pelo gerador. Os colaboradores não possuem filial vinculada; a unidade selecionada aparece somente como referência.</div>
        </div>
      </Dialog>
      {preview && <Suspense fallback={<div className="module-notice" role="status">Carregando pré-visualização…</div>}><PdfPreviewDialog open bytes={preview.bytes} filename={preview.filename} onClose={() => setPreview(null)} /></Suspense>}
    </>
  )
}

export default DocumentExportDialog

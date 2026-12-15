import { getStrings } from './i18n'
import type { EntryModeKey, LanguageCode, ScoreMatrix } from './types'

export function createEmptyMatrix(rawText = ''): ScoreMatrix {
  return {
    totalRows: 0,
    totalColumns: 0,
    totalCells: 0,
    emptyCellsCount: 0,
    rows: [],
    rawText,
    isEmpty: true,
    source: null,
    detectedMode: null,
  }
}

function allTrailingEmpty(rows: string[][], startCol: number): boolean {
  if (rows.length === 0) {
    return false
  }
  for (const row of rows) {
    for (let c = startCol; c < row.length; c += 1) {
      if (row[c] !== '') {
        return false
      }
    }
  }
  return true
}

function countEmptyCells(rows: string[][]): number {
  let count = 0
  for (const row of rows) {
    for (const cell of row) {
      if (cell === '') {
        count += 1
      }
    }
  }
  return count
}

/**
 * Parses Tab-Separated Values (TSV) from Excel / Google Sheets / NewTEA
 * into a rectangular ScoreMatrix. Parity with Python clipboard_parser.py,
 * plus Smart NewTEA Auto-Detection (strips NewTEA's trailing skip tabs on
 * DESIRABLE 8+4 and READING 5+3 exports so AutoSGS Web never double-skips).
 */
export function parseTsv(text: string | null | undefined): ScoreMatrix {
  if (!text || !text.trim()) {
    return createEmptyMatrix(text ?? '')
  }

  const rawLines = text.split(/\r?\n/)
  let exactRowCount: number | null = null
  let isNewTea = false
  const dataLines: string[] = []

  for (const line of rawLines) {
    if (line.startsWith('#')) {
      if (/source:\s*newtea/i.test(line)) {
        isNewTea = true
      }
      const match = line.match(/rows?:\s*(\d+)/i)
      if (match && match[1]) {
        exactRowCount = Number.parseInt(match[1], 10)
      }
      continue
    }
    dataLines.push(line)
  }

  let lines = dataLines

  if (exactRowCount !== null) {
    if (lines.length > exactRowCount) {
      lines = lines.slice(0, exactRowCount)
    } else if (lines.length < exactRowCount) {
      while (lines.length < exactRowCount) {
        lines.push('')
      }
    }
  } else {
    // Preserve trailing lines containing tabs (e.g. "\t\t") representing empty student rows
    while (
      lines.length > 0 &&
      lines[lines.length - 1].trim() === '' &&
      !lines[lines.length - 1].includes('\t')
    ) {
      lines.pop()
    }
  }

  if (lines.length === 0) {
    return createEmptyMatrix(text)
  }

  const parsedRows: string[][] = []
  let maxCols = 0

  for (const line of lines) {
    const cells = line.split('\t').map((c) => c.trim())
    if (cells.length > maxCols) {
      maxCols = cells.length
    }
    parsedRows.push(cells)
  }

  if (maxCols === 0) {
    return createEmptyMatrix(text)
  }

  let normalizedRows = parsedRows.map((row) => {
    const padded = row.slice()
    while (padded.length < maxCols) {
      padded.push('')
    }
    return padded
  })

  let detectedMode: EntryModeKey | null = null
  if (isNewTea) {
    if (maxCols === 12 && allTrailingEmpty(normalizedRows, 8)) {
      normalizedRows = normalizedRows.map((row) => row.slice(0, 8))
      maxCols = 8
      detectedMode = 'characteristics'
    } else if (maxCols === 8 && allTrailingEmpty(normalizedRows, 5)) {
      normalizedRows = normalizedRows.map((row) => row.slice(0, 5))
      maxCols = 5
      detectedMode = 'reading_analysis'
    } else {
      detectedMode = 'scores'
    }
  }

  const totalRows = normalizedRows.length
  const totalCells = totalRows * maxCols
  const emptyCellsCount = countEmptyCells(normalizedRows)

  return {
    totalRows,
    totalColumns: maxCols,
    totalCells,
    emptyCellsCount,
    rows: normalizedRows,
    rawText: text,
    isEmpty: totalRows === 0 || maxCols === 0,
    source: isNewTea ? 'NewTEA' : null,
    detectedMode,
  }
}

export function summarizeMatrix(matrix: ScoreMatrix, lang: LanguageCode = 'th'): string {
  const s = getStrings(lang)
  if (matrix.isEmpty) {
    return s.summaryEmpty
  }
  const sourceBadge = matrix.source === 'NewTEA' ? '🔗 NewTEA · ' : ''
  return s.summaryText(
    sourceBadge,
    matrix.totalRows,
    matrix.totalColumns,
    matrix.totalCells,
    matrix.emptyCellsCount,
  )
}

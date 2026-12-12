import { describe, expect, test } from 'bun:test'
import { createZipBuffer } from '../scripts/zip'
import { parseTsv } from '../src/core/tsvParser'

describe('parseTsv', () => {
  test('parses empty or whitespace-only inputs as empty matrix', () => {
    expect(parseTsv('').isEmpty).toBe(true)
    expect(parseTsv(null).isEmpty).toBe(true)
    expect(parseTsv(undefined).isEmpty).toBe(true)
    expect(parseTsv('   \n\r\n  ').isEmpty).toBe(true)
  })

  test('parses single column with trailing newlines', () => {
    const matrix = parseTsv('10\n15\n20\n\n')
    expect(matrix.totalRows).toBe(3)
    expect(matrix.totalColumns).toBe(1)
    expect(matrix.totalCells).toBe(3)
    expect(matrix.emptyCellsCount).toBe(0)
    expect(matrix.rows).toEqual([['10'], ['15'], ['20']])
  })

  test('parses multi-column TSV with CRLF and blank cells', () => {
    const matrix = parseTsv('10\t18\t20\r\n15\t\t19\r\n12\t14\t16\r\n')
    expect(matrix.totalRows).toBe(3)
    expect(matrix.totalColumns).toBe(3)
    expect(matrix.totalCells).toBe(9)
    expect(matrix.emptyCellsCount).toBe(1)
    expect(matrix.rows[0]).toEqual(['10', '18', '20'])
    expect(matrix.rows[1]).toEqual(['15', '', '19'])
    expect(matrix.rows[2]).toEqual(['12', '14', '16'])
  })

  test('pads irregular columns to max columns', () => {
    const matrix = parseTsv('10\t20\n30\n40\t50\t60')
    expect(matrix.totalRows).toBe(3)
    expect(matrix.totalColumns).toBe(3)
    expect(matrix.rows[0]).toEqual(['10', '20', ''])
    expect(matrix.rows[1]).toEqual(['30', '', ''])
    expect(matrix.rows[2]).toEqual(['40', '50', '60'])
    expect(matrix.emptyCellsCount).toBe(3)
  })

  test('supports Thai characters and decimals', () => {
    const matrix = parseTsv('15.5\tข\n18.0\t20')
    expect(matrix.totalRows).toBe(2)
    expect(matrix.totalColumns).toBe(2)
    expect(matrix.rows[0]).toEqual(['15.5', 'ข'])
    expect(matrix.rows[1]).toEqual(['18.0', '20'])
    expect(matrix.emptyCellsCount).toBe(0)
  })

  test('preserves trailing empty rows that contain tabs', () => {
    const matrix = parseTsv('10\t15\n18\t20\n\t\n\t\n\t')
    expect(matrix.totalRows).toBe(5)
    expect(matrix.totalColumns).toBe(2)
    expect(matrix.rows[2]).toEqual(['', ''])
    expect(matrix.rows[3]).toEqual(['', ''])
    expect(matrix.rows[4]).toEqual(['', ''])
    expect(matrix.emptyCellsCount).toBe(6)
  })

  test('ignores comment lines starting with #', () => {
    const matrix = parseTsv('# Some comment\n10\t15\n20\t25')
    expect(matrix.totalRows).toBe(2)
    expect(matrix.totalColumns).toBe(2)
    expect(matrix.rows).toEqual([
      ['10', '15'],
      ['20', '25'],
    ])
  })

  test('honors NewTEA exact row count directive (pads fewer rows, truncates excess rows)', () => {
    const padded = parseTsv('# Source: NewTEA | Rows: 5\n10\t15\n20\t25')
    expect(padded.totalRows).toBe(5)
    expect(padded.totalColumns).toBe(2)
    expect(padded.rows[2]).toEqual(['', ''])
    expect(padded.rows[4]).toEqual(['', ''])

    const truncated = parseTsv('# Source: NewTEA | Rows: 2\n10\t15\n20\t25\n30\t35')
    expect(truncated.totalRows).toBe(2)
    expect(truncated.rows).toEqual([
      ['10', '15'],
      ['20', '25'],
    ])
  })

  test('smartly detects NewTEA DESIRABLE (8+4 tabs) and READING (5+3 tabs) without double-skipping', () => {
    const desirable = parseTsv(
      '# Source: NewTEA | Rows: 2\n3\t3\t3\t3\t3\t3\t3\t3\t\t\t\t\n3\t2\t3\t3\t2\t3\t3\t3\t\t\t\t',
    )
    expect(desirable.source).toBe('NewTEA')
    expect(desirable.detectedMode).toBe('characteristics')
    expect(desirable.totalRows).toBe(2)
    expect(desirable.totalColumns).toBe(8)
    expect(desirable.emptyCellsCount).toBe(0)

    const reading = parseTsv(
      '# Source: NewTEA | Rows: 2\n3\t3\t3\t3\t3\t\t\t\n2\t3\t2\t3\t3\t\t\t',
    )
    expect(reading.source).toBe('NewTEA')
    expect(reading.detectedMode).toBe('reading_analysis')
    expect(reading.totalRows).toBe(2)
    expect(reading.totalColumns).toBe(5)
    expect(reading.emptyCellsCount).toBe(0)

    const scores = parseTsv('# Source: NewTEA | Rows: 2\n18\t19\t20\n15\t16\t17')
    expect(scores.source).toBe('NewTEA')
    expect(scores.detectedMode).toBe('scores')
    expect(scores.totalColumns).toBe(3)
  })

  test('createZipBuffer emits valid PKZIP archive header', () => {
    const zip = createZipBuffer([
      { name: 'hello.txt', data: new TextEncoder().encode('AutoSGS') },
    ])
    expect(zip[0]).toBe(0x50)
    expect(zip[1]).toBe(0x4b)
    expect(zip[2]).toBe(0x03)
    expect(zip[3]).toBe(0x04)
  })
})

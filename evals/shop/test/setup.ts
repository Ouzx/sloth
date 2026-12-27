// Tests work on a copy of the data, never on the real files.
import { cpSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'shop-'))
cpSync(join(import.meta.dir, '../data'), process.env.DATA_DIR, { recursive: true })

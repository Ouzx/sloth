import { expect, test } from 'bun:test'
import { format, percentOf, split } from '../src/money'

test('takes a percentage', () => expect(percentOf(1290, 19)).toBe(245))
test('splits evenly', () => expect(split(900, 3)).toEqual([300, 300, 300]))
test('shows euros', () => expect(format(1290)).toBe('€12.90'))

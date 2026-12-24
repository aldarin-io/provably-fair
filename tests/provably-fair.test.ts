// Run with: node --test tests/provably-fair.test.ts The list comes from RoatPkz's own Java and, for player dice, from the game server.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import * as fair from '../typescript/provably-fair.ts'

const rows = readFileSync(new URL('./provably-fair-vectors.tsv', import.meta.url), 'utf8').split('\n').filter(l => l && !l.startsWith('#')).map(l => l.split('\t'))
const of = (game: string) => rows.filter(r => r[0] === game).map(r => r.slice(1) as string[])
const numbers = (s: string) => s.split(',').map(Number)

test('every listed result comes out the same', async () => {
	let checked = 0
	for (const [c, s, n, want] of of('dice')) checked++, assert.equal(await fair.dice(c!, s!, +n!), +want!)
	for (const [c, s, n, count, want] of of('mines')) checked++, assert.deepEqual((await fair.mines(c!, s!, +n!, +count!)).toSorted((a, b) => a - b), numbers(want!).toSorted((a, b) => a - b))
	for (const [c, s, n, count, want] of of('plinko')) checked++, assert.equal((await fair.plinko(c!, s!, +n!, +count!)).reduce((sum, right, row) => sum + (right ? 2 ** row : 0), 0), +want!)
	for (const [c, s, n, want] of of('blackjack')) checked++, assert.deepEqual(await fair.shoe(c!, s!, +n!), numbers(want!))
	for (const [c, s, n, want] of of('crash')) checked++, assert.equal(await fair.crash(c!, s!, +n!), +want!)
	for (const [a, b, s, i, want] of of('flower')) checked++, assert.equal(await fair.flower(a!, b!, s!, +i!), want!.toLowerCase())
	for (const [a, b, s, i, want] of of('playerdice')) checked++, assert.equal(await fair.playerDie(a!, b!, s!, +i!), +want!)
	assert.equal(checked, rows.length)
	assert.equal(checked, 562)
})

test('flower hands', () => {
	const hand = (s: string) => fair.handRank([...s].map(c => ({ r: 'red', b: 'blue', y: 'yellow', p: 'purple', o: 'orange' } as const)[c]!))
	assert.deepEqual(['rrrrr', 'rrbrr', 'rrrbb', 'rrrby', 'rrbby', 'rrbyo', 'rbyop'].map(hand), [6, 5, 4, 3, 2, 1, 0])
})

test('a match runs through its draws to the first decided game', async () => {
	for (let i = 0; i < 300; i++) {
		const games = await fair.flowerMatch('one', 'two', `secret${i}`)
		games.forEach((g, n) => {
			const rare = g.hands.flat().some(f => f === 'black' || f === 'white')
			const [a, b] = g.hands.map(fair.handRank) as [number, number]
			assert.equal(g.winner, rare || a === b ? 0 : a > b ? 1 : 2)
			assert.equal(g.winner !== 0, n === games.length - 1)
		})
		const rounds = await fair.diceDuel('one', 'two', `secret${i}`)
		assert.equal(Math.max(...[1, 2].map(p => rounds.filter(r => r.winner === p).length)), 2)
		assert.equal(rounds.at(-1)!.winner === 0, false)
	}
})

test('the pay tables return about 98%', () => {
	for (let rows = 8; rows <= 16; rows++) for (const risk of fair.risks) {
		const pays = fair.plinkoPayouts(rows, risk)
		assert.equal(pays.length, rows + 1)
		let ways = 1, sum = 0
		pays.forEach((p, k) => { sum += ways * p; ways = ways * (rows - k) / (k + 1) })
		assert.ok(Math.abs(sum / 2 ** rows - 0.98) < 0.01, `${rows} ${risk} ${sum / 2 ** rows}`)
	}
})

test('links and typed values', () => {
	const seed = '3258ae773279478e9a7c17157b6a9f12a351d67cbd617fe7a49f11b8b9172546'
	const form = fair.fromLink(`#game=mines&client_seed=a%20%2B%26%C3%A9&server_seed=${seed}&nonce=7&mines=3`)!
	assert.deepEqual([form.game, form.client, form.nonce, form.mines], ['mines', 'a +&é', '7', '3'])
	assert.deepEqual(fair.problems(form), {})
	assert.equal(fair.fromLink('#game=boxing'), null)
	assert.equal(fair.fromLink('#rules'), null)
	assert.deepEqual(Object.keys(fair.problems({ ...form, client: ' ', server: 'x', nonce: '0', mines: '25', hash: 'zz' })).sort(), ['client', 'hash', 'mines', 'nonce', 'server'])
	assert.deepEqual(Object.keys(fair.problems({ ...form, client: 'é'.repeat(65), nonce: '1.5' })), ['client', 'nonce'])
	assert.deepEqual(Object.keys(fair.problems({ ...form, hash: seed })), ['server'])
	// fields of other games are not looked at
	assert.deepEqual(fair.problems({ ...form, rows: '99', one: '' }), {})
	assert.deepEqual(Object.keys(fair.problems({ ...form, game: 'dice', target: '100.5' })), ['target'])
	assert.deepEqual(fair.problems({ ...form, game: 'dice', target: '' }), {})
})

test('the code shown on each game page is the code in ProvablyFair.java', () => {
	const flat = (s: string) => s.replace(/\s+/g, ' ')
	const java = flat(readFileSync(new URL('../java/ProvablyFair.java', import.meta.url), 'utf8'))
	for (const game of fair.games) {
		const page = readFileSync(new URL(`../games/${game}.md`, import.meta.url), 'utf8')
		for (const part of page.match(/```java\n([^]*?)```/)![1]!.split(/(?<=^})\n/m)) assert.ok(java.includes(flat(part).trim()), `${game}: ${part}`)
	}
})

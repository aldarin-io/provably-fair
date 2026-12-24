/*! @license
 * The dice, mines, plinko, blackjack and flower rolls follow github.com/roatpkz/rsps-provably-fair,
 * Copyright (c) 2025 Roat Pkz, MIT License.
 */
// Works out every provably fair roll again, the same way the game does it (ProvablyFair.java in the game server).
// tests/provably-fair.test.ts holds both to one list of results.

export const games = ['dice', 'mines', 'plinko', 'blackjack', 'crash', 'flowerpoker', 'playerdice'] as const
export type Game = typeof games[number]
export const risks = ['LOW', 'MEDIUM', 'HIGH'] as const
export type Risk = typeof risks[number]
export type Flower = 'red' | 'blue' | 'yellow' | 'purple' | 'orange' | 'mixed' | 'assorted' | 'black' | 'white'

async function sha256(text: string) {
	return new DataView(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))
}
export async function hashOf(text: string) {
	return [...new Uint8Array((await sha256(text)).buffer)].map(b => b.toString(16).padStart(2, '0')).join('')
}
const below = async (text: string, bound: number) => Number((await sha256(text)).getBigUint64(0) % BigInt(bound))

/** 0 to 10000, for 0.00 to 100.00. */
export const dice = async (client: string, server: string, nonce: number) => (await sha256(`${client}:${server}:${nonce}`)).getUint32(0) % 10001

/** The mined tiles, 0 to 24 row by row, in the order they are drawn. */
export async function mines(client: string, server: string, nonce: number, count: number) {
	const bag = Array.from({ length: 25 }, (_, i) => i)
	const drawn: number[] = []
	for (let i = 0; i < count; i++) {
		const at = await below(`${client}:${server}:${nonce}:${i}`, bag.length)
		drawn.push(bag[at]!)
		bag[at] = bag.at(-1)!
		bag.pop()
	}
	return drawn
}

/** One turn per row, true is right. */
export async function plinko(client: string, server: string, nonce: number, rows: number) {
	const hash = await sha256(`${client}:${server}:${nonce}`)
	return Array.from({ length: rows }, (_, row) => (hash.getUint8(row >> 3) >> (7 - row % 8) & 1) === 1)
}

/** The shuffled 8 decks, first card first. A card is rank * 4 + suit, ace to king; spades, hearts, clubs, diamonds. */
export async function shoe(client: string, server: string, nonce: number) {
	const cards = Array.from({ length: 416 }, (_, i) => i % 52)
	for (let i = 415; i > 0; i--) {
		const swap = await below(`${client}:${server}:${nonce}:${415 - i}`, i + 1)
		const card = cards[i]!
		cards[i] = cards[swap]!
		cards[swap] = card
	}
	return cards
}

/** Where the round ended, in hundredths: 100 (1.00x, at once) to 100000 (1000.00x). */
export async function crash(client: string, server: string, nonce: number) {
	const hash = (await sha256(`${client}:${server}:${nonce}`)).getBigUint64(0) >> 12n
	const point = (98n << 52n) / ((1n << 52n) - hash)
	return Math.max(100, Math.min(100_000, Number(point)))
}

const common: Flower[] = ['red', 'blue', 'yellow', 'purple', 'orange', 'mixed', 'assorted']
export async function flower(one: string, two: string, server: string, index: number): Promise<Flower> {
	const roll = Number(((await sha256(`${one}:${two}:${server}:${index}`)).getBigUint64(0) & 0x7fffffffffffffffn) % 500n) + 1
	return roll === 1 ? 'black' : roll === 2 ? 'white' : common[(roll - 3) % 7]!
}

/** 0 nothing, 1 one pair, 2 two pair, 3 three of a kind, 4 full house, 5 four of a kind, 6 five of a kind. */
export function handRank(hand: Flower[]) {
	const [most, second] = [...new Set(hand)].map(f => hand.filter(g => g === f).length).sort((a, b) => b - a) as [number, number?]
	if (most > 3) return most + 1
	if (most === 3) return second === 2 ? 4 : 3
	if (most === 2) return second === 2 ? 2 : 1
	return 0
}

/** Every game of the match, up to the one that is not a draw (winner 0). */
export async function flowerMatch(one: string, two: string, server: string) {
	const played: { hands: [Flower[], Flower[]], winner: 0 | 1 | 2 }[] = []
	do {
		const f = await Promise.all(Array.from({ length: 10 }, (_, i) => flower(one, two, server, played.length * 10 + i)))
		const hands: [Flower[], Flower[]] = [f.filter((_, i) => i % 2 === 0), f.filter((_, i) => i % 2 === 1)]
		const lead = f.includes('black') || f.includes('white') ? 0 : handRank(hands[0]) - handRank(hands[1])
		played.push({ hands, winner: lead > 0 ? 1 : lead < 0 ? 2 : 0 })
	} while (!played.at(-1)!.winner)
	return played
}

/** 1 to 100. */
export const playerDie = async (one: string, two: string, server: string, index: number) => await below(`${one}:${two}:${server}:${index}`, 100) + 1

/** Every round of a dice duel: first to two wins, a tie is rolled again. */
export async function diceDuel(one: string, two: string, server: string) {
	const rounds: { rolls: [number, number], winner: 0 | 1 | 2 }[] = []
	while ([1, 2].every(p => rounds.filter(r => r.winner === p).length < 2)) {
		const rolls: [number, number] = [await playerDie(one, two, server, rounds.length * 2), await playerDie(one, two, server, rounds.length * 2 + 1)]
		rounds.push({ rolls, winner: rolls[0] > rolls[1] ? 1 : rolls[1] > rolls[0] ? 2 : 0 })
	}
	return rounds
}

// PlinkoTables.java: multipliers for 8 to 16 rows, from the edge to the middle. The other half mirrors it.
const pays: Record<Risk, number[][]> = {
	LOW: [[5.2, 2, 1.1, 1, 0.5], [5, 1.8, 1.6, 1, 0.7], [8.5, 3, 1.3, 1.1, 1, 0.5], [8.4, 2.6, 1.8, 1.3, 1, 0.7], [10, 2.5, 1.4, 1.4, 1.1, 1, 0.5], [8.1, 3.8, 2.9, 1.8, 1.2, 0.9, 0.7], [7.1, 4, 1.4, 1.3, 1.3, 1.1, 1, 0.5], [15, 8, 2.8, 2, 1.4, 1.1, 1, 0.7], [16, 9, 1.5, 1.3, 1.3, 1.2, 1.1, 1, 0.5]],
	MEDIUM: [[12, 3, 1.3, 0.7, 0.4], [15, 4, 1.7, 0.9, 0.5], [22, 5, 1.9, 1.4, 0.6, 0.4], [23, 5.6, 2.9, 1.8, 0.7, 0.5], [32, 10, 3.9, 2, 1.1, 0.6, 0.3], [43, 12, 6, 2.9, 1.3, 0.7, 0.4], [58, 15, 6.9, 3.8, 1.9, 1, 0.5, 0.2], [88, 16, 11, 5, 2.9, 1.3, 0.5, 0.3], [110, 40, 9, 5, 2.9, 1.5, 1, 0.5, 0.3]],
	HIGH: [[28, 4, 1.5, 0.3, 0.2], [41, 7, 2, 0.6, 0.2], [75, 10, 2.9, 0.9, 0.3, 0.2], [120, 13, 5.2, 1.4, 0.4, 0.2], [170, 24, 8.1, 1.9, 0.7, 0.2, 0.2], [260, 36, 11, 3.9, 1, 0.2, 0.2], [415, 56, 18, 4.8, 1.9, 0.3, 0.2, 0.2], [620, 81, 27, 8, 2.9, 0.5, 0.2, 0.2], [995, 130, 25, 9, 3.9, 2, 0.2, 0.2, 0.2]],
}
export const plinkoPayouts = (rows: number, risk: Risk) => Array.from({ length: rows + 1 }, (_, slot) => pays[risk][rows - 8]![Math.min(slot, rows - slot)]!)

/** What the visitor typed, or the game's link filled in. Everything is text until it has been checked. */
export const emptyForm = {
	game: 'dice' as Game, server: '', hash: '', client: '', nonce: '1', one: '', two: '',
	target: '', direction: 'ROLL_UNDER', mines: '3', rows: '16', risk: 'LOW', mode: 'duel',
}
export type Form = typeof emptyForm
export const isMatch = (game: Game) => game === 'flowerpoker' || game === 'playerdice'

/** The values the game puts behind the # of its links (FairnessLink.java), or null for any other address. */
export function fromLink(hash: string): Form | null {
	const link = new URLSearchParams(hash.replace(/^#/, ''))
	const game = games.find(g => g === link.get('game'))
	if (!game) return null
	const oneOf = (key: string, allowed: readonly string[], otherwise: string) => allowed.find(a => a === link.get(key)) ?? otherwise
	return {
		game, hash: '',
		server: link.get('server_seed') ?? '', client: link.get('client_seed') ?? '', nonce: link.get('nonce') ?? '1',
		one: link.get('player1_seed') ?? '', two: link.get('player2_seed') ?? '',
		target: link.get('target') ?? '', direction: oneOf('direction', ['ROLL_OVER'], 'ROLL_UNDER'),
		mines: link.get('mines') ?? '3', rows: link.get('rows') ?? '16', risk: oneOf('risk', risks, 'LOW'),
		mode: oneOf('mode', ['55x2', '45x2'], 'duel'),
	}
}

/** A message for each field that cannot be used. Only the picked game's fields are looked at. */
export function problems(f: Form) {
	const found: Partial<Record<keyof Form, string>> = {}
	const whole = (v: string, min: number, max: number) => /^\d+$/.test(v) && Number(v) >= min && Number(v) <= max
	const isHex = (v: string) => /^[0-9a-f]{64}$/i.test(v.trim())
	const seed = (key: 'client' | 'one' | 'two') => {
		const bytes = new TextEncoder().encode(f[key].trim()).length
		if (bytes < 1 || bytes > 128 || /\p{Cc}/u.test(f[key].trim())) found[key] = 'Enter the player seed, 1 to 128 characters.'
	}
	if (!isHex(f.server)) found.server = 'The server seed is 64 characters long: numbers and the letters a to f.'
	else if (f.server.trim().toLowerCase() === f.hash.trim().toLowerCase()) found.server = 'This is the hash. The server seed is shown after you reveal it.'
	if (f.hash.trim() && !isHex(f.hash)) found.hash = 'The hash is 64 characters long: numbers and the letters a to f.'
	if (isMatch(f.game)) {
		seed('one')
		seed('two')
		return found
	}
	seed('client')
	if (!whole(f.nonce, 1, Number.MAX_SAFE_INTEGER)) found.nonce = 'Enter a whole number, 1 or higher.'
	if (f.game === 'dice' && f.target && !(/^\d+(\.\d{1,2})?$/.test(f.target) && Number(f.target) <= 100)) found.target = 'Enter a number from 0 to 100, like 49.50.'
	if (f.game === 'mines' && !whole(f.mines, 1, 24)) found.mines = 'Enter a whole number from 1 to 24.'
	if (f.game === 'plinko' && !whole(f.rows, 8, 16)) found.rows = 'Enter a whole number from 8 to 16.'
	return found
}

/** The result of a form without problems. */
export async function check(f: Form) {
	const server = f.server.trim().toLowerCase()
	const [client, one, two] = [f.client.trim(), f.one.trim(), f.two.trim()]
	const nonce = Number(f.nonce)
	const hash = await hashOf(server)
	const base = { hash, matches: f.hash.trim() ? f.hash.trim().toLowerCase() === hash : null }
	switch (f.game) {
		case 'dice': {
			const roll = await dice(client, server, nonce)
			const target = f.target ? Math.round(Number(f.target) * 100) : null
			const under = f.direction === 'ROLL_UNDER'
			return { ...base, game: f.game, roll, target, under, won: target !== null && (under ? roll < target : roll > target) }
		}
		case 'mines': return { ...base, game: f.game, tiles: await mines(client, server, nonce, Number(f.mines)) }
		case 'plinko': {
			const path = await plinko(client, server, nonce, Number(f.rows))
			return { ...base, game: f.game, path, slot: path.filter(Boolean).length, pays: plinkoPayouts(path.length, f.risk as Risk) }
		}
		case 'blackjack': return { ...base, game: f.game, cards: await shoe(client, server, nonce) }
		case 'crash': return { ...base, game: f.game, point: await crash(client, server, nonce) }
		case 'flowerpoker': return { ...base, game: f.game, played: await flowerMatch(one, two, server) }
		case 'playerdice': {
			if (f.mode === 'duel') return { ...base, game: f.game, rounds: await diceDuel(one, two, server) }
			// GambleManager.java: whoever rolls wins below 55, or above 45
			const roll = await playerDie(one, two, server, 0)
			return { ...base, game: f.game, roll, rollerWon: f.mode === '55x2' ? roll < 55 : roll > 45 }
		}
	}
}
export type Result = Awaited<ReturnType<typeof check>>

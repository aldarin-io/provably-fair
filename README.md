# Aldarin provably fair

The code behind every gamble on [Aldarin](https://aldarin.io): dice, mines, plinko, blackjack, crash, flower poker and player dice. Use it to work out your own bets again, or check them at [aldarin.io/provably-fair](https://aldarin.io/provably-fair).

## How it works

1. Before a bet, the game shows the SHA-256 hash of a secret server seed.
2. You can choose your own client seed. The result comes from both seeds and a number that goes up with every bet (the nonce, from 1).
3. When the server seed is revealed, hash it. If it gives the hash you were shown, the secret was not changed.
4. Put the seeds into this code. You must get the result you saw in the game.

In Crash everybody plays the same round. Its client seed is the seed of the first player who bet, or the word `aldarin` when nobody did, and its number is the round number. Every round has a new server seed.

In matches between two players, the result comes from both players' seeds and the server seed. The server seed is shown in chat after the match.

## The rules

The text is hashed with SHA-256 as UTF-8. Bytes are read with the highest one first, as unsigned numbers.

| Game | Text that is hashed | Result |
|---|---|---|
| Dice | `client:server:nonce` | first 4 bytes mod 10001, divided by 100 |
| Mines | `client:server:nonce:i` for mine i, from 0 | first 8 bytes mod tiles left; that tile is a mine, and the last tile takes its place |
| Plinko | `client:server:nonce` | one bit per row: 1 is right, 0 is left |
| Blackjack | `client:server:nonce:i`, i from 0 | shuffles 8 decks from the last card to the second: swap with first 8 bytes mod (position + 1) |
| Crash | `client:server:round` | h is the first 52 bits; 98 × 2^52 / (2^52 − h), rounded down and divided by 100, at least 1.00x and at most 1000.00x |
| Flower poker | `player1:player2:server:i` | first 8 bytes without the top bit, mod 500, plus 1: 1 is black, 2 is white, the rest repeat 7 colours |
| Player dice | `player1:player2:server:i` | first 8 bytes mod 100, plus 1 |

Flower poker: the players take turns, player 1 first, five flowers each. A draw, or any black or white flower, starts a new game, and i keeps counting.

## Files

- `java/ProvablyFair.java`: the class the game server rolls with.
- `typescript/provably-fair.ts`: the code of the website's checker.
- `tests/provably-fair-vectors.tsv`: 562 results that both must give. 500 of them come from RoatPkz's own code.

## Run the checks

Java 17 or newer:

```sh
javac -d out java/*.java && java -cp out Check
```

Node 24 or newer:

```sh
node --test tests/provably-fair.test.ts
```

## Credits

The dice, mines, plinko, blackjack and flower rolls follow [rsps-provably-fair](https://github.com/roatpkz/rsps-provably-fair) by Roat Pkz, under the MIT License. This code has the same licence.

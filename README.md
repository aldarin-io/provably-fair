<p align="center"><a href="https://aldarin.io"><img src="https://aldarin.io/img/aldarin-logo-c-520.webp" width="360" alt="Aldarin"></a></p>

<h1 align="center">Provably fair</h1>

<p align="center">
Every gamble on Aldarin is fixed before you bet, and you can work it out again yourself.<br>
<a href="https://aldarin.io/provably-fair"><b>Check a bet on aldarin.io</b></a>
</p>

## The games

| | Game | Possible results | What you need | |
|---|---|---|---|---|
| <img src="https://aldarin.io/img/fair/dice.png" width="48" height="48" alt=""> | **Dice** | 0.00 to 100.00 | Server seed, Your seed, Bet number | [Check a bet](https://aldarin.io/provably-fair#game=dice) · [Code and example](games/dice.md) |
| <img src="https://aldarin.io/img/fair/mines.png" width="48" height="48" alt=""> | **Mines** | 25 tiles, 1 to 24 mines | Server seed, Your seed, Bet number, Number of mines | [Check a bet](https://aldarin.io/provably-fair#game=mines) · [Code and example](games/mines.md) |
| <img src="https://aldarin.io/img/fair/plinko.png" width="48" height="48" alt=""> | **Plinko** | 8 to 16 rows | Server seed, Your seed, Bet number, Rows, Risk | [Check a bet](https://aldarin.io/provably-fair#game=plinko) · [Code and example](games/plinko.md) |
| <img src="https://aldarin.io/img/fair/blackjack.png" width="48" height="48" alt=""> | **Blackjack** | 8 decks, 416 cards | Server seed, Your seed, Bet number | [Check a bet](https://aldarin.io/provably-fair#game=blackjack) · [Code and example](games/blackjack.md) |
| <img src="https://aldarin.io/img/fair/crash.png" width="48" height="48" alt=""> | **Crash** | 1.00x to 1000.00x | Server seed, Seed of the round, Round number | [Check a bet](https://aldarin.io/provably-fair#game=crash) · [Code and example](games/crash.md) |
| <img src="https://aldarin.io/img/fair/flowerpoker.png" width="48" height="48" alt=""> | **Flower Poker** | 9 kinds of flowers | Server seed, Seed of player 1, Seed of player 2 | [Check a bet](https://aldarin.io/provably-fair#game=flowerpoker) · [Code and example](games/flowerpoker.md) |
| <img src="https://aldarin.io/img/fair/playerdice.png" width="48" height="48" alt=""> | **Player dice** | 1 to 100 | Server seed, Seed of player 1, Seed of player 2 | [Check a bet](https://aldarin.io/provably-fair#game=playerdice) · [Code and example](games/playerdice.md) |

## How it works

| | | |
|---|---|---|
| <img src="https://aldarin.io/img/fair/step-hash.png" width="54" height="48" alt=""> | **1. We show a hash** | Before a bet, the game shows the SHA-256 hash of a secret server seed. |
| <img src="https://aldarin.io/img/fair/step-seed.png" width="54" height="48" alt=""> | **2. You choose your seed** | The result comes from both seeds and the bet number, which goes up by 1 with every bet. |
| <img src="https://aldarin.io/img/fair/step-reveal.png" width="54" height="48" alt=""> | **3. We reveal the secret** | Hash the server seed. If it gives the hash you were shown, the secret was not changed. |
| <img src="https://aldarin.io/img/fair/step-check.png" width="54" height="48" alt=""> | **4. You check the bet** | Put the seeds into this code. You must get the result you saw in the game. |

- **Crash:** everybody plays the same round. It uses the seed of the first player who bet, or the word `aldarin` when nobody did, and the round number. Every round has a new server seed, shown after the round.
- **Matches between two players:** the result comes from both players' seeds and the server seed, which is shown in chat after the match.

```
shownHash == SHA256(serverSeed)                                      the secret was not swapped
result    == rule(SHA256(clientSeed + ":" + serverSeed + ":" + bet)) the result was not changed
```

Text is hashed as UTF-8. Bytes are read with the highest one first, as unsigned numbers.

## Quick start

Java 17 or newer, no libraries:

```java
String server = "3258ae773279478e9a7c17157b6a9f12a351d67cbd617fe7a49f11b8b9172546"; // revealed after the bet
System.out.println(ProvablyFair.hash(server));                 // the hash you were shown
System.out.println(ProvablyFair.diceRoll("alice", server, 1)); // 7575, which is 75.75
```

## Run the checks

Both versions must give the same 562 results. 500 of them come from RoatPkz's own code.

```sh
javac -d out java/*.java && java -cp out Check      # Java 17 or newer
node --test tests/provably-fair.test.ts             # Node 24 or newer
```

## What is inside

| | |
|---|---|
| [`games/`](games) | One page per game: the rule, the code and an example |
| [`java/ProvablyFair.java`](java/ProvablyFair.java) | The class the game server rolls with |
| [`typescript/provably-fair.ts`](typescript/provably-fair.ts) | The code of the checker on aldarin.io |
| [`tests/provably-fair-vectors.tsv`](tests/provably-fair-vectors.tsv) | The results both must give |

## Credits

The dice, mines, plinko, blackjack and flower rolls follow [rsps-provably-fair](https://github.com/roatpkz/rsps-provably-fair) by Roat Pkz, under the MIT License. This code has the same licence.

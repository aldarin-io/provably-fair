<img src="https://aldarin.io/img/fair/blackjack.png" width="64" height="64" alt="">

# Blackjack

**[Check a bet](https://aldarin.io/provably-fair#game=blackjack)** · [All games](../README.md)

| | |
|---|---|
| Possible results | 8 decks, 416 cards |
| What you need | Server seed, Your seed, Bet number |

## The rule

```
hash = SHA256(client + ":" + server + ":" + bet + ":" + i)
at   = first8(hash) % (last + 1)
swap(cards[last], cards[at]); last--
```

The 8 decks start in order: ace to king, and each rank as spades, hearts, clubs, diamonds.

Then, from the last card down to the second, each card swaps places with another. Divide the first 8 bytes by the number of cards up to and including this one: the remainder is the place to swap with, counted from 0. The counter starts at 0 and goes up by 1 each time.

Cards are dealt from the front.

## The code the game runs

From [`java/ProvablyFair.java`](../java/ProvablyFair.java):

```java
/**
 * The shuffled 8-deck shoe, first card first. A card is {@code rank * 4 + suit}: ranks ace (0) to king (12),
 * suits spades, hearts, clubs, diamonds. Each deck starts in that order.
 */
public static int[] blackjackShoe(final String client, final String server, final long nonce) {
    final int[] shoe = range(SHOE_CARDS);
    for (int index = 0; index < SHOE_CARDS; index++) {
        shoe[index] %= 52;
    }
    final String base = client + ':' + server + ':' + nonce + ':';
    for (int index = SHOE_CARDS - 1, counter = 0; index > 0; index--, counter++) {
        final int swap = below(base + counter, index + 1);
        final int card = shoe[index];
        shoe[index] = shoe[swap];
        shoe[swap] = card;
    }
    return shoe;
}

private static int below(final String text, final int bound) {
    return (int) Long.remainderUnsigned(firstLong(text), bound);
}

private static long firstLong(final String text) {
    return ByteBuffer.wrap(sha256(text)).getLong();
}
```

## Try it

```java
String server = "3258ae773279478e9a7c17157b6a9f12a351d67cbd617fe7a49f11b8b9172546";
ProvablyFair.blackjackShoe("alice", server, 1);   // 31, 14, 38, 19, ...
```

The result: the first four cards are 8♦ 4♣ 10♣ 5♦.

[Open this example in the checker](https://aldarin.io/provably-fair#game=blackjack&server_seed=3258ae773279478e9a7c17157b6a9f12a351d67cbd617fe7a49f11b8b9172546&client_seed=alice&nonce=1)

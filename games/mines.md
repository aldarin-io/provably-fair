<img src="https://aldarin.io/img/fair/mines.png" width="64" height="64" alt="">

# Mines

**[Check a bet](https://aldarin.io/provably-fair#game=mines)** · [All games](../README.md)

| | |
|---|---|
| Possible results | 25 tiles, 1 to 24 mines |
| What you need | Server seed, Your seed, Bet number, Number of mines |

## The rule

```
hash = SHA256(client + ":" + server + ":" + bet + ":" + i)
at   = first8(hash) % left
mine = tiles[at]; tiles[at] = tiles[--left]
```

Each mine has its own hash, with the counter starting at 0. Divide the first 8 bytes by the number of tiles left: the remainder picks the tile from the list. The last tile in the list then takes its place.

The list starts as tiles 0 to 24, row by row from the top left.

## The code the game runs

From [`java/ProvablyFair.java`](../java/ProvablyFair.java):

```java
/** The mined tiles (0 to 24, row by row) in the order they are drawn. */
public static int[] mines(final String client, final String server, final long nonce, final int count) {
    if (count < 1 || count >= MINES_TILES) {
        throw new IllegalArgumentException("The mine count must be between 1 and 24.");
    }
    final int[] bag = range(MINES_TILES);
    final int[] mines = new int[count];
    int remaining = MINES_TILES;
    for (int drawn = 0; drawn < count; drawn++) {
        final int index = below(client + ':' + server + ':' + nonce + ':' + drawn, remaining);
        mines[drawn] = bag[index];
        bag[index] = bag[--remaining];
    }
    return mines;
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
ProvablyFair.mines("alice", server, 1, 3);   // [11, 14, 22]
```

The result: with 3 mines, they are on tiles 11, 14, 22 (0 is the top left, 24 the bottom right).

[Open this example in the checker](https://aldarin.io/provably-fair#game=mines&server_seed=3258ae773279478e9a7c17157b6a9f12a351d67cbd617fe7a49f11b8b9172546&client_seed=alice&nonce=1&mines=3)

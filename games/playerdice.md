<img src="https://aldarin.io/img/fair/playerdice.png" width="64" height="64" alt="">

# Player dice

**[Check a bet](https://aldarin.io/provably-fair#game=playerdice)** · [All games](../README.md)

| | |
|---|---|
| Possible results | 1 to 100 |
| What you need | Server seed, Seed of player 1, Seed of player 2 |

## The rule

```
hash = SHA256(player1 + ":" + player2 + ":" + server + ":" + i)
roll = first8(hash) % 100 + 1
```

Divide the first 8 bytes by 100, take the remainder and add 1. That is the roll, 1 to 100.

In a dice duel player 1 has the even numbers from 0 and player 2 the odd ones. The first to win two rounds wins, and a tie is rolled again.

55x2 and 45x2 use number 0 only. The player who rolls wins below 55 in 55x2, and above 45 in 45x2.

## The code the game runs

From [`java/ProvablyFair.java`](../java/ProvablyFair.java):

```java
/** 1 to 100, for dice between two players. */
public static int percentile(final String first, final String second, final String server, final long index) {
    return below(first + ':' + second + ':' + server + ':' + index, 100) + 1;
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
ProvablyFair.percentile("alice", "bob", server, 0);   // 47, player 1
ProvablyFair.percentile("alice", "bob", server, 1);   // 53, player 2
```

The result: 

| Round | Player 1 | Player 2 | |
|---|---|---|---|
| 1 | 47 | 53 | player 2 wins |
| 2 | 15 | 15 | draw, played again |
| 3 | 47 | 50 | player 2 wins |

[Open this example in the checker](https://aldarin.io/provably-fair#game=playerdice&server_seed=3258ae773279478e9a7c17157b6a9f12a351d67cbd617fe7a49f11b8b9172546&player1_seed=alice&player2_seed=bob&mode=duel)

<img src="https://aldarin.io/img/fair/flowerpoker.png" width="64" height="64" alt="">

# Flower Poker

**[Check a bet](https://aldarin.io/provably-fair#game=flowerpoker)** · [All games](../README.md)

| | |
|---|---|
| Possible results | 9 kinds of flowers |
| What you need | Server seed, Seed of player 1, Seed of player 2 |

## The rule

```
hash = SHA256(player1 + ":" + player2 + ":" + server + ":" + i)
roll = (first8(hash) & 0x7FFFFFFFFFFFFFFF) % 500 + 1
1 black, 2 white, else common[(roll - 3) % 7]
```

Take the first 8 bytes without their highest bit, divide by 500, take the remainder and add 1. 1 is a black flower and 2 is a white one.

For 3 to 500, subtract 3 and divide by 7. The remainders 0 to 6 are red, blue, yellow, purple, orange, mixed and assorted.

Player 1 has the even numbers from 0, player 2 the odd ones. Each replay carries on with the next 10 numbers.

A black or white flower in either hand makes the game a draw. So do two equal hands.

## The code the game runs

From [`java/ProvablyFair.java`](../java/ProvablyFair.java):

```java
/** 1 to 500: 1 is the black flower, 2 the white one. */
public static int flowerRoll(final String first, final String second, final String server, final long index) {
    return (int) ((firstLong(first + ':' + second + ':' + server + ':' + index) & Long.MAX_VALUE) % 500L) + 1;
}

private static long firstLong(final String text) {
    return ByteBuffer.wrap(sha256(text)).getLong();
}
```

## Try it

```java
String server = "3258ae773279478e9a7c17157b6a9f12a351d67cbd617fe7a49f11b8b9172546";
ProvablyFair.flowerRoll("alice", "bob", server, 0);   // player 1's first flower
ProvablyFair.flowerRoll("alice", "bob", server, 1);   // player 2's first flower
```

The result: 

| Game 1 | Flowers |
|---|---|
| Player 1 | orange, assorted, blue, orange, orange |
| Player 2 | blue, orange, orange, purple, yellow |
| Result | player 1 wins |

[Open this example in the checker](https://aldarin.io/provably-fair#game=flowerpoker&server_seed=3258ae773279478e9a7c17157b6a9f12a351d67cbd617fe7a49f11b8b9172546&player1_seed=alice&player2_seed=bob)

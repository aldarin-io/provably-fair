<img src="https://aldarin.io/img/fair/dice.png" width="64" height="64" alt="">

# Dice

**[Check a bet](https://aldarin.io/provably-fair#game=dice)** · [All games](../README.md)

| | |
|---|---|
| Possible results | 0.00 to 100.00 |
| What you need | Server seed, Your seed, Bet number |

## The rule

```
hash = SHA256(client + ":" + server + ":" + bet)
roll = first4(hash) % 10001 / 100
```

The first 4 bytes are read as one whole number. Divide it by 10001 and take the remainder. That remainder divided by 100 is the roll, 0.00 to 100.00.

## The code the game runs

From [`java/ProvablyFair.java`](../java/ProvablyFair.java):

```java
/** 0 to 10000, for 0.00 to 100.00. */
public static int diceRoll(final String client, final String server, final long nonce) {
    final int first = ByteBuffer.wrap(sha256(client + ':' + server + ':' + nonce)).getInt();
    return (int) (Integer.toUnsignedLong(first) % 10_001L);
}
```

## Try it

```java
String server = "3258ae773279478e9a7c17157b6a9f12a351d67cbd617fe7a49f11b8b9172546";
ProvablyFair.diceRoll("alice", server, 1);   // 7575
```

The result: 75.75.

[Open this example in the checker](https://aldarin.io/provably-fair#game=dice&server_seed=3258ae773279478e9a7c17157b6a9f12a351d67cbd617fe7a49f11b8b9172546&client_seed=alice&nonce=1)

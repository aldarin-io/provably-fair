<img src="https://aldarin.io/img/fair/crash.png" width="64" height="64" alt="">

# Crash

**[Check a bet](https://aldarin.io/provably-fair#game=crash)** · [All games](../README.md)

| | |
|---|---|
| Possible results | 1.00x to 1000.00x |
| What you need | Server seed, Seed of the round, Round number |

## The rule

```
hash = SHA256(client + ":" + server + ":" + round)
h    = first52bits(hash)
x    = floor(98 * 2^52 / (2^52 - h)) / 100
```

Take the first 52 bits of the hash as a whole number and subtract it from 2^52. Divide 98 times 2^52 by that and round down. The result divided by 100 is where the glider crashed, at least 1.00x and at most 1000.00x.

Everybody plays the same round. It uses the seed of the first player who bet, or the word aldarin when nobody did, and every round has a new server seed.

## The code the game runs

From [`java/ProvablyFair.java`](../java/ProvablyFair.java):

```java
/**
 * Where a Crash round ends, in hundredths (100 is 1.00x). The round reaches x with a chance of 98 / x percent, so
 * every cash-out point returns 98%.
 */
public static int crashPoint(final String client, final String server, final long nonce) {
    final long range = 1L << 52;
    final long hash = firstLong(client + ':' + server + ':' + nonce) >>> 12;
    return (int) Math.max(100L, Math.min(CRASH_MAX, 98L * range / (range - hash)));
}

private static long firstLong(final String text) {
    return ByteBuffer.wrap(sha256(text)).getLong();
}
```

## Try it

```java
String server = "3258ae773279478e9a7c17157b6a9f12a351d67cbd617fe7a49f11b8b9172546";
ProvablyFair.crashPoint("alice", server, 16);   // 160
```

The result: 1.60x.

[Open this example in the checker](https://aldarin.io/provably-fair#game=crash&server_seed=3258ae773279478e9a7c17157b6a9f12a351d67cbd617fe7a49f11b8b9172546&client_seed=alice&nonce=16)

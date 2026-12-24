<img src="https://aldarin.io/img/fair/plinko.png" width="64" height="64" alt="">

# Plinko

**[Check a bet](https://aldarin.io/provably-fair#game=plinko)** · [All games](../README.md)

| | |
|---|---|
| Possible results | 8 to 16 rows |
| What you need | Server seed, Your seed, Bet number, Rows, Risk |

## The rule

```
hash = SHA256(client + ":" + server + ":" + bet)
way  = bit(hash, row) == 1 ? right : left
```

Each row uses one bit of the hash, starting with the highest bit of the first byte. 1 goes right, 0 goes left. The number of rights is the slot, counted from 0 at the left.

## The code the game runs

From [`java/ProvablyFair.java`](../java/ProvablyFair.java):

```java
/** Bit {@code r} is set when the ball goes right at row {@code r}, so the slot is the number of set bits. */
public static int plinkoPath(final String client, final String server, final long nonce, final int rows) {
    if (rows < 1 || rows > PLINKO_MAX_ROWS) {
        throw new IllegalArgumentException("Plinko boards have 1 to " + PLINKO_MAX_ROWS + " rows.");
    }
    final byte[] hash = sha256(client + ':' + server + ':' + nonce);
    int path = 0;
    for (int row = 0; row < rows; row++) {
        path |= (hash[row / 8] >> (7 - row % 8) & 1) << row;
    }
    return path;
}
```

## Try it

```java
String server = "3258ae773279478e9a7c17157b6a9f12a351d67cbd617fe7a49f11b8b9172546";
int path = ProvablyFair.plinkoPath("alice", server, 1, 16);   // 29206
Integer.bitCount(path);                                      // slot 7
```

The result: LRRLRLLLLRLLRRRL, slot 7 of 0 to 16.

[Open this example in the checker](https://aldarin.io/provably-fair#game=plinko&server_seed=3258ae773279478e9a7c17157b6a9f12a351d67cbd617fe7a49f11b8b9172546&client_seed=alice&nonce=1&rows=16&risk=LOW)

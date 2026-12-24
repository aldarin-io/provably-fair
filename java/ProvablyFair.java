// The class Aldarin's game server rolls with. Only the package line is left out.
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Arrays;
import java.util.HexFormat;
import java.util.regex.Pattern;

/**
 * Every provably fair roll in the game. The server shows {@link #hash} of its secret before a bet and the secret
 * afterwards, so anyone can work the result out again. The website and the public source repeat these rules:
 * a change here breaks both, and every past bet.
 *
 * <p>Roll rules from github.com/roatpkz/rsps-provably-fair, Copyright (c) 2025 Roat Pkz, MIT License.
 * {@link #percentile} and {@link #crashPoint} are ours, in the same style.
 */
public final class ProvablyFair {

    public static final int MINES_TILES = 25;
    public static final int PLINKO_MAX_ROWS = 16;
    public static final int SHOE_CARDS = 8 * 52;
    /** The highest crash point in hundredths: 1000.00x. */
    public static final int CRASH_MAX = 100_000;

    private static final int MAX_CLIENT_SEED_BYTES = 128;
    /** What JavaScript's trim() removes, which is how the website's checker cleans a seed. */
    private static final Pattern OUTER_SPACE = Pattern.compile("^[\\s\\p{Z}\\uFEFF]+|[\\s\\p{Z}\\uFEFF]+$");
    private static final SecureRandom RANDOM = new SecureRandom();

    private ProvablyFair() {
    }

    public static String randomServerSeed() {
        return randomHex(32);
    }

    public static String randomClientSeed() {
        return randomHex(16);
    }

    public static String hash(final String serverSeed) {
        return HexFormat.of().formatHex(sha256(serverSeed));
    }

    /** The seed without outer spaces, or null when it is not 1 to 128 UTF-8 bytes or has control characters. */
    public static String cleanClientSeed(final String input) {
        if (input == null) {
            return null;
        }
        final String seed = OUTER_SPACE.matcher(input).replaceAll("");
        final boolean valid = !seed.isEmpty()
                && seed.getBytes(StandardCharsets.UTF_8).length <= MAX_CLIENT_SEED_BYTES
                && seed.codePoints().noneMatch(Character::isISOControl);
        return valid ? seed : null;
    }

    /** 0 to 10000, for 0.00 to 100.00. */
    public static int diceRoll(final String client, final String server, final long nonce) {
        final int first = ByteBuffer.wrap(sha256(client + ':' + server + ':' + nonce)).getInt();
        return (int) (Integer.toUnsignedLong(first) % 10_001L);
    }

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

    /**
     * Where a Crash round ends, in hundredths (100 is 1.00x). The round reaches x with a chance of 98 / x percent, so
     * every cash-out point returns 98%.
     */
    public static int crashPoint(final String client, final String server, final long nonce) {
        final long range = 1L << 52;
        final long hash = firstLong(client + ':' + server + ':' + nonce) >>> 12;
        return (int) Math.max(100L, Math.min(CRASH_MAX, 98L * range / (range - hash)));
    }

    /** 1 to 500: 1 is the black flower, 2 the white one. */
    public static int flowerRoll(final String first, final String second, final String server, final long index) {
        return (int) ((firstLong(first + ':' + second + ':' + server + ':' + index) & Long.MAX_VALUE) % 500L) + 1;
    }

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

    private static byte[] sha256(final String text) {
        try {
            return MessageDigest.getInstance("SHA-256").digest(text.getBytes(StandardCharsets.UTF_8));
        } catch (final NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 is not available.", exception);
        }
    }

    private static int[] range(final int size) {
        final int[] values = new int[size];
        Arrays.setAll(values, index -> index);
        return values;
    }

    private static String randomHex(final int byteCount) {
        final byte[] bytes = new byte[byteCount];
        RANDOM.nextBytes(bytes);
        return HexFormat.of().formatHex(bytes);
    }
}

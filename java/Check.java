import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;
import java.util.stream.Collectors;

/** Compares ProvablyFair with every result in tests/provably-fair-vectors.tsv. */
public final class Check {

    /** Rolls 3 to 500 repeat these seven; 1 is black and 2 is white. */
    private static final String[] FLOWERS = {"RED", "BLUE", "YELLOW", "PURPLE", "ORANGE", "MIXED", "ASSORTED"};

    public static void main(final String[] args) throws Exception {
        int checked = 0;
        for (final String line : Files.readAllLines(Path.of("tests/provably-fair-vectors.tsv"))) {
            if (line.isEmpty() || line.startsWith("#")) continue;
            final String[] f = line.split("\t");
            final String result = switch (f[0]) {
                case "dice" -> "" + ProvablyFair.diceRoll(f[1], f[2], Long.parseLong(f[3]));
                case "mines" -> join(Arrays.stream(ProvablyFair.mines(f[1], f[2], Long.parseLong(f[3]), Integer.parseInt(f[4]))).sorted().toArray());
                case "plinko" -> "" + ProvablyFair.plinkoPath(f[1], f[2], Long.parseLong(f[3]), Integer.parseInt(f[4]));
                case "blackjack" -> join(ProvablyFair.blackjackShoe(f[1], f[2], Long.parseLong(f[3])));
                case "crash" -> "" + ProvablyFair.crashPoint(f[1], f[2], Long.parseLong(f[3]));
                case "flower" -> flower(ProvablyFair.flowerRoll(f[1], f[2], f[3], Long.parseLong(f[4])));
                case "playerdice" -> "" + ProvablyFair.percentile(f[1], f[2], f[3], Long.parseLong(f[4]));
                default -> throw new IllegalStateException("Unknown game " + f[0]);
            };
            if (!result.equals(f[f.length - 1])) throw new IllegalStateException(line + " gave " + result);
            checked++;
        }
        System.out.println(checked + " results match");
    }

    private static String flower(final int roll) {
        return roll == 1 ? "BLACK" : roll == 2 ? "WHITE" : FLOWERS[(roll - 3) % FLOWERS.length];
    }

    private static String join(final int[] values) {
        return Arrays.stream(values).mapToObj(String::valueOf).collect(Collectors.joining(","));
    }
}

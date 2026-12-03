package RH;

import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;

final class Senha {
    private static final int ITERACOES = 600_000;
    private static final SecureRandom RANDOM = new SecureRandom();

    static String hash(String senha) {
        byte[] sal = new byte[16];
        RANDOM.nextBytes(sal);
        var b64 = Base64.getEncoder();
        return "pbkdf2-sha256$" + b64.encodeToString(sal) + "$" + b64.encodeToString(derivar(senha, sal));
    }

    static boolean confere(String senha, String hash) {
        if (senha == null || senha.isEmpty() || hash == null) return false;
        var partes = hash.split(java.util.regex.Pattern.quote("$"));
        if (partes.length != 3 || !partes[0].equals("pbkdf2-sha256")) return false;
        try {
            var b64 = Base64.getDecoder();
            byte[] sal = b64.decode(partes[1]);
            byte[] esperado = b64.decode(partes[2]);
            return sal.length == 16 && esperado.length == 32
                && MessageDigest.isEqual(esperado, derivar(senha, sal));
        } catch (IllegalArgumentException e) {
            return false;
        }
    }

    private static byte[] derivar(String senha, byte[] sal) {
        PBEKeySpec chave = new PBEKeySpec(senha.toCharArray(), sal, ITERACOES, 256);
        try {
            return SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(chave).getEncoded();
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("Algoritmo de proteção de senha indisponível.", e);
        } finally {
            chave.clearPassword();
        }
    }

    private Senha() {}
}

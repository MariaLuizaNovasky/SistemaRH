package RH;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.Properties;

public class Bd {
    public static Connection conectar() throws SQLException {
        String url = obrigatoria("RH_DB_URL");
        if (!url.startsWith("jdbc:postgresql://") || url.indexOf('?') >= 0) {
            throw new SQLException("RH_DB_URL deve ser uma URL JDBC PostgreSQL sem parâmetros ou credenciais.");
        }
        Properties config = new Properties();
        config.setProperty("user", obrigatoria("RH_DB_USER"));
        config.setProperty("password", obrigatoria("RH_DB_PASSWORD"));
        config.setProperty("currentSchema", "rh");
        config.setProperty("sslmode", "verify-full");
        config.setProperty("connectTimeout", "10");
        String certificado = System.getenv("RH_DB_SSL_ROOT_CERT");
        if (certificado != null && !certificado.isBlank()) {
            config.setProperty("sslrootcert", certificado);
        } else {
            config.setProperty("sslfactory", "org.postgresql.ssl.DefaultJavaSSLFactory");
        }
        return DriverManager.getConnection(url, config);
    }

    private static String obrigatoria(String nome) throws SQLException {
        String valor = System.getenv(nome);
        if (valor == null || valor.isBlank()) {
            throw new SQLException("Configure a variável de ambiente " + nome + ".");
        }
        return valor;
    }

    public static void main(String[] args) {
        try (Connection conexao = conectar();
             Statement stmt = conexao.createStatement();
             ResultSet rs = stmt.executeQuery("select count(*) from rh.funcionario where false")) {
            if (!rs.next()) throw new SQLException("O banco não respondeu ao teste.");
            System.out.println("Conexão PostgreSQL e acesso ao esquema rh verificados.");
        } catch (SQLException e) {
            System.err.println("Conexão não verificada: " + (e.getSQLState() == null
                ? e.getMessage() : "SQLSTATE " + e.getSQLState()));
            System.exit(1);
        }
    }
}

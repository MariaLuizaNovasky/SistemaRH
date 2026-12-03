package RH;

import java.sql.*;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

public class RegistrarPontoDAO {
    public List<RegistrarPonto> listarPorMesEAno(int matricula, int mes, int ano) {
        List<RegistrarPonto> lista = new ArrayList<>();
        LocalDate inicio = LocalDate.of(ano, mes, 1);
        String sql = "SELECT * FROM ponto WHERE matricula = ? AND data_registro >= ? AND data_registro < ? ORDER BY data_registro";
        try (Connection con = Bd.conectar(); PreparedStatement stmt = con.prepareStatement(sql)) {
            stmt.setInt(1, matricula);
            stmt.setObject(2, inicio);
            stmt.setObject(3, inicio.plusMonths(1));
            try (ResultSet rs = stmt.executeQuery()) {
                while (rs.next()) {
                    RegistrarPonto rp = new RegistrarPonto(matricula);
                    rp.setData_registro(rs.getObject("data_registro", LocalDate.class));
                    rp.setHora_entrada(rs.getObject("hora_entrada", LocalTime.class));
                    rp.setHora_saida_almoco(rs.getObject("hora_saida_almoco", LocalTime.class));
                    rp.setHora_volta_almoco(rs.getObject("hora_volta_almoco", LocalTime.class));
                    rp.setHora_saida_final(rs.getObject("hora_saida_final", LocalTime.class));
                    lista.add(rp);
                }
            }
        } catch (SQLException e) {
            System.err.println("Não foi possível listar as marcações de ponto.");
        }
        return lista;
    }

    public void registrar(RegistrarPonto ponto) throws SQLException {
        String sql = """
            INSERT INTO ponto (matricula, data_registro, hora_entrada, hora_saida_almoco, hora_volta_almoco, hora_saida_final)
            VALUES (?, ?, ?, ?, ?, ?)
            ON CONFLICT (matricula, data_registro) DO UPDATE SET
              hora_entrada = coalesce(ponto.hora_entrada, excluded.hora_entrada),
              hora_saida_almoco = coalesce(ponto.hora_saida_almoco, excluded.hora_saida_almoco),
              hora_volta_almoco = coalesce(ponto.hora_volta_almoco, excluded.hora_volta_almoco),
              hora_saida_final = coalesce(ponto.hora_saida_final, excluded.hora_saida_final)
            WHERE (ponto.hora_entrada IS NULL AND excluded.hora_entrada IS NOT NULL)
               OR (ponto.hora_saida_almoco IS NULL AND excluded.hora_saida_almoco IS NOT NULL)
               OR (ponto.hora_volta_almoco IS NULL AND excluded.hora_volta_almoco IS NOT NULL)
               OR (ponto.hora_saida_final IS NULL AND excluded.hora_saida_final IS NOT NULL)
            """;
        try (Connection con = Bd.conectar(); PreparedStatement stmt = con.prepareStatement(sql)) {
            stmt.setInt(1, ponto.getMatricula());
            stmt.setObject(2, ponto.getData_registro());
            stmt.setObject(3, ponto.getHora_entrada(), Types.TIME);
            stmt.setObject(4, ponto.getHora_saida_almoco(), Types.TIME);
            stmt.setObject(5, ponto.getHora_volta_almoco(), Types.TIME);
            stmt.setObject(6, ponto.getHora_saida_final(), Types.TIME);
            if (stmt.executeUpdate() == 0) throw new SQLException("A marcação já existe.");
        }
    }

    public void salvar(RegistrarPonto ponto) throws SQLException {
        registrar(ponto);
    }

    // Conta registros em branco existentes; não infere faltas de dias sem escala.
    public int contarFaltas(int matricula, int mes, int ano) throws SQLException {
        LocalDate inicio = LocalDate.of(ano, mes, 1);
        String sql = """
            SELECT count(*) FROM ponto
            WHERE matricula = ? AND data_registro >= ? AND data_registro < ?
              AND hora_entrada IS NULL AND hora_saida_almoco IS NULL
              AND hora_volta_almoco IS NULL AND hora_saida_final IS NULL
            """;
        try (Connection con = Bd.conectar(); PreparedStatement stmt = con.prepareStatement(sql)) {
            stmt.setInt(1, matricula);
            stmt.setObject(2, inicio);
            stmt.setObject(3, inicio.plusMonths(1));
            try (ResultSet rs = stmt.executeQuery()) {
                rs.next();
                return rs.getInt(1);
            }
        }
    }
}

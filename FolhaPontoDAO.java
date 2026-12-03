package RH;

import java.sql.*;
import java.util.ArrayList;
import java.util.List;

public class FolhaPontoDAO {
    public boolean salvar(FolhaPonto folha) {
        String sql = """
            INSERT INTO folhaponto (matricula, mes_referencia, ano_referencia, horas_trabalhadas,
                                    horas_extras, horas_negativas, saldo_horas)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT (matricula, ano_referencia, mes_referencia) DO UPDATE
            SET horas_trabalhadas = excluded.horas_trabalhadas, horas_extras = excluded.horas_extras,
                horas_negativas = excluded.horas_negativas, saldo_horas = excluded.saldo_horas
            """;
        try (Connection con = Bd.conectar(); PreparedStatement stmt = con.prepareStatement(sql)) {
            stmt.setInt(1, folha.getFuncionario().getMatricula());
            stmt.setInt(2, folha.getMesReferencia());
            stmt.setInt(3, folha.getAnoReferencia());
            stmt.setDouble(4, folha.getHorasTrabalhadas());
            stmt.setDouble(5, folha.getHorasExtras());
            stmt.setDouble(6, folha.getHorasNegativas());
            stmt.setDouble(7, folha.getSaldoHoras());
            return stmt.executeUpdate() == 1;
        } catch (SQLException e) {
            System.err.println("Não foi possível salvar a folha de ponto.");
            return false;
        }
    }

    public FolhaPonto buscarPorMesAno(int matricula, int mes, int ano) {
        String sql = "SELECT * FROM folhaponto WHERE matricula = ? AND mes_referencia = ? AND ano_referencia = ?";
        try (Connection con = Bd.conectar(); PreparedStatement stmt = con.prepareStatement(sql)) {
            stmt.setInt(1, matricula);
            stmt.setInt(2, mes);
            stmt.setInt(3, ano);
            try (ResultSet rs = stmt.executeQuery()) {
                return rs.next() ? ler(rs) : null;
            }
        } catch (SQLException e) {
            System.err.println("Não foi possível consultar a folha de ponto.");
            return null;
        }
    }

    public List<FolhaPonto> listarPorFuncionario(int matricula) {
        List<FolhaPonto> lista = new ArrayList<>();
        String sql = "SELECT * FROM folhaponto WHERE matricula = ? ORDER BY ano_referencia DESC, mes_referencia DESC";
        try (Connection con = Bd.conectar(); PreparedStatement stmt = con.prepareStatement(sql)) {
            stmt.setInt(1, matricula);
            try (ResultSet rs = stmt.executeQuery()) {
                while (rs.next()) lista.add(ler(rs));
            }
        } catch (SQLException e) {
            System.err.println("Não foi possível listar o histórico da folha de ponto.");
        }
        return lista;
    }

    private static FolhaPonto ler(ResultSet rs) throws SQLException {
        FolhaPonto folha = new FolhaPonto();
        folha.setId(rs.getInt("id"));
        folha.setMesReferencia(rs.getInt("mes_referencia"));
        folha.setAnoReferencia(rs.getInt("ano_referencia"));
        folha.setHorasTrabalhadas(rs.getDouble("horas_trabalhadas"));
        folha.setHorasExtras(rs.getDouble("horas_extras"));
        folha.setHorasNegativas(rs.getDouble("horas_negativas"));
        folha.setSaldoHoras(rs.getDouble("saldo_horas"));
        Funcionario funcionario = new Funcionario();
        funcionario.setMatricula(rs.getInt("matricula"));
        folha.setFuncionario(funcionario);
        return folha;
    }
}

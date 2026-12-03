package RH;

import java.sql.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

public class FolhaPagamentoDAO {
    public boolean inserir(FolhaPagamento folha) {
        String sql = "INSERT INTO folhapagamento (data, matricula, salario_bruto, salario_liquido) VALUES (?, ?, ?, ?) RETURNING id_folha";
        try (Connection con = Bd.conectar()) {
            con.setAutoCommit(false);
            try (PreparedStatement stmt = con.prepareStatement(sql);
                 PreparedStatement beneficios = con.prepareStatement("INSERT INTO folhabeneficio VALUES (?, ?, ?)");
                 PreparedStatement descontos = con.prepareStatement("INSERT INTO folhadesconto VALUES (?, ?, ?)")) {
                stmt.setDate(1, new java.sql.Date(folha.getData().getTime()));
                stmt.setInt(2, folha.getFuncionario().getMatricula());
                stmt.setBigDecimal(3, BigDecimal.valueOf(folha.getSalarioBruto()));
                stmt.setBigDecimal(4, BigDecimal.valueOf(folha.getSalarioLiquido()));
                int id;
                try (ResultSet rs = stmt.executeQuery()) {
                    if (!rs.next()) throw new SQLException("Folha sem identificador.");
                    id = rs.getInt(1);
                }
                if (folha.getBeneficios() != null) for (Beneficios b : folha.getBeneficios()) {
                    incluir(beneficios, id, b.name(), b.calcularValor(folha.getSalarioBruto()));
                }
                if (folha.getDescontos() != null) for (Descontos d : folha.getDescontos()) {
                    incluir(descontos, id, d.name(), d.calcularValor(folha.getSalarioBruto()));
                }
                beneficios.executeBatch();
                descontos.executeBatch();
                con.commit();
                folha.setIdFolha(id);
                return true;
            } catch (SQLException | RuntimeException e) {
                con.rollback();
                throw e;
            }
        } catch (SQLException e) {
            System.err.println("Não foi possível salvar a folha de pagamento.");
            return false;
        }
    }

    private static void incluir(PreparedStatement stmt, int id, String nome, double valor) throws SQLException {
        stmt.setInt(1, id);
        stmt.setString(2, nome);
        stmt.setBigDecimal(3, BigDecimal.valueOf(valor));
        stmt.addBatch();
    }

    public FolhaPagamento buscarPorFuncionarioMesAno(int matricula, int mes, int ano) {
        String sql = "SELECT * FROM folhapagamento WHERE matricula = ? AND data >= ? AND data < ?";
        LocalDate inicio = LocalDate.of(ano, mes, 1);
        try (Connection con = Bd.conectar(); PreparedStatement stmt = con.prepareStatement(sql)) {
            stmt.setInt(1, matricula);
            stmt.setObject(2, inicio);
            stmt.setObject(3, inicio.plusMonths(1));
            try (ResultSet rs = stmt.executeQuery()) {
                if (!rs.next()) return null;
                FolhaPagamento folha = new FolhaPagamento();
                folha.setIdFolha(rs.getInt("id_folha"));
                folha.setData(rs.getDate("data"));
                folha.setSalarioBruto(rs.getDouble("salario_bruto"));
                folha.setBeneficios(itens(con, "SELECT nome_beneficio FROM folhabeneficio WHERE id_folha = ?", folha.getIdFolha(), Beneficios.class));
                folha.setDescontos(itens(con, "SELECT nome_desconto FROM folhadesconto WHERE id_folha = ?", folha.getIdFolha(), Descontos.class));
                folha.setSalarioLiquido(rs.getDouble("salario_liquido"));
                Funcionario funcionario = new Funcionario();
                funcionario.setMatricula(matricula);
                folha.setFuncionario(funcionario);
                return folha;
            }
        } catch (SQLException e) {
            System.err.println("Não foi possível consultar a folha de pagamento.");
            return null;
        }
    }

    private static <E extends Enum<E>> List<E> itens(Connection con, String sql, int id, Class<E> tipo) throws SQLException {
        List<E> lista = new ArrayList<>();
        try (PreparedStatement stmt = con.prepareStatement(sql)) {
            stmt.setInt(1, id);
            try (ResultSet rs = stmt.executeQuery()) {
                while (rs.next()) lista.add(Enum.valueOf(tipo, rs.getString(1)));
            }
        }
        return lista;
    }
}

package RH;

import java.sql.*;
import java.time.LocalDate;
import java.math.BigDecimal;

public class FuncionarioDAO {
    public boolean autenticar(String cpf, String senha) {
        String sql = "SELECT senha_hash FROM funcionario WHERE cpf = ? AND status";
        try (Connection conexao = Bd.conectar();
             PreparedStatement stmt = conexao.prepareStatement(sql)) {
            stmt.setString(1, cpf);
            try (ResultSet rs = stmt.executeQuery()) {
                return rs.next() && Senha.confere(senha, rs.getString("senha_hash"));
            }
        } catch (SQLException e) {
            System.err.println("Não foi possível consultar o login.");
            return false;
        }
    }

    public boolean salvar(Funcionario funcionario) {
        String sql = """
            INSERT INTO funcionario
            (nome, cpf, sexo, estado_civil, data_nascimento, data_admissao, data_demissao,
             cargo, perfil, salario_base, status, senha_hash)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING matricula
            """;
        try (Connection conexao = Bd.conectar();
             PreparedStatement stmt = conexao.prepareStatement(sql)) {
            stmt.setString(1, funcionario.getNome());
            stmt.setString(2, funcionario.getCpf());
            stmt.setString(3, funcionario.getSexo().name());
            stmt.setString(4, funcionario.getEstadoCivil().name());
            stmt.setObject(5, funcionario.getDataNascimento());
            stmt.setObject(6, funcionario.getDataAdmissao());
            stmt.setObject(7, funcionario.getDataDemissao(), Types.DATE);
            stmt.setString(8, funcionario.getCargo());
            stmt.setString(9, funcionario.getPerfil().name());
            stmt.setBigDecimal(10, BigDecimal.valueOf(funcionario.getSalarioBase()));
            stmt.setBoolean(11, funcionario.isStatus());
            String senha = funcionario.getSenha();
            stmt.setString(12, senha == null || senha.isBlank() ? null : Senha.hash(senha));
            try (ResultSet rs = stmt.executeQuery()) {
                if (!rs.next()) return false;
                funcionario.setMatricula(rs.getInt("matricula"));
                funcionario.setSenha(null);
                return true;
            }
        } catch (SQLException e) {
            System.err.println("Não foi possível salvar o funcionário.");
            return false;
        }
    }

    public Funcionario buscarPorMatricula(int matricula) {
        String sql = "SELECT " + CAMPOS + " FROM funcionario WHERE matricula = ?";
        try (Connection conexao = Bd.conectar();
             PreparedStatement stmt = conexao.prepareStatement(sql)) {
            stmt.setInt(1, matricula);
            try (ResultSet rs = stmt.executeQuery()) {
                return rs.next() ? ler(rs) : null;
            }
        } catch (SQLException e) {
            System.err.println("Não foi possível consultar o funcionário.");
            return null;
        }
    }

    static final String CAMPOS = "matricula, nome, cpf, sexo, estado_civil, data_nascimento, "
        + "data_admissao, data_demissao, cargo, perfil, salario_base, status";

    static Funcionario ler(ResultSet rs) throws SQLException {
        Funcionario funcionario = new Funcionario(
            rs.getString("nome"), rs.getString("cpf"), Sexo.valueOf(rs.getString("sexo")),
            EstadoCivil.valueOf(rs.getString("estado_civil")), rs.getObject("data_nascimento", LocalDate.class),
            rs.getObject("data_admissao", LocalDate.class), rs.getObject("data_demissao", LocalDate.class),
            rs.getString("cargo"), Perfil.valueOf(rs.getString("perfil")), rs.getDouble("salario_base"),
            rs.getBoolean("status"));
        funcionario.setMatricula(rs.getInt("matricula"));
        return funcionario;
    }
}

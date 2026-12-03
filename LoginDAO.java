package RH;

import java.sql.*;

public class LoginDAO {
    public Funcionario verificarLogin(String matricula, String senha) {
        String sql = "SELECT " + FuncionarioDAO.CAMPOS + ", senha_hash FROM funcionario WHERE matricula = ? AND status";
        try {
            int numero = Integer.parseInt(matricula.trim());
            try (Connection conexao = Bd.conectar();
                 PreparedStatement stmt = conexao.prepareStatement(sql)) {
                stmt.setInt(1, numero);
                try (ResultSet rs = stmt.executeQuery()) {
                    return rs.next() && Senha.confere(senha, rs.getString("senha_hash"))
                        ? FuncionarioDAO.ler(rs) : null;
                }
            }
        } catch (NumberFormatException e) {
            return null;
        } catch (SQLException e) {
            System.err.println("Não foi possível consultar o login.");
            return null;
        }
    }
}

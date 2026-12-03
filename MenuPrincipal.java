package RH;

import javax.swing.*;
import java.awt.GridLayout;

final class MenuPrincipal {
    static void abrir(Funcionario usuario) {
        JFrame menu = new JFrame("SistemaRH | Ambiente de testes");
        menu.setDefaultCloseOperation(JFrame.EXIT_ON_CLOSE);
        JPanel painel = new JPanel(new GridLayout(0, 1, 8, 8));
        painel.setBorder(BorderFactory.createEmptyBorder(12, 12, 12, 12));
        painel.add(new JLabel("Olá, " + usuario.getNome()));
        botao(painel, "Registrar ponto", () -> mostrar(new TelaRegistrarPonto(usuario)));
        if (usuario.getPerfil() == Perfil.ADMIN) {
            botao(painel, "Cadastrar funcionário", () -> mostrar(new TelaCadastroFuncionario()));
            botao(painel, "Folha de ponto", () -> mostrar(new TelaFolhaPonto()));
            botao(painel, "Folha de pagamento (demonstrativa)", () -> mostrar(new TelaFolhaPagamento(usuario)));
        }
        botao(painel, "Encerrar sessão", () -> {
            for (java.awt.Window janela : java.awt.Window.getWindows()) janela.dispose();
            TelaLogin.main(new String[0]);
        });
        menu.setContentPane(painel);
        menu.pack();
        menu.setLocationRelativeTo(null);
        menu.setVisible(true);
    }

    private static void botao(JPanel painel, String texto, Runnable acao) {
        JButton botao = new JButton(texto);
        botao.addActionListener(e -> acao.run());
        painel.add(botao);
    }

    private static void mostrar(JFrame janela) {
        janela.setDefaultCloseOperation(JFrame.DISPOSE_ON_CLOSE);
        janela.setVisible(true);
    }

    private MenuPrincipal() {}
}

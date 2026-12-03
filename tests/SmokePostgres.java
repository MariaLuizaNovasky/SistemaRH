package RH;

import java.sql.Date;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

/** Executar apenas em banco de teste descartável. Insere dados fictícios. */
public class SmokePostgres {
    private static void confirma(boolean resultado, String etapa) {
        if (!resultado) throw new AssertionError(etapa);
    }

    public static void main(String[] args) throws Exception {
        String cpfTeste = "teste-" + UUID.randomUUID();
        Funcionario f = new Funcionario("Funcionário de teste", cpfTeste, Sexo.OUTRO,
            EstadoCivil.SOLTEIRO, LocalDate.of(1990, 1, 1), LocalDate.of(2026, 1, 1),
            null, "Teste", Perfil.OPERACIONAL, 3000, true);
        f.setSenha("senha-ficticia-smoke");
        FuncionarioDAO funcionarios = new FuncionarioDAO();
        confirma(funcionarios.salvar(f) && f.getMatricula() > 0, "cadastro e matrícula");
        confirma(funcionarios.buscarPorMatricula(f.getMatricula()).getCpf().equals(cpfTeste), "consulta");
        confirma(funcionarios.autenticar(cpfTeste, "senha-ficticia-smoke"), "login por CPF");
        LoginDAO login = new LoginDAO();
        confirma(login.verificarLogin(Integer.toString(f.getMatricula()), "senha-incorreta") == null, "senha inválida");
        confirma(login.verificarLogin(Integer.toString(f.getMatricula()), "senha-ficticia-smoke").getSenha() == null,
            "login por matrícula não devolve hash");

        LocalDate data = LocalDate.of(2026, 11, 21);
        RegistrarPontoDAO pontos = new RegistrarPontoDAO();
        RegistrarPonto entrada = new RegistrarPonto(f.getMatricula());
        entrada.setData_registro(data);
        entrada.registrarEntrada(LocalTime.of(8, 0));
        pontos.registrar(entrada);
        RegistrarPonto saida = new RegistrarPonto(f.getMatricula());
        saida.setData_registro(data);
        saida.registrarSaidaFinal(LocalTime.of(17, 0));
        pontos.registrar(saida);
        var registros = pontos.listarPorMesEAno(f.getMatricula(), 11, 2026);
        confirma(registros.size() == 1 && registros.get(0).getHora_entrada().equals(LocalTime.of(8, 0))
            && registros.get(0).getHora_saida_final().equals(LocalTime.of(17, 0)), "marcações preservadas");

        FolhaPonto resumo = new FolhaPonto();
        resumo.setFuncionario(f);
        resumo.setMesReferencia(11);
        resumo.setAnoReferencia(2026);
        resumo.setHorasTrabalhadas(8);
        FolhaPontoDAO folhasDePonto = new FolhaPontoDAO();
        confirma(folhasDePonto.salvar(resumo), "gravação da folha de ponto");
        resumo.setHorasTrabalhadas(9);
        confirma(folhasDePonto.salvar(resumo), "atualização da folha de ponto");
        confirma(folhasDePonto.buscarPorMesAno(f.getMatricula(), 11, 2026).getHorasTrabalhadas() == 9,
            "consulta da folha de ponto");

        var folha = new FolhaPagamento(Date.valueOf(data), f, List.of(Descontos.INSS),
            List.of(Beneficios.VALE_REFEICAO), 3000);
        FolhaPagamentoDAO folhas = new FolhaPagamentoDAO();
        confirma(folhas.inserir(folha) && folha.getIdFolha() > 0, "gravação da folha com itens");
        var carregada = folhas.buscarPorFuncionarioMesAno(f.getMatricula(), 11, 2026);
        confirma(carregada != null && carregada.getBeneficios().equals(List.of(Beneficios.VALE_REFEICAO))
            && carregada.getDescontos().equals(List.of(Descontos.INSS))
            && carregada.getSalarioLiquido() == 2820, "consulta da folha e itens");
        System.out.println("Cadastro, login, marcações, folha de ponto e folha de pagamento: OK.");
    }
}

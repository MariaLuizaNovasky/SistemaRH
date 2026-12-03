package RH;

import java.time.LocalDate;
import java.util.Scanner;

public class Main {

    public static void main(String[] args) {
        Scanner scanner = new Scanner(System.in);

        System.out.print("Informe o nome: ");
        String nome = scanner.nextLine();

        System.out.print("Informe o CPF: ");
        String cpf = scanner.nextLine();

        System.out.print("Informe o sexo (MASCULINO / FEMININO / OUTRO): ");
        Sexo sexo = Sexo.valueOf(scanner.nextLine().toUpperCase());

        System.out.print("Informe o estado civil (SOLTEIRO / CASADO / DIVORCIADO / VIUVO): ");
        EstadoCivil estadoCivil = EstadoCivil.valueOf(scanner.nextLine().toUpperCase());

        System.out.print("Informe a data de nascimento (AAAA-MM-DD): ");
        LocalDate dataNascimento = LocalDate.parse(scanner.nextLine());

        System.out.print("Informe a data de admissão (AAAA-MM-DD): ");
        LocalDate dataAdmissao = LocalDate.parse(scanner.nextLine());

        System.out.print("Informe a data de demissão (deixe vazio se ainda está ativo): ");
        String demissaoInput = scanner.nextLine();
        LocalDate dataDemissao = demissaoInput.isEmpty() ? null : LocalDate.parse(demissaoInput);

        System.out.print("Informe o cargo: ");
        String cargo = scanner.nextLine();

        System.out.print("Informe o perfil (ADMIN / OPERACIONAL): ");
        Perfil perfil = Perfil.valueOf(scanner.nextLine().toUpperCase());

        System.out.print("Informe o salário base: ");
        double salarioBase = Double.parseDouble(scanner.nextLine());

        boolean status = (dataDemissao == null);

        Funcionario funcionario = new Funcionario(
            nome, cpf, sexo, estadoCivil, dataNascimento,
            dataAdmissao, dataDemissao, cargo, perfil, salarioBase, status
        );

        FuncionarioDAO dao = new FuncionarioDAO();
        java.io.Console console = System.console();
        if (console != null) {
            char[] senha = console.readPassword("Senha (pressione Enter para cadastrar sem login): ");
            if (senha != null) {
                funcionario.setSenha(new String(senha));
                java.util.Arrays.fill(senha, '\0');
            }
        }
        if (dao.salvar(funcionario)) {
            System.out.println("Funcionário cadastrado. Matrícula: " + funcionario.getMatricula());
        } else {
            System.err.println("Cadastro não concluído.");
        }

        scanner.close();
    }
}

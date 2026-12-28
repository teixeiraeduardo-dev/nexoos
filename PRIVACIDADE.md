# Política de privacidade do NexoOS

Vigente a partir de 28/12/2026. Vale para o aplicativo NexoOS para Windows, instalado pela Microsoft Store ou pelo instalador publicado no GitHub.

**Em resumo:** seus dados ficam no seu computador. O NexoOS não tem servidor próprio, não envia suas informações ao desenvolvedor, não mostra anúncios e não usa telemetria.

## O que o aplicativo guarda

Tudo abaixo é gravado somente no seu computador:

- **Conta:** nome, e-mail, foto (se você escolher uma) e preferências. A senha e os códigos de recuperação são guardados como hash, não como texto.
- **Conteúdo:** tarefas, metas, hábitos, revisões, projetos, notas, trechos de código e o que mais você cadastrar.
- **Contas lembradas:** se você marcar "Lembrar esta conta neste computador", um identificador permite entrar sem senha até você remover a conta da lista ou ele vencer.
- **Registros técnicos:** arquivos de log para diagnóstico, que podem conter o número interno da conta e mensagens de erro.

O desenvolvedor não tem acesso a esses dados.

## Quando o aplicativo usa a internet

- **Atualizações:** na versão da Microsoft Store, quem procura e instala atualizações é a própria Store. Na versão do instalador, o NexoOS consulta o GitHub ao abrir; nenhum dado da sua conta é enviado, mas o GitHub recebe o endereço IP, como qualquer site. Essa consulta pode ser desligada em **Configurações › Atualizações**.
- **Entrar com Google (opcional):** só existe se você configurar esse recurso. O NexoOS recebe do Google seu nome, seu e-mail e um identificador da conta, usados apenas para entrar.
- **Códigos por e-mail (opcional):** só existem se você configurar um e-mail de envio. O código e o endereço de destino passam pelo provedor que você escolheu. A senha desse e-mail fica em um arquivo no seu computador, sem criptografia.
- **Links e imagens externas:** se uma nota tiver uma imagem ou um link da internet, o site de origem recebe seu endereço IP quando a imagem é exibida ou o link é aberto.

Esses serviços seguem as próprias políticas: [Microsoft](https://privacy.microsoft.com/pt-br/privacystatement), [GitHub](https://docs.github.com/pt/site-policy/privacy-policies/github-general-privacy-statement) e [Google](https://policies.google.com/privacy?hl=pt-BR).

## Compartilhamento

O NexoOS não vende nem compartilha seus dados com terceiros. Fora os casos acima, nada sai do computador, a menos que você exporte um backup e o envie a alguém.

## Segurança

O banco de dados só aceita conexões do próprio computador e usa uma senha protegida pelo Windows. O banco, os registros e os backups **não são criptografados** pelo aplicativo: quem tiver acesso à sua conta do Windows ou a um arquivo de backup poderá ler o conteúdo. Guarde os backups em local seguro.

## Ver, exportar e apagar

- **Exportar:** **Configurações › Dados e backup** gera um arquivo com todas as contas daquele computador.
- **Apagar uma conta:** **Configurações › Senha e segurança › Excluir conta** apaga a conta e o conteúdo dela do banco em uso. Backups e bancos anteriores a uma restauração não são alterados.
- **Apagar tudo:** na versão da Microsoft Store, desinstalar o aplicativo apaga os dados. Na versão do instalador, os dados permanecem em `%LOCALAPPDATA%\NexoOS` até você excluir essa pasta. Os backups salvos em outros lugares continuam onde estão.

## Crianças

O NexoOS não é dirigido a crianças e não coleta dados de ninguém para o desenvolvedor.

## Mudanças e contato

Mudanças nesta política serão publicadas nesta página, com a nova data. Dúvidas podem ser enviadas em [github.com/teixeiraeduardo-dev/nexoos/issues](https://github.com/teixeiraeduardo-dev/nexoos/issues). Essa página é pública: não inclua dados pessoais.

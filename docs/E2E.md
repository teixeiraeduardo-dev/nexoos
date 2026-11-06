# Testes de navegador em ambiente descartável

Na raiz, execute:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/e2e.ps1
```

O comando gera o JAR com frontend (`package -Pbundle -DskipTests`), cria um cluster PostgreSQL novo usando a infraestrutura da P09 e inicia o JAR em porta local livre. Flyway aplica as migrações no banco vazio; Hibernate valida o schema. Playwright cria a conta e todos os registros pela interface. Não usa .env, banco pessoal ou backups reais. Não há mocks de API nem Vite nesse ensaio.

Requisitos: Windows/PowerShell, Java compatível com o projeto, Node/npm e binários PostgreSQL (PATH, PG_BIN ou instalação local 18/17/16). `@playwright/test` é dependência de desenvolvimento local. O script prefere Edge instalado; na ausência dele, instala Chromium headless em `tmp/playwright-browsers`, sem instalação global. É possível escolher `-Browser chromium` ou `-Browser msedge`. O cache do navegador pode ser reutilizado.

Para repetir somente o navegador com o JAR já gerado, use `-SkipBuild`. Essa opção não verifica se o JAR corresponde ao código atual. Também é possível iniciar a execução completa por `npm run test:e2e`, na pasta frontend. A configuração recusa execução direta sem as variáveis do ambiente descartável.

A suíte é serial porque o sistema admite uma única conta local. Cinco cenários cobrem:

- Setup pela interface, bloqueio de segundo setup por HTTP real com CSRF válido, logout, proteção de API sem sessão, login e recarga autenticada.
- Tarefa, projeto com marco, objetivo, hábito com check-in e revisão semanal persistida.
- Nota com Markdown, tag, vínculo com projeto, favorito, download `.md` com conteúdo verificado e tarefa derivada.
- Projeto DevPilot, diário, snippet, erro/solução e trilha com duas etapas e conclusão de etapa.
- Ctrl+K e abertura dos registros escolhidos de tarefa, nota, snippet e diário.

Os testes confirmam os resultados visíveis e a persistência por leituras da API real. Erros JavaScript e respostas HTTP 5xx fazem a suíte falhar. Falha em um cenário interrompe os seguintes; não há tentativas automáticas que ocultem instabilidade.

Ao terminar, inclusive após falhas, o script encerra o PID Java que iniciou e remove somente o cluster com marcador de propriedade da execução. Logs, relatório HTML, screenshots e traces de falhas ficam em `tmp/e2e-evidence-<id>` (ignorados pelo Git). As credenciais são geradas em memória e são exclusivas do banco descartável; os traces podem conter esses dados de teste. Não há gravação de vídeo.

O E2E isolado não substitui as suítes backend/frontend. Para executar a bateria completa:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/verify.ps1
```

Esse comando executa build do backend/frontend, testes backend com PostgreSQL real, comparação de backup/restore no cluster descartável, testes frontend, validação dos tipos E2E, testes da configuração e E2E com outro cluster novo. Interrompe na primeira falha. Os testes de navegador atuais usam Edge ou Chromium em viewport desktop e não representam cobertura multibrowser ou mobile.

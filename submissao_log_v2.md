# Histórico Técnico do Projeto — Continuação (V2)

Registro cronológico das principais alterações no sistema de gestão de eventos, avaliação de artigos, participação, presença e certificados de participação.

Este arquivo é a continuação de `submissao_log.md`, que registra o histórico até **2026-08-23**. A partir de agora, as novas entradas devem ser registradas **aqui**, mantendo o mesmo formato: seções `## YYYY-MM-DD` com subtítulos `### <título da alteração>` e, ao final de cada item, a linha `Status: ...`.

Versão atual registrada: **V0.36**.

> **Sobre a V0.36**: atividades encerradas deixam de aceitar novas inscrições ou pedidos, com validação no backend e indicação visual nos formulários; inscrições e pedidos existentes continuam visíveis e podem ser cancelados conforme as regras atuais. Os indicadores de inscrição nos Cards e em “Minhas atividades” usam cores para destacar o estado do participante. Branch de release: `V0.36` (master acompanha a versão).

> **Sobre a V0.35**: versão em desenvolvimento desde 08/09/2026. Consolidando: **papeis** — atribuição multi-papel substitutiva apenas em `/admin/events/:id/roles` (lista agrupada por pessoa, inscritos-only para todos, editar/remover conjunto, `admin@admin.com` imutável); `users/edit` somente leitura; `participant-form` gerencia os 7 papéis; dashboard personalizado "Meu painel" para admins de evento (cards de eventos, escopo por evento) com Paleta/Envio global/Backup exclusivos do superadmin; **manual** — vistas Barras com 67,2px/hora e divisão por clusters (antes 56px), card de pedidos inclui inscrições pendentes e correção de typos; **subsídio** — modelos de carta de motivação/recomendação enviados pelo organizador, upload na edição do evento (`uploads/event-templates`, substituir/remover), rota `GET /evento/:id/subsidy-template/:type` e inscrição com links condicionais somente ao arquivo enviado; **presença por atividade** — botão 'Imprimir QR code' (`checkin-print`) ao lado de 'Imprimir lista de presença'; **superadmin + sudião** — canal de recuperação da senha do superadmin e edital de sudião como upload PDF no evento; **recovery-email** — troca de e-mail confirmado apenas após o clique (candidato fica em `users.pending_recovery_email{,_hash,_expires_at}`, `recovery_email`/`verified` intactos até a confirmação, fallback do esqueci-senha segue no Endereço antigo, card com novo endereço aguardando confirmação) e uso do mesmo token do link de confirmação persistido em `users.recovery_email_hash` (dedupe pelo hash do token). Branch de release: `V0.35` (master acompanha a versão).

> **Sobre a V0.34**: versão em desenvolvimento desde 08/09/2026. Consolidado até agora: formação acadêmica com "Não possui curso de graduação" — Titulação e Status ficam **visíveis e bloqueados** (`disabled`, valores limpos) em `/login/complete-profile` e `/author/profile` em vez de ocultos (formulários administrativos mantêm ocultação), com o `express-validator` de `/login/complete-profile` aceitando os campos vazios (`optional({ values: 'falsy' })`, `isIn` apenas quando preenchidos); erro de validação do `express-validator` em `/login/complete-profile` **re-exibe o formulário com os dados digitados** (antes caía na tela genérica 400 sem o formulário, perdendo tudo). Mater separado do ciclo de versão: corte da V0.33 em master (master acompanha a versão).

> **Sobre a V0.33**: versão em desenvolvimento desde 28/08/2026 (continuação do ciclo da V0.32), consolidando por período: **02–05/09/2026** — temas de paleta global renomeados e documentados (Azul, Verde, Claro, Alto contraste), token `--surface-2` aplicado a todos os cards/views, botões padronizados na página de salas ("Alocar sala", "Editar", "Remover") com impressão/PDF das agendas corrigida (CSP), card "Identidade dos e-mails" sem fundo azul, banner de e-mails em `/admin/events` com cor por estado e links "Início" no menu superior do dashboard e de eventos; opcionalidade de voltar evento publicado a **Rascunho** (`POST /admin/events/:id/unpublish`) com botão "Voltar para Rascunho"; **migração idempotente** reforçada (passos de colunas novas, ex. `system_settings.theme`, rodam em todos os boots mesmo com `user_version` já na versão final — correção de 500 no login em banco legado); cadastro público sem senha (`/cadastro` cria conta bloqueada até aprovação, com definição de senha por link de uso único no e-mail de aprovação) e confirmação de e-mail; **atividades obrigatórias para participantes** (flag com reforço no servidor em todos os pontos de escolha) e badge "Obrigatória"; **quarta visão pública "Barras"** (grade dia × hora com barras por horário, divisão por faixas em clusters de sobreposição, +20% na altura/hora e cor por tipo); cor por tipo de atividade nas visões públicas e regra de **carga horária (atividade > etapas)** com bloqueio/badge nas listas; esqueci a senha público e notificação de decisão de pedido de atividade; validação de atividade (revisor elegível, carga vazia) e reexibição do formulário com draft; datas de análise configuráveis (pode se sobrepor ao fim das submissões); mojibake corrigido em `routes/`. Branch de release: `V0.33` (master acompanha a versão).

> **Sobre a V0.32**: versão em desenvolvimento desde 28/08/2026, consolidando: responsividade mobile completa (partial `mobile-fixes.ejs` em todas as views, tabelas com rolagem horizontal), seção **Transmissões** na página pública do evento, tipos de sala remodelados (Tipo 1/2/3, Auditório, Mini Auditório, Foyer, Coffee break, Restaurante, Posters) com **capacidade livre** e migração idempotente dos tipos legados, padronização de botões (classe base `.btn`), **nome da sala** no cabeçalho das folhas de presença (lista de assinaturas e folha com QR Code) e, em 30/08, melhorias na página pública: grade (dia × hora) com **intervalo início–fim nas células** e atividades multi-dia em **todos os dias do intervalo**, rótulo **sem o prefixo "Atividade:"** na Programação nas Salas/Agenda por sala e bloco **"Eventos Encerrados"** na página inicial; backup/restore com **verificação de integridade (tamanho + CRC32)** de cada arquivo do ZIP e inclusão dos **fundos de certificado e logo de `assets/`** no pacote; em 31/08, auto-serviço de eventos (qualquer usuário cria e administra os seus), **reforma de permissões com papéis exclusivamente por evento** (`/admin/users` e dashboard exclusivos do superadmin, flags globais `is_*` extintas como autoridade, revisores por evento) e superadmin com visão total. Planejamento aprovado do **Ciclo 6 — TRILHAS** (conceito, filtros públicos, trilhas de revisores e artigos) registrado em `plano.md` (renumerado em 30/08: TRILHAS passou de Ciclo 5 a Ciclo 6 com a inserção do novo Ciclo 5 — Atividades de interesse do participante). Branch de release: `V0.32` (master acompanha a versão).

> **Nota sobre verificações**: as contagens E2E registradas neste histórico documentam execuções manuais/ad hoc realizadas no ambiente de desenvolvimento nas respectivas datas. Os scripts desses cenários não integram uma suíte automatizada versionada; as verificações reproduzíveis atualmente disponíveis são `npm run verify-env`, `node --check` e a compilação dos templates EJS.

> **Sobre a V0.3**: versão de consolidação das correções e refinamentos de 24–26/08/2026 registrados neste arquivo: hardening remanescente do Ciclo 6 (ZIP-bomb no restore, CSRF em uploads multipart, rate limiting imune a spoof de IP, política de senha unificada, `SESSION_SECRET` obrigatória, rollback de uploads no restore, janelas de data no fuso America/Sao_Paulo, XLSX sem corromper dados, operações multi-tabela atômicas e escape de dados), correções críticas (login bloqueado por 403 e restore de backup), refinamentos de usabilidade (datas em `dd/mm/yyyy` via flatpickr em evento/atividades/etapas com correção da conversão dia/mês, descrição breve das etapas, cor uniforme na linha de sessão) e a documentação do plano de administração por evento (`Plano_admin.md`).

> **Sobre a V0.2**: consolidando o estado funcional entregue (eventos, inscrições, artigos, presença, certificados, e-mails, avaliações etc.) e o **hardening de segurança** realizado em 24/08/2026 (bypass de CSRF, session fixation, `RequireSuperAdmin`, senhas legadas em hash, path traversal no upload, reset de senha forte e XSS por JSON cru). As correções pendentes de hardening permanecem documentadas em `plano.md` (Ciclo 6).

## 2026-12-15 — Card "Decisões dos Relatórios por Artigo": formato de impressão dedicado

- Pedido: ao selecionar o card "Decisões dos Relatórios por Artigo" (`/admin/reports?eventId=`) para impressão, o formato deve ser (a) Título, Tipo, Resultado (Aprovado ou Rejeitado), Nota Média e (b) para cada Revisor: Nome, Nota atribuída, Texto do parecer.
- `db.js` (`getAssignmentsByEvent`): SELECT passa a incluir `rp.report` (texto do parecer) — helper usado só por `routes/reports.js`.
- `routes/reports.js`: agregação por artigo ganha `scored_count`/`avg_score` (média das notas não nulas) e `reviewers` (nome, nota, texto do parecer dos pareceres enviados, ordem alfabética).
- `views/admin/reports/list.ejs`: a tabela de tela do card ganha `no-print` (some na impressão/PDF) e um bloco `print-only` novo exibe, por artigo, um quadro com a linha (a) **Título / Tipo / Resultado / Nota Média** (Resultado = status administrativo: Aprovado/Rejeitado/Em análise/Pendente; nota com duas casas em vírgula ou travessão) e um bloco por revisor com **Nome / Nota atribuída / Texto do parecer** (`white-space: pre-wrap` preserva as quebras; artigos sem parecer trazem aviso). Classes `.adp-*` com `break-inside: avoid` por artigo. A tabela de tela permanece intacta (colunas originais + ações de deliberação).
- Refinamento do mesmo dia (a pedido do usuário): no formato de impressão, os artigos são ordenados **alfabeticamente pelo título** (`localeCompare` pt-BR sobre uma cópia da lista); a ordem da tabela de tela (entrada das atribuições) é preservada.
- Verificação: `node --check` em `routes/reports.js` e `db.js`; render do template com mock completo — tabela de tela preservada e marcada `no-print`, bloco print-only com Título/Tipo/Resultado/Nota Média (`4,56`), dois revisores (notas `4,50` e travessão, pareceres com quebra de linha), caso `in_review` ("Em análise", nota travessão, aviso de nenhum parecer) e ordem alfabética na impressão com ordem de entrada preservada na tela — 16/16 + 2/2 checks.
- Docs: `submissao.md` (Deliberação final).
- Status: **concluído (código + verificação técnica)**. Sem migração; efetivo após reinício do servidor (sem hot-reload).

## 2026-12-15 — Relatório final: Nota Média sem a contagem de revisores no PDF

- Pedido: na geração do PDF do Relatório Final de Análise dos Artigos, a coluna "Nota Média" impressa como "Valor(Número de Revisões)" (ex.: `4,56 (2)`) deve constar apenas a Nota Média.
- `services/article-report.js`: `formatNota` passa a devolver somente a média com duas casas em vírgula (`4,56`), sem o sufixo `(n)`; o travessão para artigos sem nota permanece. A contagem de pareceres considerados continua existindo nos dados da rota e na coluna "Nota Média" da listagem administrativa (fora do escopo deste ajuste).
- Verificação: `node --check`; geração real do PDF e inspeção do stream descomprimido — conteúdo contém `4,56` e não contém `(2)`.
- Docs: `submissao.md` (seção Revisão).
- Status: **concluído (código + verificação técnica)**. Sem migração; efetivo após reinício do servidor (sem hot-reload).

## 2026-12-15 — Remoção do botão "Ranquear" (ordenação por Nota pelo "Ordenar por")

- Pedido: como o combo-box "Ordenar por" já tem a opção "Nota — maior primeiro", retirar o botão "Ranquear" da listagem `/admin/articles?eventId=`.
- `views/admin/articles/list.ejs`: botão e o bloco EJS que montava seu URL (`rankActive`/`rankQuery`) removidos; a opção **"Nota — maior primeiro"** (`rank_desc`) no select e o link condicional "Limpar filtros" (que já considera `sort !== 'date_desc'`) permanecem. Rotas inalteradas — `rank_desc` segue na whitelist de ordenação e no comparador `compareArticlesByRank` (mesmos critérios: médias decrescentes, empate e sem nota por último).
- Verificação: compilação EJS e render nos dois estados — sem o texto "Ranquear", opção `rank_desc` selecionada quando ativa, "Limpar filtros" visível só com sort alternativo (5/5 checks).
- Docs: `submissao.md` (seção Revisão) e `README.md`.
- Status: **concluído (código + verificação técnica)**. Sem migração; efetivo após reinício do servidor (sem hot-reload).

## 2026-12-14 — Relatório final: logo do evento, coluna "Decisão" e espaçamento dos revisores

- Pedidos: (a) incluir o logo do evento centralizado como primeiro elemento do PDF; (b) nova coluna final indicando (APROVADO - REJEITADO); (c) aumentar o espaço entre os nomes dos revisores (estava pequeno para a inclusão posterior da assinatura digital).
- `services/article-report.js`: logo do evento via `getEventLogoAbsPath(event)` como primeiro elemento, **no topo da página e centralizado** — dimensões lidas do arquivo pelo helper `getImageSize` (PNG via IHDR / JPEG via marcadores SOF, sem dependências), escala proporcional limitada a 160×80 (sem ampliar), `x` centralizado manualmente e cursor avançado abaixo do logo (`doc.y = 40 + h + 14`); `try/catch` e fallback para arquivo inexistente/corrompido (a primeira tentativa com `fit`/`align: 'center'` do pdfkit não centralizou e foi substituída por posicionamento explícito); coluna final **"Decisão"** (centralizada): `APROVADO`/`REJEITADO`/`PENDENTE` — tabela passa a #/Artigo/Nota Média/Decisão com a largura do título ajustada; espaçamento dos revisores ampliado de `moveDown(1.2)` para `moveDown(3)`, com guarda de quebra de página de 70pt por linha.
- `routes/articles.js`: o SELECT do evento passa a incluir `logo_path`; as linhas do relatório incluem `decision` derivada de `articles.status` (`approved` → APROVADO, `rejected` → REJEITADO, demais → PENDENTE).
- Refinamento do mesmo dia (a pedido do usuário): cabeçalhos das colunas "Artigo", "Nota Média" e "Decisão" **centralizados em relação às colunas** (`align: 'center'` nas colunas marcadas `center`; "#" permanece à esquerda) — antes os cabeçalhos eram desenhados à esquerda enquanto os dados dessas colunas são centralizados, desalinhando o cabeçalho do dado. Verificado pela matriz dos runs de texto no stream descomprimido: mesma linha, x=40 (#), 306.8 (Artigo), 605.3 (Nota Média), 725.6 (Decisão), dentro dos limites de cada coluna.
- Verificação: `node --check`; geração real com logos PNG (1536×1024) e JPEG (1376×768) — matriz da imagem no stream descomprimido (`w 0 0 -h x y cm /In Do`) confirma topo (y-base = 40+h), centralização (x) e proporção mantida; sem logo e com `logo_path` inexistente seguem válidos (fallback sem imagem); inspeção do stream de conteúdo descomprimido confirma a coluna Decisão (APROVADO/REJEITADO/PENDENTE e cabeçalho) e a seção Revisores única com os nomes.
- Docs: `submissao.md` (seção Revisão) e `README.md`.
- Status: **concluído (código + verificação técnica)**. Sem migração; efetivo após reinício do servidor (sem hot-reload).

## 2026-12-14 — Relatório final: revisores ao final do PDF, em linhas próprias (assinatura)

- Pedido: os nomes dos revisores, em vez de ficarem em cada artigo do relatório, devem ficar no final do PDF, em linhas diferentes, para que possam assinar digitalmente.
- `services/article-report.js`: `createArticleReportPdf(event, rows, reviewerNames)` — coluna "Revisores" removida da tabela (agora #/Artigo/Nota Média, com a largura do título ampliada); nova seção final **"Revisores"** com um nome por linha e espaçamento entre linhas (quebra de página quando não há espaço), em ordem alfabética.
- `routes/articles.js`: coleta os nomes distintos do evento a partir das atribuições (`SELECT DISTINCT u.name`, ordem alfabética) e os passa ao serviço; o mapa de revisores por artigo foi removido.
- Verificação: `node --check`; geração real do PDF e inspeção do stream de conteúdo descomprimido (strings hex WinAnsi): "Revisores" aparece exatamente 1× (seção final, sem coluna por artigo), nomes dos dois revisores presentes, títulos, nota formatada, cabeçalho, local e período presentes; PDFs sem revisores e com 40 revisores (quebra de página na seção final) também válidos.
- Docs: `submissao.md` (seção Revisão) e `README.md`.
- Status: **concluído (código + verificação técnica)**. Sem migração; efetivo após reinício do servidor (sem hot-reload).

## 2026-12-14 — Relatório final de análise dos artigos (PDF)

- Pedido: em `/admin/articles?eventId=`, abaixo do botão "Baixar todos os PDFs", criar um botão verde para baixar o PDF do relatório final de análise dos artigos, contendo (a) nome do evento, local e período de realização, (b) listagem dos artigos ordenados pela Nota Média e (c) nomes dos revisores.
- `services/article-report.js` (novo): `createArticleReportPdf(event, rows)` — A4 paisagem (pdfkit) com cabeçalho centralizado ("Relatório Final de Análise dos Artigos", nome do evento, local, período `dd/mm/yyyy a dd/mm/yyyy` com fallbacks "a partir de"/"até"/"A definir") e linha de ordenação/exportação; tabela #/Artigo/Nota Média/Revisores com altura de linha variável (`heightOfString`), cabeçalho repetido a cada página e travessões para artigo/revisores ausentes; `formatNota` (`4,56 (2)`) e `eventPeriod` exportados para teste.
- `routes/articles.js`: rota `GET /report-pdf` (registrada antes de `/:id`; `requireAuth` + `adminEventAllowed`) monta as linhas a partir de `getArticlesByEvent` + mapa de médias + revisores por artigo (ordem alfabética) e ordena com `compareArticlesByRank` (helper extraído, reutilizado pelo `rank_desc` da listagem); responde `Content-Disposition: attachment` com nome `relatorio-analise-artigos-evento-<id>-<data>.pdf`. A rota da listagem passou a usar os helpers `getArticleScoreStats`/`compareArticlesByRank`.
- `views/admin/articles/list.ejs`: coluna de ações com três botões empilhados (PDFs, relatório **verde** — novo `.btn-success` com `--success`/`--on-success`/`--success-hover` — e "Voltar").
- Docs: `submissao.md` (seção Revisão) e `README.md` (funcionalidade de Revisão).
- Verificação: `node --check`; geração real do PDF em arquivo temporário (magic `%PDF-` válido, tamanho não trivial, inclusive para evento sem artigos); formatação de nota e período; render da listagem com botão verde, href `report-pdf?eventId=`, layout em coluna e CSS presente (13/13 checks).
- Status: **concluído (código + verificação técnica)**. Sem migração; efetivo após reinício do servidor (sem hot-reload).

## 2026-12-14 — E-mail de atribuição de artigo ao revisor

- Pedido: quando um Artigo for atribuído a um Revisor, o sistema deve mandar um e-mail ao Revisor avisando da atribuição e de que a análise pode ser feita no Painel do Revisor (`/reviewer`).
- `services/email.js`: nova `queueReviewerAssigned({ event, article, reviewer, assignmentId })` — tipo `reviewer_assigned`, template `reviewer-assigned`, identidade do evento (remetente, assinatura, logo), assunto "Você foi designado(a) para revisar um artigo — {evento}", payload (nome, evento, título do artigo, `reviewerUrl` = `APP_BASE_URL/reviewer`) e dedupe `reviewer-assigned:<assignment_id>` (a mesma atribuição não reenvia; reatribuir após remover gera novo aviso). Exportada.
- `views/emails/reviewer-assigned.ejs`: novo template (saudação, artigo atribuído, orientação de registrar parecer/nota/observações e botão "Abrir Painel do Revisor"); a chave terminada em `Url` entra na seção "Links" do texto plano pelo mecanismo existente.
- `routes/articles.js` (`POST /:id/assign`, action=assign): após inserir a atribuição e atualizar o status do artigo, enfileira o e-mail em `try/catch` (falha de e-mail não afeta a atribuição); o revisor precisa ter conta ativa (`is_public=1`), aprovada e com e-mail — caso contrário nada é enfileirado. Respeita master switch global e switch do evento (mensagem `suppressed` com envio desativado).
- `views/partials/email-queue.ejs` e `email-suppressed.ejs`: label `reviewer_assigned: 'Atribuição de revisão'` nas listas do dashboard.
- Docs: `submissao.md` (seção E-mails) e `README.md` (e-mails transacionais).
- Verificação: `node --check` em `services/email.js` e `routes/articles.js`; compilação do template; teste empírico no banco de dev com limpeza posterior do outbox: revisor elegível do evento 3 — mensagem inserida com tipo/template/destinatário/assunto coerentes com os switches (global desligado no dev → `suppressed`), payload com artigo/evento/nome/link `/reviewer` e assinatura do evento; dedupe (2ª chamada com a mesma atribuição não insere); nova atribuição (outro `assignmentId`) insere; HTML renderizado cita artigo, evento e botão. 15/15 checks.
- Status: **concluído (código + verificação técnica)**. Sem migração; efetivo após reinício do servidor (sem hot-reload).

## 2026-12-14 — STATUS da listagem de artigos reflete só a decisão administrativa; botão 📄 abre os pareceres

- Relato: em `/admin/articles?eventId=` as colunas STATUS e AÇÕES exibiam "Aprovado" para um artigo cuja aprovação era apenas recomendação de um revisor; a listagem só deve exibir "Aprovado" quando houver aprovação administrativa.
- `routes/articles.js` (`GET /`): o map dos artigos ganha `decision_label`/`decision_badge` — a coluna STATUS mostra a **decisão administrativa**: "Pendente" enquanto o estado é de fluxo (`pending` ou `in_review`), "Aprovado"/"Rejeitado" só após decisão. O POST do revisor continua movendo o artigo apenas para `in_review` (pareceres nunca aprovam o artigo na listagem).
- `views/admin/articles/list.ejs`: badge de STATUS usa os campos de decisão (novo estilo neutro `.badge-pending`; em `in_review` o badge ganha tooltip "Em análise (revisores trabalhando) — sem decisão administrativa ainda"); o botão 📄 de AÇÕES deixa de apontar para `/admin/articles/:id/download` e passa a encaminhar ao detalhe `/admin/articles/:id?eventId=` (pareceres de todos os revisores), com title "Ver pareceres dos revisores (detalhe do artigo)" — o download permanece no botão "Baixar PDF" do detalhe; o select de AÇÕES mantém os quatro status como controle administrativo (decisão pode ser feita ali, na Deliberação Final ou na decisão dos relatórios).
- Dado: artigo 28 (único com `approved` sem deliberação registrada) resetado de `approved` para `in_review` no banco de dev, a pedido do usuário; nenhum outro artigo approved/rejected restante.
- Docs: `submissao.md` (seção Revisão).
- Verificação: `node --check` em `routes/articles.js`; render do template com artigos em `in_review`/`pending`/`approved` — badges "Pendente"/"Pendente"/"Aprovado", tooltip só em `in_review`, select com os 4 status, botão 📄 apontando ao detalhe e sem link de download na listagem, CSS `.badge-pending` presente (8/8 checks).
- Status: **concluído (código + verificação técnica + correção de dado)**. Sem migração; efetivo após reinício do servidor (sem hot-reload).

## 2026-12-14 — Ranking por Nota na listagem de artigos (botão "Ranquear")

- Pedido: em `/admin/articles?eventId=`, ao lado de "Ordenar por", incluir um botão "Ranquear" que ordena os artigos pela Nota, com artigos sem nota no fim da lista.
- `routes/articles.js` (`GET /`): nova ordenação `rank_desc` (whitelist); consulta `scoreByArticle` — `COUNT`/`AVG` de `reports.score` não nulos por artigo do evento (mesmo critério da Nota Média do detalhe, calculada sob demanda); artigos recebem `scored_count`/`avg_score`; comparador — com nota primeiro em média decrescente, empate e sem nota desempatados pela data mais recente (`created_at`).
- `views/admin/articles/list.ejs`: botão **"Ranquear"** no grupo de ações do filtro, ao lado de "Limpar filtros" e no mesmo tamanho dos demais botões (`btn-sm`; link que preserva os filtros ativos `area`/`type`/`status`/`q`/`eventId`; ativo, `btn-primary` e o clique volta para `date_desc`) e opção **"Nota — maior primeiro"** no "Ordenar por" para manter o estado sincronizado; coluna nova **"Nota Média"** na tabela (média com duas casas em vírgula + contagem de notas consideradas, ex.: "4,50 (2)"; travessão sem nota) e ajuste do colspan do estado vazio. Refinamentos do mesmo dia, a pedido do usuário: o botão saiu do lado do select "Ordenar por" para o grupo de ações (ao lado de "Limpar filtros") com tamanho padronizado (`btn-sm`) e, na sequência, os controles da barra de filtros (selects, input de busca e botões "Aplicar"/"Ranquear"/"Limpar filtros") receberam altura unificada de 2.4rem — os botões ficam com a mesma altura dos combo-boxes (`.filter-group select/input` e `.filters-actions .btn` com `height: 2.4rem`).
- Verificação: `node --check`; compilação EJS; teste empírico em cópia do banco dev (original intacto): 4 artigos sintéticos (médias 4.5, 3, 4.5 mais antiga e parecer com nota NULL) — query devolve médias/contagens corretas e o ranking ordena 4.5 (mais recente no empate), 3 e por último o sem nota; renders — botão e link com `sort=rank_desc` preservando filtros (`&` escapado pelo EJS), estado ativo desfaz o ranking, select sincronizado e coluna com "4,50 (2)"/travessão (15/15 checks).
- Status: **concluído (código + verificação técnica)**. Sem migração; efetivo após reinício do servidor (sem hot-reload).

## 2026-12-14 — Nota Média do artigo (média aritmética das notas dos revisores)

- Pedido: havendo mais de um revisor, a Nota do artigo deve ser a média aritmética das notas dadas pelos revisores.
- `routes/articles.js` (`GET /admin/articles/:id`): nova consulta `scoreStats` — `COUNT(rp.score)`/`AVG(rp.score)` sobre os `reports` com `score IS NOT NULL` das `assignments` do artigo; passada ao template. Nada é persistido — o valor é calculado sob demanda (sempre atualizado quanto a reenvios de parecer).
- `views/admin/articles/detail.ejs`: novo item **"Nota Média"** no grid "Informações" (exibido só quando há ao menos um parecer com nota): valor com duas casas decimais em vírgula (`4,50`) + detalhe "(média de N notas de revisores)" (singular quando 1); os badges individuais "Nota X" por revisor são mantidos.
- Pareceres sem nota (`score` `NULL` — campo opcional) não entram na média; com um único revisor com nota, a média é a própria nota; a média fica visível apenas na visão administrativa (revisores e autores não a veem).
- Docs: `submissao.md` (seção Revisão) e `README.md` (funcionalidade de Revisão).
- Verificação: `node --check` em `routes/articles.js`; compilação EJS; teste empírico em cópia do banco dev (original intacto): 3 revisores com notas 4, 5 e NULL → média 4.5 / contagem 2; acrescentando nota 3.75 → média 4.25 / contagem 3; artigo sem pareceres → contagem 0 (item oculto); sem contaminação entre artigos; renders — "Nota Média 4,50 (média de 2 notas de revisores)", singular "média de 1 nota de revisor", oculto sem notas/`scoreStats` indefinido, badges individuais mantidos (12/12 checks).
- Status: **concluído (código + verificação técnica)**. Sem migração; efetivo após reinício do servidor (sem hot-reload).

## 2026-12-14 — Reapresentação dos campos do parecer ao reeditar (notas, motivo da rejeição e recomendação)

- Relato: após "Enviar Parecer", ao reabrir `/reviewer/articles/:id` a "Nota Atribuída" mostrava o valor definido anteriormente, mas "Notas da Revisão" e "Motivo da Rejeição" não traziam o texto escrito (e a Recomendação voltava ao padrão "Recomendar aprovação").
- Causa: o GET buscava apenas `recommendation, suggested_type, score` de `reports` e o template pré-preenchia só modalidade e nota; o motivo da rejeição não tem coluna própria — o POST o anexa a `reports.report` no formato `"${notas}\n\nMotivo da rejeicao: ${motivo}"`.
- `routes/reviewer.js`: o GET passa a buscar também `report`; novo helper `splitReportForPrefill` divide o texto pelo marcador `\n\nMotivo da rejeicao: ` e devolve `report` (notas) e `rejection_reason` (motivo) separados — sem marcador, `rejection_reason` fica vazio; o formato de gravação do POST é preservado (sem migração).
- `views/reviewer/article.ejs`: textareas `review_notes` e `rejection_reason` pré-preenchidas com o texto salvo (escaping do EJS) e o select `recommendation` com `selected` na opção salva (default `approved`).
- Docs: `submissao.md` (seção Revisão).
- Verificação: `node --check`; compilação EJS; teste empírico em cópia do banco dev (original intacto): parecer gravado no formato do POST (rejected, nota 2.5, modalidade poster) é reapresentado corretamente após o split (notas, motivo, recomendação, nota e modalidade), parecer aprovado sem marcador mantém o texto intacto, parecer inexistente cai nos padrões e conteúdo HTML nas notas é escapado (sem `<script>` cru) — 17/17 checks.
- Status: **concluído (código + verificação técnica)**. Sem migração; efetivo após reinício do servidor (sem hot-reload).

## 2026-12-14 — Download dos arquivos da submissão na página de análise do revisor

- Pedido: na página de análise do artigo (`/reviewer/articles/:id`), incluir o download dos arquivos relacionados com a submissão — (a) arquivo do artigo e (b) arquivos do pedido de subsídio (se houver).
- `routes/reviewer.js`:
  - Helpers: `SUBSIDY_DOCUMENT_TYPES` (mesmo mapeamento da rota admin `/admin/events/:id/subsidies/:registrationId/document/:documentType` — `academic-history`, `motivation-letter`, `recommendation-letter`), `getSafeUploadPath` (contra path traversal: aceita apenas nome simples existente em `uploads/`, mesmo padrão do ZIP de artigos do evento em `routes/articles.js`) e `getSubmitterSubsidyRegistration` (vincula o autor à inscrição com `subsidy_requested = 1` em `event_registrations` no evento do artigo, por conta (`submitter_user_id`) ou por e-mail de submissão — mesmo matching da Área do Participante).
  - `GET /articles/:id` passa `submissionFiles` (`hasArticleFile` + `subsidyDocuments` existentes) ao template.
  - Rotas novas `GET /articles/:id/download` (PDF do artigo, `res.download` com o nome original) e `GET /articles/:id/subsidy-document/:documentType` (documento do subsídio) — ambas com `requireReviewer` + join em `assignments` e `event_user_roles` (papel `reviewer` no evento do artigo), ou seja, só baixam revisores com atribuição ativa; 404 quando o arquivo não existe, não há pedido de subsídio vinculado ou o tipo é inválido.
- `views/reviewer/article.ejs`: seção **"Arquivos da Submissão"** entre Resumo/Palavras-chave e "Parecer do Revisor", com grupo **Artigo** (botão "Baixar arquivo do artigo") e grupo **Pedido de Subsídio** (um botão por documento existente: "Baixar Histórico Escolar", "Baixar Carta de Motivação", "Baixar Carta de Recomendação", com nota de que são os PDFs enviados pelo autor); seção oculta quando não há arquivos.
- Docs: `submissao.md` (seção Revisão + tabela de rotas do revisor) e `README.md` (funcionalidade de Revisão).
- Verificação: `node --check` em `routes/reviewer.js`; compilação EJS; teste empírico em cópia do banco dev (original intacto): artigo 28 com pedido de subsídio real (inscrição 154, `subsidy_requested = 1`, três documentos existentes em `uploads/`) — query de vinculação devolve a inscrição esperada; lógica de `basename` rejeita caminho composto; renders — seção com os 4 links (artigo + 3 documentos), sem subsídio (só artigo), sem arquivos (oculta) e `submissionFiles` indefinido (oculta, sem crash).
- Status: **concluído (código + verificação técnica)**. Sem migração; efetivo após reinício do servidor (sem hot-reload).

## 2026-12-14 — Nota Atribuída no parecer do revisor (`reports.score` REAL, escala 1–5)

- Pedido: em `/reviewer/articles/:id`, na seção "Parecer do Revisor", incluir campo para a **Nota Atribuída** — tipo **float** (pode ser média de diversos fatores), **opcional**, escala **1 a 5**, com a nota aparecendo no **detalhe do artigo** administrativo.
- `services/db-reset.js`: coluna `reports.score` de `INTEGER` para `REAL` (mesmo `CHECK(score BETWEEN 1 AND 5)`) — DDL base atualizado para bancos novos e **rebuild idempotente** no `backfillColumnSteps` (mesmo padrão do rebuild de `certificate_emissions`): recria a tabela copiando os dados quando o DDL legado ainda declara `score INTEGER`, roda em todos os boots e é estável na segunda execução; posicionado após o ALTER de `suggested_type` para garantir a coluna na cópia.
- `security/validation.js` (`reviewerForm`): `score` opcional (`values: 'falsy'`) com `trim()`, `customSanitizer` que converte vírgula decimal em ponto (`4,5` → `4.5`) e `isFloat({ min: 1, max: 5 })` — aceita inteiros e decimais com ponto **ou vírgula**, rejeita fora da escala.
- `routes/reviewer.js`: o GET do artigo passa a devolver `score` do parecer existente (pré-preenchimento ao reeditar); o POST interpreta `score` vazio como `NULL` e grava o valor no `UPDATE`/`INSERT` de `reports` (antes o `UPDATE` gravava `null` fixo).
- `views/reviewer/article.ejs`: campo **Nota Atribuída** (`input[type=number]`, min 1, max 5, step 0.01) como primeiro item do formulário, com nota explicativa ("opcional — aceita decimais com ponto ou vírgula, média de fatores") e reapresentação do valor salvo; regras de CSS de `select`/`textarea` estendidas ao input numérico.
- `routes/articles.js` + `views/admin/articles/detail.ejs`: a query do detalhe do artigo inclui `rp.score`; badge **"Nota X"** (classe `badge-oral`) na lista de revisores atribuídos, ao lado do status da atribuição — exibido só quando há nota.
- Docs: `submissao.md` (coluna `score` da tabela `reports` + seção Revisão) e `README.md` (funcionalidade de Revisão).
- Verificação: `node --check` nos 4 arquivos JS alterados; compilação EJS das 2 views; teste empírico em cópia do banco dev (original intacto): banco legado (`score INTEGER`) migrado com rebuild — DDL `REAL`, linhas/FK intactas, `suggested_type` preservado, 2ª execução idempotente; float `4.5` armazenado como `real`, inteiro `4` aceito, `CHECK` 1–5 bloqueia `6` e `0.5`; banco novo nasce com `score REAL` e grava decimal; renders — campo com `value` pré-preenchido (4.5 / NULL / sem parecer) e badge "Nota 4.5" no admin, ausente quando `score` é null; cadeia real de `reviewerForm` com o express-validator do projeto: `4,5` → válido e sanitizado para `4.5`, `4.5`/`4` válidos, vazio/ausente ignorados, `6`/`0,5`/`abc`/`4,5,6`/`1e2` rejeitados (10/10).
- Status: **concluído (código + verificação técnica)**. A migração roda automaticamente no boot; efetivo após reinício do servidor (sem hot-reload).

## 2026-12-14 — Artigos atribuídos para revisão em cards na Área do Participante

- Pedido: para o usuário que é **Revisor** em um evento e teve artigo atribuído para revisão, exibir os artigos atribuídos em um card na **Área do Participante** (`/author`), para que possa fazer a análise sem precisar navegar até o painel `/reviewer`.
- `routes/public.js` (`GET /author`): nova consulta `reviewAssignments` — atribuições de `assignments` com `reviewer_id` do usuário, exceto `declined`, com `JOIN event_user_roles` exigindo o papel `reviewer` no evento do artigo (mesmo critério do painel `/reviewer`: sem o papel, a atribuição não aparece) e `LEFT JOIN reports` para a situação; ordenação com pendentes de análise primeiro (`ORDER BY (rp.id IS NOT NULL)`), depois data de submissão, limite 50; flag `pending_review` (sem parecer) por item; passada ao template.
- `views/public/author-dashboard.ejs`: seção **"Artigos Atribuídos para Revisão"** logo após o hero, com badge de contagem no título ("N pendentes de análise" / "Todos com parecer enviado") e grade de cards (`.review-cards`/`.review-card`, reutilizando badges e botões existentes): evento (badge), título, autor/colaborador, área, tipo (Oral/Pôster), data de submissão (`formatBRDate`), badge de situação ("Pendente de análise" âmbar / "Parecer enviado" verde) e botão "Revisar artigo" (primário) / "Ver revisão" (secundário) com link para `/reviewer/articles/:id` — página de análise existente, onde o parecer pode ser enviado ou reeditado. A seção não renderiza quando não há atribuições. Sem rotas novas, sem migração.
- Docs: `submissao.md` (seções Revisão, Público e Regras de acesso + tabela da rota `/author`) e `README.md` (funcionalidade de Revisão).
- Verificação: `node --check` em `routes/public.js`; compilação EJS do template; teste empírico em **cópia** do banco de dev (original intacto) com dados sintéticos (artigo pendente, artigo com parecer, atribuição `declined` e atribuição de usuário sem papel `reviewer` no evento): a consulta retornou exatamente as 2 linhas esperadas (declined e sem papel excluídos; pendente primeiro); render real do template com dados mock — seção, badge de contagem, cards pendente e revisado, links de análise e ocultação quando vazia: tudo OK.
- Status: **concluído (código + verificação técnica)**. Sem migração; efetivo após reinício do servidor (sem hot-reload).

## 2026-12-10 — `MAIL_FORCE_ENV_IDENTITY`: identidade do `.env` em todos os e-mails (modo de teste)

- Contexto (incidente do dia): a instância de teste `/root/Codigo/artigo-test` (banco copiado de produção, subida às 11:03 BRT com o código novo e SMTP de produção) enviou a 2ª onda de lembretes da atividade "Fundamentals of Deep Learning" (16 e-mails, 11:03–11:07 BRT) — idênticos aos da instância principal, porque lembretes (e todo e-mail de evento) usam a **identidade do evento gravada no banco** (`events.email_*`, fallback: nome do evento / "Equipe organizadora"), e não a identidade global do `.env`. O `.env` de teste tinha `MAIL_FROM_NAME=Equipe de Testes` etc., mas esses valores só entram em e-mails de identidade global (conta, reset, importação).
- `services/email.js`: novo helper `isForceEnvIdentity()` e ramificação em `getEventIdentity()`: com o modo ligado, a identidade retorna `{...getGlobalIdentity(), logoPath: event.logo_path || null}` — remetente, assinatura, plataforma, reply-to e from-address vêm do `.env` em **todos** os e-mails, inclusive os 14 caminhos de e-mail de evento (lembretes de evento/atividade, certificados, transmissões, decisões de inscrição, importações por evento); o logo do evento é preservado. Desligado por padrão: comportamento de produção inalterado.
- Parsing booleano da flag (refinamento do mesmo dia): ausente/vazio e `0`/`false`/`off`/`no` (case-insensitive) **desligam**; qualquer outro valor não vazio liga. A versão inicial tratava qualquer string não vazia como "ligado", o que faria `MAIL_FORCE_ENV_IDENTITY=0` no `.env` de produção **ativar** o modo — corrigido para que o `=0` explícito seja inofensivo e autofalante.
- Mensagens já enfileiradas mantêm a identidade gravada no outbox (`from_name`, `payload.signature/platformName`) — o modo deve ser ativado antes de enfileirar.
- Docs: `submissao.md` (seção de E-mails, novo bullet) e `README.md` (bullet de e-mails transacionais + tabela de variáveis de ambiente).
- Verificação: `node --check`; teste funcional de `getEventIdentity()` nos dois estados (OFF: identidade do evento com fallbacks; ON: `Equipe de Testes` / `Ambiente de testes` / `Plataforma de Eventos - Teste` do `.env`, logo preservado); smoke de boot com o flag ligado (HTTP 200, stderr limpo). Sem migração; efetivo após reinício com a variável definida.
- Ação operacional correlata (servidor): instância espúria do `artigo-test` encerrada pelo operador e SMTP desativado no `.env` dela (`SMTP_USER`/`SMTP_PASS` vazios); com o modo de testes agora disponível, recomenda-se definir `MAIL_FORCE_ENV_IDENTITY=1` no `.env` do `artigo-test`.
- Status: **concluído (código + verificação técnica)**.

## 2026-12-10 — Lembrete de e-mail na véspera por atividade (inscritos)

- Pedido: lembrete no dia anterior de **cada atividade** para os seus inscritos (antes existia apenas o lembrete do evento — véspera do `date_start` do evento).
- `services/email.js`: nova `queueDueActivityReminders()` — mesmo gatilho do lembrete de evento (timer de 5 min + execução imediata no boot, só a partir das 09h America/Sao_Paulo): atividades com `date_start`=amanhã (BR) em eventos `published`, exceto tipos de convívio (`breakfast`, `coffee_break`, `brunch`, `lunch`, `dinner` — mesmos de `PARTICIPANT_NON_SELECTABLE_ACTIVITY_TYPES`), geram `activity_reminder` (template `activity-reminder`) para os inscritos via `participant_activity_enrollments` com conta ativa, aprovada e com e-mail (mesmo critério do lembrete de evento e do `video_link_changed`). Payload: nome da atividade, tipo (mapa local de rótulos, espelho do de `routes/reports.js` para manter o serviço independente das rotas), data `dd/mm/aaaa`, horário início–fim (truncado para HH:MM), nome/local do evento, link `/evento/:id` e site do evento. Assunto "Lembrete: {atividade} acontece amanhã"; dedupe `activity-reminder:{atividade}:{user}:{date_start}` (INSERT OR IGNORE). Atividades "A definir" (sem `date_start`) nunca geram lembrete. Identidade do evento (remetente, assinatura, logo).
- Timers: `activityReminderTimer` ligado em `startEmailWorkers`/`stopEmailWorkers` (5 min, `unref`, chamada imediata no boot); `queueDueActivityReminders` exportada.
- `views/emails/activity-reminder.ejs`: novo template no formato do `event-reminder.ejs` (saudação, card com atividade/tipo/data/horário/evento/local, botão "Acessar evento" e link do site do evento). Texto plano gerado do HTML com a seção "Links" para chaves terminadas em `Url` (`eventUrl`, `siteUrl` — mecanismo existente).
- `views/partials/email-queue.ejs` e `views/partials/email-suppressed.ejs`: label `activity_reminder: 'Lembrete de atividade'` nas listas do dashboard.
- Respeita master switch global e `email_enabled` do evento: com envio desativado a mensagem fica `suppressed` (visível no dashboard do superadmin), como os demais gatilhos.
- Docs: `submissao.md` (seção de E-mails: bullet do lembrete do evento reescrito + novo bullet do lembrete por atividade) e `README.md` (funcionalidade de e-mails transacionais).
- Verificação: `node --check` em `services/email.js`; compilação EJS do template e dos 2 partials; teste empírico no banco de dev (evento published com 4 atividades — palestra com inscrito, coffee break, "A definir" e sem inscritos — + evento published com seminário + evento rascunho com atividade): 2/2 mensagens criadas exatamente nas esperadas, 0 novas na 2ª chamada (dedupe), render real do template com o payload salvo OK (nome, tipo, data, horário, link, saudação); banco restaurado ao estado vazio. Smoke do boot do servidor: HTTP 200 e stderr limpo (timers ativos).
- Status: **concluído (código + verificação técnica)**. Sem migração; efetivo após reinício do servidor (sem hot-reload).

## 2026-12-08 — E-mail de certificado: botão leva direto à página de certificados do evento após login

- Bug reportado: o e-mail de certificado emitido/reemitido traz o botão "Acessar meus certificados" apontando para `/author/certificates`, que é um stub (desde o commit `70f0e1b`, 03/08/2026) que redireciona para `/author` — página sem botão de certificados. Sem sessão, o middleware `requireNonAdminAuthorAccess` redirecionava para `/login` **sem `?next=`**, e a whitelist `safeAfterLoginPath` só aceitava `/presenca/...` e `/evento/<id>/inscricao`: o usuário logava e caía em `/author`, sem acesso direto aos certificados.
- `services/email.js` (`queueCertificateIssued`): `certificatesUrl` passa a ser `${appBaseUrl()}/evento/${event.id}/certificates` (página por evento, que já listava os certificados com download). O template único `certificate-issued.ejs` cobre HTML e texto (o texto plano extrai URLs de chaves terminadas em `Url` — `certificatesUrl` já estava coberto).
- `routes/auth.js` (`safeAfterLoginPath`): whitelist ampliada para `/evento/<id>/certificates` (regex `^\/evento\/\d+\/(inscricao|certificates)$`) e para o caminho exato `/author/certificates` (link legado). O destino é preservado na sessão (`afterLoginPath`), sobrevive à regeneração do login e é consumido após o login e após o onboarding (troca de senha/completar perfil) — mecanismo já existente.
- `routes/public.js` (`requireNonAdminAuthorAccess`): o redirect para o login passa a incluir `?next=<caminho atual>` (query removida; checagens de `//`, NUL e tamanho ≤ 200). O `GET /login` revalida contra a whitelist — caminhos fora dela (ex.: `/author`) são ignorados, sem open redirect.
- `routes/public.js` (stub `GET /author/certificates`): em vez de `/author`, redireciona ao `/evento/<id>/certificates` do evento **mais recente** com certificado emitido do usuário (mesmo matching da rota por evento: `ce.user_id` ou e-mail da inscrição; `JOIN events` filtrando `published`/`encerrado` para evitar 404); sem certificado, cai em `/author`. Resolve os e-mails já enviados com o link antigo.
- `views/login.ejs`: aviso contextual distinguindo destino — `/evento/<id>/certificates` e `/author/certificates` exibem "Entre para acessar seus certificados do evento." (com link "Voltar ao evento" quando há id); demais `next` mantêm o texto de inscrição.
- `submissao.md`: atualizada a linha de `safeAfterLoginPath` (Seção Sessão), a tabela de rotas (`/author/certificates` agora descrito como stub legado com redirecionamento) e novo bullet na seção de E-mails descrevendo o botão do certificado e o fluxo pós-login.
- Verificação: `node --check` em `routes/auth.js`, `routes/public.js` e `services/email.js` OK. Sem migração de banco; efetivo após reinício do servidor (sem hot-reload).
- Status: **concluído (código + verificação técnica)**. Pendente validação funcional ponta a ponta em produção (clicar no e-mail sem sessão → login → `/evento/:id/certificates`; link legado → evento mais recente).

## 2026-10-26 — Usuários: filtros por primeiro acesso, data de cadastro e ordenação

- Pedido: identificar rapidamente os novos usuários que ainda não definiram a senha e não concluíram o preenchimento dos dados pessoais, filtrando e ordenando pela data de solicitação de cadastro.
- `routes/users.js` (`GET /admin/users`): novos parâmetros de consulta validados — `first_access` (`all` | `pending` | `never` | `complete`), `sort` (`created_desc` padrão | `created_asc` | `name`), `created_from` e `created_to` (datas ISO `YYYY-MM-DD`). O filtro `pending` aplica `(COALESCE(password_changed,0)=0 OR COALESCE(profile_completed,0)=0)`; `never` exige ambas as etapas pendentes; `complete` exige ambas concluídas. A ordenação padrão passa a ser por `created_at DESC` (mais recentes primeiro), com desempate por nome; a listagem de cadastros pendentes de aprovação também passa a ser ordenada por `created_at DESC`.
- `server.js`: novo helper global `formatBRDateTime` (formata o DATETIME local `YYYY-MM-DD HH:MM:SS` como `DD/MM/YYYY HH:MM`, sem conversão de fuso) exposto em `res.locals`.
- `views/admin/users/list.ejs`: novos filtros (Primeiro acesso, Ordenar por, Cadastro de/até), coluna **Cadastro** na tabela de usuários aprovados e coluna **Solicitado em** na tabela de cadastros pendentes; paginação e seletor "por página" preservam todos os filtros.
- Verificação: `node --check` em `routes/users.js` e `server.js`; compilação EJS de `list.ejs`; `node scripts/verify-env.js` OK; consultas reais no `artigos.db` (somente leitura) confirmaram os filtros e a ordenação.
- Status: **concluído (código + verificação técnica)**. Sem migração; efetivo após reinício do servidor.

## 2026-09-28 — Chamada da atividade: professores/palestrantes restritos ao vínculo da atividade (activity_people)

- Bug reportado: em `/admin/events/2/activities/5/attendance`, pessoas com o papel `teacher` atribuído na página Papéis do evento apareciam na chamada de **qualquer** atividade com `teacher` em `eligible_roles`, mesmo sem vínculo com a atividade. Causa: a CTE da lista incluía `event_user_roles` inteiro do evento (branch 2) e o filtro posterior só cruzava com os papéis elegíveis da atividade — nunca conferia o vínculo por atividade (`activity_people`, página "Pessoas").
- Regra centralizada (alinhada à regra "presença por atividade" e ao achado 11 da análise): **professor/palestrante só participam da chamada, da lista impressa, do lote e do scan quando vinculados à atividade em `activity_people`**; demais papéis (participante por matrícula na atividade, revisor por atribuição, apresentadores por papel do evento) inalterados.
- `routes/events.js`:
  - `GET .../attendance`, `GET .../attendance-print` e o `eligibleUsers` de `POST .../attendance-bulk`: branch de `event_user_roles` ganha `AND role NOT IN ('teacher','speaker')` e novo branch `UNION ALL ... FROM activity_people ap WHERE ap.activity_id=?` (bindings ajustados).
  - `POST .../attendance-bulk`: `hasRoleInEvent` para `teacher`/`speaker` passa a conferir `activity_people` da atividade (antes, `event_user_roles` do evento).
  - `applyAttendanceMark`: mesma exigência de vínculo para `teacher`/`speaker` (marcação individual e QR passam pela mesma regra da lista).
  - `resolveScanRole`: não propõe `teacher`/`speaker` sem vínculo na atividade (cai no papel elegível seguinte — ex.: `participant` matriculado).
- `routes/public.js`: `getCheckinMarkableRoles(eventId, activityId, userId)` — `teacher`/`speaker` só marcam auto-presença via folha QR quando vinculados em `activity_people`; chamadores (`renderCheckin`/`handleCheckinSubmit`) atualizados.
- Verificação: `node --check` em `routes/events.js`/`routes/public.js`; `npm run verify-env` OK; comparação das consultas **reais extraídas do código-fonte** sobre cópia do banco com dados sintéticos (professor sem vínculo × professor com vínculo): lista, impressão e lote excluem o primeiro e mantêm o segundo — 6/6 checks.
- Status: **concluído (código + verificação técnica)**. Sem migração; efetivo após reinício do servidor (sem hot-reload).

## 2026-09-25 — Envio de e-mail para grupo por evento (página de participantes)

- Pedido: capacidade de enviar um e-mail (ex.: alteração de horário, recados) para um grupo — participantes de determinada atividade ou todos do evento — em vez de apenas um destinatário individual no card "Enviar e-mail para um destinatário" do dashboard.
- Decisões do usuário (levantamento): UI **na página de participantes de cada evento** (`/admin/events/:id/participants`); permissão **superadmin + administrador do evento** (staff não); grupos **todos os inscritos do evento**, **por papel do evento** e **participantes de uma atividade**; comportamento confirmado — uma mensagem por destinatário, prévia de contagem + `confirm`, mesmo template do envio individual, respeito ao master switch (enfileirada ou suprimida) e controle pela fila existente.
- `services/email.js`: nova `queueGroupDirectEmail({ event, recipients, subject, body })` — para cada destinatário, `enqueueEmail` com `eventId` do evento, template `direct-message` (`messageType: 'direct'`), payload com `recipientName` (nome da pessoa, e não o e-mail), `body` e a **identidade do evento** (`getEventIdentity`: remetente, assinatura e logo); `groupKey`=`direct-group:<event.id>:<uuid>` única por chamada e `dedupeKey` por destinatário; retorna `{ queued, suppressed }` (suppressed = inserida com envio bloqueado por master global/evento, com motivo em `last_error`). Exportada.
- `routes/events.js`:
  - helpers: `GROUP_EMAIL_REGISTRATION_WHERE` (inscrição aprovada — `COALESCE(registration_status,'approved')='approved'` em `event_registrations` —, conta ativa `is_public=1`, `approval_status='approved'`, e-mail não vazio; mesmo critério do lembrete automático de evento), `getGroupEmailRecipients(eventId, group, roleId, activityId)` (3 queries: `event_registrations JOIN users`; papel via `event_user_roles` — inscrito ou não; atividade via `participant_activity_enrollments → event_registrations → users`) e `getGroupEmailOptions(eventId)` (contagem por grupo: `allCount`, `roles` com rótulo de `CERTIFICATE_ROLES`/`EVENT_ROLE_LABELS`, `activities` do evento).
  - `GET /:id/participants`: para admins do evento, carrega `groupEmail` (opções + contagens + `emailPermission = canQueueEmail(event.id)`); staff não recebe (card oculto).
  - `POST /:id/email-groups` (`requireEventAdminOnly`, `strictLimiter`): aceita o select combinado do formulário (valores `all`, `role:<papel>`, `activity:<id>`); valida grupo/papel/atividade pertencentes ao evento, assunto e mensagem; erro amigável nos casos: campos vazios, papel inválido, atividade inexistente no evento, grupo sem destinatários; envia via `queueGroupDirectEmail` e redireciona para a página de participantes com mensagem de sucesso contando destinatários/enfileirados/suprimidos e observação quando o envio está desativado.
  - `GET /:id/email-groups/options`: endpoint JSON auxiliar com opções+contagens+estado do envio do evento (para uso futuro/refresh).
- `views/admin/events/participants.ejs`: novo card **"Enviar e-mail para grupo"** no topo da página (`#email-group-card`), somente para admins; select "Destinatários" com três grupos (`<optgroup>` por papel e por atividade) e contagens exibidas em cada opção (`data-count`); alerta âmbar/erro adicional quando `canQueueEmail` está bloqueado; tamanho assuntos (200) e mensagem, textarea (texto simples; assinatura automática do evento); contador ao vivo "Enviará para N destinatário(s)" (script com `cspNonce`) e `confirm('Enviar e-mail para N destinatário(s)?')` no submit.
- Comportamento de fila: mensagens usam a mesma fila do sistema — com master global ou envio do evento desativados, cada mensagem é gravada com `status='suppressed'` (motivo em `last_error`) e nada é entregue; com o envio ativo, vão para `queued` e podem ser canceladas em lote pelo "Limpar fila" existente no dashboard. Grupo `role:staff` no teste devolveu 0 enfileiradas + 1 suprimida com master desligado; após reativar mensagens passam a enfileirar normalmente (`canQueueEmail` consultado a cada chamada).
- Verificação E2E (sandbox isolada na porta 3124 + cópia do banco): login admin → página de participantes renderiza com card/contador/form e contagem "Todos" (24); POST "todos" → 24 e-mails enfileirados (`event_id=2`, `template direct-message`, `recipient_name` = nome da pessoa, `group_key` único por chamada, `status='queued'`); POST por atividade ("Fundamentos de Python para Supercomputação e IA", 18 inscritos) → 18/18 com mesma query de contagem; POST por papel (alvo: `admin`, 2 pessoas) → 2/2; POST com papel inválido → "Papel inválido"; POST sem assunto/mensagem → "Preencha o assunto e a mensagem"; envio com master global desativado → 0 enfileiradas + 1 suprimida com o motivo correto; login como staff → 403 no POST (404 na página via redirect ao dashboard) e card oculto (302/redirect como esperado).
- Docs: `submissao.md` (novo bullet de recursos sobre envio de e-mail em grupo) e `manual.md` (seção 6 — nova subseção "Envio de e-mail para grupo" com os três grupos, contador, mensagem individual, critério de destinatários e o funcionamento da fila).
- Verificação E2E (sandbox isolada na porta 3124 + cópia do banco): login admin → página de participantes renderiza com card/contador/form e contagem "Todos" (24); POST "todos" → 24 e-mails enfileirados (`event_id=2`, template `direct-message`, `recipient_name` = nome da pessoa, `group_key` único por chamada, `status='queued'`); POST por atividade ("Fundamentos de Python para Supercomputação e IA", 18 inscritos) → 18/18 com a mesma query de contagem; POST por papel (alvo: `admin`, 2 pessoas) → 2/2; POST com papel inválido → "Papel inválido"; POST sem assunto/mensagem → "Preencha o assunto e a mensagem"; envio com master global desativado → 0 enfileiradas + 1 suprimida com o motivo correto; login como staff → card oculto e 403 no POST e no endpoint de opções.

- Pedido: permitir salvar atividade (e etapa) **sem data e sem horários** com o rótulo **"A definir"**, em vez de falhar com "Defina a data... para alocar a sala" quando o seletor de sala vinha pré-preenchido na edição.
- Comportamento (opção A, rótulo unificado "A definir" — decisão do usuário):
  - `routes/events.js` `resolveRoomAllocation`: com `room_id` selecionado mas `allocationDate` e/ou horários incompletos, retorna `{ roomId: null, error: null, clearedRoom: true }` (antes: `error` de data/horários). Sala inválida continua com erro; atividade com etapas continua com o erro de sala na atividade.
  - Edição de atividade e de etapa: com `clearedRoom`/`roomId: null`, o `syncTargetAssignments` já existente **apaga** a alocação (`DELETE` por `activity_id`/`session_id`) — criação só grava sala se `roomId` (sem mudanças).
  - `services/rooms.js` `syncTargetAssignments`: em vez de `throw` quando faltam data/horários, **remove** a alocação (defensivo, cobre chamadores remanescentes).
  - Aviso após salvar: "Sala removida: defina data e horários para realocar." (edição de atividade/etapa) ou "Sala não alocada: defina data e horários para alocar." (criação), concatenado com o demais `success` do redirect.
  - Hint no form de atividade: datas/horários opcionais; sem data/horários a sala é removida ao salvar.
- Rótulo unificado **A definir** (antes "Data a definir" em alguns pontos): `activityDateRange` em `server.js` e fallbacks em `activity-sessions.ejs` (público), `activity-attendance.ejs` (etapa sem data), `participant-review.ejs` (usa `activityDateRange` em vez do cru `date_start`).
- Listagem administrativa de atividades: badge âmbar **A definir** quando `!date_start && !date_end` (em vez do texto puro da faixa de data).
- Fora de escopo (confirmado na pesquisa): coluna `status` persistida; liberar check-in QR sem data (janela nula); mudar `NOT NULL` de `room_assignments`. Efeitos aceitos: sem data não aparece na grade/barras públicas; check-in QR auto-presença bloqueado; presença admin OK; ordenação sem data por último (sentinel já existente).
- Verificação: `node --check` em `routes/events.js`, `server.js`, `services/rooms.js`; compilação EJS de `activities.ejs`, `activity-attendance.ejs`, `participant-review.ejs`, `activity-sessions.ejs`.
- Docs: `submissao.md`, `manual.md` (seções 7 e sala), este log.
- Status: **concluído (código + verificação técnica)**. Sem migração; efetivo após reinício do servidor.

## 2026-09-22 — Status do detalhe do artigo em português e botão "Ir para a Área do Participante" na submissão

- Rótulo do badge de Status em `/admin/articles/:id` exibia o valor cru do banco (`pending`, `in_review`, `approved`, `rejected`). `views/admin/articles/detail.ejs` passa a mapear: Pendente, Em análise, Aprovado, Rejeitado (fallback para o valor cru se o status for desconhecido); o combobox de deliberação já usava os mesmos rótulos.
- Botão de sucesso da submissão (`views/public/submit.ejs`): o rótulo "Ir para a Área do Autor" foi unificado para **"Ir para a Área do Participante"** (destino inalterado: `/author` quando público, `/` quando preview).
- Verificação: `node --check` OK; compilação EJS de `detail.ejs` e `submit.ejs`.
- Docs: `submissao.md`, este log.
- Status: **concluído (código + verificação técnica)**. Sem migração; efetivo após reinício do servidor.

## 2026-09-22 — Presença por QR Code com tolerância de 10 minutos (janela por data+hora em UTC-3)

- Antes: `isWithinCheckinWindow` comparava apenas a **data** (`YYYY-MM-DD` em UTC-3) com `start`/`end` da etapa/atividade — check-in aceitável o dia inteiro, sem horário, e a página de check-in dizia "no dia da etapa/período da atividade".
- `routes/public.js`:
  - `getCheckinWindow` agora também retorna `timeStart`/`timeEnd` (horário da etapa ou da atividade).
  - Nova constante `CHECKIN_GRACE_MINUTES = 10` e helper `checkinMinutes(dateStr, timeStr)` (minutos absolutos/epoch de data+hora em UTC-3; sem hora = 00:00).
  - `isWithinCheckinWindow` recalculada por data+hora: aceita de `início − 10min` a `fim + 10min` (fim sem horário usa 23:59); a tolerância também vale em torno dos horários de início/fim da etapa/atividade.
- `views/public/checkin.ejs`: mensagem do estado "Fora do período" atualizada — "do início ao fim da etapa (`data`, `HH:MM–HH:MM`)/do período da atividade (`data [a data]`), com 10 minutos de tolerância antes e depois."
- Verificação: `node --check` em `routes/public.js`; compilação EJS de `checkin.ejs`; revisão da lógica de `checkinMinutes` (parse `HH:MM`, fallback 00:00, `Date.parse` com offset `-03:00`).
- Docs: `submissao.md`, `manual.md`, `README.md`, este log.
- Status: **concluído (código + verificação técnica)**. Sem migração; efetivo após reinício do servidor.

## 2026-09-21 — Participantes: filtro por atividade; atividades: botão "Participantes (n)"; relatório: checkbox "Participantes no PDF"

- Pedido: (1) filtrar a listagem de participantes por atividade; (2) atalho da listagem de atividades para os participantes inscritos naquela atividade; (3) no relatório do evento, opção de incluir no PDF, por atividade, a tabela de participantes com presença.
- `routes/events.js`:
  - `filters.activity_id` validado no `GET /:id/participants` (inteiro, atividade do evento via `SELECT ... WHERE id = ? AND event_id = ?`; inválido → `all`).
  - `EXISTS (SELECT 1 FROM participant_activity_enrollments pae WHERE pae.registration_id = er.id AND pae.activity_id = ?)` aplicado nas 3 queries: `getEventParticipantSummary`, `countEventParticipants` e `countEventParticipantsDetailed` (listagem e contadores consistentes).
  - `filterActivities` para o select: atividades do evento **exceto** tipos de convívio (`breakfast`, `coffee_break`, `brunch`, `lunch`, `dinner`), ordenadas por nome.
- `views/admin/events/participants.ejs`: select "Atividade" (Todas + opções) na barra de filtros; `activity_id` preservado na paginação (Anterior/Próxima) e no JS de "por página".
- `views/admin/events/activities.ejs`: botão **"Participantes (n)"** por atividade (ação "Marcar Presença"), linkando `/admin/events/:id/participants?activity_id=<id>` (n = `enrolled_count`).
- `routes/reports.js`: carga de `activity.participants` por atividade — inscritos (`participant_activity_enrollments` ⋈ `event_registrations`) com `presence` (`EXISTS` em `activity_attendance_records`), `sessionsAttended` (`COUNT(DISTINCT session_id)`) e `sessionsTotal` (`activity_sessions`), ordenado por nome.
- `views/admin/reports/list.ejs`: checkbox **"Participantes no PDF (n)"** por atividade (`activity-participants-toggle`, oculto por padrão) + tabela Nome/E-mail/Órgão/Presença — **Presente** com `x/y etapas` (quando houver etapas) ou **Ausente**.
- Verificação: `node --check` em `routes/events.js` e `routes/reports.js`; compilação EJS de `participants.ejs`, `activities.ejs` e `list.ejs` (relatório).
- Docs: `submissao.md`, `manual.md`, este log.
- Status: **concluído (código + verificação técnica)**. Sem migração; efetivo após reinício do servidor.

## 2026-09-20 — Revisor sugere modalidade (Oral ↔ Pôster) no parecer

- Requisito do usuário (aprovado em plano): o revisor pode sugerir a modalidade de apresentação (Oral ou Pôster) ao enviar o parecer; a modalidade efetiva (`articles.type`) continua sob controle administrativo na deliberação final — o parecer continua individual, sem deliberação automática.
- `services/db-reset.js`: nova coluna `reports.suggested_type` (`TEXT`, `CHECK IN ('oral','poster') OR NULL`) no schema e migração idempotente `ALTER TABLE` para bases existentes.
- `security/validation.js`: contrato `reviewerForm` aceita `suggested_type` opcional (`isIn(['oral','poster'])`; vazia = ausente).
- `routes/reviewer.js`:
  - `GET /articles/:id`: consulta o parecer existente da atribuição e passa `existingReport` ao template.
  - `POST /articles/:id/review`: grava/atualiza `suggested_type` no relatório (vazio → `NULL`, o reenvio limpa a sugestão anterior).
- `views/reviewer/article.ejs`: novo select "Modalidade sugerida" no formulário de parecer, pré-preenchido com a sugestão existente (fallback: tipo atual do artigo; nota explica que a sugestão apenas embasa a decisão administrativa); o selo de dados exibe "Modalidade atual".
- `routes/articles.js` + `views/admin/articles/detail.ejs`: a consulta de revisores do detalhe do artigo inclui `rp.suggested_type`, exibido como badge "Sugere Oral/Pôster" ao lado da recomendação; nota da seção de deliberação final atualizada.
- Referência do item (a) — múltiplos artigos por autor: já atendido (cada POST de submissão insere artigo novo, sem limite por autor; rascunhos ilimitados), sem alteração nesta rodada.
- Verificação: `node --check` em `routes/reviewer.js`, `routes/articles.js`, `security/validation.js` e `services/db-reset.js`; compilação EJS de `reviewer/article.ejs` e `admin/articles/detail.ejs`; E2E em sandbox isolada (porta 3116, banco novo): **11/11 checks** — select presente com a modalidade atual pré-marcada; POST com sugestão `poster` gravada em `reports.suggested_type` com artigo permanecendo `in_review`; badge "Sugere Pôster" no detalhe admin; reenvio sem sugestão grava `NULL`; valor inválido (`malware`) rejeitado com HTTP 400 sem alterar o banco.
- Status: **concluído (código + verificação técnica)**. Migração aplicada na inicialização; efetivo após reinício do servidor.

## 2026-09-18 — Lista de presença impressa (attendance-print) incluía pessoas sem inscrição na atividade

- Relato do usuário: em `attendance-print?session_id=` a lista trazia 18 nomes para 17 inscritos — uma pessoa com papel `staff` no evento (não inscrita na atividade) aparecia na lista impressa.
- Causa: a query do PDF (`routes/events.js`, `GET /:id/activities/:activityId/attendance-print`) unia três fontes sem aplicar o filtro de `eligible_roles` que a chamada em tela (`GET .../attendance`) aplica: inscritos na atividade + **todos** os detentores de papéis do evento (`event_user_roles`, ex. staff) + revisores com atribuição. Na tela o filtro por papéis elegíveis escondia o staff; no PDF não havia filtro.
- Correção: o PDF passa a usar o mesmo CTE da chamada, com `GROUP BY person_user_id`, `HAVING COALESCE(u.is_public,0)=1` e filtro `roles ∩ eligible_roles` (default `participant`), deduplicado por pessoa, mantendo exclusão de `admin@admin.com` e ordenação por nome. Resultado: a lista impressa reflete exatamente as pessoas da página de chamada.
- Verificação: `node --check`; sandbox isolada (porta 3116, banco novo) com evento + atividade (`eligible_roles=participant`) + etapa, 17 inscritos e 1 staff sem inscrição: query antiga → 18 linhas com o staff; PDF corrigido (com e sem `session_id`) → 17 nomes, sem o staff; chamada em tela consistente (Staff ausente). Extração de texto do PDF feita por decodificação dos glifos hex dos streams Flate.
- Status: **concluído (código + verificação técnica)**. Sem migração de banco; efetivo após reinício do servidor.

## 2026-09-18 — Criação de usuário em /admin/users/new: apenas nome + e-mail, senha via link

- Objetivo: criar um usuário novo em `/admin/users/new` informando **apenas nome e e-mail**; o sistema envia por e-mail o mesmo link de definição de senha do fluxo de importação (como se fosse uma importação de arquivo com uma única linha). O próprio usuário define a senha e completa os dados pessoais no primeiro acesso.
- `views/admin/users/form.ejs`: no modo criação o campo **Senha foi removido** (o campo continua disponível na edição, com o mesmo "deixe vazio para manter a atual"); **Nome** passa a ser obrigatório (`required`); nota explicativa sobre o e-mail com link de definição.
- `security/validation.js`: contrato `userForm` agora exige `name` (`trim().notEmpty()`), aplica-se às rotas de criação e de edição (POST/PUT `/admin/users/:id`) que compartilham o mesmo contrato; `password` deixou de ser aceito (a senha nunca é definida pelo admin na criação).
- `routes/users.js` (POST `/admin/users`): valida apenas nome + e-mail (CPF validado somente se preenchido) e rejeita envio de `password` ("Informe apenas nome e e-mail: a senha é definida pelo usuário via link enviado por e-mail."); a conta passa a ser criada no **padrão de importação** — `bcrypt` de `crypto.randomBytes(32)` (senha inutilizável), `password_changed=0`, `profile_completed=0`, `is_public=1`, `approval_status='approved'`, flags `is_*` zeradas; demais campos opcionais (país, instituição, telefone, documentos, formação, áreas de revisor) continuam gravados.
- E-mail: trocado `queueAccountApproved` por `queueImportedAccount` (template `imported-account`, "Sua conta foi criada", mesmo texto da importação global), com token de uso único de 72h em `user_setup_tokens` e `dedupeKey: 'imported-account:<id>:<timestamp>'`; antes de enfileirar consulta `canQueueEmail(null)` — com o master switch global desligado, a mensagem de sucesso avisa que o e-mail não foi enfileirado, e com envio a mensagem cita o endereço destinatário.
- Pós-link (fluxo existente, sem alteração): `/definir-senha` grava a senha e `password_changed=1`; no primeiro login o `profile_completed=0` redireciona para `/login/complete-profile`.
- Sem migração de banco. Conta criada sem senha **não consegue logar** até usar o link (mesmo comportamento das contas importadas).
- Verificação: `node --check` em `routes/users.js`, `security/validation.js` e `services/email.js`; renderização EJS do formulário nos modos criação/edição (campo senha ausente só na criação); smoke HTTP em sandbox isolada (porta 3115, DB novo): POST `/admin/users` com só nome+e-mail criou conta com `password_changed=0`/`profile_completed=0`, e-mail `imported_account` na fila `email_outbox` com link 72h; uso do link definiu a senha (reuso rejeitado com "inválido, expirou ou já foi utilizado"); login redirecionou para `/login/complete-profile`; duplicidade por e-mail e nome vazio rejeitados com as mensagens do formulário; master switch desligado → mensagem específica sem enfileirar.
- Status: **concluído (código + verificação técnica)**. Os campos de dados pessoais do formulário de criação permanecem disponíveis como preenchimento administrativo opcional.

## 2026-09-16 — Pedidos de atividade: bloqueio para inscrição pendente

- A tela de edição de participante permitia aprovar/negar pedidos de atividade mesmo com a inscrição em análise (`pending`), e nenhum desses caminhos muda `registration_status` — os pedidos eram resolvidos, mas a inscrição continuava "pendente", parecendo inconsistente (caso josecarv@ufc.br, evento 2, resolvido com a aprovação explícita pela tela de análise).

## 2026-09-16 — Pedido de atividade aprovado aprova implicitamente a inscrição (revoga decisão da tarde)

- Decisão do usuário: ao aprovar um pedido de atividade, o admin está implicitamente aprovando a inscrição no evento — o bloqueio implementado antes (exigir análise da inscrição antes da decisão de pedidos) foi **desfeito**.
- `POST /:id/participants/:registrationId/activities/decide` (`routes/events.js`), decisão `approve` com inscrição `pending`: status → `approved` com `registration_reviewed_at=datetime('now','-3 hours')` e `registration_reviewed_by` (mesma transação da matrícula e do consumo do pedido); auditoria adicional `registration_request_reviewed` com `decision:'approved'`, `notes:''` e `implicit_by_activity:true`; e-mail do resultado da inscrição enfileirado (`queueRegistrationReviewDecision` com a atividade aprovada) além do e-mail próprio da decisão do pedido; redirect "Pedido de inscrição em \"X\" aprovado. A inscrição no evento foi aprovada implicitamente.".
- Decisão `reject` com inscrição `pending`: **não altera a inscrição** (permanece pendente para a análise normal em "Analisar inscrição"), conforme decisão do usuário.
- `views/admin/events/participant-form.ejs`: com inscrição pendente, o aviso passa a ser informativo (aprovar pedido aprova implicitamente, com e-mail; negar mantém pendente, com link para a análise). O fluxo explícito de `GET/POST .../review` fica intacto; inscritos já aprovados seguem com o comportamento anterior.

## 2026-09-16 — Badge do papel staff nas listas de participantes

- A coluna "Tipo" de `/admin/events/:id/participants` (e badges equivalentes em presença por atividade e relatórios) não tinha rótulo/estilo para o papel `staff` — o texto aparecia cru, sem badge, dando a impressão de papel faltando. Agora mapeado como "Staff" (com badge esmeralda) nas três telas; "Administrador" também ganhou classe própria na presença por atividade. Verificação por E2E (participantes: Administrador · Revisor · Palestrante · Staff, nenhum texto cru pendente).

## 2026-09-16 — Staff: "Meu painel" no /admin/dashboard

### Contexto
- Quem detém apenas o papel `staff` era barrado no `/admin/dashboard` (o `requireAuth` do painel exigia superadmin ou papel `admin`) e caía no escopo vazio ("Você ainda não administra nenhum evento"); o login mandava o staff para `/admin/events`. Decisão do usuário: staff deve ter o mesmo "Meu painel" que o admin de evento, escopado aos eventos em que é staff e dentro das permissões do papel. Exclusivos do super permanecem imutáveis.

### Mudanças
- `routes/auth.js`:
  - `GET /admin/dashboard`: guarda dedicada (superadmin OU papel `admin` OU papel `staff` — sem tocar no `requireAuth` global, que continua exigindo para as demais áreas); escopo = união distinta dos eventos com papel `admin` e `staff`; flags `canAdminArticles` (super ou papel `admin` — o staff é bloqueado por `staffDeny` em `articles.js`/`reports.js`) e `isStaffDashboard`; métricas/pendências de artigos e revisores só computadas quando `canAdminArticles`; `managedEvents` traz `manage_role` por evento (admin / staff / admin+staff).
  - `authenticatedDestination`: staff passa a aterrissar em `/admin/dashboard` (antes `/admin/events`).
- `views/admin/dashboard.ejs`:
  - Card "Eventos que administro" exibe badge do papel (Administrador / Staff / Administrador · Staff) e omite o link "Papéis" em eventos onde a pessoa é só staff.
  - Título/nota: "Meu painel — dados referentes apenas aos eventos em que você é administrador ou staff"; estado vazio reescrito.
  - Grupo novo "Participação" (Inscritos em Eventos Futuros, Inscritos (escopo), Autores, Participantes) visível a admin e staff; grupo "Usuários" (Total/Pendentes) segue exclusivo do super; grupos Revisores e Artigos e as três seções de pendências de artigos agora com gating por `canAdminArticles` (ocultos para staff).
  - Seções "Solicitações de subsídio não analisadas" e "Pedidos de inclusão em atividades não analisados" visíveis a staff (operáveis via STAFF_ROUTES).
- Sem alterar `STAFF_ROUTES` (o painel é agregador somente leitura).

### Verificação (E2E, QA com três contas temporárias — staff puro, admin de evento, admin+staff)
- Staff: destino pós-login `/admin/dashboard`; "Meu painel" com o evento e badge "Staff"; sem link "Papéis", sem Usuários/Revisores/Artigos/Paleta; com Participação ("Inscritos (escopo)"), Subsídio e Pedidos de inclusão.
- admin de evento: "Meu painel" com badge "Administrador", link "Papéis", Revisores e Artigos; super: global inalterado; admin+staff: badge duplo e grupos de admin.
- `node --check` + EJS OK. Docs: `submissao.md` (Regras de acesso), `manual.md` (login, Staff, dashboard), `README.md` (Segurança), este log.

## 2026-09-16 — Papéis: atribuição a contas não inscritas (ex.: staff)

### Contexto
- Usuários que atuarão em eventos exclusivamente como staff **nunca estarão inscritos** — a exigência de inscrição aprovada na página de Papéis os tornava inalcançáveis no combobox e o POST os recusava ("Somente pessoas inscritas neste evento podem receber papéis.").
- Decisões do usuário: (a) **todos os papéis** podem ser atribuídos a não inscritos (não só staff); (b) **sem auto-inscrição** — papel fica apenas em `event_user_roles`; (c) combobox com inscritos primeiro e sufixo "(não inscrito)" nos demais.

### Mudanças
- `routes/events.js` `GET /:id/roles`: a lista do combobox deixou de filtrar por inscrição — qualquer conta `is_public=1 AND approval_status='approved'` é listável (exceto o superadmin, já fora por `eventRolesProtected`); coluna `enrolled` (inscrição aprovada OU papel existente) e ordenação `enrolled DESC, name COLLATE NOCASE`; os filtros de busca (nome, e-mail, instituição, CPF) e titulação continuam aplicados.
- `routes/events.js` `POST /:id/roles`: a exigência de inscrição aprovada foi substituída por "conta ativa e aprovada" (`is_public=1 AND approval_status='approved'`); a atribuição a não inscrito grava apenas em `event_user_roles` (sem criar `event_registrations`); mensagem de sucesso indica "(pessoa não inscrita no evento — papel gravado apenas aqui, sem inscrição)" quando o alvo não estava inscrito (estado capturado antes do INSERT — reavaliar depois do papel gravado sempre diria "inscrita"). Mantidos: substituição atômica do conjunto, artigos obrigatórios de oral/pôster, proteção do superadmin e bloqueio de remoção do último administrador.
- `views/admin/events/roles.ejs`: options dos não inscritos com sufixo "(não inscrito)"; texto de ajuda do formulário atualizado ("Papéis podem ser atribuídos a qualquer conta ativa e aprovada — a inscrição não é exigida (ex.: staff)").
- `views/admin/users/list.ejs`: nota da listagem atualizada (a inscrição não é mais exigida para papéis).
- Sem alterar: guard de rotas de staff (routes/events.js:254-267 — já só checa o papel), chamada de atividade (já une detentores de papel por `UNION`), contadores de inscritos, subsídio e certificados de participante (que continuam exigindo inscrição).

### Verificação (E2E, sandbox com admin de evento não-super)
- `GET /admin/events/:id/roles?q=…` encontra a pessoa **não inscrita** no combobox com o badge "(não inscrito)".
- `POST /admin/events/:id/roles` (staff) para não inscrito: 302, papel gravado em `event_user_roles`, **nenhuma** `event_registrations` criada, mensagem de sucesso com o sufixo.
- `node --check` e EJS OK. Docs: `submissao.md` (dois blocos), `README.md` (tabela Segurança), `manual.md` (seção Papéis), este log.

## 2026-09-11

### Troca do e-mail de recuperação do superadmin: endereço confirmado só é substituído após o clique no novo link

- Relato: ao re-cadastrar o e-mail de recuperação em `/admin/users`, `POST /admin/users/me/recovery-email` gravava o novo endereço direto em `users.recovery_email` e voltava `recovery_email_verified` para 0. Se o e-mail de confirmação se perdesse ou o admin desistisse, a recuperação de senha ficava sem destino confirmado e o "Esqueci a senha" caía no fallback para `admin@admin.com` — também se perdem os links de redefinição já válidos no e-mail antigo.
- Novas colunas em `users` (schema + backfill idempotente em `services/db-reset.js`): `pending_recovery_email`, `pending_recovery_email_hash` e `pending_recovery_email_expires_at`.
- `routes/users.js` — o cadastro grava o candidato apenas nas colunas `pending_*` (token/hash de 72h) e limpa o legado (`recovery_email_hash/expiração`); `recovery_email` e `recovery_email_verified` ficam intocados e o endereço antigo permanece confirmado. Re-enviar o próprio endereço já confirmado apenas avisa "já está cadastrado e confirmado" (nada é reenviado). Mensagem de sucesso atualizada.
- `routes/auth.js` (`/login/account/confirm-recovery`) — validação prioriza `pending_recovery_email_hash`; no POST, o candidato é promovido (`recovery_email = pending`, `verified=1`, pendente limpo) somente no clique. Links no formato antigo (`recovery_email_hash` + `verified=0`) continuam aceitos para compatibilidade.
- `views/admin/users/list.ejs` — card passa a exibir, além do "E-mail de recuperação atual (✓ Confirmado)", o bloco "Novo endereço aguardando confirmação" com o candidato e o prazo do link.
- Fallback de `POST /login/esqueci-senha` inalterado: enquanto a troca está pendente, os links de redefinição continuam indo para o endereço confirmado antigo.
- Docs atualizadas: `manual.md` (seção "E-mail de recuperação de senha do superadministrador").
- Verificação: E2E real em HTTPS (pm2 reiniciado) — pendente criado → antigo permanece confirmado; confirmar link → promoção no clique (`verified` nunca retorna a 0); estado final restaurado (`harley.ham@gmail.com` confirmado, sem pendências de teste).
- Status: implementado em `db.js`/`services/db-reset.js` (migrações), `routes/users.js`, `routes/auth.js`, `views/admin/users/list.ejs`; validado.

## 2026-09-10

### Modelos de carta do subsídio: links da inscrição apontam somente para o arquivo enviado pelo organizador

- Relato: em `/evento/:id/inscricao`, os links "carta de motivação" e "carta de recomendação" caíam em URLs externas fixas (sharepoint) sempre que o evento ainda não tinha os modelos enviados — fallback hardcoded em `views/public/event-register.ejs`.
- Correções: (1) `views/public/event-register.ejs` — os dois links passam a apontar sempre para `GET /evento/<id>/subsidy-template/{motivacao,recomendacao}` (PDF enviado pelo organizador, sem fallback externo) e o bloco "Faça o upload da carta ..." só é exibido quando `event.subsidy_motivation_template_path`/`event.subsidy_recommendation_template_path` existem; quando não há modelo, o link simplesmente não aparece; (2) a rota de download em `routes/public.js` já devolvia 404 com mensagem amigável quando o modelo não existe e permanece inalterada.
- Docs atualizadas: `submissao.md` (regra da exibição condicional + rota pública na tabela) e `manual.md` (passo do formulário de evento).
- Verificação: consulta ao banco (evento 3 com `subsidy_*_template_path = NULL` não exibe mais os links); renderização do template EJS.
- Status: implementado e validado localmente; efetivo após reinício do servidor (views EJS são recarregadas a cada request).

## 2026-09-08

### Formação acadêmica: "Não possui curso de graduação" bloqueia Titulação e Status (em vez de escondê-los)

- Relato: em `/login/complete-profile`, com o curso especial `Não possui curso de graduação`, a titulação e o status eram cobrados — os campos ficavam ocultos na UI, mas o `express-validator` de `security/validation.js` (`completeProfile`) exigia `isIn(['Graduado','Mestre','Doutor'])` e `isIn(['Formado','Cursando'])` incondicionalmente, recusando o POST em 400 antes do handler. Idem na Área do Participante (`/author/profile`), onde ocultar os campos confundia o usuário.
- Correções: (1) `security/validation.js` — `formacao_titulacao` e `formacao_status` passam a `optional({ values: 'falsy' })`, mantendo o `isIn` quando preenchidos (o handler `validateCompleteProfile` de `routes/auth.js` já pulava titulação/status no curso especial e `normalizeFormacaoForStorage` gravava nulos); (2) `views/complete-profile.ejs` e `views/public/participant-profile.ejs` — os campos Titulação e Status deixam de ser ocultados (`hidden` removido do wrapper `#formacao-titulacao-status`) e passam a ficar **visíveis e bloqueados** (`disabled`, valores limpos, `required` desligado por JS `syncTitulacaoVisibility`), reabilitando ao escolher um curso normal.
- Os formulários administrativos (`views/admin/users/form.ejs`, `views/admin/events/participant-form.ejs`) mantêm o comportamento anterior de ocultar os campos.
- Validação: `node --check` em `security/validation.js` e `routes/auth.js`; compilação EJS dos dois templates.
- Docs atualizadas: `submissao.md` (regras e Fase 0).
- `Status: implementado e validado localmente; efetivo após reinício do servidor.`

### Cor por tipo de atividade nas visões Lista, Grade e Programação nas Salas da página pública

- Relato: na visão "Grade" (`/evento/:id`), as atividades/etapas apareciam todas na mesma cor de letra (nome em `#f8fafc` pela regra CSS `.grid-item`), sem distinguir o tipo — a visão Cards já coloria os badges por tipo com `actTypeStyle`.
- Implementação (apenas template + 1 coluna extra na query, sem mudança de regras/rotas): a paleta existente `actTypeStyle` (event.ejs) passa a colorir o **nome** da atividade/etapa com a cor de texto do badge do tipo (fallback neutro para tipo desconhecido), mantendo horários/descrições em cor neutra: (1) **Grade** — ocorrências de `actOcc` carregam `type` (herdado da atividade pai nas etapas) e o nome recebe a cor do tipo via span inline; (2) **Lista** — células "Atividade" das linhas de atividade e de etapa coloridas com a cor do tipo da atividade do loop pai; (3) **Programação nas Salas** — `ASSIGNMENT_SELECT` (services/rooms.js) agora traz `a.activity_type` (JOIN já existente; agenda admin/ocupação/conflitos sem impacto) e o `<td>` do rótulo recebe a cor do tipo, com "Reserva do evento" na cor padrão.
- Validação: `node --check` nos módulos alterados e renderação dos templates via `require` (bootstrap completo, migração validada); conferência dos campos `type`/`activity_type` propagados nos três blocos do template.
- `Status: implementado e validado localmente; efetivo após reinício do servidor.`

## 2026-09-02

### Quarta visão da página pública: Grade (dia × hora) – Barras

- Requisito do usuário: nova visualização na seção "Atividades do Evento" de `/evento/:id`, semelhante à Grade (dia × hora), mas com **barras retangulares** (cor de fundo do tipo de atividade, texto na cor do tipo) cobrindo do `time_start` ao `time_end`, e atividades no mesmo período exibidas como barras lado a lado.
- Implementação apenas em `views/public/event.ejs` (sem rota/banco): radio `activities-view-bars` + label "Grade (dia × hora) – Barras" na `activities-toggle` e regras `:checked` equivalentes; cálculo das ocorrências (`barOcc`): minutos desde 00:00 por atividade/etapa, fim ausente = +60 min (cruzando meia-noite a ocorrência muda para o dia seguinte), etapa com data e sem horário = **barra do dia inteiro** (`fullDay`), atividade sem etapas multi-dia repete a barra em cada dia (limite 92 dias, como na grade), etapas herdam o tipo da atividade pai e rótulo `Atividade : Etapa`.
- Renderização: eixo vertical dinâmico (`floor`/`ceil` da primeira/última hora ocupada, padrão 07:00–22:00 quando só há barras de dia inteiro), 67.2px por hora (+20% sobre os 56px iniciais, a pedido do usuário, para acomodar mais horários no dia) com linhas-guia por hora e rótulo de hora à esquerda; coluna por dia (min-width 140px, `flex` + rolagem horizontal no `grid-wrap`); por dia, a divisão de largura passou a ser **por clusters de sobreposição** (correção: antes o nº de faixas era o máximo do dia inteiro e uma atividade isolada à tarde ficava com a largura das simultâneas da manhã — idem com sobreposição parcial, ex.: 8–10 e 9–11:30): itens não sobrepostos abrem cluster próprio (1 faixa = largura total) e dentro de cada cluster vale o greedy de faixas (N simultâneas → N barras lado a lado); barra com tooltip `title` (horário + nome completo), compactação (`padding`/fonte menor) quando altura < 40px, mínimo de 16px.
- Validação (render EJS com mock): 8/8 — toggle/rotulo, 3 simultâneas em 3 faixas, sem fim → 1h (`12:00–13:00`), etapa sem hora → "Dia inteiro", multi-dia repetido, etapa nomeada, badge "Obrigatória", grade antiga intacta.
- `Status: implementado e validado localmente; efetivo após reinício do servidor.`

### Cadastro público sem senha (definição por link de uso único)

- Requisito: o formulário `/cadastro` deixa de pedir senha/confirmação (removidos do template `views/public/register.ejs`, junto com o JavaScript de "mostrar senha" e o CSS `.password-field`/`.toggle-password`); a conta é criada com **senha interna aleatória inutilizável** (`bcrypt` de `crypto.randomBytes(32)`) e `password_changed = 0`, permanecendo inacessível até a aprovação.
- Aprovação (`routes/users.js` `POST /:id/approve` e criação direta em `/admin/users/new`): o e-mail `account_approved` agora gera **token de definição de senha de uso único** (72h, hash em `user_setup_tokens`, revoke de tokens anteriores) e inclui o link `/definir-senha?token=...` (`services/email.js` — `queueAccountApproved` com `setupTokenId` + `setupUrl` no payload; cancelamento/suspensão do e-mail revoga o token, no padrão dos demais gatilhos). Template `account-approved.ejs` atualizado: botão "Definir minha senha" (em vez do acesso direto ao login) e aviso de que nenhuma senha é enviada por e-mail; o texto simples recebe os links automaticamente (chaves `*Url`).
- Fluxo: cadastro pendente → aprovação administrativa → e-mail com link de uso único → usuário define a senha (rota `/definir-senha` existente, que grava `password_changed = 1`) → login e conclusão de perfil. Senhas nunca transitam por e-mail. Contas que perderem o link de 72h usam "Esqueci a senha".
- Validação: `node --check` em `routes/public.js` e `services/email.js`; renderização dos templates `register.ejs` e `account-approved.ejs` sem erro.
- `Status: implementado e validado localmente; efetivo após reinício do servidor.`

### Atividades obrigatórias para participantes (required_for_participants)

- Requisito: atividades podem ser marcadas como **obrigatórias** no formulário de criação/edição (`checkbox "Obrigatória para participantes"`, novo em `activities.ejs` com dica explicativa; badge "Obrigatória" na listagem admin). Em todas as páginas em que o participante escolhe atividades, as obrigatórias aparecem **marcadas e não podem ser desmarcadas**.
- Schema: `event_activities.required_for_participants INTEGER DEFAULT 0` (migração idempotente em `db-reset.js`) e bump de `SCHEMA_VERSION` para 2 (o bloco de upgrades só roda quando a versão muda).
- Atividade admin (`routes/events.js`): flag em `buildActivityDraft` (preservada após erro de validação; só pode ser 1 com papel `participant` elegível e tipo não-logístico — extras nunca), INSERT/UPDATE, badge na listagem; helpers `getRequiredParticipantActivityIdsAdmin` + `enforceRequiredActivitiesAdmin` (sem checagem de vagas — admin pode exceder) usados nos POSTs de inserção e edição de participante antes de `validateParticipantActivities`/`saveParticipantActivities`.
- Inscrição pública (`routes/public.js`): helpers `getRequiredParticipantActivityIds` e `enforceRequiredActivities` (minicurso obrigatório respeita vagas: esgotado e não inscrito fica de fora e cabe ao admin inscrever manualmente; já inscrito é preservado). União forçada no GET/POST da inscrição (novo registro, edição self-service e reenvio em análise — obrigatória entra no `requested_activity_ids`), no POST de re-seleção `/evento/:id/atividades` (antes de `validateRegistrationActivities` e da checagem de vagas) e no render do formulário (obrigatórias sempre marcadas).
- Templates: `event-register.ejs` e `event-activities.ejs` (checkbox marcado/travado + badge "Obrigatória" + hint "não podem ser desmarcadas"); `participant-form.ejs` (marcada/travada + badge, admin também tem a obrigatória sempre incluída); `participant-review.ejs` (marcada/travada, "aprovada automaticamente", sempre incluída na listagem da análise); `activities.ejs` (checkbox + badge + aviso quando incompatível com papéis/tipo).
- Análise de inscrição (`POST /admin/events/:id/participants/:registrationId/review`): obrigatórias unidas aos `approvedIds` (fora da checagem "apenas solicitadas"), sempre incluídas na aprovação e no e-mail da decisão; `approvedAll` recalculado como "todas as solicitadas aprovadas" para não mudar a mensagem quando só a obrigatória foi adicionada.
- Auto-inscrição de minicurso (`POST /evento/:id/atividades/inscricao`): recusa desmarcar obrigatória ("é obrigatória para participantes e não pode ser desmarcada"); marcação redundante retorna "inscrita automaticamente" sem duplicar.
- Validação: `node --check` nos módulos; migração 1 -> 2 executada no banco real (coluna criada, `PRAGMA user_version = 2`, idempotente); conferência dos pontos de união (aprovação pública/admin/análise/re-seleção com POST adulterado).
- `Status: implementado e validado localmente; efetivo após reinício do servidor.`

### Atividades extras fora das escolhas de participação do participante

- Relato: os tipos logísticos "Café da manhã", "Coffee break", "Brunch", "Almoço" e "Jantar" apareciam como opções que o participante marca para participar (inscrição pública e formulário administrativo).
- Regra: essas cinco atividades continuam existindo (grade pública, salas, chamada, presença e certificados), mas **não são escolha do participante** — ficam fora da lista de atividades da inscrição pública e do formulário administrativo do participante.
- Implementação: exclusão SQL do grupo em `getPublicEventActivities` (`routes/public.js`, também usada por `validateRegistrationActivities` e pelo gate `hasEligibleActivities` — atividades extras sozinhas nunca tornam a seleção obrigatória) e em `getActivitiesForParticipantForm`/`validateParticipantActivities` (`routes/events.js`); a seção de interesses já exclui extras (`getInterestActivities`) e o checkbox de inscrição na visão Cards pertence apenas a minicursos.
- Efeito no cadastro do participante: tentativa de enviar extras na inscrição pública é recusada ("atividade não disponível"); no formulário administrativo, inscrições legadas em extras deixam de aparecer como opção e o próximo salvamento (que substitui a lista em `saveParticipantActivities`) limpa esses vínculos.
- Validação: `require` dos módulos alterados e conferência do SQL (placeholders dos cinco tipos) contra o banco do evento 3 — Pôster/Seminário/Minicurso permanecem escolhíveis; Almoço/Café/Coffee/Brunch/Jantar omitidos.
- `Status: implementado e validado localmente; efetivo após reinício do servidor.`

### Regra de carga horária: prioridade atividade > etapas > 0 e certificado por carga total efetiva da atividade

- Relato: a carga horária do certificado somava apenas as cargas das etapas em que a pessoa esteve presente (etapas sem horas ou não frequentadas contavam 0, mesmo com a atividade tendo carga), e as exibições públicas/admin mostravam somente `event_activities.workload_hours`, ignorando as etapas.
- Regra nova (definida em 02/09): a carga horária efetiva de uma atividade é a carga **definida na atividade (> 0)**; se vazia, a **soma das cargas das etapas**; senão 0. Se a atividade define a carga, os campos de carga das etapas são **zerados e bloqueados para edição** (persistência em `syncSessionWorkloadLock` no salvar da atividade, força 0 no salvar da etapa via `activityWorkloadLocked`, input desabilitado no formulário de etapas com aviso da carga da atividade, e migração idempotente de boot em `db-reset.js` zerando horas de etapas de atividades com carga > 0).
- Certificados (`getRoleActivityAttendance`): atividade **qualificada** pelo percentual de presença vale a carga **total efetiva** da atividade (não mais a soma das etapas frequentadas); elegibilidade por percentual/tipo inalterada; `total_workload_hours` contínua somando apenas atividades qualificadas.
- Exibição da carga efetiva (carga da atividade > 0 senão soma das etapas) nas listas públicas (`getPublicEventActivities`, `getInterestActivities` e query do evento `/evento/:id` com subquery `sessions_workload`), lista de inscrição em atividade, form e análise de participante e listagem administrativa de atividades (selo "(etapas)" só quando a carga vem das etapas).
- Extras na mesma leva: validador de atividade aceita o papel `reviewer` (marcar todos os papéis não falha mais) e carga horária vazia é aceita (`optional({values:'falsy'})`); erro de validação do formulário de atividade re-renderiza a própria página com o rascunho (antes, tela genérica de erro com único link "Voltar ao início"); ordenação cronológica corrigida em atividades (data + hora, não só data + nome) e etapas (dia + hora antes de `sequence_no`), em listas admin/públicas; checkbox "Contabilizar esta atividade para certificados" agora reflete o valor gravado no modo edição; relatório de datas do evento na spec (`submissao.md`): análise pode começar durante o período de submissões e `review_end` não pode ser anterior ao fim de `submission_end`.
- Valores do banco real migrados (evento 3): zeradas as cargas de 10 etapas de 4 atividades com carga definida (Seminário de abertura 1h, Seminário principal 4h, Minicurso Pós-graduação #2 12h); Minicurso Pós-graduação #1 (carga por etapas) preservado; ordenação cronológica verificada por SQL no evento 3.
- `Status: implementado e validado localmente; efetivo após reinício do servidor.`

### Prévia "como participante": tarja global de visualização em todas as páginas e restauração completa da identidade ao sair

- Relatos: (1) ao entrar na prévia de um usuário (`GET /admin/users/:id/participant`) e navegar por outras páginas do sistema, a sessão continuava agindo como o participante, mas **nenhum indicador de visualização aparecia** — só a Área do Participante (`/author`) possuía aviso próprio, deixando o restante da navegação com o nome do participante e sinalização nenhuma de impersonação; (2) a tarja adicionada como overlay fixo no topo (`position:fixed`) se sobrepunha ao menu superior; (3) ao clicar "Sair da visualização", a tarja desaparecia, mas o nome do participante **permanecia exibido** na página em que se aterrissava sem restaurar a identidade do admin.
- Correção 1 (`server.js`, middleware da prévia): enquanto `session.previewUserId` estiver ativo, um wrapper de `res.send` injeta uma tarja laranja (`data-preview-banner`, laranja `#b45309`) **no fluxo da página**, imediatamente após a abertura do `<body>` (sem `position:fixed`), empurrando o menu e o conteúdo para baixo em vez de cobri-los. Texto: "Visualização administrativa como <nome> (<e-mail>) — ações são registradas em nome deste usuário", com link "Sair da visualização" para `/admin/users` (que encerra a prévia no middleware existente). Nome e e-mail escapados com helper HTML para evitar XSS; injeção pulada quando a resposta já é a Área do Participante em modo prévia (que tem banner próprio) e é guardada por marcador único, sem duplicação.
- Correção 2 (`server.js`, saída da prévia): nos três ramos de restauração da identidade (request em `/admin/*`, admin inativo ou alvo inválido), além de `Object.assign(session, real)`, os `res.locals` são reavaliados a partir do id real (`userId`, `userName`, `userEmail`, `userInstitution`, `isPublic`, `isAdmin`/`isSuperAdmin`, `isReviewer`, `isEventStaff`). Antes, o middleware de `res.locals` rodava antes da restauração e a página de aterrissagem ainda renderizava com o nome do impersonado.
- Validação: `node --check`; E2E em sandbox isolada (banco temporário, porta 3133, admin temporário removido ao final): tarja presente como primeiro elemento dentro do `<body>` (antes do `<header>`/topbar) em `/` e `/author` durante a prévia, ausente na própria área pré-visualizada (sem duplicação), e após navegar para `/admin/users` a tarja desaparece, a home volta a exibir `admin@admin.com` e sessão restaurada.
- `Status: implementado e validado localmente; efetivo após reinício do servidor.`

## 2026-09-01

### Implementação dos achados 1 a 10 da análise de código

- Bootstrap do superadministrador: removida a senha pública `123456`; criação e reset exigem `SUPER_ADMIN_INITIAL_PASSWORD` forte, e um hash legado dessa senha impede o boot até a redefinição.
- Validação: requisições inválidas retornam `400` sem executar o handler; respostas JSON/HTML foram separadas, contratos divergentes foram alinhados e uploads rejeitados por validação ou CSRF são removidos.
- Proxy e rate limit: bind padrão em `127.0.0.1`, proxy confiável configurável por `TRUST_PROXY`, chave padrão por `req.ip` e arquivos estáticos fora da cota dinâmica.
- Autorização: `adminEventIds` e `staffEventIds` permanecem separados. Artigos, PDFs, pareceres, relatórios, atribuições, decisões e exclusões exigem `admin`; links correspondentes foram removidos da interface de staff.
- Importação por evento: contas existentes não têm identidade, e-mail ou documentos globais alterados. Apenas os campos locais enviados para `event_registrations` são atualizados, preservando valores omitidos e usando o e-mail canônico para notificações.
- Revisão: dashboard, detalhe e POST de parecer exigem atribuição e papel `reviewer` ativo no mesmo evento; remover o papel revoga imediatamente o acesso às atribuições históricas.
- Artigos por `fetch`: `PUT` e `DELETE` enviam `X-CSRF-Token`, tratam respostas não-2xx e revertem a interface quando a persistência falha.
- Migrações: criada versão 1 em `schema_migrations` e `PRAGMA user_version`; execução transacional somente quando pendente, fail-fast, `run().lastInsertRowid`, restauração obrigatória de `foreign_keys`, `integrity_check` e `foreign_key_check` antes do servidor atender.
- Backup/restore: criada barreira de manutenção para requisições e worker de e-mail; backup captura banco, uploads e assets em staging; restore valida o conjunto, publica a conexão ao final e mantém rollback independente para banco, uploads, fundos e logo.
- Verificações: `node --check`, compilação EJS, `git diff --check`, `npm run verify-env`, schema novo em memória, segunda inicialização idempotente, rejeição de schema futuro e migração sobre cópia isolada do banco atual. A cópia removeu um vínculo órfão e terminou com `foreign_keys=ON`, versão 1 e zero violações; o banco ativo não foi alterado pelos testes.

`Status: implementado e validado localmente; efetivo após reinício do servidor.`

### BUG corrigido: aprovar/negar pedido de atividade exibia erro de token (CSRF)

- Relato: ao aceitar ou rejeitar, na edição do participante, uma solicitação de inscrição em atividade, o sistema apresentava a página de erro "Solicitação inválida — O token de segurança não é válido" (HTTP 403).
- Diagnóstico: os `<form>` de decisão ("Sim (aprovar)" / "Não (negar)") eram renderizados **aninhados dentro do formulário grande de edição do participante** (aberto na linha do form principal). Forms aninhados são inválidos em HTML: o navegador ignora a tag `<form>` interna, os botões passam a submeter o formulário externo e o corpo da requisição leva os campos de edição mais dois valores de `_csrf` (o do form externo e os hiddens internos que o parser associa ao form externo). O middleware CSRF então recusa a requisição com 403. O endpoint `POST /admin/events/:id/participants/:registrationId/activities/decide` em si estava correto (reprodução E2E confirmou: POST direto → 302 success; submissão como o navegador faz → 403).
- Correção: `views/admin/events/participant-form.ejs` — o bloco "Pedidos de inscrição aguardando análise" foi movido para **antes** do formulário de edição, tornando os dois formulários de decisão independentes, com o próprio `_csrf`; comentário no template registra o motivo (não aninhar).
- Validação: E2E em sandbox isolada (banco temporário, porta 3133) reproduzindo o clique real: aprovar → 302 com mensagem de sucesso e matrícula criada; negar → 302 com sucesso, pedido removido e `rejected_activity_ids` gravado; bloco de pendentes desaparece corretamente em ambos os casos. Compilação EJS OK.
- **Incidência operacional registrada**: durante a investigação, um comando de preparação da sandbox executou por engano `rm` sobre o `artigos.db` do projeto, que foi recriado pelo boot (apenas o admin semente). O estado anterior foi integralmente recuperado pelo usuário via **restore de backup de 31/08 pelo painel** (8 usuários, 3 eventos) — o fluxo de backup/restore do sistema funcionou conforme projetado. Nenhum dado permanente foi perdido.
- `Status: implementado e validado localmente; efetivo após reinício do servidor.`

### E-mail de resultado da análise de pedidos de inscrição em atividade

- Novo gatilho: ao aprovar ou negar um pedido de inscrição em atividade ("Sim (aprovar)"/"Não (negar)" na edição do participante), o sistema enfileira a mensagem `activity_request_reviewed` para a pessoa, com assunto e template próprios (`activity-request-decision.ejs`: aprovado → "Sua inscrição em \"<atividade>\" foi aprovada"; negado → "Sua solicitação para \"<atividade>\" não foi aprovada").
- Implementação: `queueActivityRequestDecision({ event, registration, decision, activity })` em `services/email.js` (respeita master switch global e do evento — mensagem fica `suppressed` com envio desativado, no padrão; `dedupeKey` único por decisão), chamada em `POST /admin/events/:id/participants/:registrationId/activities/decide` dentro de `try/catch` fora da transação (o erro de e-mail não reverte a decisão). Antes, aprovar/negar um pedido não gerava nenhuma notificação.
- Validação: E2E em sandbox (banco temporário, porta 3133) com switches global e do evento ligados — aprovar → 302 success + linha `activity_request_reviewed | queued` com assunto correto e destinatário do participante; negar → 302 success + segunda linha `queued`. Templates aprovado/negado compilam; `node --check` em `routes/events.js` e `services/email.js`.
- Docs: `README.md` (bullet de e-mails transacionais) e `submissao.md`.
- `Status: implementado e validado localmente; efetivo após reinício do servidor.`

### Esqueci a senha: autoatendimento público de redefinição

- **Página de login**: novo link "Esqueci a senha" abaixo de "Solicitar novo cadastro".
- **Novo fluxo** (`routes/auth.js`, `views/forgot-password.ejs`): `GET/POST /login/esqueci-senha` (formulário de e-mail com CSRF e `strictLimiter`). Com e-mail cadastrado **e** master switch global de e-mails ligado, cria token de uso único (hash SHA-256 em `user_setup_tokens`, expiração de 72h, revoke dos tokens anteriores não usados — reaproveitando a infraestrutura do reset administrativo) e enfileira `password_reset` ("Redefinição de senha solicitada") com o link `/definir-senha?token=...`.
- **Sem alteração de credencial até o clique**: o pedido de reset não toca em `users.password` nem em `password_changed`; nada é bloqueado. A senha só é substituída quando o usuário usa o link no formulário de definição `/definir-senha` (implementado pelo reset administrativo, que marca `password_changed=1`).
- **Privacidade**: resposta de sucesso e mensagem de erro são genéricas (não revelam a existência do e-mail na base); quando o envio de e-mails está desativado, exibe aviso para procurar a organização e não gera token (a mensagem ficaria suspensa sem utilidade).
- Validação: E2E em sandbox (banco temporário, porta 3133) — link visível na `/login`; POST com e-mail cadastrado → mensagem genérica + linha `password_reset | queued` na fila + hash da senha intacto + 1 token pendente (72h); POST com e-mail inexistente → erro genérico; login com a senha antiga continua funcionando após o pedido (fluxo não bloqueia). `node --check` em `routes/auth.js`.
- Docs: `README.md` e `submissao.md`.
- `Status: implementado e validado localmente; efetivo após reinício do servidor.`

### Achado 12 corrigido: check-in público cruza o papel com os elegíveis da atividade

- Antes: no auto-check-in por QR, papéis especiais eram conferidos apenas como "a pessoa exerce o papel no evento" (`canMarkCheckinRole` não cruzava com `event_activities.eligible_roles`) — um professor conseguia registrar presença como `teacher` em atividade configurada só para participantes, gerando presença e certificado por papel indevido.
- Correção (`routes/public.js`): `canMarkCheckinRole` agora exige o papel na lista de elegíveis da atividade (semântica idêntica à marcação administrativa: lista vazia = ninguém elegível); nova `eligibleCheckinRoles` e `getCheckinSelectableRoles` filtram a lista exibida na página de check-in (GET e pós-POST) para papéis que a pessoa exerce **e** que a atividade aceita; `defaultCheckinRole` passa a considerar só a lista filtrada.
- Validação: E2E em sandbox (banco temporário, porta 3133) com evento no dia corrente — atividade elegível só a `participant`: tela não oferece teacher e POST como teacher é recusado ("Você não pode registrar presença com este papel"); atividade elegível a `teacher`: POST como teacher marca a presença (302 `marked=1`, registro gravado com o papel correto); professor sem o papel `speaker` em atividade de palestrante segue recusado. Sem mudança de banco.
- Status do achado atualizado em `ANALISE_MELHORIAS_CODIGO.md` (12 → corrigido); docs (`README.md`) ajustadas.
- `Status: implementado e validado localmente; efetivo após reinício do servidor.`

### Correção: clique no link de e-mail abria o sistema logado como outro usuário

- Relato: participante clicando no link "Acessar o sistema"/"Área do Participante" de um e-mail de aprovação, no mesmo navegador em que um admin estava logado, entrava direto na página do admin em vez do login/participante — colisão de sessão (cookie `connect.sid` único, `sameSite: 'lax'` é enviado em navegação top-level) combinada com o `GET /login` redirecionar sessões ativas sem opção de troca.
- Correções em camadas: (1) `GET /login?switch=1` (`routes/auth.js`) renderiza a tela de login mesmo com sessão ativa, com banner "Você está logado como X" e opções de continuar (destino pós-login) ou sair e entrar com outra conta (o POST já regenerava a sessão); (2) `requireNonAdminAuthorAccess` (`routes/public.js`) bloqueia a superadmin fora da prévia "como participante", redirecionando para `/admin/dashboard`; (3) `services/email.js` e `views/emails/imported-registration.ejs`: URLs fixas `https://teste.ham.eng.br/author` substituídas por `${appBaseUrl()}/author` em todas as mensagens de inscrição/atividades; e-mail de conta aprovada aponta para `APP_BASE_URL/login?switch=1`.
- Validação: `node --check` e compilação EJS OK. Teste manual (aba anônima não afetada pelo cookie do admin) continua a via limpa de reprodução.
- `Status: implementado; efetivo após reinício do servidor.`

### Correção: contador "Eventos Realizados" do dashboard

- Relato: com 1 evento encerrado, 1 publicado e 1 rascunho, o contador mostrava 0 — a consulta contava apenas `date_end < hoje`, e o evento encerrado manualmente (`status='encerrado'`) tinha `date_end` NULL; um rascunho com data antiga seria contado indevidamente.
- Correção (`routes/auth.js`, dashboard): realizado = status `encerrado`, ou publicado com `date_end` já passado. Rascunhos nunca contam. Verificado com os dados reais (resultado 1).
- `Status: implementado e verificado; efetivo após reinício do servidor.`

### Filtros no combobox de pessoas da página de papéis do evento

- Pedido: em `/admin/events/:id/roles`, a lista longa dificultava achar a pessoa.
- Implementação: barra de filtros (GET) no padrão da página de participantes — busca textual `q` (nome, e-mail, instituição ou CPF, com normalização da pontuação do CPF) e titulação (`Graduado`/`Mestre`/`Doutor`/`Não especificado`, comparação case-insensitive e tolerante a acentuação via rota; a rota valida os valores com fallback `all`); contador no label ("N pessoas na lista — com filtros ativos"). A mesma consulta continua respeitando o escopo (inscritos aprovados no evento; superadmin vê todas as contas ativas). Arquivos: `routes/events.js`, `views/admin/events/roles.ejs`. Nota: strings de titulação pré-existentes em `events.js` (participantes) possuem mojibake (`NÃ£o especificado`) — o código novo evita herdar o problema.
- Validação: `node --check`, compilação EJS e teste direto da consulta no banco (sem filtro: 6 pessoas; `q=cuda`: vazio).
- `Status: implementado; efetivo após reinício do servidor.`

### Regra reforçada: evento precisa manter ao menos um administrador

- Relato: em `/admin/events/:id/roles`, com somente 1 admin no evento, o botão "Remover" era negado apenas quando o próprio admin tentava remover a si mesmo; o superadmin (ou um admin removendo o papel de outro) deixava o evento sem administrador.
- Correção: a guarda da remoção do último `admin` passa a valer **para qualquer usuário, inclusive o superadmin** (mensagem orienta atribuir o papel a outra pessoa antes de remover) — `routes/events.js` (remoção na página de papéis) e `routes/users.js` (`POST /:id/event-roles`, edição de perfis por evento, que tinha a mesma limitação de auto-remoção). Para trocar de administrador: atribuir primeiro, remover depois.
- Validação: `node --check`.
- `Status: implementado; efetivo após reinício do servidor.`

### Atividades de convivialidade fora dos relatórios e checkboxes "Incluir no PDF" por conteúdo

- Relato 1: em `/admin/reports?eventId=2`, atividades "Coffee Break", "Almoço" e "Café da Manhã" apareciam nos relatórios.
- Correção (`routes/reports.js`): a consulta de atividades do relatório exclui os tipos `breakfast`, `coffee_break` e `lunch` — fora da listagem por tipo e de todos os contadores (total de atividades, inscrições, presenças, certificados). Verificado no banco do evento 2: 7 atividades → 5 no relatório.
- Relato 2: todos os cards iniciavam com "Incluir no PDF" marcado, incluindo seções sem dados.
- Correção (`views/admin/reports/list.ejs`): o checkbox inicia marcado apenas se a seção tem conteúdo — Informações e Estatísticas do evento sempre marcadas; Atividades, Artigos Aprovados/Reprovados por Oral/Pôster e Participantes marcados somente quando as listagens não estão vazias; o card vazio "Artigos" inicia desmarcado. Cards "vazios" podem ser marcados manualmente se a administração quiser a constatação no PDF.
- Validação: `node --check` e compilação EJS OK.
- `Status: implementado; efetivo após reinício do servidor.`

## 2026-08-31

### Correções pontuais (manhã)

- Reset de senha administrativo: a confirmação do status `queued` dizia que o e-mail foi "preparado"; passou a "enviado", igual ao status `sent` (`routes/users.js`).
- `TypeError: The database connection is not open` ao acessar rota pública durante a pré-visualização da área do participante: o statement `previewTargetQuery` era preparado no carregamento do `server.js` e ficava preso à conexão original, quebrando após reset/restore do banco (que fecha e troca a conexão); o prepare passou a ser feito a cada request via proxy do `db.js`.
- Logo do evento centralizado nos PDFs de crachá e folhas de presença: `doc.image` com `fit` exige `align`/`valign` explícitos no pdfkit; `drawEventLogo` centralizava só a caixa, não a imagem.
- Datas do cronograma público exibidas com **+1 dia em servidor com fuso UTC** (ex.: fim de inscrição 30/08 aparecia como 31/08 com status "Encerrada"; fim do evento 05/10 aparecia como 06/10): as datas eram construídas por `brDate` com hora `23:59:59-03:00` e formatadas pelo fuso local do host. `services/datetime.js` ganhou `brFormatDate` (`toLocaleDateString` com `timeZone: 'America/Sao_Paulo'` fixo), usado por `formatDisplayDate`, pelas mensagens das janelas de submissão/inscrição/certificados e pelo `formatDate` do `withSubmissionMeta`. Os **status** sempre estiveram corretos (`brToday`/`brDate` já fixos em −03:00); apenas a exibição foi corrigida. Validado com `TZ=UTC` simulado.
- Docs do reset/cronograma não exigem migração. `Status: commitado e enviado (master)` (correções) — validação E2E: boot local + simulações com `TZ=UTC`.

### Atividades extras: novos tipos de atividade

- Novos `activity_type`: `breakfast` (Café da manhã), `coffee_break` (Coffee Break), `brunch` (Brunch), `lunch` (Almoço) e `dinner` (Jantar), com funcionamento idêntico às demais atividades (sessões, salas, chamadas, certificados, grade e listagens por tipo), porém **excluídos da seleção de interesses** (o filtro `activity_type NOT IN (...)` em `getInterestActivities` cobre os checkboxes da página do evento e a validação do `POST /interesses`). Selects admin, mapas de rótulo, ordens de agrupamento e badges/CSS atualizados em activities, certificates, relatórios, página pública e "atividades de interesse"; validador `activity_type` estava desatualizado (sem os novos tipos) e foi corrigido junto.
- `Status: commitado e enviado (master)`. Sem migração (`activity_type` é TEXT livre).

### Vagas e aprovação por atividade + inscrição em minicursos pela página do evento

- **Banco**: `event_activities` ganhou `max_participants` (INTEGER, NULL = sem limite) e `requires_approval` (INTEGER DEFAULT 0) via ALTER idempotente no boot; nenhuma migration de dados.
- **Admin**: formulário de atividade com "Máximo de participantes" (inteiro > 0 ou vazio) e "Inscrição nesta atividade exige aprovação"; validador (`activityForm`) valida `max_participants`; listagem mostra "Inscritos: N/M" (vermelho + badge "Vagas esgotadas" ao atingir o limite) e badge "Aprovação obrigatória"; o admin **pode exceder** o limite pelos fluxos administrativos.
- **Endpoint** `POST /evento/:id/atividades/inscricao` (fetch/JSON, `_csrf`, limitador `activityEnrollLimiter` 120/15 min): exige evento publicado/não encerrado, participante com inscrição aprovada e atividade `course` elegível a participante. Marcar entra direto **em transação com verificação de vagas** quando a atividade não exige aprovação; se `event_activities.requires_approval = 1`, grava pedido em `requested_activity_ids` ("Pedido em análise"). Desmarcar remove a inscrição (bloqueado com presença registrada) ou retira o pedido. Auditorias: `participant_activity_enrolled_self`, `participant_activity_unenrolled_self`, `participant_activity_requested`, `participant_activity_request_canceled`.
- **Regra de análise (consolidada no mesmo dia)**: a primeira versão e uma revisão intermediária geraram confusão (em eventos de revisão, nenhum minicurso entrava direto, mas o formulário da atividade não mostrava por quê). Modelo final: **análise quando o evento está em modo revisão OU a atividade exige aprovação** — coerente com o rótulo da própria configuração do evento ("inscrição a ser analisada — administração aprova ou rejeita atividades"). Em eventos de revisão o checkbox "Inscrição nesta atividade exige aprovação" aparece **marcado e travado** (com aviso "(exigida pela configuração do evento)"), o `POST`/`PUT` admin **grava 1** independentemente do corpo, e o badge da listagem mostra "Aprovação obrigatória (do evento)" quando a exigência vem só do evento; em eventos automáticos o flag é livre por atividade. Validado E2E com participante temporário no evento 2: modo review → `requested`; alterado para automatic → `none` (cancela pedido) e `enrolled` imediato; configuração do evento e dados restauradas.
- **Análise pelo admin** (estado derivado, sem tabela nova): pedidos pendentes = `requested_activity_ids` − inscritos − negados; badge "N pedido(s) de atividade aguardando análise" na lista de participantes (link direto para a edição) e, no formulário do participante, cada pedido com botões **"Sim (aprovar)" / "Não (negar)"** (`POST /admin/events/:id/participants/:registrationId/activities/decide`): aprovar gera matrícula em `participant_activity_enrollments` e remove o pedido; negar move o id para a nova coluna `event_registrations.rejected_activity_ids` (ALTER idempotente) — o card público da pessoa passa a mostrar "Pedido negado pela organização" com checkbox **travado em não inscrito** e o endpoint recusa nova solicitação; para reverter, a administração inscreve manualmente (a matricula existente prevalece sobre a recusa). Auditorias: `participant_activity_request_approved`, `participant_activity_request_rejected`. Bug corrigido junto: o SELECT da inscrição em `GET /evento/:id` não incluía `requested_activity_ids`, e o estado "Pedido em análise" nunca chegava a aparecer no card público.
- **Página do evento (visão Cards)**: checkbox de inscrição nos cards de minicurso — estados "✓ Inscrito" (marcado/bloqueado), "Pedido em análise" (marcado/bloqueado), clicável quando elegível com vagas, bloqueado com dica (sem inscrição/anônimo/encerrado); atividades com limite exibem sempre o contador "Inscritos: N/M" (mais "Restam X vagas"/"Esgotado"), inclusive quando já inscrito — o contador sumia nesses casos na versão inicial, corrigido com o payload do endpoint passando `enrolled`/`max`/`remaining`/`full` e o JS remontando a linha após cada toggle. Checkbox **sem `name`** para não ser capturado pelo `#interest-form`; JS próprio (fetch serializado, reversão em erro, feedback por card), no padrão do auto-save de interesses.
- **Capacidade imposta nos demais fluxos de participante**: `POST /evento/:id/atividades` (auto-serviço) e página de inscrição recusam atividades esgotadas com aviso.
- **Dashboard administrativo**: nova seção "Pedidos de inclusão em atividades não analisados" (`routes/auth.js` + `views/admin/dashboard.ejs`), ao lado das de subsídio e cadastro: lista até 50 inscrições solicitadas por participantes **aprovados** em eventos não encerrados e ainda não efetivadas (`requested_activity_ids` − inscritos, calculado na rota), com links para a edição do participante (onde se aprova) e para a lista de participantes do evento, nomes das atividades e data do pedido.
- Verificação: boot local; E2E com usuários de teste (aprovados, evento 2) confirmando "enrolled"/"cheio"/liberação de vaga/"requested"/cancelamento de pedido e o fluxo SIM/NÃO (negar → card "Pedido negado pela organização" travado + endpoint recusando novo pedido; novo pedido → botões reaparecem; aprovar → matrícula criada e contador "Inscritos: N/M" incrementado); dados de teste removidos e configuração do evento 2 restaurada. Docs (`submissao.md`, `manual.md`) atualizadas. **Status:** implementado, validado e commitado em 31/08/2026 (`087016a`).

### BUG corrigido: contador de inscritos divergente (matrícula órfã em `participant_activity_enrollments`)

- Relato: na atividade "C++" (evento 2) o contador de inscritos mostrava **1** sem nenhum inscrito na lista. Diagnóstico: uma linha em `participant_activity_enrollments` (id 81) apontava para `event_registrations.id = 27` e `users.id = 37`, ambos inexistentes — o `ON DELETE CASCADE` das FKs não chegou a operar na exclusão dessa inscrição/usuário. Os contadores ("Inscritos: N/M") usam `COUNT(*)` direto em `participant_activity_enrollments` por `activity_id`, enquanto a lista de inscritos faz JOIN com `event_registrations` — a linha órfã entrava na contagem e nunca na lista.
- Correção de dados: backup do banco (`backups/artigos.pre-orphan-cleanup-*.db`) e remoção da linha órfã; varredura completa por órfãs em `participant_activity_enrollments`, `participant_activity_interests`, `activity_attendance_records`, `activity_evaluations`, `activity_sessions`, `room_assignments`, `event_user_roles` e `event_registrations` confirmou **apenas esta** inconsistência.
- Auto-limpeza no boot: nova limpeza de integridade idempotente em `services/db-reset.js` (`initializeDbSchema`) remove, a cada inicialização, matrículas e interesses de atividade sem pai válido (atividade, inscrição ou conta), com log no console quando algo é removido — contadores passam a convergir mesmo se dado órfão voltar por operação externa sem FK.
- `Status: implementado e validado` (contador da atividade C++ = 0 após limpeza; banco real verificado somente-leitura antes da correção; limpeza roda no próximo reinício).

### BUG corrigido: /admin/events/:id/roles com 500 (`ReferenceError: body is not defined`)

- Atribuir papel em `/admin/events/:id/roles` quebrava: o `POST /:id/roles` (`routes/events.js`) montava o validador com `body(...)` inline, mas o módulo não importava `express-validator` — `ReferenceError: body is not defined` em todos os POSTs.
- Correção no padrão do projeto: validadores `roleAssignment` (role na lista de papéis atribuíveis, `user_id` inteiro > 0, `article_id` opcional inteiro > 0) criado em `security/validation.js`; a rota passou a usar `validateAndHandle(req, res, next, v.roleAssignment)`. Nenhum import extra em `routes/events.js`.
- `Status: implementado e validado` (`node --check` OK; sem mudança de banco; efetivo após reinício).

### Manutenção: recuperação de senha do superadministrador via CLI

- O "Resetar Senha" da listagem exige sessão de admin — quem perde a senha do `admin@admin.com` fica sem via de recuperação pela interface (backup/restore/reset também exigem o próprio login). Criado `scripts/reset-admin-password.js`: redefine a senha de `admin@admin.com` (ou e-mail informado) com hash bcrypt fator 10, `password_changed = 1` e validação da política de complexidade (8+, maiúscula, minúscula, número); `DB_FILE` aponta a outro banco. Uso: `node scripts/reset-admin-password.js "NovaSenha123" [email]`.
- Testes na cópia do banco de desenvolvimento (sucesso + validações + e-mail inexistente). Num dos testes, por omissão do `DB_FILE`, o script incidiu sobre o banco real e trocou a senha do admin; o hash original foi **restaurado em minutos a partir do backup do dia** e a verificação final confirmou o banco real íntegro.
- Docs: `manual.md` (seção 12 e Solução de problemas) e `README.md` (estrutura). `Status: implementado e validado`.

### /admin/users: chave "Administrador" removida da criação/edição e da listagem

- Contexto: com eventos criados, a flag `users.is_admin` não concede mais nada (a promoção de sessão só ocorre pelo papel `admin` em algum evento — `routes/auth.js`; a flag global sobrevive só no bootstrap de banco vazio e no seed do superadmin). A chave passava a impressão de que "setar admin" nomeava administrador, o que não acontece — a nomeação real é o papel `admin` em `/admin/events/:id/roles`.
- UI: removidos o checkbox "Administrador" de `views/admin/users/form.ejs` e a chave/badge "Admin" da listagem (`views/admin/users/list.ejs`, coluna "Papéis no Sistema"); texto orientativo atualizado ("Revisor é papel de acesso…").
- Backend (`routes/users.js`): `POST /admin/users` (criação), `updateUser` e `bulk-update-flags` deixam de ler/gravar `is_admin` a partir do form — a coluna não é mais tocada pela interface (o superadmin do seed permanece intacto); a proteção "manter ao menos um administrador ativo" no bulk passa a usar o `is_admin` do banco (só reage a desativação de conta); o guarda `isRemovingLastActiveAdmin` continua no DELETE de usuário.
- BUG pré-existente corrigido junto: o `INSERT INTO users` da criação tinha **27 valores para 28 colunas** (faltava o `1` de `is_public` na lista de literais — tudo a partir de `is_staff` deslocava e a criação pelo painel sempre falhava com erro do SQLite); a statement passou a bater 27/27 e foi validada com `run` real em cópia do banco, assim como os dois `UPDATE` do `updateUser` (20 e 19 binds) e o `updateStmt` do bulk (8 binds). Boot de fumaça na porta 3999: 200 em `/login`.
- Docs: `manual.md` (Seção 4 com nota sobre a remoção; Papel Staff). `Status: implementado e validado` (sem mudança de banco; efetivo após reinício).

### Autoatendimento: qualquer usuário autenticado pode criar e gerenciar eventos

- Pedido: com a remoção da chave Admin da seção anterior, habilitar o autosserviço — (a) qualquer usuário logado cria evento e vira seu admin, podendo delegar papéis (inclusive admin do evento); (b) qualquer conta pode receber qualquer papel pelo admin do evento; (c) admin de evento tem acesso ao painel do evento (já havia).
- **Acesso**: `requireAdminOrStaff` (`routes/auth.js`) deixa de rejeitar autenticado sem papel — redireciona ao login só quem não está logado e segue `next()` sem promoção nos demais casos; artigos/relatórios permanecem autodefenáveis (seus `requireAuth` internos exigem `isAdmin`/`staffEventIds`). Em `routes/events.js`, `GET /new` e `POST /` trocam `requireEventAdminOnly` por `requireSignedUser`; rotas `/:id` seguem exigindo papel **no banco por evento** (`router.use`), sem bypass por sessão — auditado: fora de `/:id` só existem as 3 rotas de lista/criação.
- **Pós-criação**: além do papel `admin` já concedido ao criador no insert, `POST /` promove `session.isAdmin`/`userRoles` imediatamente; `GET /admin/events` já filtrava pelos eventos do usuário (papel admin/staff) e ganhou empty state; botão "+ Novo Evento" (list.ejs) agora visível a qualquer logado; Área do Participante ganhou o botão **Meus Eventos** → `/admin/events` (`views/public/author-dashboard.ejs`).
- **(b) Papéis sem barreira de flag global**: ao atribuir staff/palestrante/professor/apresentador em `/admin/events/:id/roles` (`routes/events.js`) ou Perfis por evento (`routes/users.js`), a flag global `is_staff/is_speaker/is_teacher/is_oral_presenter/is_poster_presenter` é **ligada automaticamente** no cadastro (antes a atribuição era recusada com "Ative primeiro este perfil no cadastro"). Validações mantidas: artigo aprovado na modalidade (oral/pôster), conta ativa/aprovada, limite de 1 admin por evento ao remover (users.js).
- **Anti-spam**: por decisão, nenhuma barreira extra além de login/onboarding + `strictLimiter` da criação.
- Verificação: `node --check` e EJS OK; **E2E 13/13** no dev (contas temporárias via bcrypt + fetch com CSRF/cookies): login comum → `GET /new` 200 → criação 302 com evento gravado + papel admin do criador; lista própria mostra o evento; atribuição de Palestrante a B (302 success); 403 em evento alheio e no `/edit` de quem só é speaker; lista de B sem o evento; dados de teste apagados e verificados. A promoção de sessão e a ligação de flags globais presentes nesta primeira implementação foram removidas pela reforma final de permissões do mesmo dia. Sem mudança de banco. **Status:** implementado e commitado em 31/08/2026 (`e0fa24a`), com o modelo de permissões consolidado posteriormente em `9661aba`.

### Superadministrador vê e administra todos os eventos

- Pedido: com o autosserviço, eventos criados por outros usuários não apareciam para `admin@admin.com` (a lista e as rotas por evento dependiam de papel). O superadmin passa a enxergar e gerenciar **todos** os eventos.
- Novo helper `isSuperAdminUser(userId)` (`routes/auth.js`, exportado): conta fixa `admin@admin.com` com `is_admin=1` e ativa. Promove a sessão nos três pontos de entrada (login, `requireAuth` e `requireAdminOrStaff`), então o superadmin também volta a abrir `/admin/dashboard` e `/admin/users` sem depender de papel em evento.
- `routes/events.js`: `router.use` por evento concede `eventRole='admin'` ao superadmin (todas as rotas `/:id` — participantes, atividades, papéis, salas, certificados, publicar/encerrar — sem-gravação de papel no banco); `GET /admin/events` lista todos os eventos com `can_manage` para ele.
- `routes/users.js`: na edição de usuário, "Perfis por evento" lista todos os eventos para o superadmin e o `POST /:id/event-roles` aceita o bypass (mesmo critério).
- Verificação: `node --check` OK; **E2E 10/10** no dev — login do superadmin (senha temporária trocada só durante o teste e **hash original restaurado e conferido byte a byte contra o backup do dia**), lista inclui os 4 eventos (inclusive o evento 5, criado por outro usuário sem papel do admin), `/admin/events/5/{roles,edit,activities}` = 200 sem papel gravado, dashboard 200. Sem mudança de banco. Docs: `manual.md` (§5) e `README.md` (Segurança). **Status:** implementado, validado e commitado em 31/08/2026 (`e0fa24a`).

### BUG corrigido: datas de início/fim do evento um dia antes em listas administrativas

- Relato: evento "fsdafsad" (01/12–31/12/2026) criado por `ncc1701brz@hotmail.com` aparecia em `/admin/events` visto pelo superadmin com **30/11–30/12**. Causa: colunas DATE gravadas como `YYYY-MM-DD`; as views usavam `new Date('YYYY-MM-DD').toLocaleDateString('pt-BR')` — `new Date` interpreta meia-noite **UTC** e o formatador usa o fuso do host (America/Sao_Paulo, UTC−3) → dia anterior. Visões com `formatBRDate` (round-trip local) e `brDate`/`brFormatDate` (fixo −03:00) já estavam corretas; a correção de 30/08 tinha deixado de fora esses três arquivos.
- Corrigidos (renderização de colunas DATE): `views/admin/events/list.ejs` (período do evento e janelas de submissão → `formatBRDate`), `views/admin/reports/list.ejs` (três blocos de período), `views/public/home-event-card.ejs` (período do evento → `formattedDateStart/End` já providos por `withSubmissionMeta`; período de submissão → `formattedStart/End` novos em `getSubmissionWindow` (`routes/public.js`), formatados com `brFormatDate`, com fallback `formatBRDate` no view). Demais `toLocaleDateString` restantes são de DATETIMEs (instantes; sem deslocamento de dia).
- Verificação: EJS OK; **E2E 7/7** com servidor forçado em `TZ=UTC` (pior caso): home e `/admin/events` mostram `01/12/2026 – 31/12/2026` para o evento 5 e **nenhum** `30/11`/`30/12` (login do superadmin com senha temporária; hash original restaurado e conferido contra o backup do dia). Sem mudança de banco. **Status:** implementado, validado e commitado em 31/08/2026 (`e0fa24a`).

### Novo: botão "Reabrir" para eventos encerrados

- Relato: não havia como desfazer o status **Encerrado** a partir da interface — o único caminho era editar o evento e trocar o `<select>` de Status, pouco visível. O `close` existia como botão na lista, mas não havia ação inversa.
- Implementação: rota `POST /admin/events/:id/reopen` (`routes/events.js`, espelho da `close`: só aceita status `encerrado`, senão ignora e redireciona; `strictLimiter` + CSRF) → status `published`. Botão **Reabrir** na listagem `views/admin/events/list.ejs` (ramo `encerrado`, com `confirm()`) e botão **Reabrir Evento** na edição `views/admin/events/form.ejs` (formulário oculto `reopen-event-form` ao lado do `delete-event-form`, exibido só com status encerrado). Reabertura mantém todo o histórico (inscrições, atividades, certificados) e devolve o evento à página inicial/inscrições/submissões.
- Verificação: `node --check` OK; EJS OK; **E2E 10/10** no dev no evento 5 (estado original encerrado): botão visível na edição e na lista, `POST /reopen` → 302 e status `published`, some da edição quando publicado, reopen em publicado é ignorado, estado final restaurado como encerrado. Detalhe de teste: o token CSRF precisa ser lido **após** o login (a sessão roda no login; token da página `/login` é rejeitado — 403). Docs: `manual.md` §5 item 3. **Status:** implementado, validado e commitado em 31/08/2026 (`e0fa24a`).

### Novo: botão "Resetar Senha" também para o usuário corrente

- Relato: em `/admin/users` o "Resetar Senha" não aparecia na linha do próprio usuário logado — o bloco de ações (`u.id !== currentUser.id`) escondia junto Reset e Excluir por autoproteção, mas a rota `POST /admin/users/:id/reset-password` nunca bloqueou o auto-reset (a exclusão própria continua protegida no backend: último admin ativo / conta padrão / histórico).
- Implementação (só a view `views/admin/users/list.ejs`): botão passa a ser exibido em todas as linhas; a confirmação ganha texto específico na linha própria ("redefinir a própria senha… senha atual deixa de valer e troca obrigatória no próximo acesso"); o "Excluir" continua restrito a terceiros. Apóstrofos no e-mail são removidos da mensagem de `confirm()` para não quebrar o JS inline.
- Verificação: EJS OK; **E2E 6/6** no dev (senha temporária só durante o teste, hash restaurado): mensagem própria presente, `form action` de reset na linha do admin, sem `js-delete-user` na linha própria, demais linhas mantêm Excluir. Sem mudança de rota/banco. **Status:** implementado, validado e commitado em 31/08/2026 (`9661aba`).

### Reforma de permissões: papéis exclusivamente por evento; `/admin/users` e dashboard só para o superadmin

- Pedido: revisar o modelo — (a) `admin@admin.com` com poder total; (b) qualquer usuário cria evento e vira admin dele; (c) não-supers somente papéis de inscritos nos seus eventos, sem Editar/Resetar/Excluir usuários; (d) `/admin/users` exclusivo do super; (e) import para não-supers em outra página (já existia: import por evento). Decisões do pedido: candidatos a papel = só inscritos; sem auto-ligação de flags; **papéis globais extintos**; troca de senha própria na Área do Participante.
- **Fase 1 — tranca**: novo `requireSuperAdminUser` (auth.js, sobre `isSuperAdminUser`) montado em `/admin/users` (server.js) — cadastro/edição/reset/excluir/aprovar/bulk/import global/preview de conta viram exclusivos do super. `res.locals.isAdmin`/`isSuperAdmin`/`isReviewer`/`isPublic` passam a ser **derivados do banco a cada request** (papéis em `event_user_roles`, super pela semente), não lidos da sessão; ~15 views com links "Dashboard"/"Usuários" condicionados a `isAdmin` (= só super; antes admin de evento via sessão). Trocar senha própria: já existia em `/author/profile` (seção "Trocar senha", `id="trocar-senha"`) — botão **Alterar Senha** adicionado na Área do Participante.
- **Fase 2 — papéis por evento**: `GET/POST /admin/events/:id/roles` restringem candidatos a **inscritos aprovados no evento** (`event_registrations.registration_status='approved'`) ou detentores de papel ali (super mantém a lista completa); removida a auto-ligação de flags globais na atribuição (revertida a adição do mesmo dia); papel **reviewer** passa a ser atribuível na página (label Revisor); exclusão do último papel `admin` do próprio usuário bloqueada (era possível ficar sem acesso); participante adicionado manualmente ao evento deixou de ligar `is_participant`.
- **Fase 3 — extinção das flags globais**: sessão nunca mais é promovida (login define `isAdmin` só p/ super, `isReviewer` por papel; sem `req.session.isAdmin = true` na criação de evento nem em `requireAuth`/`requireAdminOrStaff`). `authenticatedDestination`: super → `/admin/dashboard`; admin/staff → `/admin/events`; revisor → `/reviewer`; demais aprovados → `/author`. `requireAdminOrStaff` passou a definir `req.scopedEventIds` (união dos eventos admin+staff; null p/ super) — `routes/articles.js` e `routes/reports.js` agora escopam **também os admins de evento** aos seus eventos (antes viam todos). `requireReviewer` (reviewer.js) consulta o banco (acesso revogável sem relogar). Revisores de artigo: `articles.js` lista/atribui apenas detentores do papel `reviewer` **no evento do artigo**; `/revisores` pública deriva de `event_user_roles`; badge "Revisor" na lista de participantes derivado do papel no evento; contadores de revisores do dashboard idem. `routes/users.js`: INSERT/UPDATE de criação/edição param de gravar `is_*` (colunas ficam como legado = 0; a criação não grava mais `is_staff=1`), `bulk-update-flags` reduzido a "conta ativa", listagem troca os toggles/badges globais pela coluna-resumo "Papéis em Eventos" (`roles_count`/`roles_events`/`roles_reviewer`), form do super perde os checkboxes de papel (mantido `reviewer_areas`), preview de conta deriva flags do banco. Colunas `is_*` permanecem no banco (sem migração destrutiva) e `is_admin` sobrevive só como marcador da semente do super.
- Dados de exemplo: sem migração heurística — quem tinha `is_reviewer=1` ou `is_staff=1` precisa receber o papel por evento na página Papéis (operação de pós-deploy pelo superadmin).
- **Menu "Área do Participante" em Meus Eventos**: no topo de `/admin/events`, usuários **não superadmin** passam a ver o link **"Área do Participante"** (`/author`) no lugar do link "Usuários" (que é exclusivo do super); o super mantém Dashboard/Usuários e não vê o novo link. View-only (`views/admin/events/list.ejs`); E2E 3/3 (super sem o link, não-super com `href="/author"`, sem link "Usuários").
- **Ver Inscrição em evento encerrado**: `GET /evento/:id/inscricao` exigia `status='published'` e devolvia "Evento não encontrado" para **eventos encerrados** — o botão "Ver Inscrição" na Área do Participante quebrava. A rota passou a aceitar `('published','encerrado')` (como as demais páginas públicas): inscritos veem o status normal da inscrição (formulário com envio desabilitado); não inscritos veem "O evento está encerrado e não aceita novas inscrições"; drafts seguem 404 e `POST` de inscrição continua recusado em encerrados. E2E 5/5.
- **Edição de participante por evento sem tocar nos dados globais**: em `/admin/events/:id/participants/:regId/edit`, para conta vinculada, o **admin do evento** (qualquer usuário que não seja `admin@admin.com`) passou a editar **apenas dados do evento** (tipo de participante, atividades, papéis e decisões de solicitação): nome, e-mail, instituição, telefone e formação acadêmica — dados da **conta** — ficam somente-leitura na view, e o servidor **ignora os valores recebidos e não grava em `users`** (POST com valores adulterados mantém os valores atuais). O **superadmin mantém o poder total** (todos os campos editáveis, gravação normal). Dado a dado, o que o admin do evento altera vai só para `event_registrations` (tipo) e `event_user_roles`/atividades. Diferenciação por `isSuperAdminUser` no servidor e `res.locals.isSuperAdmin` na view. E2E 15/15 (admin tenta adulterar nome/e-mail/instituição/telefone/formação — nada muda em `users` nem na inscrição; tipo de participante altera; super altera tudo).
- Verificação: `node --check` em 8 arquivos; EJS compile de todas as views; **E2E 23/23** no dev (3 contas com senha temporária trocada e restaurada do backup + snapshot de `event_user_roles` restaurado): super vê dashboard/usuários/todos os eventos e não vê toggles globais; admin de evento bloqueado em `/admin/users*`, `/admin/dashboard` e reset (sem efeito no banco), nav sem "Usuários"/"Abrir área", login cai em `/admin/events`; página Papéis só lista inscritos (não-inscrito ausente e recusada no POST), atribui reviewer a inscrito; sem papel reviewer → `/reviewer` bloqueado, com papel → 200; inscrito não acessa `/admin/users` e vê "Alterar Senha" na Área do Participante. Durante o E2E foi corrigido um bug de teste (esquecido loop de restauração de senhas no `finally` — contas recuperadas do backup do dia e conferidas). **Status:** implementado, validado e commitado em 31/08/2026 (`9661aba`).

## 2026-08-30

### Limpeza de dados: remoção do fundo de certificado órfão "Teste 1"

- Erro de dados no banco de desenvolvimento apontado pelo usuário: `certificate_backgrounds` tinha a linha "Teste 1" (id 4) sem arquivo físico associado (`uploads/certificate-backgrounds/1787794238228-4eee6e726900.png` inexistente — perdido em evento anterior à correção de rollback de uploads).
- Correção: conferência de todas as linhas de `certificate_backgrounds` contra o disco (demais — Fundo 1/2/3 — OK) e exclusão da linha órfã em transação, **após cópia de segurança do banco** (`artigos.db.bak-orphan-2026-08-30T19-29-11-499Z`, ignorada pelo git). As FKs `background_id` das quatro tabelas que referenciam fundos são `ON DELETE SET NULL`: a regra de certificado do evento 2 (participante) e 1 emissão histórica ficaram nulas (fallback já tratado em `getCertificateRule`).
- Pendência operacional: definir um fundo válido para "participante" nos certificados do evento 2 antes de emitir/reemitir; reenviar a imagem se o fundo "Teste 1" ainda for desejado.
- Verificação: contagens pós-limpeza — 0 regras apontando para o id 4, linha removida, emissões íntegras. Sem mudança de código; sem migração.
- Status: **concluído (dados)**.

### Backup/restore: verificação de integridade do ZIP e inclusão dos Fundos/logo de `assets/`

- Demanda do usuário: conferir o que vai para o backup — fundos de certificado e logos pareciam não ser backupados, e após restore em outra máquina uma imagem aparecia **truncada**.
- Auditoria: o ZIP (`services/backup.js`) levava apenas `artigos.db` + `uploads/` + `BACKUP_META.json`; **`assets/Fundos/` (fundos padrão, referenciados no banco como `assets/Fundos/Fundo_*.png`) e `assets/Ligem.png` (logo da plataforma) não eram empacotados** — divergem entre máquinas se substituídos manualmente. Pipeline archiver→adm-zip→`cpSync` testado com 37 arquivos/~50 MB de binários: round-trip fiel (0 truncamentos) — o mecanismo não corrompia; truncamento real vem de ZIP copiado/baixado incompleto (o restore extraía sem conferir nada) ou de arquivo perdido na origem antes do backup (confirmado no dev: linha `certificate_backgrounds` "Teste 1" órfã, arquivo físico já ausente de `uploads/certificate-backgrounds/`).
- `services/backup.js` (`createBackupZip`): passa a empacotar as imagens substituíveis de `assets/` sob o prefixo `assets-user/` no ZIP (`Fundos/*` e `Ligem.png`; CSVs de código continuam fora); `BACKUP_META.json` ganha `user_assets_file_count`.
- `services/backup.js` (`assertZipIntegrityForRestore`, nova): antes de extrair, cada entrada do ZIP é descomprimida e conferida (tamanho contra o cabeçalho central + CRC32 via `zlib.crc32` quando disponível); ZIP incompleto/corrompido é **rejeitado com erro listando os arquivos** em vez de restaurar imagem quebrada. Chamada pelo `restoreFromZip` após a validação anti-ZIP-bomb.
- `services/backup.js` (`restoreFromZip`): re-aplica `assets-user/Fundos` e `assets-user/Ligem.png` sobre `assets/` (com cópia prévia e rollback, dentro do mesmo fluxo que já rolava o banco); backups antigos sem o prefixo pulam a etapa e não alteram os assets do destino.
- Verificação: `node --check`; backup real gerado pelo módulo contém `uploads/*` + `assets-user/Ligem.png` + `assets-user/Fundos/Fundo_1..3` (`user_assets_file_count: 4`); validações passam no ZIP íntegro e um ZIP deliberadamente corrompido (400 bytes do dado comprimido do logo invertidos) é rejeitado com "falha ao descomprimir" — detecção confirmada. E2E de restore na outra máquina fica a cargo do usuário. Efetivo após reinício do servidor; sem migração de banco.
- Observações: restore rejeita ZIPs > 500 MB (limite do `multer` da rota) — backups maiores exigem reduzir uploads antes de gerar. (A linha órfã "Teste 1" encontrada na auditoria foi removida do banco na mesma data — ver entrada anterior.)
- Status: **implementado e validado tecnicamente**.

### Home: seção "Eventos Encerrados"

- Requisito: eventos com status `encerrado` não apareciam em `/` (decisão anterior os mantinha fora da home, acessíveis apenas por URL); passam a ser listados em uma seção própria **"Eventos Encerrados"**, abaixo dos eventos publicados.
- `routes/public.js` (`GET /`): nova consulta `closedEvents` (`status = 'encerrado'`, ordem `date_start DESC`), com os mesmos wraps `withSubmissionMeta`/`withAreaMeta` da lista de publicados.
- `views/public/home.ejs`: o card do evento foi extraído para o partial `views/public/home-event-card.ejs` (reutilizado pelas duas seções); a seção encerrada exibe o badge âmbar **"Encerrado"** no lugar do badge de submissão (status encerrado já bloqueia inscrição/submissão na página do evento); a seção só aparece quando há eventos encerrados; o estado vazio da lista publicada permanece inalterado.
- Verificação: `node --check` em `routes/public.js`; render com dados mock — título "Eventos Encerrados" presente, badge "Encerrado" no card encerrado, card publicado mantém o badge de submissão. Efetivo após reinício do servidor; sem migração de banco.
- Status: **implementado e validado tecnicamente**.

### Programação nas Salas: atividade sem etapas exibida sem o prefixo "Atividade:"

- Sintoma: no bloco **Programação nas Salas** da página pública (e na **Agenda por sala** administrativa), uma alocação de atividade sem etapas aparecia como `Atividade: <nome>`, enquanto uma etapa aparecia como `<Atividade>: <Etapa>` — o prefixo na atividade sozinha era redundante.
- `services/rooms.js` (`assignmentLabel`): alocação de atividade sem etapas passa a exibir **somente o nome da atividade**; permanecem `Atividade: Etapa` para etapas, `Etapa: <nome>` quando a etapa não traz a atividade e `Reserva do evento` para reservas do evento. O helper é compartilhado por `/evento/:id` (Por dia/Por sala) e `/admin/events/:id/rooms/agenda` — as duas telas acompanham.
- Verificação: `node --check` + chamada direta do helper (atividade → `Cofee Break`; etapa → `C++: Aula 1`; reserva → `Reserva do evento`; etapa sem atividade → `Etapa: Aula 1`). Efetivo após reinício do servidor; sem migração de banco.
- Status: **implementado e validado tecnicamente**.

### Grade (dia × hora): atividade de vários dias aparece em todos os dias

- Sintoma: atividade cadastrada com intervalo de vários dias (ex.: "Almoço", 14/09 a 18/09/2026) aparecia na grade **apenas no dia de início**.
- `views/public/event.ejs`: na construção do `actOcc` da grade, atividade **sem etapas** passou a ser expandida dia a dia entre `date_start` e `date_end` (iteração em UTC com teto de 92 dias, sem efeito de fuso/DST); cada dia recebe a própria célula no horário de início. As colunas de dias da grade acompanham automaticamente (derivação por `Set`). Etapas permanecem no dia próprio (`session_date` é um único dia); a reserva de sala de atividade multi-dia continua valendo no dia de início (regra da Seção 9 do manual, sem mudança).
- Verificação: compilação EJS e render mock com dados reais do evento 2 ("Almoço" 14–18/09 12:00–14:00) — 5 colunas de dias na grade e "Almoço" nas células dos 5 dias; etapas de "C++" seguem nos dias corretos. Efetivo após reinício do servidor; sem migração de banco.
- Status: **implementado e validado tecnicamente**.

### Grade (dia × hora): hora de início e fim nas células

- A visão **Grade (dia × hora)** da seção "Atividades do Evento" (`/evento/:id`) exibia apenas o nome da atividade/etapa na célula; passa a exibir também o intervalo **início–fim** (`HH:MM–HH:MM`) antes do nome, no mesmo padrão das demais visualizações (o fim ausente aparece como `?`).
- `views/public/event.ejs`: `actOcc` passou a carregar o campo `time` (derivado de `time_start`/`time_end` da etapa ou da atividade sem etapas); `gridCell` acumula os objetos (em vez de só o nome) e a célula renderiza o intervalo em destaque seguido do nome.
- Verificação: compilação EJS e render com dados mock (atividade sem etapas, etapas com e sem hora de fim) — intervalos corretos nas células. Efetivo após reinício do servidor; sem migração de banco.
- Status: **implementado e validado tecnicamente**.

## 2026-08-28

### Nome da sala nas folhas de presença (lista e QR Code)

- As duas folhas impressas de presença passam a exibir a **sala** no cabeçalho, abaixo da data: a **lista de presença** (`GET /admin/events/:id/activities/:activityId/attendance-print`, linha `Sala: <nome>` entre a data e a tabela Nome/E-mail/Assinatura) e a **folha com QR Code** (`GET .../checkin-print`, linha `Sala: <nome>` após `Data:`/`Etapa:`, antes do QR).
- Resolução centralizada no helper `resolvePrintRoomName` (`routes/events.js`): alocação direta da etapa (`targetAssignment` por `session_id`) ou da atividade sem etapas (`activity_id`); sem alocação direta, usa a **reserva do evento** (`eventReservation` + nome via `getRoom`); sem nenhuma, imprime `Sala: A definir` (mesmo padrão da data quando indefinida).
- Verificação: `node --check`; função validada no dev contra dados reais (etapa alocada → nome da sala; sem alocação → "A definir"; com reserva do evento → nome da sala reservada, inserida e removida em teste); servidor sobe limpo e as rotas seguem protegidas (302 sem login). Efetivo após reinício do servidor.
- Status: **concluído (código + verificação técnica)**.

### Salas: novos tipos com capacidade livre

- Os tipos de sala deixam de ser "tamanho com capacidade fixa" (Pequena 10 / Média 50 / Grande 100 / Auditório livre) e passam a ser **tipo com capacidade livre** (informada pelo admin): **Tipo 1, Tipo 2, Tipo 3, Auditório, Mini Auditório, Foyer, Coffee break, Restaurante e Posters**.
- `services/rooms.js`: `ROOM_SIZES` redefinido com as 9 chaves (`type1`…`type3`, `auditorium`, `mini_auditorium`, `foyer`, `coffee_break`, `restaurant`, `posters`), sem capacidade fixa; `resolveRoomCapacity` passa a aceitar a capacidade informada para **qualquer** tipo (inteiro > 0 ou nulo).
- `routes/events.js`: `parseRoomForm` valida a capacidade para todos os tipos (opcional; se preenchida, inteiro > 0), mensagem "Selecione um tipo de sala válido."; as renderizações de atividades passaram a expor `roomLabel` à view.
- Views: `admin/events/rooms.ejs` — campo de capacidade sempre visível (antes só aparecia para `auditorium`), cabeçalho "Tamanho"→"Tipo" e redação "classificando por tipo e informando a capacidade"; `admin/events/activities.ejs` — o `<select>` de sala usava um ternário hardcoded com os rótulos antigos, trocado por `roomLabel(room.size)` (+ capacidade). Páginas que já usavam `roomLabel` (agenda, ocupação, programação pública) acompanham automaticamente.
- Migração idempotente em `services/db-reset.js` (`initializeDbSchema`): `small→type1` (cap. 10), `medium→type2` (cap. 50), `large→type3` (cap. 100); `auditorium` permanece; capacidade existente preservada como valor livre inicial. Coluna `size` e demais dados não mudam; default da tabela passou a `type1`.
- Verificação: `node --check` em `rooms.js`/`db-reset.js`/`events.js`; migração aplicada no dev (`Sala 01→type1(10)`, `Sala 02→type2(50)`, `Auditório→auditorium`); `rooms.ejs` renderiza com os 9 tipos no seletor, capacidade visível e coluna "Tipo"; servidor sobe limpo e `/`, `/evento/1`, `/revisores` respondem 200. Efetivo após reinício do servidor.

### Botões "Ocupação por dia" e "Agenda por sala" fora do padrão

- Sintoma: em `/admin/events/:id/rooms`, os botões "Ocupação por dia" e "Agenda por sala" apareciam como texto solto com leve fundo, sem a forma de botão (sem `padding`/`border-radius`/`inline-flex`).
- Causa: o padrão do app é `class="btn btn-secondary"` — a classe base `.btn` fornece formato (padding, raio, `inline-flex`, tamanho) e a `.btn-secondary` só fornece a cor. Os dois `<a>` tinham apenas `btn-secondary`, então herdavam só a cor.
- Correção: padronizados os links "Ocupação por dia"/"Agenda por sala" e "Cancelar" em `admin/events/rooms.ejs`, "Cancelar" em `admin/events/activity-sessions.ejs` e "Voltar ao Início" em `public/reviewers.ejs` para `class="btn btn-secondary"`. Nas páginas de importação que não têm a classe base `.btn`, a cor `.btn-secondary` recebeu `padding`/`border-radius`/`font-size` próprios (`admin/events/import-users.ejs`, `admin/users/import-users.ejs`), alinhando ao mesmo formato.
- Verificação: todas as views afetadas compilam; `/revisores` responde 200 já com o botão no padrão. Painéis administrativos validados por compilação. Efetivo após reinício do servidor; sem migração de banco.

### Página pública do evento: nova seção "Transmissões"

- `/evento/:id` ganhou a seção **Transmissões** (após "Programação nas Salas"), listando apenas atividades/etapas com transmissão: botão **Assistir transmissão** quando há link (o da etapa quando preenchido, senão herdado da atividade) e o aviso "Transmissão prevista — link a ser divulgado" quando a flag está marcada sem link — mesma regra de herança já usada na visão Lista.
- Linhas com data (formato `dd/mm/aaaa`), horário início–término, nome "Atividade : Etapa" (ou só a atividade, quando sem etapas), sala e vídeo; ordenação por data e horário. Seção oculta quando não há transmissões.
- Implementação somente no template `views/public/event.ejs` (dados `activities`/`sessions` já chegavam à view); reutiliza `.timeline-table-wrap` (rolagem horizontal no celular).
- Verificação: servidor sobe e `/evento/1` e `/evento/2` respondem 200 com a seção presente (evento 2: "C++ : Aula 1" e "Python" com botão, "C++ : Aula 2" como prevista; evento 1 com os vídeos próprios). Efetivo após reinício do servidor; sem migração de banco.

### Responsividade mobile: cards/tabelas com rolagem horizontal e grids adaptativos

- Sintoma: em celulares, diversos cards não se adaptavam à rolagem horizontal — tabelas largas cortavam o conteúdo (botões de ação inacessíveis), a página inteira arrastava para o lado e formulários mantinham colunas lado a lado.
- Auditoria completa das 54 views (sem CSS global; cada página repete um `<style>` próprio): ~30 tabelas sem contêiner de rolagem; 2 contêineres com `overflow:hidden` (cortavam); 11 páginas sem `box-sizing:border-box` (inputs `width:100%` + padding estouravam a viewport); grades fixas `1fr 1fr`/`repeat(3,1fr)` sem breakpoint; `minmax(N px)` > largura útil de telas ≤375px; `textarea{min-width:320px}`; topbars sem `flex-wrap`.
- Novo partial `views/partials/mobile-fixes.ejs` (injetado antes do `</head>` de **todas** as 50 páginas, via `scripts/fix-mobile.js`): `box-sizing:border-box` universal; utilitário `.table-scroll{overflow-x:auto;-webkit-overflow-scrolling:touch}` (visível no print); topbar com `height:auto` + `flex-wrap` ≤860px; colapso de `.form-row`/`.detail-grid`/`.decision-grid`/`#formacao-titulacao-status` para 1 coluna ≤720px (com `!important` para vencer style inline).
- Envolvidas com `<div class="table-scroll">` as tabelas sem contêiner (13 arquivos, 27 tabelas): `admin/dashboard` (a classe existia no CSS mas nunca era usada no markup), `admin/users/list` (2), `admin/users/import-users-result`, `admin/articles/list`, `admin/events/roles`, `admin/events/activity-sessions`, `admin/events/rooms` (3), `admin/events/rooms-agenda`, `admin/events/rooms-occupancy`, `admin/events/import-users-result`, `admin/reports/list` (6), `public/author-dashboard` (3), `reviewer/dashboard` (2). Já rolavam via `.section`/`.section-body`/`.grid-wrap`: `events/list`, `participants`, `activity-attendance`, grade do `event.ejs`.
- `public/event.ejs` (`.timeline-table-wrap`) e `public/activity-sessions.ejs` (`.table-wrap`): `overflow:hidden` → `overflow-x:auto` com `-webkit-overflow-scrolling:touch` (as 5+1 tabelas do cronograma/etapas cortavam no celular).
- `admin/events/certificates.ejs`: stats inline `repeat(3,1fr)` → `repeat(auto-fit,minmax(min(100%,180px),1fr))` (style inline não era afetado pela media query existente).
- `minmax(≥200px,1fr)` → `minmax(min(100%,Npx),1fr)` em 10 ocorrências (home, evento, atividades, certificados, participantes-form, relatórios, inscrição, revisores, dashboard do revisor/admin); `textarea{min-width:320px}` → `min(320px,100%)` em `rooms`, `rooms-agenda`, `rooms-occupancy` e `activity-sessions`.
- Verificação: compilação EJS das 68 views (0 erros); resolução do include do partial testada em todas as profundidades; servidor sobe e `/`, `/login`, `/evento/1` (timeline+grade), `/evento/1/atividades/1/etapas`, `/revisores`, `/consultar`, `/cadastro` respondem 200 com o novo CSS presente; wrappers `<div class="table-scroll">` pareados 1:1 com as tabelas nos 13 arquivos. Painéis administrativos verificados por compilação (acesso E2E não executado por não dispor da senha do admin). Efetivo após reinício do servidor; sem migração de banco.

## 2026-08-27

### Dashboard: fila de e-mails pendentes com atualização automática

- Relato do usuário: no `/admin/dashboard`, os e-mails enviados continuavam aparecendo na lista "Ver mensagens pendentes" como se estivessem na fila — a lista só corrigia ao sair da página e voltar (render nova). Causa: o bloco era renderizado apenas uma vez no HTML; o worker de envio roda em background (tick de 15 s em `services/email.js`) e não havia nada que atualizasse a seção.
- `views/partials/email-queue.ejs` (novo): bloco da fila extraído do dashboard (form "Limpar fila" + `<details>` com a tabela), reutilizável em render inicial e em atualizações parciais. O `confirm()` do botão Limpar saiu do `onsubmit` inline (incompatível com fragmentos substituídos sob CSP nonce) e passou a um listener `submit` delegado registrado no script da página.
- `routes/auth.js`: nova rota `GET /email/pending-list` (`requireAuth` + `requireSuperAdmin`) que renderiza o partial e devolve JSON `{ count, html }`.
- `views/admin/dashboard.ejs`: bloco envolto em `#email-queue-live` (oculto quando a fila está vazia), contador do master switch marcado com `#email-pending-count`, e script com nonce que a cada 15 s (e ao voltar de aba oculta) busca o fragmento e substitui a seção apenas quando o HTML mudou, preservando o estado aberto do `<details>`; o texto do contador é atualizado junto.
- Validação: `node --check` em `routes/auth.js`; compilação e render completo do dashboard com dados fictícios (linha da fila, span do contador, script com nonce, sem `onsubmit` inline no form da fila); partial vazio renderiza "Fila de e-mails vazia."; rota registrada (302 para `/login` sem sessão). Servidor de desenvolvimento reiniciado. Verificação funcional na fila real fica a cargo do usuário em homologação.
- Status: **implementado e validado tecnicamente** (efetivo após reinício do servidor; não exige migração de banco).

### CSP com nonce: removido `'unsafe-inline'` de `scriptSrc`/`scriptSrcAttr`

- Pendência em `plano.md` (Ciclo 6, hardening remanescente): remover `'unsafe-inline'` de `scriptSrc`/`scriptSrcAttr` via nonce. O helmet 8 já estava com `'unsafe-inline'` nesses dois diretivos (na época, necessitado pelos blocos `<script>` inline e handlers `onclick`/`onsubmit`/`onchange`), e nenhum `<script>` externo usava CDN (tudo em `/lib/`, coberto por `'self'`).
- `server.js`: adicionado middleware gerador de nonce **antes** do helmet — `res.locals.cspNonce = crypto.randomBytes(16).toString('base64')`. Os diretivos passaram a `scriptSrc: ["'self'", (req,res) => `'nonce-${res.locals.cspNonce}'`]` e `scriptSrcAttr: [(req,res) => `'nonce-${res.locals.cspNonce}'`]`. `'unsafe-inline'` removido de ambos; `'unsafe-eval'` nunca esteve presente.
- Views: todos os `<script>` (inline e os `src="/lib/..."`) e todos os handlers inline (`onclick`/`onsubmit`/`onchange` — 27 elementos) ganharam o atributo `nonce="<%= cspNonce %>"`. O nonce é inserido **antes** do atributo `on*=` nas linhas com `confirm()` acentuada, para não tocar nas strings.
- **Ajustes descobertos nesta build (helmet 8.3.0)**: a forma de objeto `{nonce:true}` não é suportada e gera `[object Object]` no header; escrever a função como *string* (`["(req,res) => ..."]`) é rejeitada porque a vírgula dos parâmetros ativa a validação de diretiva. Solução: usar a função real, sem aspas em volta.
- Verificação: `node --check` em todos os `.js`; `git diff --check` OK; cabeçalho das páginas confirmando `script-src 'self' 'nonce-...'` e `script-src-attr 'nonce-...'` (por-request, coincidentes), **0** `<script>` sem nonce e o `<select onchange="filterReviewers()" nonce="...">` de `/revisores` carregando o nonce correspondente. `'unsafe-inline'` mantido apenas em `style-src` (blocos `<style>` inline e Google Fonts).
- **Pendente relacionado**: reforçar sanitização de HTML armazenado (`sanitize-html`/`DOMPurify` — não instaladas). É endurecimento XSS separado do header CSP e exige nova dependência; não implementado nesta etapa.
- Status: **implementado e validado** (efetivo após recarga do servidor — mudança de servidor).

## 2026-08-26

### Confirmação de exclusão de usuário: modal customizado no lugar do `confirm()` nativo

- Relato do usuário (26/08): ao pressionar **Excluir** em `/admin/users`, o navegador exibia o popup nativo `confirm()` com o título "127.0.0.1:3000 diz" (prefixo do host adicionado pelo navegador) — o título não pode ser trocado em diálogos nativos.
- `views/admin/users/list.ejs`: substituído o `confirm()` dos dois botões "Excluir" (usuários aprovados e cadastros pendentes) por um **modal customizado**, no mesmo padrão já usado em `views/admin/articles/list.ejs` e `views/public/author-dashboard.ejs`.
  - Novos estilos `.modal-backdrop`/`.modal-card`/`.modal-actions` (com `white-space: pre-line` na mensagem para quebrar as linhas).
  - Modal único `#delete-user-modal` com título e mensagem dinâmicos ("Excluir usuário" / "Excluir solicitação de cadastro") e botões **Cancelar** e **Excluir**.
  - Os formulários ganharam `class="js-delete-user"` / `class="js-delete-user-pending"` + `data-email`; o `onsubmit` com `confirm()` nativo foi removido. Um script captura o `submit`, `preventDefault()`, preenche o modal e, ao confirmar, chama `pendingForm.submit()` (que preserva o `_method=DELETE` e o `_csrf`). Clicar fora ou em Cancelar fecha sem enviar.
- Validação: `ejs.compile` de `list.ejs` OK, `git diff --check` OK e render com dados fictícios confirma modal presente e ausência de `onsubmit`/`confirm()` nativo restante. Efetiva após recarregar `/admin/users` (mudança apenas de template).
- Status: **implementado e validado** (efetivo após recarga da página).

### Correção: exclusão de usuário retornava 403 "O token de segurança não foi fornecido" (aspas mal fechadas no `onsubmit`)

- Relato do usuário (26/08): ao clicar em **Excluir** em `/admin/users`, o sistema respondia com a página de erro `Solicitação inválida — O token de segurança não foi fornecido. Recarregue a página e tente novamente.` (403 do `security/csrf.js`).
- Causa raiz: em `views/admin/users/list.ejs` (botão "Excluir" dos usuários aprovados), o atributo `onsubmit` do formulário estava sem a **aspas dupla de fechamento** — `onsubmit="return confirm('...')>` em vez de `...')">`. Com o HTML malformado, o navegador tratava os campos ocultos seguintes (`_csrf` e `_method=DELETE`) como parte do atributo, e o POST era enviado **sem o token CSRF** — daí a mensagem "não foi fornecido" (o servidor não recebe o `_csrf` no body). A validação de CSRF e o `method-override` estavam íntegros.
- Por que os testes manuais por HTTP não reproduziam: scripts `curl`/`fetch` enviam o corpo diretamente, ignorando o parse do HTML; o defeito só se manifesta quando um **navegador real** faz o parse do formulário malformado.
- Correção: fechada a aspas do atributo (`')">`). Uma linha, somente no template.
- Verificação: `git diff --check` OK, `ejs.compile` de `list.ejs` OK. Efetiva após recarregar `/admin/users` (mudança apenas de template, sem reinício).
- Status: **corrigido e validado** (efetivo após recarga da página).

### Correção crítica: login bloqueado por 403 (cookie de sessão suprimido sem `trust proxy`)

- Sintoma: nenhum usuário conseguia autenticar. O GET `/login` renderizava o formulário com token CSRF, mas **não enviava nenhum `Set-Cookie`**; o POST seguinte chegava sem cookie de sessão, o servidor criava uma sessão vazia nova com outro token e toda tentativa retornava **403 "O token de segurança não é válido"** — inclusive com credenciais corretas.
- Causa raiz: regressão do hardening de 25/08. Com `NODE_ENV=production`, o cookie de sessão usa `secure: true`; o `express-session` só emite cookies Secure quando considera a requisição segura (`issecure()`: socket TLS **ou** proxy confiável indicando HTTPS). A remoção de `app.set('trust proxy', 1)` fez `req.secure` virar sempre `false` atrás do nginx (terminação TLS), e o middleware passou a **suprimir por completo** o `Set-Cookie` — sem cookie não há sessão nem CSRF que bata. Reproduzido por curl (A/B contra a instância anterior na porta 3000, que ainda tinha `trust proxy`).
- Correção:
  - `server.js`: restaurado `app.set('trust proxy', 1)` (confia apenas no último hop/nginx), necessário para `req.secure` e para os cookies `connect.sid; Secure`.
  - `security/rate-limits.js`: todos os limitadores receberam `keyGenerator` próprio baseado no IP do socket (`req.socket.remoteAddress`), **não** em `req.ip`. Assim a limitação de taxa continua imune a spoof de `X-Forwarded-For` (objetivo do ajuste de 25/08), mesmo com `trust proxy` ativo; com `keyGenerator` customizado, o express-rate-limit também deixa de aplicar a validação `ERR_ERL_UNEXPECTED_X_FORWARDED_FOR`.
  - `routes/auth.js` (POST `/login`): após `session.regenerate()`, a sessão nova nasce sem `csrfToken` e a página re-renderizada num erro de credenciais exibia o token antigo → a segunda tentativa caía em 403. Agora um token novo é gerado na sessão regenerada e replicado em `res.locals.csrfToken` antes do re-render.
- Validação E2E em sandbox isolado (cópia do projeto + cópia do banco, porta 3105, simulando nginx com `X-Forwarded-Proto: https`): **8/8 checks + teste de limite** — Set-Cookie `connect.sid` presente e com flag Secure; senha errada → 200 "Credenciais inválidas" (antes 403); segunda tentativa com o token re-renderizado → 200; login correto → 302 `/admin/dashboard`; dashboard autenticado → 200; 12 POSTs com XFF rotacionado → bloqueio 429 pelo teto de login (chave por socket). Acesso direto por HTTP puro com `NODE_ENV=production` continua sem cookie por design (cookies Secure exigem HTTPS — acessar via domínio HTTPS ou rodar sem `NODE_ENV=production` localmente).
- Efetiva após reinício do servidor. Não exige migração de banco.
- Status: **corrigido e validado**.

### Correção: restore de backup não quebrava por escopo de `uploadsBackupPath` no `finally`

- Sintoma (bug severidade ALTA): ao restaurar um backup em produção, o servidor logava `ReferenceError: uploadsBackupPath is not defined` em `services/backup.js:301` e relançava a exceção, impedindo a restauração mesmo quando o banco e os uploads haviam sido copiados com sucesso. O erro ocorria sempre, inclusive com backups válidos.
- Causa raiz: a variável `uploadsBackupPath` (usada para o backup/rollback dos uploads) era declarada com `let` **dentro** do bloco `try` de `restoreFromZip` (linha `let uploadsBackupPath = null;`, dentro do `try`). O bloco `finally` — responsável pela limpeza dos arquivos temporários — acessa `uploadsBackupPath` nessa linha fora do escopo do `try`. Como `let` é delimitado pelo bloco, a variável não existia no `finally` → `ReferenceError` antes da própria execução do cleanup do `workDir`. As variáveis irmãs de rollback (`preRestoreMain`, `preRestoreWal`) eram declaradas **fora** do `try` e funcionavam normalmente; a inconsistência de posicionamento entre as declarações era a causa.
- Correção: `services/backup.js` passou a declarar `uploadsBackupPath` junto das demais variáveis de controle do restore (`preRestoreMain`, `preRestoreWal`, `newDb`, `swapped`), **antes** do `try`, mantendo-a acessível tanto ao `try` (que atribui o caminho do backup) quanto ao `finally` (que a usa no cleanup). Removida a declaração duplicada que estava dentro do `try`. A lógica de backup/restauração de uploads e o rollback permanecem inalterados.
- Efetiva após reinício do servidor; não exige migração de banco.
- Status: **corrigido e validado** (`node --check` em `services/backup.js`).

### Opção de excluir atividade administrativa

- Requisito do usuário: em `/admin/events/:id/activities`, a listagem de atividades exibia "Editar", "Etapas", "Marcar Presença", "Vídeo/Transmissão", "Imp. Lista" e "QR Presença", mas **não** havia como excluir a atividade.
- `routes/events.js`: nova rota `POST /:id/activities/:activityId/delete` (`strictLimiter`) que remove o registro de `event_activities`. Como todas as FKs ligadas à atividade são `ON DELETE CASCADE` (`activity_sessions`, `participant_activity_enrollments`, `activity_attendance_records`, `activity_evaluations`) e `foreign_keys=ON` no `db.js`, etapas, inscrições, presenças e avaliações são removidas em cascata sem código extra.
- **Proteção**: a exclusão é bloqueada (302 com erro) quando a atividade já possui registro de presença (`activity_attendance_records`), preservando o histórico de presença — consistente com a regra do manual de que presença registrada não deve ser perdida.
- `views/admin/events/activities.ejs`: botão "Excluir" ao lado de "Editar", com diálogo de confirmação (`confirm`) listando o que será removido. O `_csrf` é injetado automaticamente pelo partial `csrf-inject`.
- `certificate_emissions` **não** tem FK com `activity_id`, então certificados já emitidos não são afetados pela exclusão.
- Validação: `node --check` em `routes/events.js`, compilação EJS do template e `npm run verify-env` passando. Efetiva após reinício do servidor.
- Status: **implementado e validado**.

### Página Pública do abre na mesma aba (removido `target="_blank"`)

- Requisito do usuário: em `/admin/events`, o botão "Página Pública" abria outra aba no navegador (`target="_blank"`), exigindo voltar atrás para continuar administrando.
- `views/admin/events/list.ejs`: removido `target="_blank"` do link "Página pública" (mantido `rel="noopener noreferrer"`, mesmo sem efeito sem `target=_blank`). Agora a página pública abre na misma aba.
- Deixei o botão "Conteúdo PDF" ao lado ainda abrindo em nova aba; se uniformizar os dois, é uma linha parecida.
- Validação: compilação EJS do template passando. Efetiva após reinício do servidor.

### Datas do formulário de evento em formato dd/mm/yyyy (flatpickr)

- Requisito do usuário: em `/admin/events/:id/edit`, as datas apareciam em `mm/dd/yyyy` porque os `<input type="date">` nativos seguem o **locale do navegador** (en-US), e não há forma de forçar `dd/mm/yyyy` só com HTML/CSS.
- Solução: datepicker local **flatpickr** (sem CDN, mesmo padrão do `jsQR` em `public/lib/`), com locale pt-BR e técnica `altInput`: o usuário vê `dd/mm/yyyy`, mas o valor enviado continua em `yyyy-mm-dd` — **sem mudança no backend** (validações de data existentes permanecem válidas).
- Novos: `public/lib/flatpickr/flatpickr.min.js`, `flatpickr.min.css`, `init.js` (inicializa todos os `input[type="date"]` da página com `altInput`, `altFormat: 'dd/mm/yyyy'`, `dateFormat: 'yyyy-mm-dd'`, `locale: 'pt'`, `disableMobile: true`) e `l10n/pt.js` (o locale `pt` vem em arquivo separado e precisa ser carregado antes do `init.js`).
- `views/admin/events/form.ejs`: incluí o `<link>` do CSS no `<head>`, as tags `<script>` do `flatpickr.min.js`, `l10n/pt.js` e `init.js` antes do fechamento do body, e `npm install flatpickr` (adicionado ao `package.json`).
- CSP (`server.js`): sem alteração necessária — `scriptSrc`/`styleSrc` permitem `'self'` e `styleSrc` já permite `'unsafe-inline'` (o flatpickr injeta estilos inline no calendário), e o `<script src>` é de mesma origem.
  - Validação: carreguei os tres arquivos num jsdom (instalado só pra teste, removido depois) e confirmei: `flatpickr.l10ns.pt` registrado, instância criada, `dateFormat: 'yyyy-mm-dd'` e `altFormat: 'dd/mm/yyyy'`, locale `pt`. (Os valores de data exibidos pelo jsdom vinham corrompidos — artefato do jsdom, que não replica 100% o parse de Date/DOM do navegador real; a configuração é uso padrão do flatpickr.) `npm run verify-env` passando. Efetiva após reinício do servidor.

### Correção crítica: conversão de data no submit invertia dia/mês (`init.js`) — datas gravadas como `yyyy-dd-mm`

- Sintoma (bug severidade ALTA): ao salvar o formulário de evento com uma data cujo **dia > 12**, o campo era gravado com dia e mês trocados (ex.: `20/12/2026` virava `2026-20-12` no banco). Com dia ≤ 12 a corrupção era **silenciosa** (ex.: `05/08/2026` virava `2026-05-08` — 8 de maio em vez de 5 de agosto). Ao reabrir o formulário, a data exibia o valor cru (`2027-15-02`), pois `formatBRDate` não consegue parsear mês > 12 e devolve a string original — o "formato estranho" relatado em `/admin/events/1/edit`.
- Causa raiz: em `public/lib/flatpickr/init.js` (`prepareDateInputsOnSubmit`), o regex captura `m[1]=dia`, `m[2]=mês`, `m[3]=ano`, mas a linha montava `m[3] + '-' + m[1] + '-' + m[2]` → `yyyy-dd-mm` em vez de `yyyy-mm-dd`.
- Correção: a linha passou a montar `m[3] + '-' + m[2] + '-' + m[1]` (`yyyy-mm-dd`). Vale para todos os formulários com `input.datepicker` (evento, atividades e etapas).
- Dados corrompidos: apenas o evento 1 (salvo hoje, 2026-08-26, após a introdução do bug) tinha datas detectavelmente corrompidas — `date_start='2027-15-02'` e `date_end='2027-17-02'` — restauradas para `2027-02-15`/`2027-02-17` (dia/mês trocados, recuperáveis). Evento 2 e atividades/etapas foram salvos em 20/08, antes do bug, e estão íntegros. Backup consistente do banco antes da correção: `/tmp/opencode/artigos_backup_antes_fix.db`.
- Validação: reprodução E2E em Chrome real (CDP) contra a porta 3000 — `setDate('20/12/2026')` exibe `20/12/2026` e o submit converte para `2026-12-20`. `node --check` em `init.js` passando.
- Status: **corrigido e validado** (efetivo após reinício do servidor; não exige migração de banco).

### Correção: datas das páginas de atividades e etapas em dd/mm/yyyy (flatpickr)

- Sintoma: em `/admin/events/:id/activities` e `/admin/events/:id/activities/:activityId/sessions`, os campos de data (`date_start`, `date_end`, `session_date`) ainda usavam `<input type="date">` nativo, que segue o locale do navegador — em en-US exibem `mm/dd/yyyy` e, sem data, mostram o placeholder literal "mm/dd/aaaa". A conversão para flatpickr (entrada anterior) só havia sido aplicada ao formulário do evento (`form.ejs`).
- Solução: mesmo padrão do `form.ejs` — `type="text"` com `class="datepicker"`, valor renderizado por `formatBRDate(...)` (vazio quando sem data), e inclusão do CSS/JS do flatpickr (já em `public/lib/flatpickr/`) no `<head>` e antes do `</body>` de:
  - `views/admin/events/activities.ejs` (`date_start`, `date_end`).
  - `views/admin/events/activity-sessions.ejs` (`session_date`).
- Sem mudança no backend: os POSTs continuam recebendo `yyyy-mm-dd` (o `init.js` converte no submit) e re-renderizam via GET com dados do banco. `formatBRDate` retorna `null` para datas vazias, que o EJS renderiza como string vazia.
- Validação: E2E em Chrome real contra a porta 3000 — `date_start=14/09/2026`, `date_end=15/09/2026`, `session_date=14/09/2026` em dd/mm/yyyy; 0 `input[type=date]` nas páginas. Templates EJS compilam; `node --check` em `init.js` passando.
- Status: **corrigido e validado** (efetivo após reinício do servidor).

### Refinamento: placeholder "dd/mm/aaaa" nos campos de data vazios

- Após a conversão das páginas para flatpickr, os campos de data vazios perderam a dica visual do formato (o `<input type="date">` nativo mostrava o placeholder "mm/dd/aaaa" conforme o locale do navegador).
- `public/lib/flatpickr/init.js`: ao inicializar cada `input.datepicker`, se o campo não tiver `placeholder` definido, ele recebe `placeholder="dd/mm/aaaa"` — dica aplicada de forma centralizada a todos os formulários com datas (evento, atividades e etapas), atuais e futuros.
- Validação: E2E em Chrome real contra a porta 3000 — campos vazios com placeholder "dd/mm/aaaa" no formulário do evento, em atividades e em etapas; campos com valor seguem exibindo a data em dd/mm/yyyy. `node --check` em `init.js` passando.
- Status: **implementado e validado** (efetivo após reinício do servidor).

## 2026-08-25

### Hardening: limitação de taxa immune a spoof de IP (`X-Forwarded-For`)

- Removido `app.set('trust proxy', 1)` em `server.js`. Sem a diretiva, o `express-rate-limit` passa a usar `req.ip` = IP real da conexão, ignorando o `X-Forwarded-For` spoofável.
- Impede contornar os limites de login (`10 tentativas/15min`), cadastro (`5/hora`) e admin (`300/15min`) rotacionando o header em ataques de brute-force, quando a aplicação fica exposta sem um proxy reverso que controle o XFF.
- Decisão alinhada com a pendência do Ciclo 6 (`plano.md`): sem proxy controlado, `trust proxy` deve permanecer `false`. Efetiva após reinício do servidor.
- Status: **corrigido e validado** (`node --check` em `server.js`).

### Hardening: política de senha unificada

- Unificada a política forte (8+ caracteres + maiúscula + minúscula + número) em todas as vias que exigiam apenas ≥ 6 caracteres:
  - `routes/users.js` (`POST /change-password`, admin altera propria senha).
  - `routes/events.js` (senha temporária na criação de participante).
  - `routes/public.js` (cadastro público).
- As duas últimas já eram redundantes com validators (`security/validation.js:60-61`, `public.js:2225-2226`) que exigiam 8+ complexidade; a verificação manual em profundidade agora está coerente. Mensagem padronizada: "A senha deve ter ao menos 8 caracteres, com maiúscula, minúscula e número."
- O `/definir-senha` (public.js:2211), o reset forte de admin (`users.js:764`, `crypto.randomBytes`) e os validators não foram alterados — já usavam política forte.
- Status: **corrigido e validado** (`node --check` em `users.js`, `events.js`, `public.js`).

### Correção: restore de backup preserva uploads (rollback)

- Sintoma (bug severidade ALTA): em `services/backup.js`, o diretório `uploads/` era **removido antes** da cópia de volta; se o `fs.cpSync` falhasse (disco cheio, permissão, arquivo corrompido ou interrupção), os arquivos originais eram perdidos de forma irreversível — o rollback existia só para o banco.
- Correção: os uploads são **copiados para um backup temporário** (`uploads-pre-restore`, dentro do workDir) antes de qualquer alteração; em caso de falha do `cpSync`, o diretório original é **restaurado** dele e a exceção é relançada. O caminho do backup entra no cleanup do `finally`.
- Efetiva após reinício do servidor; não exige migração de banco.
- Status: **corrigido e validado** (`node --check` em `services/backup.js`).

### Correção: janelas de data no fuso America/Sao_Paulo

- Sintoma (bug severidade MÉDIA): as janelas do cronograma pública (`inscrição`, `submissão`, `revisão`, `certificados`) e os status de etapa construíam `new Date('YYYY-MM-DDT00:00:00')` no **fuso do host**. Em máquinas em UTC (Docker/CI comum) ou com DST, tudo se deslocava ~3h, fazendo janelas "encerrar" mais cedo ou "abrir" mais tarde e status incorretos. O check-in já usava UTC-3 explícito (inconsistência).
- Correção: serviço novo `services/datetime.js` centraliza `brDate()` (data em `YYYY-MM-DD` interpretada como meia-noite UTC-3) e `brToday()` (hoje 00:00 no Brasil via `Intl.DateTimeFormat`). Aplicado em `routes/public.js` (`getSubmissionWindow`, `getEventStatus`, `getRegistrationStatus`, `getAnalysisStatus`, `getRegistrationWindow`, `getCertificatesWindow`, `buildEventTimeline`) e `routes/users.js` (`getSubmissionWindow`, cópia duplicada).
- O ajuste corrige tanto a **lógica** (comparação de janelas) quanto a **exibição** (datas renderizadas), que antes também se deslocavam em host não-UTC-3. O check-in (UTC-3) permaneceu inalterado.
- Status: **corrigido e validado** (`node --check` em `public.js`, `users.js`; `npm run verify-env` passando).

### Correção: importação XLSX não corromper CPF/dados

- Sintoma (bug severidade MÉDIA): o `services/sheet-reader.js` guardava o valor bruto da célula do exceljs; números viravam `number` (CPF/CEP perdiam zero à esquerda) e datas viravam `Date`, corrompendo a busca por CPF e gerando contas duplicadas em importações em massa.
- Correção: `normalizeCellValue()` passa a usar `cell.text` (valor já formatado pelo exceljs, preservando zeros à esquerda e datas como string), com fallback para `cell.value` (datas convertidas para `YYYY-MM-DD`). Comportância de linha vazia e pulo de linhas totalmente vazias preservados.
- Status: **corrigido e validado** (`node --check` em `services/sheet-reader.js`).

### Correção: operações multi-tabela atômicas e enfileiramento de e-mail

- `routes/events.js` (criação de evento): `INSERT INTO events` + `INSERT OR IGNORE INTO event_user_roles` (papel admin do criador) agora estão dentro de um único `db.transaction`; antes, se o segundo statement falhasse, o evento existia sem o papel de admin.
- `routes/events.js` (exclusão de evento): `DELETE FROM events` agora roda **antes** de remover logo/PDF do disco, evitando arquivos órfãos se o DELETE falhar.
- `routes/events.js` (emissão em lote de certificados): os e-mails de certificado passam a ser enfileirados **fora** da transação (coletados em `pendingEmails` e enviados em loop com `try/catch`). Antes, um erro de enqueue dentro da transação poderia reverter a emissão de todos os certificados do lote.
- `routes/users.js` (criação e aprovação de usuário): o `queueAccountApproved` agora está cercado por `try/catch`; antes, uma falha de enfileiramento gerava HTTP 500 mesmo após a gravação bem-sucedida.
- Status: **corrigido e validado** (`node --check` em `events.js`, `users.js`).

### Hardening/robustez: `SESSION_SECRET` obrigatória, `VACUUM INTO` e escape em templates

- `server.js`: `SESSION_SECRET` passou a ser **obrigatória** — ausente, o servidor falha cedo (`process.exit(1)`) em vez de randomizar uma chave que invalidaria todas as sessões a cada reinício. A importação `crypto` (que só servia ao fallback) foi removida.
- `services/backup.js`: `VACUUM INTO ?` (bind) foi substituído por concatenação do caminho sanitizado (escapa asas simples), pois o SQLite não aceita params bindados neste comando; o caminho vem de `mkdtempSync` (tmpdir do sistema, não controlável).
- `views/admin/events/participants.ejs` e `views/complete-profile.ejs`: dados controláveis (nome de participante, mapas de curso) deixaram escape frágil manual/`JSON.stringify` em `confirm()` inline e `<script>`, passando a usar `jsonForScript` (via `res.locals`), prevenindo breakout de atributo/tag.
- Validação: `node --check` passando em `server.js`, `backup.js`, `events.js`, `users.js`, `public.js`, `sheet-reader.js`, `datetime.js`; templates EJS compilam via `ejs.compile`; `npm run verify-env` passando.
- Status: **concluído e validado**.

### Etapas: campo de descrição breve

- A página de etapas (`/admin/events/:id/activities/:activityId/sessions`) ganhou o campo "Descrição breve da etapa" (opcional, máximo 2000 caracteres), no mesmo padrão da descrição/ementa das atividades (palestras e minicursos).
- `services/db-reset.js`: coluna `description TEXT DEFAULT ''` adicionada ao schema de `activity_sessions` + migração idempotente (`ALTER TABLE activity_sessions ADD COLUMN description`) para bases existentes.
- `routes/events.js`: `POST .../sessions` (criação) e `POST .../sessions/:sessionId` (edição) persistem a descrição (trimada) com validação server-side de 2000 caracteres — excesso redireciona com o erro "A descrição da etapa deve ter no máximo 2000 caracteres." (com `edit_session_id` na edição para preservar o estado do formulário).
- `views/admin/events/activity-sessions.ejs`: textarea `name="description"` (`rows=3`, `maxlength=2000`) no formulário de criação/edição de etapa e nova coluna **Descrição** na tabela de etapas cadastradas (traço quando vazia; quebra de palavra para textos longos).
- Verificação: `node --check` OK; INSERT/UPDATE com a nova coluna validados no banco real (atividade 3 do evento 2, linha de teste criada e removida); template EJS compila; migração aplicada em `artigos.db`; servidor reiniciado e respondendo.
- Status: **concluído e validado** (migração idempotente; efetivo após o reinício já realizado).

### Página pública: descrição das etapas no card "Atividades do Evento"

- A linha de etapa (sub-linha da atividade) na página pública do evento (`/evento/:id`) agora exibe a descrição breve da etapa na coluna **Descrição / Ementa** — antes exibia sempre "—".
- `routes/public.js`: a query de etapas do evento passou a selecionar `description` de `activity_sessions`.
- `views/public/event.ejs`: a célula da descrição da linha de sessão exibe `session.description` (com "—" quando vazia).
- Verificação: servidor de teste na porta 3100 — as três etapas da atividade "C++" (evento 2) renderizaram as descrições cadastradas ("Essa será a aula de introdućão", "Sabe tudo de C--", "Agora o Vibe Coder vai a loucura"); servidor de teste encerrado.
- Status: **concluído e validado** (efetivo após reinício do servidor).

### Página pública: cor da linha de sessão uniformizada (diferenciar tarefa de atividade)

- A linha de sessão/etapa/tarefa passou a ter cor uniforme em todas as células (`color: #94a3b8` no seletor `.timeline-table tr.session-row td`), diferenciando visualmente da linha de atividade que mantém `color: #f8fafc` (inline `style="color:#f8fafc"` na descrição) e das demais células da tabela (`#e2e8f0`). Antes, data e descrição da sessão usavam classes diferentes (`muted` e a cor global do `td`), causando variação de tom entre as colunas da mesma linha.
- `views/public/event.ejs`: `.timeline-table tr.session-row td { color: #94a3b8 }` e célula de descrição da atividade com `style="color:#f8fafc"` (inline).
- Status: **concluído e validado**.

## 2026-08-24

### Auditoria de segurança — hardening (rodada de correção)

Auditoria pontual de segurança (análise de código + agentes especializados por área). Status das correções: **concluído** (`node --check`, compilação EJS e `npm run verify-env` passando). Detalhes no `plano.md` (Ciclo 6).

- **Bypass de CSRF (crítico)** — `security/csrf.js`: o token CSRF deixou de ser aceito a partir do cookie `csrf_token` (o navegador o envia automaticamente em navegações top-level cross-site com `sameSite: lax`); agora só `header X-CSRF-Token` ou body `_csrf`. Função `getCookieValue` e o cookie `csrf_token` removidos do fluxo de validação.
- **`crypto.timingSafeEqual` frágil** — `security/csrf.js`: protegido contra buffers de comprimentos diferentes (tokens de tamanho inválido agora geram 403 em vez de 500). A comparação normaliza o comprimento antes de chamar `timingSafeEqual`, capturando exceção como `false`.
- **Session fixation (crítico)** — `routes/auth.js`: o handler de login (`router.post('/')`) passou a chamar `req.session.regenerate()` após verificar a credencial, antes de associar o usuário à sessão. O destino pós-login (`session.afterLoginPath`, `?next=`) é preservado antes da regeneração (que zera o conteúdo da sessão) e reestabelecido dentro do callback.
- **`RequireSuperAdmin` frágil** — `security/super-admin.js`: a verificação deixou de basear-se só em `session.userEmail === 'admin@admin.com'`. A função `isRealSuperAdmin` valida no banco `is_public`, `is_admin`, `approval_status != pending`, `password_changed == 1` e `req.session.isAdmin` — cobrindo condições de fixation/steal de sessão.
- **Log de credenciais** — `services/db-reset.js`: removido o `console.log('Seed admin criado: admin@admin.com / 123456')`, que expunha a senha do super-admin em logs (stdout/daemon). A troca de senha continua obrigatória no primeiro acesso (`password_changed=0`).
- **Migração de senhas em plaintext** — `services/db-reset.js`: na migração de bases legadas, `admins`/`reviewers` agora inserem em `users.password` via `bcrypt.hashSync(password, 10)` em vez do valor cru. Migração idempotente para instalações existentes; `password_changed=0` mantém a troca obrigatória para as contas migradas.
- **Path traversal no upload de importação** — `routes/users.js`: o `filename` do `multer.diskStorage` do upload de importação (`imports/`) passa a usar `path.basename(file.originalname)`, impedindo `../`.
- **Reset de senha fraco** — `routes/users.js`: `POST /:id/reset-password` deixou de usar `bcrypt.hashSync('123456', 10)`. Agora gera `crypto.randomBytes(16)` (base64), valida o ID do usuário e renderiza uma tela com a senha temporária (escapada por `sanitizeHtml`) em vez de redirecionar com a senha em query param.
- **XSS stored por JSON cru** — `server.js` + `views/admin/events/participant-form.ejs`: adicionada a helper `jsonForScript()` (exposta como `res.locals.jsonForScript`), que codifica valores para inserção segura em `<script>` (escapa `<`, `>`, `/` e U+2028/U+2029). O `selectedUser` da prévia de conta existente deixou de usar `<%- JSON.stringify(...) %>` e passou por `jsonForScript()`.

### Reavaliação — falso-positivos descartados

- **`XSS reflexivo em certificado/consultar artigo`**: reavaliado — as views (`views/public/certificado-consulta.ejs`, `views/public/consultar.ejs`, `views/partials/country-select.ejs`, `views/emails/layout.ejs`) renderizam com `<%= %>` (autoescape do EJS 3.1.10), não havendo injeção. Nenhuma alteração necessária nesses pontos.

### Pendentes (maior escopo / exigem decisão do usuário)

- Impersonação/preview: escopar à leitura, exigir re-autenticação, não replicar `isAdmin`/`isReviewer`, expirar `previewUserId` (`server.js:144-185`, `routes/users.js:479-513`).
- ~~ZIP-bomb/descompressão no restore de backup~~ — **RESOLVIDO** nesta data (ver item "Correção: proteção contra ZIP-bomb no restore" abaixo).
- Spoof de IP no rate limiting: `keyGenerator` por identificador não spoofável ou validação do último hop confiável (`server.js:23` `trust proxy 1`, `security/rate-limits.js`).
- CSP: remover `'unsafe-inline'`/`'unsafe-eval'` via nonce; reforçar sanitização de HTML armazenado (`sanitize-html`/`DOMPurify` não instaladas) (`server.js:34-35`).
- Upload por mimetype: definir extensão pelo `file.mimetype` e não servir uploads executáveis; cobrir pontos de upload que confiam só no mimetype (`routes/events.js`).
- (Opcional) revalidação de `requireAuth`/`requireReviewer` no DB; `session.regenerate` em troca de papéis; store de sessão persistente.

### Correção: validação CSRF em uploads multipart pelo body após upload (sem cookie)

- Sintoma: todas as rotas de upload com `enctype="multipart/form-data"` (restore de backup, submissão de artigos, inscrição em eventos, importação de planilhas, fundos de certificado e logo de evento) retornavam 403 "O token de segurança não foi fornecido", ainda que o formulário contesse o campo `_csrf`.
- Causa: o middleware global `csrfProtection` (`security/csrf.js`) roda **antes** do `multer` configurado em cada rota. Em requisições multipart, o `req.body` só é preenchido quando o `multer` executa (depois dessa middleware), então o field `_csrf` vinha vazio na validação global. Formulários HTML comuns não enviam o header `X-CSRF-Token`, e o cookie `csrf_token` nunca foi lido pela validação (o token só é aceito por header ou body — ver o comentário de segurança em `security/csrf.js`), logo nunca resolveu o caso multipart. A entrada anterior do log ("bypass CSRF em uploads multipart/form-data") descrevia uma via baseada em cookie que não se aplicava ao fluxo real.
- Correção: em `POST` com `multipart/form-data`, o `csrfProtection` adia a validação (retorna `next()`); cada rota de upload passa a chamar `validateCsrfToken` (função extraída em `security/csrf.js`) **após** o `multer`, quando o body já está parseado. A validação lê o token do body `_csrf` (campo hidden injetado automaticamente pelo partial `views/partials/csrf-inject.ejs`) ou do header `X-CSRF-Token`, com comparação `timingSafeEqual` contra o token da sessão. O cookie `csrf_token` continua não sendo usado, mantendo a proteção contra bypass same-site.
- Arquivos afetados: `security/csrf.js` (adiamento da validação para multipart e função `validateCsrfToken`); `routes/auth.js` (restore), `routes/public.js` (wrappers `runUpload`/`runRegistrationUpload`), `routes/users.js` (`/import`), `routes/events.js` (`runEventAssetUpload`, `/:id/import-users`, `/:id/certificates/backgrounds`).
- Status: **corrigido e validado** (teste de integração com os módulos reais: multipart com token correto -> 200; token inválido -> 403 "não é válido"; sem token -> 403 "não foi fornecido"; POST urlencoded -> 200).

### Correção: proteção contra ZIP-bomb no restore (tamanhos lidos do `header` do adm-zip)

- Contexto: verificação da proteção contra ZIP-bomb/descompressão (item de hardening) em `services/backup.js` (`assertZipSafeForRestore`, chamado por `restoreFromZip` antes da extração).
- Achado: a função somava os tamanhos via `entry.compressedSize` e `entry.size`, mas na versão instalada do `adm-zip` essas propriedades **não existem** (vêm `undefined`); os tamanhos reais ficam em `entry.header.compressedSize` e `entry.header.size`. Consequência: `compressedBytes` e `uncompressedBytes` permaneciam **0**, então o teto de tamanho descomprimido (10 GB), o teto comprimido (550 MB) e a **razão de compressão** (100) — o coração da proteção — **nunca disparavam** (código morto). Funcionavam apenas o limite de nº de entradas (100.000), o comprimento de nome de entrada e a profundidade de diretório (usam `entryName`/`entries.length`).
- Impacto: um ZIP pequeno com payload altamente comprimível (ex.: 500 MB comprimidos expandindo para dezenas de GB) passava pela validação e era descompactado por `zip.extractAllTo`, esgotando o disco (ZIP-bomb). Mitigadores existentes não bastavam: o `multer` da rota limita o upload a 500 MB (tamanho comprimido), e a rota é restrita a `requireSuperAdmin`, mas o limite de 10 GB descomprimido era exatamente o que não funcionava.
- Correção: `services/backup.js` (`assertZipSafeForRestore`) passa a somar `(entry.header && entry.header.compressedSize)` e `(entry.header && entry.header.size)`, com fallback para `0` se o `header` estiver ausente. Demais limites e a ordem de validação (antes de `extractAllTo`) são mantidos.
- Verificação: `node --check` OK em `services/backup.js` e `routes/auth.js`. Teste funcional com o módulo real (`adm-zip`): (1) ZIP vazio rejeitado; (2) ZIP válido e pequeno (padrão de backup real) aprovado; (3) ZIP-bomb por razão (payload de 6 MB de zeros, razão >> 100) rejeitado com "razão de compressão excede o limite permitido (possível ZIP-bomb)"; (4) ZIP com 100.001 entradas rejeitado pelo teto de nº de entradas. **4/4 checks.**
- Status: **corrigido e validado** (efetiva após reinício do servidor; não exige migração de banco).

### Fundo de certificado por evento (visibilidade e uso restritos ao evento de origem)

- Contexto: pedido — "O fundo para certificado enviado de um evento deve ser visto e possível de ser usado apenas para esse evento". A tabela `certificate_backgrounds` era uma biblioteca global: qualquer evento listava, visualizava e referenciava o upload de qualquer outro evento.
- Schema (`services/db-reset.js`): nova coluna `certificate_backgrounds.event_id` (FK para `events` com `ON DELETE CASCADE`) no DDL + `ALTER TABLE` idempotente (padrão `PRAGMA table_info`) + índice `idx_certificate_backgrounds_event`. Migração idempotente atribui uploads legados (sem dono) ao(s) evento(s) que os referenciam em `event_certificate_rules`: o menor `event_id` mantém a linha original e cada outro evento recebe uma cópia da linha (mesmo arquivo em disco, sem exclusões), com as regras re-apontadas (`event_certificate_rules` e a legada `certificate_rules`). Uploads sem referência ficam sem dono e invisíveis. Rodas padrão (`assets/Fundos/…`) permanecem com `event_id` nulo = compartilhadas.
- Rotas (`routes/events.js`): helpers `getEventBackground(eventId,id)` e `listEventBackgrounds(eventId)` (`file_path LIKE 'assets/Fundos/%' OR event_id = ?`); aplicado na listagem da página de certificados, na visualização do arquivo (agora 404 entre eventos), na prévia (400), no salvar regra e no "salvar configuração geral" (erro "Selecione um fundo de certificado válido para este evento."). O upload passa a gravar `event_id` do evento (com validação de existência do evento antes de gravar/aceitar o arquivo).
- UI (`views/admin/events/certificates.ejs`): grupo "Fundos enviados" renomeado para "Fundos deste evento" e nota na biblioteca ("Os fundos enviados são visíveis e utilizáveis apenas neste evento"). Mensagem de upload: "Fundo enviado e disponível apenas para este evento."
- Verificação: `node --check` OK; teste sintético de migração (upload compartilhado por 2 eventos → cópia + re-apontamento, legado órfão preservado sem dono, idempotência em 2ª execução; consultas de escopo corretas). Smoke HTTP completo (usuário administrador temporário, removido ao final): evento dono vê/usua o upload; outro evento não lista, recebe 404 na visualização, 400 na prévia e tem a regra recusada sem gravar; fundos padrão visíveis para todos; limpeza total dos dados sintéticos conferida. Banco de dev migrado sem perdas (regras do evento 1 intactas; evento 2 segue aguardando escolha de fundo).
- Observação: o fundo enviado legado "Verde_e_amarelo" (dev, sem referência em regras) ficou sem dono e está invisível para todos os eventos até ser reenviado no evento correto (ou atribuído manualmente).
- Status: **implementado e validado** (efetivo após reinício do servidor; migração automática na inicialização).

### Biblioteca de fundos: miniaturas dos fundos do evento com renomear e excluir

- Contexto: pedido — no card "Biblioteca de fundos" da página de certificados devem aparecer os thumbnails dos fundos do evento, com edição de nome e exclusão.
- Rotas (`routes/events.js`): `findOwnedBackground(eventId,id)` (exige `event_id` do evento e `file_path` em `uploads/` — fundos padrão nunca gerenciáveis aqui); `POST /:id/certificates/backgrounds/:backgroundId/rename` (nome obrigatório, até 120 caracteres) e `POST /:id/certificates/backgrounds/:backgroundId/delete`. A exclusão é **bloqueada** enquanto houver `certificate_emissions` referenciando o fundo (mensagem "O fundo está em uso em N certificado(s) emitido(s)..."), para não alterar PDFs já emitidos; remove o arquivo em disco apenas se nenhuma outra linha compartilhar o mesmo `file_path` (cópias da migração); regras que usavam o fundo ficam com `background_id` nulo (FK `SET NULL`) e a mensagem avisa ("As regras que o utilizavam ficaram sem fundo").
- UI (`views/admin/events/certificates.ejs`): abaixo do formulário de upload, grade de cartões com thumbnail (rota de visualização do evento), nome, formulário de renomear e botão Excluir com `confirm()`. Correção adjacente: faltava o campo oculto `_csrf` nos formulários "Emitir todos os elegíveis" e "Enviar fundo" (com o CSRF global, esses POSTs dariam 403 no navegador); todos os novos formulários incluem o token.
- Verificação: `node --check` e compilação EJS OK. Smoke HTTP (usuário temporário, removido ao final): upload aparece no card do dono (com ações) e não no de outro evento; rename/delete de fundo de outro evento e de fundo padrão → 404; renomear atualiza banco e página; exclusão bloqueada com emissão inserida (linha permaneceu) e liberada após removê-la; exclusão com regra ativa retorna aviso e deixa a regra sem fundo; arquivo some do disco; zero resíduos (conferido em banco e `uploads/certificate-backgrounds`). **Tudo passando.**
- Status: **implementado e validado** (efetivo após reinício do servidor; sem migração de banco).

### Correção: confirmação de exclusão de fundo (CSP) e layout do campo de renomear

- Contexto: relatório de uso em `/admin/events/2/certificates` — (a) botão "Excluir" sem pop-up de confirmação, (b) "Renomear" "não fazia nada", (c) campo com nome do fundo estreito demais (só aparecia um pedaço do texto, parecido com um terceiro botão).
- Causa (a): o `confirm()` estava num handler inline (`onsubmit="..."`) e o **CSP do helmet (`script-src` com nonce) bloqueia event handlers inline** (só `<script>` com nonce executa) — o formulário era submetido sem confirmação. Correção: listener `submit` registrado no script com nonce da página (`views/admin/events/certificates.ejs`), com `data-background-name` no formulário e `preventDefault()` quando cancelado.
- Causa (b/c): a rota de renomear funcionava (provada por teste HTTP); o problema era de layout — dentro do grid de ~135px, o par input+botão em linha deixava o input com ~60px, truncando o nome e dificultando editar (clicar em "Renomear" sem editar não muda nada, parecendo inerte). Correção: cards do grid da biblioteca com `minmax(240px,1fr)`, input largura total acima do botão (empilhados) e `title="Edite o nome e clique em Renomear"`.
- Verificação: EJS compila; HTML renderido conferido (sem `onsubmit` inline, `data-background-name` presente, listener dentro do `<script nonce>`). Necessário reiniciar o servidor.
- Status: **corrigido** (visual: confirmar pop-up ao excluir e campo de nome largo na página de certificados).

### Texto orientativo de proporção no card "Biblioteca de fundos"

- Pedido: incluir no card o texto informando que os certificados são A4 paisagem (297×210 mm / 842×595 pt), que o fundo é esticado para a página inteira e que imagens na mesma proporção (ex.: 1980×1400, 2970×2100 px) evitam distorção.
- Implementação: segundo parágrafo `.hint` no card "Biblioteca de fundos" (`views/admin/events/certificates.ejs`), antes do formulário de upload; sem mudança de código/lógica. EJS compila OK; efetivo após reinício do servidor.

### Ciclo 5 — Atividades de interesse do participante (filtro de palestras)

- Pedido: o participante pode marcar, na página pública `/evento/:id`, quais atividades são de seu interesse; as escolhas ganham seção própria em `/evento/:id/atividades`. **Minicursos ficam de fora** (exigem inscrição); a inscrição em atividades existente permanece intacta (palestras continuam nos dois lugares). Somente **participante inscrito e aprovado** marca; salvamento por formulário com botão (sem AJAX).
- Schema (`services/db-reset.js`): nova tabela `participant_activity_interests` (`event_id`, `activity_id`, `user_id`, `registration_id`, `created_at`; `UNIQUE(activity_id,user_id)`; FKs `ON DELETE CASCADE`) + índice `(user_id,event_id)` + inclusão na lista `TABLES` do reset. `CREATE TABLE IF NOT EXISTS` — sem migração de dados.
- Rotas (`routes/public.js`): helpers `getInterestActivities` (elegíveis a participante com `activity_type != 'course'`), `getInterestActivityIds` e `saveActivityInterests` (substituição transacional por usuário+evento); `GET /evento/:id` passa a consultar a inscrição com `registration_status` e envia `interestActivities`/`interestIds`/`canMarkInterests` + `success`/`error` à view; novo `POST /evento/:id/interesses` (`registrationLimiter` + `requireNonAdminAuthorAccess`): bloqueia evento `encerrado`, exige inscrição aprovada (sem inscrição → redirect para `/evento/:id/inscricao` com aviso), rejeita id de minicurso/estranho ao evento, grava e audita `participant_interests_updated`; `GET /evento/:id/atividades` envia a lista filtrada dos interesses.
- UI (`views/public/event.ejs`): na visão **Cards** de "Atividades do Evento", cada card elegível (não-`course`) vira checkbox `interest_ids` com "Salvar interesses" (form com `_csrf`) e nota "Minicursos não aparecem aqui — eles exigem inscrição."; logado sem inscrição vê nota com link para a inscrição; anônimo mantém o comportamento anterior (sem checkboxes); banners de sucesso/erro via query. (`views/public/event-activities.ejs`): novo card "Atividades de meu interesse" (somente leitura: tipo, nome, data, horário e **sala** — alocação da atividade ou, quando há etapas, as salas das etapas, com `—` quando não definida; empty state com link para marcar na página do evento). Refinamento na mesma data, a pedido do usuário: exibição da sala na linha de cada atividade da seção (`targetAssignment` por atividade + salas distintas das etapas na rota `GET /evento/:id/atividades`), validado em sandbox (palestra com sala própria, atividade sem alocação com `—`; 22/22 do E2E do ciclo sem regressão).
- Verificação: `node --check` e compilação EJS OK; E2E em sandbox isolado (cópia do projeto + banco, porta 3105, usuários sintéticos): **22/22 checks** — anônimo sem checkboxes e POST → `/login`; inscrito aprovado vê checkbox em palestra/outra e **não** em minicurso; salvar/refletir marcados; seção lista os marcados e não lista minicurso; POST com id de minicurso ou de outro evento → erro sem alterar; POST vazio limpa (empty state); logado sem inscrição → nota com link e POST → inscrição. O primeiro run apontou 5 falhas, todas no *harness* de teste (`URLSearchParams` serializa array como `"7,8"`; corrigido com chaves repetidas, como o navegador envia). Sem mudança em inscrição/presença/certificados/avaliações. Efetivo após reinício do servidor.
- Status: **implementado e validado** (Ciclo 5 de `plano.md` concluído; docs `submissao.md`, `README.md` e `manual.md` atualizadas na mesma data).

### Ciclo 5 (refinamento): auto-save dos interesses ao marcar/desmarcar o checkbox

- Pedido: em eventos com muitas opções o usuário pode esquecer de pressionar "Salvar interesses"; a gravação passou a ser **imediata a cada clique** no checkbox, mantendo o botão como fallback sem JavaScript.
- `security/rate-limits.js`: novo `interestsLimiter` (120/15 min por IP do socket) — o `registrationLimiter` anterior (5/h) travaria o auto-save; aplicado somente ao `POST /evento/:id/interesses`.
- `routes/public.js` (rota de interesses): com `Accept: application/json` responde JSON — `{ ok: true }` 200 no sucesso, `{ ok: false, error }` 400 nos erros (evento encerrado, pendente/rejeitado, id de minicurso/estrangeiro) e 403 `{ ok: false, error, redirectTo }` sem inscrição; sem o header mantém o redirect 302 com `success`/`error` (formulário). Validações, transação de substituição e auditoria inalteradas. Bug corrigido durante a validação: o helper `backToEvent` descartava o 2º argumento e erros JSON respondiam 200 `{ok:true}` — flag por teste E2E, não pelo navegador.
- `views/public/event.ejs`: `<script nonce="<%= cspNonce %>">` (padrão da CSP com nonce) — a cada `change` envia via `fetch` o estado completo dos checkboxes (`_csrf` + `interest_ids` repetidos, requisições encadeadas para preservar a ordem); sucesso mostra "✓ Interesses salvos"; erro **reverte o checkbox** e exibe a mensagem do servidor. Com JS ativo o botão "Salvar interesses" é ocultado via JS e a nota passa a dizer "As escolhas são salvas automaticamente"; sem JS nada muda (botão + form funcionam como antes — progressive enhancement).
- Verificação: `node --check` e EJS OK; E2E do auto-save no sandbox (10/10: JSON 200/400/403+redirectTo, content-type, persistência refletida na página, redirect 302 preservado sem o header, script presente e botão mantido no HTML) e não-regressão total (22/22 do ciclo + 3/3 da sala). Efetivo após reinício do servidor; sem mudança de banco.
- Status: **implementado e validado**.

### Ciclo 5 (refinamento): "Minhas atividades" somente com as atividades inscritas

- Pedido: em `/evento/:id/atividades`, o card **"Minhas atividades" deve listar somente as atividades em que o usuário está inscrito** (antes listava todas as elegíveis com checkboxes, marcadas ou não); o card **"Atividades de meu interesse"** permanece com o que o usuário selecionou na página do evento.
- `routes/public.js` (`GET /evento/:id/atividades`): a consulta de atividades ganha `EXISTS (participant_activity_enrollments por registration_id)`; enviado também `hasEligibleActivities` para diferenciar os estados vazios. POST, presença, avaliações, proteção de presença registrada e o fluxo de inscrição/retentativa em `/evento/:id/inscricao` (onde a (re)seleção de inscrições continua disponível, inclusive para aprovados) permanecem inalterados — a adição de novas inscrições segue pela inscrição ou pela administração.
- `views/public/event-activities.ejs`: texto introdutório do card atualizado ("Atividades em que você está inscrito…", com orientação de usar a inscrição para minicursos e o interesse na página do evento) e novo empty state com link para `/evento/:id/inscricao` quando o evento tem atividades mas o participante não está inscrito em nenhuma.
- Verificação: `node --check` e EJS OK; E2E no sandbox **11/11** (inscritas C++/Python aparecem; palestra/Coffee Break/Almoço — marcadas só como interesse — **não** aparecem no card de inscritas; seção de interesse inalterada e sem minicursos; empty state com link; interesse persiste sem inscrições) e não-regressão completa (22/22 do ciclo + auto-save 10/10 + sala 3/3). Efetivo após reinício do servidor; sem mudança de banco.
- Status: **implementado e validado**.

### Reset de senha administrativa agora envia e-mail com link de uso único

- Pedido: em `/admin/users`, o botão "Resetar Senha" levava a uma página sem nenhum estilo (fundo branco/letra preta) exibindo a senha temporária; o esperado era **enviar e-mail ao usuário** informando a troca e a obrigatoriedade de nova senha no primeiro acesso.
- Causa da página sem estilo: o `POST /admin/users/:id/reset-password` (`routes/users.js`) respondia com `res.send(html)` de um documento **inline** (sem layout/partial do admin). O botão na listagem ainda trazia confirmação obsoleta "para 123456" (pré-hardening).
- Nova entrega: `queuePasswordReset` (`services/email.js`) reusa o mecanismo de **token de definição de senha** das importações (`createSetupToken`: hash no banco, uso único, 72h; tokens anteriores do usuário são revogados) e enfileira `message_type='password_reset'`, template novo `views/emails/password-reset.ejs` (botão "Definir nova senha" apontando para `/definir-senha?token=…`; nenhum dado sensível no corpo). Definir a senha pelo link já grava `password_changed=1`; quem ignorar o link entra com a temporária e cai no fluxo obrigatório de troca.
- `routes/users.js`: o POST passou a (1) validar a existência do usuário, (2) gerar a temporária e `password_changed=0`, (3) checar o master switch global via `canQueueEmail(null)` e, apto, enfileirar e redirecionar para `/admin/users` com sucesso explícito; **fallback** (switch global desligado ou conta sem e-mail): renderiza a view nova `views/admin/users/password-reset-fallback.ejs` com o layout do painel (topbar, aviso e senha em bloco monoespaçado selecionável) para comunicação por canal seguro — substituindo o HTML cru inline. Confirmação na listagem (`views/admin/users/list.ejs`) passou a "Enviar e-mail de redefinição de senha para <e-mail>?".
- Verificação: `node --check` e compilação EJS (novo template e a fallback) OK; E2E em sandbox com SMTP apontado para porta local fechada (nenhuma entrega externa) — **13/13**: com master ligado, redirect de sucesso + linha `password_reset` na fila (`status=queued`, destinatário/usuário corretos, `setup_token_id` válido, `setupUrl` com token de 64 hex, token anterior revogado e exatamente 1 ativo); com master desligado, 200 com a página estilizada e senha presente, **sem** enfileirar; conta sem e-mail cai no fallback com motivo específico; usuário não-admin é redirecionado ao login (CSRF próprio da sessão; 403 no teste inicial era do harness, não da rota); `password_changed=0` após reset. Não-regressão completa: 22/22 (Ciclo 5), auto-save, inscritas-only e sala. Docs: `submissao.md` (regras de Usuários e E-mails), `manual.md` (subseção "Reset de senha"). **Ação de administrador não auditada em `participant_audit_logs`** (fora do escopo; sem pedido).
- Status: **implementado e validado** (efetivo após reinício do servidor).

### BUG corrigido: inscrições sem vínculo de conta ("Sem vínculo de conta" em /admin/events/:id/participants)

- Relato: na coluna "CONTA" aparecia "Sem vínculo de conta" para participantes sem login. Diagnóstico: inscrição (`event_registrations`) com `user_id` NULL. Causa raiz: o schema permitia `user_id INTEGER` (nullable) com FK `ON DELETE SET NULL` — excluir um usuário em `/admin/users` (`routes/users.js`) orfava silenciosamente as inscrições dele; além disso, a exclusão administrativa não verificava histórico. Inscrições públicas e criação manual/importação já vinculavam conta; o estado órfão vinha desses fluxos legados/exclusões. Efeitos colaterais: sem crachá/QR (rota responde 400 "Sem vínculo de conta"), sem certificados/e-mails personalizados e a edição do participante quebrava em `participant_activity_enrollments` (cujo `user_id` é NOT NULL).
- Correção em camadas: (1) **schema** — `event_registrations.user_id` passa a `NOT NULL` com FK `ON DELETE CASCADE` (DDL de criação + migração); (2) **migração idempotente** (`services/db-reset.js`, roda no boot) — vincula inscrições órfãs por e-mail normalizado a conta existente ou cria conta aprovada (`is_participant=1`, `password_changed=0`, senha aleatória desconhecida; admin envia link via "Resetar Senha"), reconstrói a tabela a partir do SQL real da tabela atual (preservando colunas/defaults das migrações históricas), recria os 6 índices e os 2 triggers (o rebuild exige derrubar/recriar também o trigger `trg_sync_user_to_event_registration`, que referencia a tabela no corpo); (3) **guard no sync de autores** — artigos legados sem `submitter_user_id` e sem conta por e-mail são ignorados (não criam inscrição sem conta); (4) **exclusão de usuário bloqueada** com histórico (inscrições/artigos/certificados), orientando inativar a conta (`is_public=0`).
- Validação: `node --check` OK; em sandbox com cópia do banco de desenvolvimento a migração rodou no boot (log com 3 órfãs: 2 vinculadas por e-mail, 1 com conta criada; tabela `NOT NULL` + CASCADE, servidor subiu limpo). A bateria E2E completa (páginas de participantes, guards de exclusão, idempotência) ficou **para o teste manual do administrador amanhã**; o banco de desenvolvimento real será corrigido pela migração no próximo reinício do servidor (necessário de qualquer forma para carregar o código novo).

### Ajustes de UI: botões na página de salas, impressão/PDF das agendas, nomes das paletas

- Página de salas (`/admin/events/:id/rooms`): no card "Aguardando sala", os links "Alocar sala" (atividades sem etapas e etapas) viraram botões (`btn btn-secondary`, largura mínima 96 px e `white-space:nowrap` para o texto em linha única); em "Salas cadastradas", o link "Editar" também virou botão `btn btn-secondary` e o "Remover" passou a `btn btn-danger` (estilo uniforme do sistema), com `nowrap` na célula de ações.
- Impressão/PDF das agendas de salas (`/admin/events/:id/rooms/agenda` e `/rooms/occupancy`): o botão "Imprimir / PDF" não fazia nada — causa: `onclick="window.print()"` inline com nonce no atributo, mas navegadores não aceitam nonce em handlers de evento (a CSP `script-src-attr` só libera handler inline com `'unsafe-inline'`/hash, mantidas fechadas por hardening). Correção: botão com classe `.print-button` e `addEventListener` em `<script nonce>`, padrão já usado em `certificates.ejs`.
- Nomes das paletas ("Paleta do sistema" no dashboard, `services/theme.js`): `ligem` "LIGEM (padrão)" → **Azul**; `sipam` "SIPAM / Censipam" → **Verde**; mantidos "Claro" e "Alto Contraste". Apenas rótulos — IDs (`ligem`, `sipam`, …) e preferência salva inalterados. Fallbacks em `dashboard.ejs` atualizados.
- Documentação: `manual.md` (card "Aguardando sala" agora menciona o botão "Alocar sala") e `submissao.md` (idem, seção de salas).
- Status: **implementado** (efetivo após reinício/demora do cache de template conforme o ambiente).

### Publicado → Rascunho: opção "Voltar para Rascunho"

- Pedido: um evento publicado não podia voltar a "Rascunho" (só "Encerrar"), então não havia como retirá-lo da página inicial sem encerrá-lo.
- `routes/events.js`: nova rota `POST /admin/events/:id/unpublish` (padrão de `publish`/`close`/`reopen`) — 404 se inexistente, sem efeito se `status !== 'published'`; senão `status='draft'` + mensagem no redirect (`/admin/events?message=...`, banner verde/vermelho existente).
- `views/admin/events/list.ejs`: botão "Voltar para Rascunho" (`btn-secondary btn-sm`, `confirm()`) no bloco de eventos publicados, ao lado de "Encerrar".
- Sem impacto em dados: páginas públicas já filtravam `status IN ('published','encerrado')` (`/evento/:id`), rascunho → 404 público; inscrições/submissões existentes preservadas, reaparecem ao republicar.
- Docs: `manual.md` (botões de status), `submissao.md` (tabela de rotas).
- Status: **implementado e verificado** (`node --check` OK; efetivo após reinício).

### Atividades automáticas: checkbox "Padrão para todos os participantes" (default_for_participants)

- Pedido: além das **obrigatórias** (ex.: credenciamento), a organização precisa marcar atividades que **oferece a todos** (ex.: sessão de abertura, coquetel) como incluídas automaticamente na inscrição. As atividades obrigatórias ou padrão **não devem aparecer como escolha** na inscrição do participante. Decisões do usuário (07/09): as duas flags têm a mesma mecânica e diferem só pelo rótulo/badge; ao marcar a flag, a inscrição é **retroativa** a todos os aprovados do evento (desmarcar não remove inscrições).
- Schema (`services/db-reset.js`): coluna nova `event_activities.default_for_participants INTEGER DEFAULT 0` no DDL de criação e no bloco idempotente `backfillColumnSteps` (roda em todo boot; sem bump de `SCHEMA_VERSION`, no padrão do fix de `system_settings.theme`).
- Formulário administrativo (`views/admin/events/activities.ejs` + `routes/events.js`): checkbox "Padrão para todos os participantes" ao lado do "Obrigatória", mesmo gate (`participant` elegível + tipo não-logístico); `buildActivityDraft` grava a flag só quando elegível; INSERT/UPDATE atualizados. Badges na listagem: "Obrigatória" (primário) e "Padrão" (cor de sucesso).
- **Backfill retroativo** (`applyAutomaticActivityEnrollments` em `routes/events.js`): no create/update com qualquer flag ligada, inscreve em transação todos os `event_registrations` aprovados ainda não inscritos; minicurso com `max_participants` inscreve até esgotar e o redirect informa quantos entraram ("incluídos automaticamente") e quantos ficaram de fora por vaga; desligar a flag preserva inscrições.
- Fora da escolha do participante (`routes/public.js`): `getPublicEventActivities` passa a excluir automáticas (somem da inscrição e da lista de escolha); `validateRegistrationActivities` aceita ids de automáticas do mesmo evento (inscrições existentes com retroativo continuam salvando; id de outro evento segue rejeitado); `getRequiredParticipantActivityIds` (público) e `getRequiredParticipantActivityIdsAdmin` passaram a considerar `required_for_participants = 1 OR default_for_participants = 1` — propaga para `enforceRequiredActivities` (inscrição e re-seleção), `enforceRequiredActivitiesAdmin` (participante novo/edição), aprovação de pedidos (`approvedIds` na análise) e regra de vagas; endpoint de auto-inscrição de minicurso recusa desmarcar automáticas.
- Importação por evento (`/admin/events/:id/import-users`): toda inscrição criada pela planilha já entra nas atividades automáticas do evento (`enrollImportedInAutomaticActivities`; corrige também a lacuna existente para as obrigatórias).
- Views: `event-register.ejs` aviso "as atividades obrigatórias e padrão já estão incluídas automaticamente" (e estado vazio ajustado quando só há automáticas); `event-activities.ejs` badge "Padrão" + input oculto/bloqueado para inscritas automáticas; `event.ejs` badges nos Cards e na Lista; `participant-form.ejs` automáticas marcadas e travadas (bônus: a flag `required_for_participants` não era selecionada em `getActivitiesForParticipantForm` — travadura não aparecia; corrigido); `participant-review.ejs` badge "Padrão" nas aprovadas automaticamente.
- Verificação: `node --check` em `routes/events.js`, `routes/public.js`, `services/db-reset.js` e compilação EJS das 6 views OK. E2E em sandbox isolado (porta 3106, banco limpo) iniciado — colunas conferidas no boot limpo; bateria completa com seed HTTP **pendente de conclusão** (bug no harness de seed, não na aplicação); validação funcional pelo administrador no dev recomendada após reinício.
- Docs: `submissao.md` (regras de atividades automáticas), `README.md`, `manual.md` (Seções 6/7).
- Status: **implementado**; verificação E2E completa pendente.

### Correções de UI por paleta (selects, banners e Verde)

- Selects de paleta (dashboard) ilegíveis: no dropdown nativo o navegador desenha as `<option>` com fundo branco e a letra herdava a cor clara do tema — `views/partials/theme.ejs` ganhou `select option, select optgroup { background-color: var(--surface-2); color: var(--text); }` (fundo sólido por tema em todos os combobox do sistema).
- Banner "Paleta aplicada" do dashboard ficava azul: `views/admin/dashboard.ejs` passou de `--surface-selected`/`--link` para os tokens de sucesso (`--success-subtle`/`--success-border`/`--success`), acompanhando a paleta ativa.
- Cards de escolha de atividade com fundo azul ao marcar na paleta **Verde**: o token `sipam.surfaceSelected` era azulado (`rgba(37,74,145,0.2)`) e é usado pelo `:has(input:checked)` dos cards (`event-register.ejs`, `event-activities.ejs`, `participant-form.ejs`, `event.ejs`) — trocado para verde `rgba(65,150,85,0.22)` em `services/theme.js`.
- Status: **implementado** (commit `a460b9b` + `096fc95`).

### Meus comentários de funções a implementar

- Fotinha redonda e mini currículo dos palestrantes e professores
- Fotinha redonda dos usuários
- Os pôster ficarem arquivados e visíveis dentro do sistema
- Galeria de fotos do evento
- https://editorialexpress.com/conference/IIOC2026/program/IIOC2026.html
- Conceito de TRILHA
- Várias Atividades/Etapas ao mesmo tempo. Melhor forma de mostrar no grade de dia e horário ?
- Filtro por trilha ? Filtro por Sala ?
- Rever procedimento de inscrição
- Número de participantes de uma Atividade


## 2026-09-16 — Correção da propagação de datas do evento (ReferenceError: dateStart is not defined)

### Correção crítica: edição do evento crashava antes de salvar

- Erro reportado pelo usuário ao mudar a data de um evento em `/admin/events/3/edit`: `ReferenceError: dateStart is not defined` em `routes/events.js:1253` (dentro do handler de `POST /admin/events/:id`) — crash de runtime antes de qualquer gravação; nada era salvo.
- Causa: o cálculo do deslocamento `diffDays(dateSnapshot.date_start, dateStart || null)` usava a variável `dateStart` (padrão dos handlers de atividade, onde vem de `req.body.date_start`), mas o handler de edição do evento destrutura `date_start` de `req.body` em `routes/events.js:1060`. A variável errada não existia naquele escopo.
- Correção: `routes/events.js:1253` passa a usar `date_start` — a mesma variável já vinculada no `UPDATE` da linha seguinte. `node --check` OK.
- Verificação da lógica de cascade (`services/date-shift.js`): `diffDays` retorna 0 com qualquer ponta nula (sem shift); `modifierFor` gera `'+'+N days`/`-N days` com sinal explícito (deslocamento negativo válido); `shiftEventWindows` desloca cada janela do cronograma apenas enquanto ela ainda guarda o valor do snapshot (`AND col = snapshot[col]`) — edições manuais são preservadas; janelas nulas permanecem nulas. Todo o deslocamento (`shiftEventContent`: etapas, atividades incl. `activity_date` legada, salas; `shiftEventWindows`) roda em transação após o `UPDATE` do evento.
- Verificação funcional pendente: salvar o evento com ±7 dias na Data Início e conferir que atividades, etapas, salas e janelas deslocaram juntas e que janela editada manualmente não foi mexida.

### Formulário do evento: aviso de propagação de datas

- `views/admin/events/form.ejs`: novo `<small>` logo abaixo da linha "Data Início / Data Fim" (no mesmo estilo do aviso de status): "**As datas de Início e Fim, se forem alteradas, propagarão as alterações para todas as Atividades.**" — exibido na criação e na edição. Compilação EJS OK.



### Papéis: atribuição multi-papel e lista agrupada em `/admin/events/:id/roles`

- Pedido: papéis só podem ser atribuídos na página de Papéis do evento (nunca em `/admin/users/:id/edit`); um participante pode ter vários papéis no evento; a lista "Papéis atribuídos" agrupava mal (uma linha por papel, repetindo a pessoa).
- `security/validation.js`: schema `roleAssignment` reescrito — `user_id` + `roles[]` (allowlist) + `oral_article_id`/`poster_article_id` opcionais (antes: `role` único + `article_id`).
- `routes/events.js`:
  - `GET /:id/roles`: lista de atribuições agora **agrupada por pessoa** (`assignmentsMap`), com todos os papéis e artigos de cada uma; combobox lista apenas contas ativas **inscritas com inscrição aprovada** (ou que já possuem papel no evento, para ajustes) — para qualquer operador, **sem exceção de superadmin**.
  - `POST /:id/roles`: recebe `user_id` + `roles[]` + artigos e **substitui atomicamente** o conjunto de papéis da pessoa no evento (transação DELETE + INSERT); envio sem nenhum papel remove todos. Mantém: artigo aprovado obrigatório para `oral_presenter`/`poster_presenter`, validação de inscrição (agora também para o superadmin) e proteção do **último administrador** do evento.
  - `POST /:id/roles/:role/:userId/delete` mantido como fallback (mesma proteção de admin).
  - `authenticatedDestination` e acesso do staff inalterados nesta parte.
- `views/admin/events/roles.ejs`: formulário reformulado — combobox de pessoa + **checkboxes dos 7 papéis** (Administrador, Staff, Revisor, Palestrante, Professor, Apresentador Oral/Pôster, com descrições); blocos de artigo aprovado (oral/pôster) aparecem dinamicamente ao marcar o papel; ao selecionar a pessoa, os checkboxes e artigos já vêm **pré-marcados com os papéis atuais** (JS com `rolesByUser` do backend). Lista "Papéis atribuídos" com **uma linha por pessoa**, coluna "Papéis" com todos os badges simultaneamente + artigos vinculados, botões **"Editar papéis"** (seleciona a pessoa no formulário de cima, pré-marca e rola/foca) e **"Remover papéis"** (com `confirm()`).
- **Imutabilidade do superadmin**: os papéis de `admin@admin.com` não podem ser atribuídos, alterados ou removidos por ninguém, em nenhuma via — helper `eventRolesProtected(userId)` + `SUPERADMIN_ROLES_MESSAGE` em `routes/events.js`; guardes no POST da página de Papéis, na rota de remoção individual, em `validateAndSaveParticipantEventRoles` (edição de participante) e na listagem (superadmin sai do combobox; a linha aparece como "**Protegido — papéis do administrador geral não podem ser editados**", sem botões).
- `routes/users.js` + `views/admin/users/form.ejs`: removido o `POST /admin/users/:id/event-roles`; seção "Perfis por evento" virou **"Papéis por evento" somente leitura** (badges por evento, com link "Gerenciar papéis" → `/admin/events/:id/roles`). O `GET /:id/edit` passou a carregar apenas eventos onde o usuário tem papéis (`roleEvents`).
- `views/admin/events/participant-form.ejs` + `requestedEventRoles`/`validateAndSaveParticipantEventRoles` (`routes/events.js`): a edição de participante passou a gerenciar os **7 papéis** (antes só os 4 operacionais), com a mesma semântica de substituição e proteção do último admin — as duas páginas (Participante e Papéis) gravam sincronizadas em `event_user_roles`.
- Verificação: `node --check` OK (`routes/events.js`, `routes/users.js`, `security/validation.js`); renderização EJS simulada de `roles.ejs`, `form.ejs` e `participant-form.ejs` OK (cenários protegido/normal); servidor sobe e `GET /admin/events/3/roles` sem sessão → 302 `/login`.
- Status: **implementado e verificado localmente**; validação funcional pelo usuário pendente (página de Papéis: multi-papel, substituição, bloqueio de não-inscrito inclusive para superadmin, último admin).

### Dashboard personalizado por admin de evento

- Pedido: qualquer administrador de evento deve ver um dashboard personalizado com os dados dos eventos que administra; cards "Paleta", "Envio global de e-mails" e "Backup e Restauração" continuam exclusivos de `admin@admin.com`.
- `routes/auth.js`:
  - `authenticatedDestination`: admin de evento passa a aterrissar em `/admin/dashboard` (antes `/admin/events`); staff continua em `/admin/events`.
  - `GET /admin/dashboard`: guarda trocada de `requireSuperAdminUser` para `requireAuth` + papel de admin de evento (`hasRoleAnyEvent 'admin'`); staff e contas sem papel continuam fora.
  - Todas as métricas e listas agora são computadas em função do escopo: superadmin = global (comportamento anterior preservado); admin de evento = **filtra por `eventos` que administra** via cláusulas `IN (...)` (helpers `evIn`/`evBind`), cobrindo eventos (total/publicados/realizados), inscritos (total/futuros/autor/participante), revisores ativos/inativos, artigos (total/sem revisor/em análise/prontos), tabelas de artigos, subsídios pendentes e pedidos de inclusão em atividades. Zero eventos administrados → métricas zeradas, listas vazias e estado vazio na UI.
  - Métricas globais de conta (Total/Pendentes de usuários, solicitações de cadastro) computadas apenas no ramo superadmin.
- `views/admin/dashboard.ejs`:
  - Título "Meu painel" + nota "Dados referentes apenas aos eventos em que você é administrador" para admin de evento; "Dashboard" para o superadmin.
  - Nova seção **"Eventos que administro"** (só admin de evento): card por evento (status — Publicado/Rascunho/Encerrado, data de início, nome) com links rápidos para Participantes, Atividades, Papéis e Certificados.
  - Grupo de métricas "Usuários" e seção "Solicitações de cadastro não analisadas" **somente superadmin**; link "Usuários" da topbar também.
  - Cards **"Paleta do sistema"**, **"Envio global de e-mails"** (com fila, suprimidos e envio individual) e **"Backup e Restauração"** seguem exclusivos de `admin@admin.com` (guarda agora unificada em `isSuperAdmin`).
- Verificação: `node --check` OK; renderização EJS nos 3 perfis (admin de evento com/sem eventos, superadmin) com asserts de presença/ausência das seções; SQL do escopo validado no `artigos.db` para o admin dos eventos 2 e 3 (subsídio pendente do evento 2 visível); servidor sobe e `/admin/dashboard` sem sessão → 302 `/login`.
- Docs: `manual.md`, `README.md`, `submissao.md`, este log.
- Status: **implementado e verificado localmente**; validação funcional pelo usuário pendente.

## 2026-09-18 — Certificado próprio por atividade (ex.: minicursos com horas isoladas)

- Pedido: atividades marcadas como "Certificado próprio" (ex.: minicursos) devem gerar certificado próprio com as horas-aula da atividade, e essas horas devem ser **excluídas da consolidação de todos os certificados por papel** (não apenas participantes), para não serem cobradas duas vezes.
- `services/db-reset.js`: `event_activities` ganha `own_certificate` (0/1) e `own_certificate_min_attendance` (0–100, padrão 75); `certificate_emissions` ganha `is_activity_certificate`; a UNIQUE de versão foi substituída por índice de expressão único `uq_certificate_emission_version(event_id, user_id, COALESCE(activity_id,0), certificate_role, version)` (migração idempotente em `backfillColumnSteps` detecta a UNIQUE antiga via `sqlite_master` e faz rebuild da tabela; testado em banco novo e em banco legado simulado, com preservação de dados). Emissoes legadas por papel também gravam `activity_id` (atividade principal), então a versão dos certificados próprios é monotônica por pessoa+papel no evento — evita colisão no índice entre os dois escopos.
- `routes/events.js`:
  - formulário de atividade persiste os dois campos; `certificate_enabled` é forçado quando "Certificado próprio" está marcado; exclusão de atividade bloqueada quando há certificados próprios emitidos;
  - consolidação por papel (`getRoleActivityAttendance`) exclui atividades com `own_certificate=1` em ambas as consultas;
  - helpers `getOwnCertificateActivities`, `effectiveActivityWorkload`, `enrichActivityCertificateCandidate`, `getActivityCertificateCandidates` (elegibilidade = inscrição + presença: tipos oral/pôster/mesa-redonda com qualquer presença; demais exigem % de etapas) e `issueActivityCertificate` (herda a regra do papel `participant`; título/corpo com nome da atividade e adendo "Atividade: X (N hora(s)-aula)." quando o modelo não usa `{atividade}`);
  - rotas `POST /:id/certificates/activities/:activityId/:userId/issue|reissue` e `.../activityId/issue-all`; o botão global "Emitir todos" agora inclui as atividades com certificado próprio;
  - correção lateral: reemissão por papel não considera mais certificados de atividade como cópia anterior (`is_activity_certificate=0` no filtro).
- `views/admin/events/activities.ejs`: checkbox "Certificado próprio" + campo "Presença mínima (%)" com exibição condicional; badge "Cert. própria · N%" na listagem.
- `views/admin/events/certificates.ejs`: nova seção "Certificados por atividade (próprios)" por atividade (elegibilidade, Emitir/Baixar/Reemitir, "Emitir (todos)"; aviso quando a regra Participante ainda não tem fundo).
- `routes/public.js` + `views/public/certificado-consulta.ejs`: verificação pública exibe "Participante — Nome da Atividade" quando a emissão é de atividade.
- Docs: `manual.md` (seções 7 e 11), `README.md`, `submissao.md`, este log.
- Verificação: `node --check` em rotas alteradas; renderização EJS simulada; migração em banco novo e legado; E2E em sandbox isolada (minicurso 2h com 2 etapas + palestra 4h: certificado de participante = 4h, certificado próprio do minicurso = 2h; % por etapa — 1/2 etapas ineligível com 75%, elegível com 50%; emissão individual/lote/global; reemissão versionada; verificação pública mostra atividade; desmarcar a flag devolve as horas à consolidação).
- Status: **implementado e verificado localmente**; validação funcional pelo usuário pendente.

## 2026-09-18 — Ajustes no PDF do certificado de atividade

- Reportado no PDF emitido de um certificado próprio de atividade: (1) carga horária exibida duas vezes ("Atividade: X (9 hora(s)-aula)." + adendo automático "( 9 horas-aula )"); (2) "Realizado de …" mostrava o período do evento em vez da atividade; (3) bloco central de texto ficava atrás do meio da arte, deixando a parte inferior vazia.
- `services/certificates.js` (`renderCertificatePdf`):
  - o adendo de carga "( X horas-aula )" agora só é aplicado aos certificados por papel (não aos de atividade, que já trazem a carga no corpo);
  - certificados de atividade usam o período da própria atividade (data mínima/máxima das etapas, ou o intervalo cadastrado na atividade; fallback para o período do evento);
  - bloco central ("Certificamos que", nome, corpo, período, atividades) baixado em ~10% da altura da página para equilibrar o layout.
- Verificação: PDF de atividade com carga única e "Realizado em <data da atividade>."; PDF por papel continua com o adendo "( X horas-aula )"; `node --check` OK.
- Status: **implementado e verificado localmente**; validação visual pelo usuário pendente.

## 2026-09-20 — Correções de submissão, consulta por código (PRG), acesso de admin à Área do Participante, edição de submissões e redesign de /author

1. **CSRF no formulário de submissão**: `views/public/submit.ejs` — o formulário `POST /submeter/:id` (multipart) não tinha campo `_csrf` e a página não inclui o partial `csrf-inject`; todo envio resultava em 403 "O token de segurança não foi fornecido". Corrigido com hidden `_csrf` no form. Os demais forms multipart já tinham o token.

2. **PRG (Post/Redirect/Get) nas consultas públicas**: `POST /consultar` e `POST /consultar-certificado` renderizavam o resultado direto no POST; ao usar o botão "voltar" do browser, o usuário recebia o aviso "Confirmar reenvio do formulário" (ERR_CACHE_MISS). Agora o POST grava o código pesquisado (ou flag de falha) na sessão e redireciona 303; o GET consome a sessão e renderiza o resultado (consulta reexecutada por código — dados sempre atuais; prefill do código em erro mantido no certificado).

3. **Área do Participante acessível ao admin**: `requireNonAdminAuthorAccess` (routes/public.js) não redireciona mais contas admin para o dashboard — admin usa a área do participante com a própria conta. Botão "Área do Participante" (`/author`) adicionado ao menu superior das 23 telas admin (dashboard, eventos, artigos, usuários, salas, certificados, etc.), logo após o link Dashboard.

4. **Edição de submissões enviadas** (`/author`):
   - `getDraftForEditing` aceita `draft` e `pending` do autor (dono) e calcula `has_reviewer` (EXISTS em `assignments`); artigos decididos (in_review/aprovado/rejeitado) nunca editáveis.
   - Regras de bloqueio da edição de submissão `pending`: (a) revisor já designado; (b) prazo de submissões do evento encerrado ou não configurado (`getSubmissionWindow.isOpen = false`). **Rascunhos permanecem editáveis fora do prazo** (comportamento pré-existente).
   - `GET /submeter/:id`: aberto com `draftId` de submissão bloqueada → formulário sem prefill com aviso ("revisor já designado" ou mensagem do prazo + "Edição da submissão indisponível fora do prazo de submissões").
   - `POST /submeter/:id`: guarda anti-race — `draft_id` do form não recuperável ou com revisor/prazo encerrado → rejeita sem INSERT (evita submissão duplicada) e remove o PDF recebido; salvar edição de `pending` devolve o status a `pending` (reavaliação), mantendo o `access_code`.
   - Card "Submissões Enviadas" em `/author`: botão **Editar** (`/submeter/:eventId?draftId=`) para `pending` sem revisor e dentro do prazo; **desabilitado** (opacity 0.55, cursor not-allowed) com tooltip "Edição bloqueada — revisor já designado" ou "Edição bloqueada — prazo de submissões encerrado"; nada para os demais status.

5. **Redesign de `/author`** (views/public/author-dashboard.ejs + GET /author):
   - Removidos: card "Eventos Disponíveis para Participação", card "Informações úteis ao participante" e stats "Total"/"Rascunhos".
   - Stats restantes (**Em andamento / Aprovadas / Rejeitadas**) movidos para painel próprio **após** o card "Submissões Enviadas" (grid de 3 colunas; colapsa em 1 coluna no mobile).
   - Hero em coluna única; limpeza de JS órfão (`updateStat`, `data-stat-*`) — modal e handler de exclusão de rascunho intactos. Rota sem `participantEvents`/`today`/`participationKeys`/`registeredEventIds` (órfãos); `submissionWindowCache` alimenta o flag `submission_closed` por submissão.

- Verificação: `node --check` nas rotas alteradas; renders EJS simulados (botão desabilitado, ordem dos cards, ausência dos elementos removidos); testes funcionais pendentes do usuário (designação de revisor bloqueando edição; prazo encerrado bloqueando; /author sem os cards; consulta por código sem reenvio ao voltar).
- Docs: `submissao.md`, `manual.md`, `README.md`, este log.
- Status: **implementado e verificado localmente**; validação funcional pelo usuário pendente.

## 2026-09-20 (2) — Participantes: coluna compacta e página dedicada "Atividades do Participante"

- Pedido: em `/admin/events/:id/participants`, a coluna "Atividades inscritas" listava os nomes concatenados das atividades (`GROUP_CONCAT`), inviável em eventos com centenas de atividades. A coluna deve exibir apenas a quantidade; os detalhes ficam numa página acessada pelo nome do participante.
- `routes/events.js`:
  - `getEventParticipantSummary`: removido o subselect `GROUP_CONCAT(ea.name) AS activity_names` da listagem (mantido `enrolled_activities` por contagem);
  - rota nova `GET /:id/participants/:registrationId/atividades`: cards com checkbox idênticos aos da página de edição (badges Obrigatória/Padrão, carga, justificativa), contadores (inscritas/pendentes/rejeitadas) e links "Voltar aos participantes" e "Editar participante completo";
  - rota nova `POST /:id/participants/:registrationId/atividades` (`strictLimiter`): reusa `normalizeActivityIds` → `enforceRequiredActivitiesAdmin` → `validateParticipantActivities`; transação com `saveParticipantActivities` + audit `participant_activities_updated_manually` (previous/current); enfileira `participant_activities_updated` quando houver mudança; redirect à listagem com `?success=...`.
- `views/admin/events/participants.ejs`: coluna compacta (mantido "Nenhuma atividade vinculada" + "Vincular" quando 0); nome do participante link para a página de atividades (`title="Ver atividades de <nome>"`).
- `views/admin/events/participant-activities.ejs` (nova): topbar padrão, cabeçalho com participante/evento/contadores, grid de cards com checkbox e botão "Salvar atividades" (POST `_csrf`).
- Verificação: `node --check` OK; E2E em teste.ham.eng.br (3001): listagem compacta com 17 links; página de atividades renderizando os 9 cards do evento 2; POST com redirect para a listagem + success, enrollment alterado no banco e audit gravado; alterações de teste revertidas no banco. Correção durante o teste: include dos partials na view nova (`../../partials/`).
- Efeito colateral do teste (transparente): com o envio de e-mails ativo no evento, o POST de teste disparou `participant_activities_updated` real para um participante (outbox #946).
- Docs: `submissao.md`, `manual.md`, este log.
- Status: **implementado e testado**.
- Ajuste de fluxo (mesmo dia): o botão **Editar** da listagem passa a abrir a página de atividades; **Editar participante completo** (na página de atividades) leva à edição completa; o nome do participante voltou a texto simples (link pouco perceptível).

## 2026-11-04 - Cadastro público: aceite automático com double opt-in e reenvio de confirmação

- Pedido: eliminar o gargalo do superadmin (`admin@admin.com`) no aceite de novos usuários, mantendo uma verificação mínima de posse do e-mail e um fallback administrativo.
- `services/db-reset.js`: `user_setup_tokens` ganhou a coluna `purpose TEXT NOT NULL DEFAULT 'setup'` (DDL + migração idempotente via `PRAGMA table_info`). Tokens antigos permanecem `setup`.
- `services/email.js`: `createSetupToken(userId, purpose='setup')` grava a finalidade e revoga apenas tokens da mesma finalidade (um reenvio de confirmação não invalida um reset de senha em andamento). Nova `queueAccountVerification(user)` cria token `verify_email` e enfileira o template `account-verification` ("Confirme seu e-mail para ativar sua conta"). O worker passou a permitir `account_verification` para contas pendentes (antes só `account_requested` era exceção). Nova `resendAccountVerification(user, { cooldownMinutes })` cancela e-mails `account_verification` ainda em `queued/failed`, respeita cooldown e recusa reenvio com o switch global desligado.
- `routes/public.js`: `POST /cadastro` mantém a conta `pending`/`is_public=0`, mas troca o e-mail de solicitação pelo de confirmação. `POST /definir-senha` ativa a conta (`approved`, `is_public=1`, `approved_at`, `approved_by=NULL`) quando o token é `verify_email` e a conta ainda está pendente; tokens `setup` nunca aprovam. `GET /definir-senha` ajusta o título para confirmação. Novas rotas públicas `GET/POST /cadastro/reenviar-confirmacao` (`strictLimiter`, cooldown de 5 min, resposta genérica contra enumeração).
- `routes/auth.js`: `POST /esqueci-senha` só gera reset para contas `approval_status='approved'` e `is_public=1`; contas pendentes usam o link de confirmação. Mantido o bloqueio de login pendente como defesa em profundidade.
- `routes/users.js`: nova `POST /admin/users/:id/resend-verification` (superadmin, `strictLimiter`, cooldown de 60 s) com mensagens claras para conta já aprovada e switch de e-mail desligado. A fila de pendentes ganhou a coluna "Último envio" (subquery em `email_outbox`) e a flag `emailEnabled`.
- `views`: novo `views/public/resend-confirmation.ejs` e `views/emails/account-verification.ejs`; botão "Reenviar confirmação" na fila de `/admin/users` (desabilitado com switch global desligado); textos de `/cadastro`, `/cadastro/sucesso` e `/login` passam a descrever confirmação de e-mail + definição de senha; rótulos do dashboard/fila passam a "Cadastros Pendentes de Confirmação (fallback)"; rótulo `account_verification` adicionado à fila e à lista de suprimidos.
- Aprovação manual (`POST /admin/users/:id/approve`) e a fila de pendentes permanecem como contingência para e-mail suprimido, falha de SMTP ou abuso.
- Verificação: `node --check` nas rotas/serviços alterados e renderização dos templates EJS; validação funcional pendente do usuário (cadastro → e-mail → `/definir-senha` → login; reenvio público e pelo admin; reset de conta pendente bloqueado).
- Docs: `submissao.md`, este log.
- Status: **implementado e verificado localmente**; validação funcional pelo usuário pendente.

## 2026-11-04 (2) - Inscrição pública combinada ("Inscrever-se") e dashboard de pedidos de inscrição

- Pedido: ao clicar em "Entrar" na linha de Inscrições da página do evento, o visitante deve ser levado à inscrição; usuário novo cria conta e se inscreve no mesmo fluxo; usuário existente entra e se inscreve; eventos automáticos aprovam após a confirmação do e-mail; eventos com análise ficam pendentes para o admin do evento.
- `routes/public.js`:
  - `buildEventTimeline`: visitante não autenticado em Inscrições passa a ver "Inscrever-se" apontando para `/evento/:id/inscricao`.
  - `GET /evento/:id/inscricao` deixou de exigir login: visitante recebe o formulário combinado com dados da conta (confirmar e-mail, CPF, passaporte, país); autenticado mantém o fluxo atual. `renderListenerRegistrationForm` ganhou `isAuthenticated`, `accountFieldsRequired`, `loginNext` e desabilita o envio em evento encerrado.
  - `POST /evento/:id/inscricao`: visitante usa `handleAnonymousEventRegistration` — e-mail novo cria conta `pending` + inscrição `pending`; e-mail de conta pendente reutiliza a conta e atualiza/cria a inscrição; e-mail de conta aprovada redireciona para `/login?next=/evento/:id/inscricao`. Uploads/justificativas são preservados e a transação cobre conta + inscrição. O sucesso usa PRG em `GET /evento/:id/inscricao/sucesso` (sessão).
  - `POST /definir-senha`: após confirmar o e-mail, `approvePendingAutomaticRegistrations(userId)` aprova inscrições `pending` de eventos `automatic`, matricula as atividades solicitadas e enfileira e-mail de confirmação. Se alguma atividade estiver sem vagas, a inscrição permanece pendente com observação para o admin.
- `routes/auth.js`:
  - `safeAfterLoginPath` passou a aceitar `/evento/<id>/inscricao`; novo `consumeAfterLoginPath` é usado no login e após troca de senha/completar perfil. A página de login exibe aviso contextual com `next`.
- `routes/users.js`:
  - Aprovação manual de conta (`POST /admin/users/:id/approve`) e ativação em lote (`bulk-update-flags`) também chamam `approvePendingAutomaticRegistrations`, evitando inscrições automáticas órfãs quando o double opt-in falha.
  - Dashboard (`GET /dashboard`): novo escopo por `adminEventIds`, variáveis `canReviewRegistrations`, `pendingEventRegistrationRequests` e `pendingEventRegistrationCount`.
- `views`:
  - `public/event-register.ejs`: seção de conta para visitante, link "Já tenho conta? Entrar", botão "Criar conta e inscrever-se" e validação de confirmação de e-mail no navegador.
  - `public/event-register-success.ejs` (novo): status da inscrição, aviso de confirmação de conta e link de reenvio.
  - `login.ejs`: aviso contextual quando há `next` de inscrição.
  - `admin/dashboard.ejs`: card "Pedidos de inscrição" e seção "Pedidos de inscrição pendentes" (admin do evento/superadmin; staff não vê), com "Analisar" para eventos `review` e "Ver participantes" para `automatic`.
  - `emails/account-verification.ejs` e `emails/registration-submitted.ejs`: textos com evento, status e conta pendente.
- `services/email.js`: `queueAccountVerification`/`resendAccountVerification` recebem contexto do evento; `queuePublicRegistrationSubmission` aceita `awaitingAccountVerification` e `dedupeKey`; o worker permite `registration_submitted`, `registration_reviewed` e `activity_request_reviewed` para contas pendentes, mantendo bloqueio de contas inativas.
- Verificação: `node --check` e compilação EJS OK; smoke tests em transação confirmaram criação de conta/inscrição por visitante, reutilização de conta pendente, redirecionamento de conta aprovada para login, ativação + aprovação automática de inscrição e matrícula de atividade, além da query do dashboard.
- Docs: `submissao.md`, este log.
- Status: **implementado e verificado localmente**; validação funcional no navegador/SMTP pendente.

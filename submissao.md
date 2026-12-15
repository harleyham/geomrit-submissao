# Gerência de Eventos

## Visão Geral

Aplicação web para gestão de eventos acadêmicos e científicos, com inscrição de participantes, submissão de artigos, revisão, controle de presença e emissão de certificados de participação.

Versão atual do projeto: **V0.36**.

Data de referência desta especificação: **16/09/2026**.

## Objetivo do Produto

O sistema deve permitir:

1. Gerenciar eventos, como cursos, seminários, escolas de verão e atividades correlatas.
2. Receber, organizar e analisar submissões de artigos científicos.
3. Registrar participantes por evento, incluindo participantes sem artigo, autores e apresentadores.
4. Gerenciar listas de presença vinculadas aos eventos.
5. Gerenciar e emitir certificados de participação.
6. Gerenciar usuários com múltiplos perfis no mesmo cadastro.
7. Atribuir artigos a revisores e registrar pareceres com recomendação.
8. Consolidar apoio à deliberação final administrativa por evento.

## Stack Atual

| Camada | Tecnologia |
|--------|-----------|
| Backend | Node.js + Express |
| Banco de dados | SQLite (`better-sqlite3`) |
| Renderização | EJS |
| Sessão | `express-session` |
| Segurança | `helmet`, `bcryptjs` |
| Upload | `multer` |
| Certificados em PDF | `pdfkit` |
| Infra complementar | `compression`, `method-override`, `archiver` |

## Escopo Funcional Implementado

### Administração

- Login unificado por e-mail e senha.
- Dashboard com estatísticas gerais.
- Dashboard com cards e listas de pendências para artigos sem revisor, em análise, prontos para deliberação final, pedidos de subsídio, **pedidos de inclusão em atividades** (solicitados por participante aprovado e ainda não inscritos) e solicitações de cadastro.
- Dashboard com contadores `Total de Usuários`, `Eventos Realizados` e `Inscritos em Eventos Futuros`.
- CRUD de eventos.
- Logo do evento: upload de PNG/JPEG (até 5 MB) no formulário de criação/edição, com prévia imediata e nome do arquivo selecionado, preview do logo persistido e checkbox "Remover logo atual"; arquivo em `uploads/event-logos/` e exibido nas páginas públicas, no relatório do evento (`/admin/reports?eventId=`, no cabeçalho da tela e no cabeçalho de impressão/PDF) e nos materiais impressos do evento (crachá, lista de presença e folha com QR Code).
- Conteúdo público do evento a partir de PDF: upload opcional de até 50 MB na criação/edição, substituição ou remoção administrativa e publicação em `/evento/:id/conteudo` para eventos publicados ou encerrados.
- Encerramento de evento publicado por ação explícita (status `encerrado`), com badge âmbar e botão "Encerrar" na listagem administrativa.
- Listagem administrativa de eventos: botão "Página pública" na coluna Ações (abre em nova aba) levando à página pública `/evento/:id`, exibido apenas para eventos publicados/encerrados (a rota pública retorna 404 para rascunhos).
- Configuração de múltiplas áreas/trilhas por evento.
- Configuração explícita de evento com ou sem submissão de artigos.
- Cadastro de descrição breve ou ementa para atividades dos tipos palestra e minicurso, exibida em coluna própria na página pública do evento.
- Configuração explícita de evento com inscrições abertas ao público ou realizadas somente pela administração (toggle "Inscrições abertas ao público?", coluna `events.public_registration`, padrão público).
- Configuração de confirmação automática ou de análise administrativa da inscrição pública, com aprovação total, parcial ou recusa das atividades solicitadas.
- E-mails transacionais com fila persistente, master switch global e por evento, identidade editável por evento, logo opcional, retentativas e histórico de envio. Gatilho de resultado da análise de pedidos de inscrição em atividade: aprovar ou negar um pedido ("Sim (aprovar)"/"Não (negar)" na edição do participante) enfileira a mensagem `activity_request_reviewed` para a pessoa com a atividade decidida; com o envio desativado (global ou do evento) a mensagem fica suspensa, no padrão dos demais gatilhos.
- **Esqueci a senha (autoatendimento público)**: link "Esqueci a senha" abaixo de "Solicitar novo cadastro" na página de login abre `/login/esqueci-senha` (GET/POST, `strictLimiter`, CSRF); informado o e-mail cadastrado, cria token de uso único (hash em `user_setup_tokens`, 72h, revoke de tokens anteriores) e enfileira `password_reset` ("Redefinição de senha solicitada") com o link `/definir-senha?token=...`. A senha atual só é substituída — e `password_changed` marcada — quando o link é usado (formulário de definição já existente); pedido de reset **não** reseta nem bloqueia a conta. Resposta genérica (idêntica para e-mail existente ou inexistente) contra enumeração; com o master switch global desativado, exibe aviso de envio desativado sem criar token.
- Dashboard com lista "Ver mensagens pendentes" e contador de pendentes em atualização automática (consulta periódica à fila, sem recarregar a página; o bloco desaparece quando a fila esvazia).
- Configuração de subsídio a participantes por evento.
- Acompanhamento de inscrições, participação e elegibilidade para certificados de participação por evento.
- Gestão de usuários em `/admin/users`.
- Atualização em lote de perfis e status de usuários.
- Visualização administrativa da área de participante de um usuário.
- Visualização de artigos por evento.
- Página administrativa do artigo com leitura dos pareceres já enviados; o badge de **Status** exibe rótulos em português (Pendente, Em análise, Aprovado, Rejeitado), igual ao combobox de deliberação.
- Atribuição de revisores com sugestão por trilha/área do artigo.
- Deliberação final administrativa na própria página do artigo, com definição de status e modalidade `oral` ou `poster`.
- Relatórios por evento com consolidação de pareceres.
- Página administrativa por evento para analisar pedidos de subsídio, ler documentos anexados e registrar aprovação ou reprovação.
- Impressão do relatório do evento em PDF pelo navegador.
- Seleção de seções do relatório antes da impressão em PDF.
- Relatório do evento com card "Participantes que avaliaram" (participantes distintos) e, por atividade, contagem de avaliações com botão "Ver avaliações (n)" que expande a lista (nome, data e texto).
- Relatório do evento com, por atividade, checkbox **"Participantes no PDF (n)"** que expande a tabela Nome/E-mail/Órgão/Presença (badge **Presente** com `x/y etapas` quando houver etapas, ou **Ausente**); a seção entra no PDF quando marcada.
- Gestão administrativa de participantes por evento, com criação de conta, inscrição, edição e remoção condicionada.
- Filtro **Atividade** na listagem de participantes (`/admin/events/:id/participants?activity_id=`): select com as atividades do evento (exceto os tipos de convívio — café da manhã, coffee break, brunch, almoço e jantar), aplicado à listagem e aos contadores; preservado na paginação e na seleção de "por página".
- Listagem de atividades com botão **"Participantes (n)"** por atividade, levando à listagem de participantes já filtrada por aquela atividade.
- Importação de participantes via CSV ou XLSX, com auto-detecção de delimitador (vírgula ou ponto-e-vírgula), compatibilidade com quebras de linha Windows (CRLF) e Unix (LF), detecção flexível de colunas (nome, e-mail, instituição, telefone, CPF, passaporte), criação ou atualização de contas, senha temporária e resumo do processamento.
- **Envio de e-mail para grupo por evento** (card "Enviar e-mail para grupo" na página de participantes, `POST /admin/events/:id/email-groups`): restrito ao superadministrador e administradores do evento (staff não). Grupos de destinatários (com contagem exibida no select): **todos os inscritos do evento** (inscrições aprovadas), **por papel do evento** (`event_user_roles`, inscrito ou não — Participante, Revisor, Palestrante, Professor, Apresentador Oral/Pôster, Administrador, Staff) e **participantes de uma atividade** (inscritos na atividade, incluindo tipos de convívio). Destinatários aptos: conta ativa (`is_public=1`), aprovada e com e-mail (mesmo critério do lembrete automático de evento). Uma mensagem por destinatário (template `direct-message`) com a **identidade do evento** (remetente, assinatura e logo), confirmação prévia com a contagem ("Enviará para N destinatários") e `confirm` do navegador. Respeita o master switch global e o switch de e-mails do evento: com envio desativado as mensagens são registradas como *suppressed* (visíveis na "Lista de e-mails suprimidos" do dashboard) e nada é entregue até reativação; mensagens enfileiradas podem ser canceladas em lote por "Limpar fila". Conteúdo em texto simples com assinatura automática do evento.
- Duas rotas de importação distintas: por evento (`/admin/events/:id/import-users`) cria usuários e inscreve no evento; por usuários (`/admin/users/import`) cria apenas usuários sem inscrição.
- Relatório detalhado pessoa por pessoa na importação, com status individual (Sucesso, Falha, Ignorado), descrição detalhada e download em CSV.
- Modelo CSV vazio com cabeçalho pré-preenchido disponível para download nas páginas de importação.
- Seleção explícita das atividades na inscrição pública ou administrativa, com edição posterior pelo participante em `/evento/:id/atividades` ou pelo administrador no cadastro da participação.
- Cadastro e edição de atividades com **datas e horários opcionais** (sem `required` no form; sem data e/ou horários, a atividade tem o rótulo unificado **A definir**, badge âmbar na listagem administrativa e é ordenada por último). Nesse estado a **sala é removida** em vez de bloquear o save (`resolveRoomAllocation`/`syncTargetAssignments`: `room_assignments` exige data e horários NOT NULL) — aviso "Sala removida: defina data e horários para realocar." (ou "Sala não alocada..." na criação). Atividades A definir não entram na grade/barras públicas e não têm janela de check-in QR; a chamada administrativa continua disponível. Campo opcional de link da transmissão de vídeo (máximo de 500 caracteres; vazio remove o link), exibido na listagem administrativa (ação "Vídeo") e no card público "Atividades do Evento". A atividade também pode configurar **número máximo de participantes** (`max_participants`, vazio = sem limite — aplicado às auto-inscrições de participantes; o admin pode exceder com destaque visual "Vagas esgotadas" na listagem), **aprovação obrigatória** (`requires_approval`: inscrições de participantes viram pedidos aguardando análise) e **automática para participantes** (`required_for_participants` = obrigatória / `default_for_participants` = padrão para todos — inscritos em todos os participantes, retroativo ao marcar, fora da escolha na inscrição) — ver "Atividades automáticas para participantes" e "Inscrição do participante em minicursos pela página do evento".
- Checkbox "Haverá transmissão de vídeo" ao lado do campo de link (`has_video`): marca a atividade como transmitida mesmo sem o link ainda disponível; o link preenchido impõe a flag automaticamente; a listagem administrativa exibe o rótulo "Transmissão" (sem link) quando a flag está definida sem URL.
- Gestão de etapas: campo opcional de link da transmissão da etapa (máximo de 500 caracteres; vazio → usa o vídeo da atividade) e checkbox "Haverá transmissão de vídeo" (`activity_sessions.has_video`), no mesmo padrão da atividade; a listagem de etapas exibe "Vídeo" (com link) ou "Transmissão" (flag sem link).
- Descrição breve da etapa: campo opcional de até 2000 caracteres na criação e edição de etapas (coluna `activity_sessions.description`), exibido na coluna **Descrição** da listagem de etapas; validação server-side com erro para textos acima do limite.
- Gestão de salas por evento (`/admin/events/:id/rooms`): cadastro de quantas salas desejar, cada uma com nome, **tipo** (`type1` Tipo 1, `type2` Tipo 2, `type3` Tipo 3, `auditorium` Auditório, `mini_auditorium` Mini Auditório, `foyer` Foyer, `coffee_break` Coffee break, `restaurant` Restaurante, `posters` Posters) e **capacidade livre** informada pelo administrador (opcional; se preenchida, inteiro maior que zero, para qualquer tipo). Os rótulos vêm de `services/rooms.js` (`ROOM_SIZES`/`roomLabel`); o tipo é armazenado em `event_rooms.size` e a capacidade em `event_rooms.capacity`. Salas com alocações não podem ser excluídas.
- Página de salas com formulário de criação/edição (nome, tipo e capacidade sempre visível), listagem (Nome, Tipo, Capacidade, Alocações, Ações), card "Aguardando sala" (etapas e atividades sem etapas ainda sem sala, com botão "Alocar sala" para abrir o formulário de edição), reserva de sala pelo próprio evento (quando não há atividades) e botões de relatório "Ocupação por dia" e "Agenda por sala".
- Controle de presença simples por evento e chamada por atividade, com ações explícitas para marcar, atualizar ou remover presença.
- Chamada da atividade com seção "Avaliações dos participantes" (nome, data e texto de cada avaliação registrada na atividade, com estado vazio quando não há avaliações).
- Download em lote dos PDFs submetidos em arquivo ZIP por evento.
- Configuração de certificados por evento e por papel, com elegibilidade por presença no papel correspondente ou, para revisores, por parecer enviado; emissão, reemissão versionada e download autenticado em PDF.
- Biblioteca de fundos PNG/JPEG para certificados: seleção de fundo existente ou upload de novo arquivo. O card "Biblioteca de fundos" exibe miniaturas dos fundos do evento com edição de nome (renomear) e exclusão (bloqueada enquanto houver certificado emitido usando o fundo). Fundos enviados são privados do evento de origem (listagem, visualização, prévia e regras validadas por evento); os fundos padrão de `assets/Fundos` são compartilhados por todos os eventos.
- Reset total do banco de dados (`/admin/db/reset`) via painel admin, acessível **exclusivamente** para `admin@admin.com`. Apaga todas as tabelas, arquivos de upload (artigos, certificados, fundos) e recria o banco limpo com schema, indexes, triggers e seed do administrador padrão. Necessário reinício do servidor para recarregar a conexão.
- Middleware `requireSuperAdmin` em `security/super-admin.js` que restringe funcionalidades sensíveis ao `admin@admin.com`. Usuários com perfil de administrador em eventos são bloqueados com 403.
- Fluxo de aprovação de usuários corrigido: ao aprovar um cadastro (`/admin/users/:id/approve`), o sistema agora redefine `password_changed = 0` e `profile_completed = 0`, obrigando o usuário a trocar a senha e completar o perfil no primeiro login.
- Correção da exclusão de usuários/participantes via `_method=DELETE` (17/08): o `method-override` agora usa getter por função em `server.js` (lê `_method` do body, com fallback para a query) e roda **depois** dos parsers de body — na versão instalada do pacote, getter por string lia apenas a query, então o hidden input `_method` nunca era processado e os botões "Excluir" caíam no handler de atualização (`SqliteError: NOT NULL constraint failed: users.name`).
- Correção na função `updateUser`: se os campos `name`/`email` não forem enviados pelo formulário, os valores existentes do banco são preservados, evitando erro `NOT NULL constraint failed`.
- Correção do formulário de cadastro público: `validateAndHandle` agora recebe `...v.registration` (spread operator) em vez de `v.registration` como array, resolvendo `TypeError: v.run is not a function`.
- Middleware `validateAndHandle` agora inclui `.catch()` para evitar requisições penduradas quando Promise rejections ocorrem.
- Partial `csrf-inject` adicionado ao formulário de criação/edição de eventos (`views/admin/events/form.ejs`), resolvendo erro de token CSRF ao criar eventos.
- Handler global de `unhandledRejection` adicionado ao `server.js` para capturar e logar Promise rejections não tratadas.
- Removidos campos duplicados de `_method=DELETE` nos formulários de exclusão de usuários.
- **Segurança reforçada (auditoria 24/08/2026)**: token CSRF aceito apenas por header/body (não cookie); `req.session.regenerate()` no login para prevenir session fixation; `RequireSuperAdmin` valida no banco (conta ativa, aprovada, senha trocada, `is_admin`) em vez de confiar só no e-mail na sessão; seed do admin não loga a mais; migração de senhas legadas passa por hash do bcrypt (não em texto puro); upload de importação usa `path.basename` no nome do arquivo (contra path traversal); reset de senha gera valor temporário forte e aleatório (sem hardcoded); JSON de contas injetado em `<script>` passa por codificação específica para script (`jsonForScript`), impedindo XSS stored. Detalhes em `submissao_log.md` e `plano.md` (Ciclo 6).
- **Correções de hardening e robustez (25/08/2026)**: política de senha unificada (8+ caracteres + maiúscula + minúscula + número) em todas as vias; `SESSION_SECRET` obrigatória (o servidor recusa o início sem ela); janelas de data e status do cronograma calculados no fuso America/Sao_Paulo (independentes do fuso do host); restore de backup com rollback de `uploads/`; importação XLSX normaliza células (CPF/CEP mantidos, sem zeras à esquerda perdidas); operações multi-tabela atômicas (criação/exclusão de evento, emissão de certificados) e enfileiramento de e-mail protegido (`try/catch`, fora da transação na emissão em lote); escape de dados em `confirm()`/`<script>` via `jsonForScript` e `VACUUM INTO` sem bind. Detalhes em `submissao_log_v2.md`.
- **Correção crítica de autenticação e proxy (revisada em 01/09/2026)**: o processo Node escuta em `127.0.0.1` por padrão, `TRUST_PROXY` restringe os proxies confiáveis e os limitadores usam `req.ip`. Isso preserva cookies `Secure` atrás do nginx sem compartilhar o contador entre todos os clientes nem confiar em `X-Forwarded-For` de acesso direto.

### Revisão

- Login pelo fluxo unificado.
- Dashboard do revisor.
- Lista de artigos pendentes baseada em `assignments` sem `reports`.
- Lista de artigos revisados baseada em `reports`.
- **Card "Artigos Atribuídos para Revisão" na Área do Participante (`/author`)**: usuário com papel `reviewer` em um evento vê, logo após o hero, um card por artigo atribuído a ele — mesmo critério do painel `/reviewer` (atribuição ativa em `assignments`, exceto `declined`, cruzada com o papel `reviewer` em `event_user_roles` para o evento do artigo). Cada card exibe evento, título, autor/colaborador, área, tipo (Oral/Pôster), data de submissão e a situação — badge **"Pendente de análise"** (sem `reports`) ou **"Parecer enviado"** — com botão "Revisar artigo"/"Ver revisão" que leva à análise em `/reviewer/articles/:id` (onde o parecer pode ser enviado ou reeditado). O título da seção mostra a contagem de pendentes; pendentes de análise vem primeiro; limite de 50 atribuições. A seção só renderiza quando há atribuições.
- Envio de parecer com recomendação individual e **sugestão de modalidade (Oral/Pôster)** `reports.suggested_type`, opcional e reeditável (reenvio vazio limpa a sugestão); a sugestão embasa a deliberação final e é exibida como badge "Sugere Oral/Pôster" na página administrativa do artigo — a modalidade efetiva (`articles.type`) só muda na decisão administrativa, sem deliberação final automática do artigo.
- **Nota Atribuída** no parecer (`/reviewer/articles/:id`): campo opcional na escala 1–5 com decimais (média de fatores), gravado em `reports.score` (`REAL`; migração idempotente reconverte o `INTEGER` legado no boot) e reapresentado ao reeditar o parecer; validado em `reviewerForm` (`isFloat` 1–5; separador decimal com ponto **ou vírgula** — `4,5` é convertido para `4.5`) e exibido como badge "Nota X" na lista de revisores do detalhe do artigo (`/admin/articles/:id`).
- **Nota Média do artigo** no detalhe administrativo (`/admin/articles/:id`): item "Nota Média" no grid "Informações" (exibido só quando há ao menos um parecer com nota) com a **média aritmética** das notas dos revisores — `AVG(reports.score)` sobre os pareceres das atribuições do artigo, com até duas casas decimais em vírgula (ex.: `4,50`) e a contagem de notas consideradas ("média de N notas de revisores", singular quando 1). Pareceres sem nota (`score` `NULL` — campo opcional) ficam fora do cálculo; com um único revisor com nota, a média é a própria nota; nada é persistido (valor recalculado a cada carregamento) e a média é visível apenas na visão administrativa.
- **Ranking por Nota** na listagem de artigos do evento (`/admin/articles?eventId=`): a opção **"Nota — maior primeiro"** do select "Ordenar por" aplica a ordenação `rank_desc` — artigos pela **Nota Média** decrescente (média aritmética das notas não nulas dos revisores), empate desempatado pela data mais recente e **artigos sem nota no fim da lista**; o botão dedicado "Ranquear" foi removido a pedido do usuário (15/12/2026), pois o select já cobre a ordenação. A tabela tem a coluna **"Nota Média"** (média com duas casas em vírgula + contagem de notas consideradas, ex.: `4,50 (2)`; travessão sem nota).
- **Relatório final de análise dos artigos (PDF)** na listagem (`/admin/articles?eventId=`): botão verde abaixo de "Baixar todos os PDFs" (`GET /admin/articles/report-pdf?eventId=`, serviço `services/article-report.js`, pdfkit em A4 paisagem) gera PDF com (a) **logo do evento** (quando configurado) centralizado como primeiro elemento, nome do evento, local e período de realização (`dd/mm/yyyy`, com fallbacks "a partir de"/"até"/"A definir"), (b) listagem de todos os artigos não-rascunho ordenados pela **Nota Média** (mesmos critérios do "Ranquear": médias não nulas decrescentes, empate e artigos sem nota desempatados pela data mais recente) com número, título, nota (`4,56` ou travessão — apenas a média, sem a contagem de revisores) e coluna final **"Decisão"** (`APROVADO`/`REJEITADO`/`PENDENTE`, derivada de `articles.status`) e (c) ao final do documento, os nomes dos revisores do evento (distintos, ordem alfabética), **um por linha com espaçamento generoso entre as linhas para assinatura digital**. A tabela tem colunas #/Artigo/Nota Média/Decisão (os revisores não ficam mais listados por artigo). Não aplica os filtros da tela — o relatório cobre o evento inteiro.
- **STATUS da listagem = decisão administrativa** (`/admin/articles?eventId=`): a coluna STATUS exibe **"Pendente"** enquanto não há decisão administrativa (estados de fluxo `pending` e `in_review` — com tooltip "Em análise (revisores trabalhando)" no caso de `in_review`), **"Aprovado"** ou **"Rejeitado"** somente após decisão (select de AÇÕES, Deliberação Final no detalhe ou decisão nos relatórios); o parecer individual do revisor nunca exibe "Aprovado" na listagem. O botão 📄 de AÇÕES deixa de ser o download do artigo e passa a encaminhar ao detalhe (`/admin/articles/:id?eventId=`), onde o administrador vê os pareceres de todos os revisores (o download permanece no botão "Baixar PDF" do detalhe); o select de AÇÕES mantém os quatro status como controle administrativo.
- **Arquivos da Submissão** na página de análise (`/reviewer/articles/:id`): seção entre o resumo e o parecer com download do **arquivo do artigo** (`articles.pdf_path`, via `GET /reviewer/articles/:id/download`) e, quando o autor tem **pedido de subsídio** no evento (`event_registrations.subsidy_requested = 1`, vinculado por conta ou por e-mail de submissão), dos documentos enviados — **Histórico Escolar**, **Carta de Motivação** e **Carta de Recomendação** (`GET /reviewer/articles/:id/subsidy-document/:documentType`; exibidos só quando o arquivo existe). Ambas as rotas exigem papel `reviewer` **e** atribuição ativa no artigo (mesmo critério da página) e validam o nome do arquivo contra path traversal (nome simples existente em `uploads/`); a seção só renderiza quando há ao menos um arquivo.
- **Reapresentação dos campos ao reeditar o parecer** (`/reviewer/articles/:id`): recomendação, nota, notas da revisão e motivo da rejeição são reapresentados a partir do `reports` existente. O motivo da rejeição não tem coluna própria — o POST o anexa a `reports.report` com o marcador `\n\nMotivo da rejeicao: ` — e a página divide o texto pelo marcador (`splitReportForPrefill`) para preencher os dois campos separados; o formato de gravação não muda (sem migração).
- Navegação cruzada para a área do participante e o dashboard admin quando o usuário acumula perfis.

### Público

- Listagem de eventos publicados; eventos encerrados aparecem em bloco separado **"Eventos Encerrados"** ao final da página inicial, com badge âmbar "Encerrado".
- Logo do evento exibida no card do evento na página inicial e no topo da página pública do evento (quando configurada).
- Página pública do evento com URL destacada e tabela de cronograma por etapa.
- Página pública do evento com card "Atividades do Evento": atividades do evento ordenadas por data (sem data por último) e nome, com o link da transmissão de vídeo ao lado do nome da atividade (botão "Assistir transmissão" em nova aba quando configurado; aviso "Transmissão prevista — link a ser divulgado" quando a flag `has_video` está definida sem link; espaço vazio quando não há transmissão). Atividades com etapas exibem uma sub-linha por etapa (data e nome indentados), com a descrição breve da etapa na coluna **Descrição / Ementa** (traço quando vazia); a etapa mostra o próprio vídeo quando configurado, senão herda o vídeo da atividade (com o aviso de transmissão prevista quando a flag da etapa ou da atividade está definida).
- Página pública do evento com seção **Transmissões** (após "Programação nas Salas"): lista atividades e etapas com vídeo, na ordem cronológica (sem data por último), exibindo botão "Assistir transmissão" (nova aba) para o link próprio ou herdado da atividade ("vídeo da atividade"), e aviso "Transmissão prevista — link a ser divulgado" quando a flag `has_video` está definida sem link; a seção só aparece quando o evento tem ao menos uma atividade/etapa com vídeo configurado.
- Visualizações da seção "Atividades do Evento" na página pública: **Cards** (padrão, agrupados por tipo), **Lista** e **Grade (dia × hora)** — na grade, os dias ficam nas colunas, o horário de início nas linhas e cada célula exibe o intervalo **início–fim** e o nome da atividade/etapa; atividade **sem etapas** cadastrada com intervalo de vários dias aparece em **todos os dias** do intervalo (etapas permanecem no dia próprio).
- Quarta visualização **Grade (dia × hora) – Barras**: eixo temporal contínuo por dia (dias nas colunas, dinamico da primeira à última hora ocupada; 56px por hora com linhas-guia por hora), com **barras retangulares da cor do tipo de atividade** cobrindo do `time_start` ao `time_end` da atividade/etapa (etapas herdam a cor e o rótulo `Atividade : Etapa`; atividade sem etapas multi-dia repete a barra em todos os dias do intervalo); atividades simultâneas dividem a coluna do dia em faixas iguais (quantas atividades no mesmo período, tantas barras lado a lado, por atribuição greedy de "faixas" — a barra e colocada na primeira faixa livre que ja terminou). Regras: sem `time_end` a barra cobre 1 hora (cruzando meia-noite, é posicionada no dia seguinte); etapa com data mas sem horário rende **barra do dia inteiro** (tooltip "horário a definir" via `title` com o nome completo); estados vazios idênticos às demais visões e rolagem horizontal em telas estreitas.
- Bloco "Programação nas Salas" (página pública) e "Agenda por sala" (administração) rotulam as alocações via `assignmentLabel` (`services/rooms.js`): atividade sem etapas aparece **somente com o próprio nome**, etapa como `<Atividade>: <Etapa>`, etapa sem atividade como `Etapa: <nome>` e reserva do evento como `Reserva do evento`.
- Inscrição pública de participante sem artigo, vinculada a conta autenticada.
- Inscrição somente pela administração: quando o evento tem `public_registration = 0`, a página `/evento/:id/inscricao` exibe a mensagem "As inscrições deste evento são realizadas somente pela administração." com o botão de envio desabilitado, o `POST` é bloqueado e a linha "Inscrições" não aparece no cronograma público da página do evento (participantes já inscritos continuam vendo "Minhas participações").
- Seleção das atividades durante a inscrição (reconfigurável na própria página de inscrição) e manutenção em `/evento/:id/atividades`, que lista somente as atividades em que o participante está inscrito; atividades com presença registrada não podem ser removidas. Para atividades com etapas, o card de cada atividade mostra quantas presenças o participante já tem e quais etapas foram frequentadas (ex.: "3 de 5 presenças — Aula 1 · Aula 2 · Aula 3").
- Avaliação de atividades: em `/evento/:id/atividades`, o participante inscrito registra uma avaliação por atividade (texto livre de até 2000 caracteres); com o evento encerrado, as inscrições ficam travadas, mas as avaliações das atividades já inscritas continuam editáveis.
- Submissão de artigo com geração de código de acesso; após o envio, o botão secundário leva à **Área do Participante** ("Ir para a Área do Participante").
- Página do participante em `/author` para acompanhar inscrições, participações, rascunhos e submissões (hero em coluna única; stats "Em andamento / Aprovadas / Rejeitadas" em painel próprio ao final da página). Quem tem papel `reviewer` em algum evento vê também o card **"Artigos Atribuídos para Revisão"**, com link direto para a análise (detalhes na seção Revisão).
- Edição de submissões em `/author`: rascunhos por `Continuar Preenchimento`; submissões pendentes por botão **Editar** (`/submeter/:eventId?draftId=`, formulário pré-preenchido; ao salvar voltam a `pending` para reavaliação, mantendo o código de acesso). A edição de submissão pendente é bloqueada **quando há revisor designado** (`assignments`) ou **fora do prazo de submissões** — nesse caso o botão aparece desabilitado com a razão (tooltip) e o acesso direto ao formulário não pré-preenche; o POST rejeita sem criar duplicata. Rascunhos continuam editáveis fora do prazo.
- Área do Participante acessível também ao administrador com a própria conta: botão "Área do Participante" no menu superior das telas administrativas.
- Consulta por código com padrão PRG (Post/Redirect/Get): o POST redireciona 303 e o GET exibe o resultado, eliminando o aviso de "Confirmar reenvio do formulário" ao usar o botão voltar do browser.
- Perfil do participante em `/author/profile` com atualização de dados cadastrais (nome, e-mail, instituição, CPF, passaporte, país, telefone), formação acadêmica e troca opcional de senha.
- Área do participante acessível também a contas com múltiplos perfis, com atalhos para revisão e administração quando aplicável.
- Página pública de evento encerrado permanece acessível (detalhes e certificados), com aviso de encerramento; inscrição e submissão ficam bloqueadas.
- Consulta de submissão por código.
- Consulta por código com andamento agregado da avaliação, sem expor um único revisor como responsável oficial.- Verificação pública de certificados emitidos pelo respectivo código.
- Exibição pública de revisores ativos.
- Fluxo de participação conectado às atividades, chamadas e certificados: para participante, somente atividades com inscrição e presença são contabilizadas.
- Registro de presença por QR Code: a folha impressa por etapa (ou atividade sem etapas) contém um QR Code que abre a página `/presenca/:eventId/:activityId(/:sessionId)`; o usuário autenticado escolhe o papel exercido e marca a própria presença, no dia da etapa (ou no período da atividade, quando não houver etapas), **com tolerância de 10 minutos antes e depois** do período (janela calculada por data+hora em UTC-3 — início/fim da etapa ou da atividade; sem horário, o dia inteiro até 23:59 + tolerância).

## Perfis, Acesso e Sessão

### Usuário unificado

Todos os usuários estão na tabela `users`. Um mesmo registro pode acumular mais de um perfil.

Flags legadas de permissão no cadastro global:

- `is_admin`
- `is_reviewer`
- `is_public`
- `approval_status`
- `approved_at`
- `approved_by`

O usuário possui um único cadastro e login. **Todos os papéis de atuação são exclusivamente por evento**, em `event_user_roles`: `admin`, `staff`, `participant`, `reviewer`, `speaker`, `teacher`, `oral_presenter` e `poster_presenter` — atribuídos a contas ativas e aprovadas **inscritas ou não no evento** (desde 16/09/2026), **somente** na página de Papéis do evento (`/admin/events/:id/roles`) ou na edição do participante do evento (substituição atômica do conjunto, um participante pode acumular vários papéis) e **sem alterar o cadastro global** (a atribuição a não inscrito não cria inscrição); os papéis do superadmin (`admin@admin.com`) são imutáveis. Administradores consultam e administram artigos, pareceres e relatórios somente nos eventos em que possuem papel `admin`; `staff` permanece restrito à operação de participantes, presença, listas, QR e certificados. As flags `is_*` são legadas, não autorizam ações, e `is_admin` sobrevive apenas na linha do superadmin (`admin@admin.com`).

### Regras de acesso

- Superadmin (`admin@admin.com` com `is_admin = 1` confirmado no banco): acesso total, incluídos `/admin/users` (exclusivo) e `/admin/dashboard` global (os cards "Paleta do sistema", "Envio global de e-mails" e "Backup e Restauração" são exclusivos dele); os papéis dessa conta em `event_user_roles` não podem ser atribuídos, alterados ou removidos por ninguém.
- Papel `admin` em algum evento: gestão do evento, incluídos artigos, pareceres, atribuições, decisões e relatórios daquele evento; dashboard personalizado em `/admin/dashboard` com métricas e pendências apenas dos eventos que administra.
- Papel `staff` em algum evento: operação de participantes, presença, listas, QR e certificados; sem acesso administrativo a artigos ou relatórios; "Meu painel" em `/admin/dashboard` escopado aos eventos em que é staff (desde 16/09/2026), com os cards e seções compatíveis com as permissões do papel — sem os grupos de Revisores e Artigos, mantendo Participação e as pendências de Solicitações de subsídio e Pedidos de inclusão em atividades (ambas operáveis por staff).
- Papel `reviewer` em algum evento: acesso ao painel `/reviewer`; cada artigo exige também atribuição ativa no mesmo evento. Os artigos atribuídos ao usuário também aparecem em card na Área do Participante (`/author`), com link para a análise.
- Demais contas aprovadas e ativas: Área do Participante (`/author`), incluindo troca da própria senha.
- `is_public = 1`: conta habilitada para autenticação (status de conta, não papel).
- Redirecionamento pós-login: super e admin de evento → `/admin/dashboard` (admin de evento vê "Meu painel" escopado); staff → `/admin/dashboard` ("Meu painel" dos eventos em que é staff); revisor → `/reviewer`; demais → `/author`.
- `/login?switch=1` (usado pelos links de e-mails da organização) exibe a tela de login mesmo com sessão ativa, com aviso "Você está logado como X" e opções de manter a sessão (ir à área do usuário) ou sair e entrar com outra conta; a troca de conta regenera a sessão. Sem o parâmetro, sessão ativa continua redirecionando direto para a área do usuário.
- `/author` bloqueia a conta superadmin (fora da prévia "como participante"), redirecionando para `/admin/dashboard`.

### Sessão

A sessão persiste:

- `userId`
- `userName`
- `userEmail`
- `userRoles`
- `isAdmin`
- `isReviewer`

Quando o usuário está autenticado, a interface deve exibir ação explícita de logout (`Sair`) nas páginas navegáveis do fluxo correspondente.

### Prévia da área do participante (impersonação por sessão)

Ao abrir a prévia de um usuário (`GET /admin/users/:id/participant`, botão "Área do Participante" na listagem de usuários), a sessão do admin passa a agir em nome do usuário pré-visualizado: `session.previewUserId` guarda o alvo e `session.realIdentity` guarda a identidade real do admin (`userId`, `userName`, `userEmail`, `userInstitution`, `isPublic`, `isAdmin`, `isReviewer`). Um middleware global mantém a identidade do alvo nos requests fora de `/admin/*` (revalidando a cada request que o alvo exista e esteja ativo) e a restaura automaticamente em qualquer request em `/admin/*` (a saída da prévia é voltar ao painel). Assim, inscrições, avaliações, submissões e demais ações realizadas na prévia são registradas em nome do usuário visualizado, e não do admin. Prévia de usuário inativo (`is_public = 0`) retorna 400 "Conta inativa".

Enquanto a prévia está ativa, **todas as páginas** exibem uma tarja laranja no topo do conteúdo (injeta no fluxo da página, logo após a abertura do `<body>`, em `server.js`, via wrapper de `res.send`): "Visualização administrativa como \<nome\> (\<e-mail\>) — ações são registradas em nome deste usuário", com o link "Sair da visualização" que leva a `/admin/users` e encerra a prévia. A Área do Participante pré-visualizada mantém seu banner dedicado de visualização (a tarja global não é duplicada nela). Na saída da prévia, além da sessão, os `res.locals` são reavaliados a partir da identidade real, de modo que a página de aterrissagem no painel administrativo já renderiza com o nome do admin (não do impersonado).

## Modelo de Dados Principal

### `users`

- `id`
- `name`
- `email`
- `password`
- `cpf`
- `passport`
- `country`
- `institution`
- `phone`
- `reviewer_areas`
- `is_admin`
- `is_reviewer`
- `is_public`
- `password_changed`
- `profile_completed`
- `created_at`
- `updated_at`

### `events`

- `id`
- `name`
- `short_name`
- `description`
- `date_start`
- `date_end`
- `location`
- `url`
- `area`
- `has_article_submission`
- `offers_subsidy`
- `public_registration`
- `registration_approval_mode`
- `registration_start`
- `registration_end`
- `status`
- `institution`
- `language`
- `submission_start`
- `submission_end`
- `review_start`
- `review_end`
- `certificates_start`
- `certificates_end`
- `logo_path`
- `logo_original_name`
- `content_pdf_path`
- `content_pdf_original_name`
- `created_at`
- `updated_at`

### `articles`

- `id`
- `event_id`
- `title`
- `title_en`
- `area`
- `authors`
- `authors_json`
- `abstract`
- `keywords`
- `pdf_path`
- `file_original_name`
- `contributor`
- `affiliation`
- `city`
- `email_submission`
- `submitter_user_id`
- `access_code`
- `type`
- `status`
- `funding`
- `blind_review_confirmed`
- `ethics_confirmed`
- `publication_authorized`
- `presentation_needs`
- `date_submitted`
- `created_at`
- `updated_at`

### `event_registrations`

- `id`
- `event_id`
- `user_id`
- `name`
- `email`
- `institution`
- `phone`
- `registration_type`
- `registration_status`
- `requested_activity_ids`
- `registration_review_notes`
- `registration_reviewed_at`
- `registration_reviewed_by`
- `subsidy_requested`
- `student_level`
- `student_course`
- `student_institution_name`
- `student_institution_state`
- `student_lattes_id`
- `subsidy_status`
- `subsidy_review_notes`
- `subsidy_reviewed_at`
- `subsidy_reviewed_by`
- `academic_history_pdf_path`
- `academic_history_original_name`
- `motivation_letter_pdf_path`
- `motivation_letter_original_name`
- `recommendation_letter_pdf_path`
- `recommendation_letter_original_name`
- `created_at`
- `updated_at`

### `participant_audit_logs`

- `id`
- `event_id`
- `registration_id`
- `actor_user_id`
- `action`
- `details`
- `created_at`

### `attendance_records`

- `id`
- `event_id`
- `registration_id`
- `marked_by`
- `attended_at`
- `notes`
- `created_at`
- `updated_at`

### `event_activities`

- `id`
- `event_id`
- `name`
- `activity_type`
- `description` — descrição breve ou ementa, com até 2000 caracteres, utilizada por palestras e minicursos
- `date_start` / `date_end` — intervalo da atividade (a coluna `activity_date` é legada, mantida apenas por compatibilidade; os dados foram migrados para `date_start`)
- `workload_hours` — carga horária total da atividade; se informada (> 0), prevalece sobre as etapas e as etapas ficam sem carga própria (zero e bloqueadas na edição)
- `certificate_enabled`
- `video_url` — link da transmissão de vídeo (opcional, máximo 500 caracteres; exibido ao lado do nome da atividade na página pública do evento)
- `has_video` — flag de transmissão prevista (1/0): indica que a atividade terá transmissão de vídeo mesmo quando o link ainda não está disponível; é gravada como 1 automaticamente quando `video_url` está preenchido

### `activity_sessions`

Etapas de uma atividade (ex.: aulas de um minicurso, períodos de um seminário). A presença é registrada por etapa.

- `id`
- `activity_id`
- `name` — ex.: "Aula 1", "Período da manhã"
- `sequence_no` — ordem de exibição/chamada
- `session_date` — data da etapa (validada contra o intervalo da atividade)
- `workload_hours` — carga horária da etapa (usada apenas quando a carga horária da atividade não está definida; soma das etapas define a carga da atividade)
- `description` — descrição breve da etapa (opcional, máximo 2000 caracteres, validado no backend)
- `video_url` — link da transmissão de vídeo da etapa (opcional, máximo 500 caracteres; quando vazio, a exibição pública usa o vídeo da atividade)
- `has_video` — flag de transmissão prevista (1/0): indica que a etapa terá transmissão de vídeo mesmo quando o link ainda não está disponível; é gravada como 1 automaticamente quando `video_url` está preenchido
- `created_at`

### `activity_attendance_records`

- `id`
- `activity_id`
- `registration_id`
- `user_id`
- `role`
- `session_id` — etapa presente (`NULL` quando a atividade não tem etapas, equivalendo a uma única etapa geral)
- `marked_by`
- `attended_at`

Único por pessoa por etapa: um índice parcial garante no máximo um registro por `(activity_id, user_id)` com `session_id` nulo e por `(activity_id, session_id, user_id)` com etapa definida.

### `participant_activity_enrollments`

Registra em quais atividades cada participante está inscrito. Este vínculo é diferente da presença: inscrição define quem deve constar na chamada; presença comprova o comparecimento e o papel efetivamente exercido.

- `id`
- `activity_id`
- `registration_id`
- `user_id`
- `enrolled_by`
- `created_at`
- `updated_at`

### `participant_activity_interests`

Marca quais atividades são de interesse do participante, escolhidas na página pública do evento (`/evento/:id`). É independente da inscrição em atividades (`participant_activity_enrollments`): minicursos (`course`) não participam do interesse por exigirem inscrição.

- `id`
- `event_id`
- `activity_id`
- `user_id`
- `registration_id` (inscrição vigente no momento da marcação)
- `created_at`

Único por `(activity_id, user_id)`. A substituição da lista é feita por usuário e evento (salvar sem nenhuma marcada limpa os interesses).

### `activity_evaluations`

Avaliações de atividades registradas pelos participantes (texto livre opcional, uma por atividade inscrita).

- `id`
- `event_id`
- `activity_id`
- `user_id`
- `evaluation`
- `created_at`
- `updated_at`

Única por `(activity_id, user_id)`; FKs para `events`, `event_activities` e `users` com `ON DELETE CASCADE`. Texto vazio remove a avaliação; o limite de 2000 caracteres é validado no backend.

### `activity_certificate_rules`

Estrutura legada preservada para compatibilidade com bases existentes. O fluxo atual centraliza mínimo de presenças, fundo, cor e texto em `event_certificate_rules`, por papel de certificado.

- `activity_id`
- `min_attendance`
- `background_id`

### `certificate_backgrounds`

- `id`
- `name`
- `file_path`
- `original_name`
- `mime_type`
- `created_by`
- `created_at`
- `event_id` (FK para `events` com `ON DELETE CASCADE`; `NULL` = fundo de sistema)

Os fundos padrão distribuídos pelo sistema ficam em `assets/Fundos` e são registrados automaticamente na biblioteca quando a aplicação inicia (`event_id` nulo, visíveis em todos os eventos). Fundos enviados pela administração ficam separadamente em `uploads/certificate-backgrounds` e pertencem ao evento do upload (`event_id` preenchido): são visíveis e selecionáveis **apenas** naquele evento; os demais eventos não os listam, não os visualizam (404) e não conseguem referenciá-los em regras (validação com erro "Selecione um fundo de certificado válido para este evento."). A migração idempotente atribui fundos enviados legados ao(s) evento(s) que os referenciam em `event_certificate_rules` — quando um mesmo arquivo era compartilhado por vários eventos, cada um passa a ter sua própria linha (mesmo arquivo em disco); uploads legados sem referência ficam sem dono e permanecem invisíveis. Emissões emitidas preservam o `background_id` histórico. No seletor da regra de certificado, as duas origens são exibidas em grupos distintos ("Fundos padrão" e "Fundos deste evento"). O card "Biblioteca de fundos" lista as miniaturas dos fundos enviados do próprio evento com **renomear** (`POST .../backgrounds/:backgroundId/rename`) e **excluir** (`POST .../backgrounds/:backgroundId/delete`): ambos exigem posse do evento (fundo padrão ou de outro evento → 404); a exclusão é bloqueada enquanto houver `certificate_emissions` referenciando o fundo (preservando a fidelidade dos PDFs já emitidos) e remove o arquivo em disco apenas se nenhuma outra linha o compartilha; regras que o usavam ficam sem fundo (FK `SET NULL`) com aviso na mensagem de sucesso.

### `certificate_rules`

- `event_id`
- `min_attendance`
- `background_id`
- `updated_by`
- `created_at`
- `updated_at`

### `certificate_emissions`

- `id`
- `event_id`
- `registration_id`
- `background_id`
- `certificate_code`
- `version`
- `attendance_count`
- `participant_name`
- `event_name`
- `event_date_start`
- `event_date_end`
- `status`
- `issued_at`
- `issued_by`
- `reissued_from_id`
- `activity_id`
- `user_id`
- `certificate_role`
- `certificate_title`
- `certificate_body`
- `activities_attended`
- `total_workload_hours`
- `activities_summary`

### `event_user_roles`

Registra os papéis de administrador, participante, revisor, palestrante, professor e apresentador (oral ou pôster) de uma pessoa em um evento, com artigo opcionalmente vinculado. É a fonte de verdade para autorização administrativa por evento e para papéis manuais de certificado.

Regras de atribuição/remoção:
- Um evento deve manter ao menos um papel `admin`: a remoção do último administrador é bloqueada em qualquer usuário que a tente, inclusive o superadmin (mensagem orienta atribuir o papel a outra pessoa antes de remover). Vale para a página de papéis do evento e para a edição de perfis por evento em `/admin/users`.
- Na página de papéis, o combobox "Pessoa" possui filtros de busca (nome, e-mail, instituição ou CPF) e titulação (Graduado/Mestre/Doutor/Não especificado), com contador de pessoas na lista. **A partir de 16/09/2026, qualquer conta ativa e aprovada pode receber papéis, inscrita ou não** (ex.: staff que atua no evento sem inscrição); inscritos aparecem primeiro no combobox e os não inscritos vão com o sufixo "(não inscrito)". Atribuir papel a não inscrito grava apenas `event_user_roles`, sem criar inscrição — a pessoa não entra nos contadores de inscritos, subsídio, elegibilidade de certificados como participante nem no restante do fluxo de inscrição. Na chamada de atividade e nos relatórios, a pessoa aparece pelos papéis que possui (`UNION` com `event_user_roles`).

### `event_certificate_rules`

Configura fundo, cor, título, texto e regra de elegibilidade para cada tipo de certificado em cada evento.

- `event_id`
- `certificate_role`
- `min_attendance` (percentual 0-100 de presença mínima; default 75; revisor usa 0 e a elegibilidade segue o critério de parecer)
- `background_id`
- `text_color`
- `title`
- `body_text`
- `updated_by`
- `created_at`
- `updated_at`

### `event_qr_codes`

Código pessoal de presença (crachá) por usuário e por evento: o participante exibe ou imprime o QR Code e o operador lê na chamada para registrar a presença.

- `id`
- `event_id`
- `user_id`
- `token` — 10 caracteres (alfabeto sem caracteres ambíguos), único no sistema
- `created_at`

Único por `(event_id, user_id)`. O token é criado sob demanda na primeira visualização do crachá e permanece estável: reimprimir ou perder o crachá não altera o código nem afeta presenças já registradas.

### `event_rooms`

Salas de um evento (`UNIQUE(event_id,name)`): `name` é o nome livre da sala; `size` é o tipo (um de `type1`, `type2`, `type3`, `auditorium`, `mini_auditorium`, `foyer`, `coffee_break`, `restaurant`, `posters` — default `type1`); `capacity` é a capacidade em lugares, informada livremente pelo administrador (opcional, inteiro maior que zero quando preenchida, para qualquer tipo). Salas pequenas/medias/grandes legadas (`small`/`medium`/`large`) foram convertidas por migração para `type1`/`type2`/`type3`, preservando a capacidade.

### `room_assignments`

Alocação de sala por data e horário: `room_id`, e exatamente um vínculo entre `activity_id` (atividade sem etapas), `session_id` (etapa) ou `is_event_reservation = 1` (reserva do próprio evento, válida em todos os dias do intervalo, enquanto não há atividades) — garantido por `CHECK`. Período nas colunas `date`, `time_start`, `time_end`; sobreposição de horário na mesma sala é bloqueada com verificação transacional.

### `assignments`

- `id`
- `article_id`
- `reviewer_id`
- `status`
- `reviewed_at`
- `created_at`
- `updated_at`

### `reports`

- `id`
- `assignment_id`
- `score` — nota atribuída pelo revisor no parecer (`REAL`, escala 1–5, aceita decimais com ponto ou vírgula — pode ser média de fatores; opcional, `NULL` quando não informada); exibida como badge "Nota X" no detalhe administrativo do artigo
- `report`
- `recommendation`
- `suggested_type` — modalidade sugerida pelo revisor no parecer (`oral`/`poster` ou `NULL`); embasa a deliberação final administrativa, sem alterar `articles.type` diretamente
- `created_at`
- `updated_at`

## Regras de Negócio

### Eventos e submissão

- Apenas eventos com `status = 'published'` aparecem na listagem principal da página inicial; eventos com `status = 'encerrado'` são listados em bloco próprio ("Eventos Encerrados") abaixo dela; rascunhos nunca aparecem.
- O status `encerrado` é um terceiro estado explícito (além de `draft` e `published`), atribuído por ação administrativa (`POST /admin/events/:id/close`), somente a partir do estado `published`.
- O cronograma público do evento é organizado por `Inscrições`, `Submissão Artigos`, `Análise Submissão`, `Evento` e `Certificados`; a linha `Inscrições` só aparece quando o evento tem inscrições abertas ao público (`public_registration = 1`).
- Cada etapa do cronograma pode ter período próprio configurado na administração do evento.
- A submissão pública depende da janela configurada em `submission_start` e `submission_end`.
- Eventos com `has_article_submission = 0` não exibem linhas de submissão e análise no cronograma público.
- A inscrição pública depende da janela configurada em `registration_start` e `registration_end`.
- O evento registra em `public_registration` se as inscrições são abertas ao público (`1`, padrão) ou realizadas somente pela administração (`0`).
- Quando `public_registration = 0`, a inscrição pública fica bloqueada independentemente das janelas: o formulário público é exibido desabilitado com a mensagem "As inscrições deste evento são realizadas somente pela administração.", o `POST /evento/:id/inscricao` é rejeitado e o cronograma público omite a linha `Inscrições`.
- A administração cadastra participantes normalmente (formulário/importação) mesmo com `public_registration = 0`.
- O modo `registration_approval_mode` define se a inscrição pública é aprovada automaticamente (`automatic`) ou fica pendente para decisão administrativa (`review`).
- A área de certificados de participação depende da janela configurada em `certificates_start` e `certificates_end`.
- Um evento sem `submission_start` e `submission_end` não é tratado como submissão fechada, mas como evento sem submissão de artigos configurada.
- Quando uma etapa do cronograma não possui janela configurada, a página pública do evento não exibe botão de ação para essa etapa.
- Antes de `submission_start`, a submissão fica bloqueada.
- Depois de `submission_end`, a submissão fica bloqueada.
- Antes de `registration_start`, a inscrição fica bloqueada.
- Depois de `registration_end`, a inscrição fica bloqueada.
- Antes de `certificates_start`, o acesso aos certificados de participação fica bloqueado.
- Depois de `certificates_end`, o acesso aos certificados de participação fica bloqueado.
- O campo `area` do evento suporta múltiplas áreas ou trilhas, persistidas em `TEXT` normalizado e reutilizadas no formulário de submissão.
- O formulário de submissão só apresenta áreas definidas no evento selecionado.
- O participante só pode submeter artigo se estiver autenticado e já inscrito no evento.
- Rascunhos podem ser salvos na área do participante, mas não contam como submissão efetiva nas métricas e relatórios.
- Rascunhos podem ser salvos sem preenchimento completo dos campos obrigatórios; a validação integral ocorre apenas na submissão final.
- O participante pode continuar a edição ou apagar rascunhos diretamente na área `/author`.
- O evento pode registrar se oferece subsídio a participantes por meio de `offers_subsidy`.
- Quando `offers_subsidy = 1`, a inscrição do participante pode incluir candidatura a subsídio financeiro.
- Ao solicitar subsídio, o participante deve informar nível acadêmico, curso, instituição de vínculo, UF da instituição e ID Lattes com 16 dígitos.
- Ao solicitar subsídio, o participante deve anexar histórico escolar, carta de motivação e carta de recomendação em PDF, com limite de 10 MB por arquivo.
- Os modelos de carta de motivação e de recomendação são servidos somente quando o organizador do evento os enviou (`subsidy_*_template_path`): os links "Faça o upload da carta ..." aparecem na inscrição apenas quando existir o modelo correspondente, apontando sempre para `GET /evento/:id/subsidy-template/motivacao` ou `/recomendacao` (PDF do organizador, sem fallback externo). Quando não há modelo, o link não é exibido.
- Pedidos de subsídio ficam disponíveis apenas para administradores, com status de análise (`pending`, `approved`, `rejected`), leitura dos anexos e registro de observações.
- Na criação e edição do evento, `date_end` não pode ser anterior a `date_start`.
- Na criação e edição do evento, `registration_end` não pode ser anterior a `registration_start`.
- Na criação e edição do evento, `submission_end` não pode ser anterior a `submission_start`.
- Na criação e edição do evento, `review_start` pode ocorrer durante ou depois do período de submissões (sem sobreposição obrigatória de regras entre ambos).
- Na criação e edição do evento, `review_end` não pode ser anterior ao fim de `submission_end`.
- Na criação e edição do evento, `review_end` não pode ser anterior a `review_start`.
- Na criação e edição do evento, `certificates_end` não pode ser anterior a `certificates_start`.
- O logo do evento é uma imagem PNG ou JPEG com até 5 MB, armazenada em `uploads/event-logos/` com nome `<timestamp>-<hex>.<ext>`; persistem em `events` apenas o caminho relativo (`logo_path`) e o nome original (`logo_original_name`).
- O filtro de upload deve aceitar explicitamente os arquivos válidos com o contrato `fileFilter(req, file, cb)` do Multer (`cb(null, true)`); tipos diferentes de `image/png` e `image/jpeg` são rejeitados com mensagem amigável.
- Ao selecionar um arquivo em `new` ou `edit`, a interface cria uma prévia local imediata com `URL.createObjectURL`, exibe o nome do arquivo e, na edição, desmarca automaticamente a remoção do logo atual.
- O envio de novo logo na edição substitui o atual e remove o arquivo anterior do disco; o checkbox "Remover logo atual" remove o arquivo e zera as colunas.
- A exclusão do evento remove o arquivo do logo, se existir.
- Nos PDFs (crachá, lista de presença e folha com QR Code), o logo só é renderizado quando existe; sem ele, o layout original é preservado (no crachá, o QR é reduzido de 240 para 216pt quando o logo está presente).
- **Alteração da data de início com propagação (cascade-on-save)**: ao salvar a edição do evento, se `date_start` mudou em relação ao banco, todo o conteúdo agendado é deslocado pelo mesmo número de dias em transação (`services/date-shift.js`, chamado por `routes/events.js`): etapas (`activity_sessions.session_date`), atividades (`event_activities.activity_date`, `date_start`, `date_end` — inclui a coluna legada `activity_date`) e alocações de salas (`room_assignments.date`). As janelas do cronograma (`registration_*`, `submission_*`, `review_*`, `certificates_*`) também são deslocadas quando **ainda guardam o valor do snapshot anterior** — uma janela editada manualmente no mesmo save é preservada (comparação com snapshot); janelas nulas permanecem nulas. Nova `date_start` vazia ou deslocamento zero não propagam nada. O formulário do evento exibe o aviso "As datas de Início e Fim, se forem alteradas, propagarão as alterações para todas as Atividades." abaixo dos campos.

### Usuários

- O cadastro administrativo permite criar usuários com perfil de admin e/ou revisor.
- O cadastro administrativo de revisor permite informar áreas de atuação em `reviewer_areas`.
- O cadastro público cria a conta como `pending`/`is_public=0`, mas a ativação é feita pelo **próprio usuário** por double opt-in: ele recebe um e-mail `account_verification` (token `purpose='verify_email'`, 72h) e, ao abrir o link e definir a senha em `/definir-senha`, a conta passa a `approved`/`is_public=1` com `approved_by=NULL`. A aprovação manual do superadmin em `/admin/users/:id/approve` permanece apenas como **fallback** (e-mail suprimido, falha de SMTP ou abuso).
- O formulário de cadastro público exige que o **e-mail seja repetido em "Confirme E-mail"**; o envio é recusado (com aviso) quando os valores não conferem — validado no navegador e no servidor — e o usuário é redirecionado para a página de confirmação /cadastro/sucesso.
- Reenvio de confirmação: `POST /cadastro/reenviar-confirmacao` (público, `strictLimiter`, cooldown de 5 min por conta, resposta genérica contra enumeração) e `POST /admin/users/:id/resend-verification` (superadmin, cooldown de 60 s, botão "Reenviar confirmação" na fila de pendentes com coluna "Último envio"). O reenvio cancela e-mails antigos ainda na fila, revoga apenas tokens `verify_email` e preserva links de reset de senha em andamento.
- A troca de senha é obrigatória no primeiro acesso quando `password_changed = 0`.
- Contas novas possuem `profile_completed = 0` e, depois de trocar a senha, devem completar identificação, país, instituição, telefone e formação acadêmica antes de acessar qualquer painel.
- A formação acadêmica possui a opção especial `Não possui curso de graduação`, disponível em todas as áreas de formação; quando selecionada, os campos Titulação e Status são gravados como nulos e ficam bloqueados (desabilitados, sem valor) nos formulários voltados ao usuário (`/login/complete-profile` e `/author/profile`; nos formulários administrativos continuam ocultos).
- A migração preserva contas anteriores como perfil completo; o bloqueio é aplicado às novas contas administrativas, importadas, criadas na inscrição administrativa e solicitadas pelo cadastro público.
- Administrador pode resetar a senha de outro usuário (`POST /admin/users/:id/reset-password`): a senha anterior é substituída por uma temporária forte e aleatória com `password_changed = 0` (troca obrigatória no primeiro acesso) e o usuário recebe **e-mail com link de uso único** (token com hash no banco, 72 horas, `/definir-senha?token=…`, o mesmo mecanismo das importações) para definir a nova senha — sem senha no corpo do e-mail. Se o master switch global de e-mails estiver desligado ou a conta não tiver e-mail, uma página do painel administrativo exibe a senha temporária para comunicação por canal seguro. Tokens anteriores do usuário são revogados a cada reset.
- A tela `/admin/users` separa papel no sistema e status de conta.
- O conceito de `Revisor` é independente do conceito de `Conta ativa`.
- Deve existir pelo menos uma conta ativa com perfil de administrador.
- A conta administrativa padrão não deve ser excluída.
- A exclusão administrativa de usuário é bloqueada quando a conta possui histórico (inscrições, artigos submetidos ou certificados emitidos): a mensagem orienta a inativar a conta (`is_public = 0`) em vez de excluir. Assim nenhuma inscrição fica órfã de conta.

### Dashboard administrativo

- `Revisores Ativos` conta pessoas com papel `reviewer` em pelo menos um evento e `is_public = 1`.
- `Revisores Inativos` conta pessoas com papel `reviewer` em pelo menos um evento e `is_public = 0`.
- `Cadastros Pendentes de Confirmação` conta registros com `approval_status = 'pending'` (contas que ainda não concluíram o double opt-in ou dependem do fallback administrativo).
- `Sem Revisor` conta artigos sem designação em `assignments`.
- `Em Análise` conta artigos com revisor atribuído e ao menos um parecer ainda pendente.
- `Prontos para Deliberação` conta artigos com todos os pareceres atribuídos já concluídos e sem deliberação final administrativa.
- Seção **"Pedidos de inclusão em atividades não analisados"**: lista (máx. 50, mais recentes primeiro) as inscrições solicitadas por participantes **aprovados** em eventos não encerrados e ainda não efetivadas (`requested_activity_ids` − `participant_activity_enrollments`, calculado na rota do dashboard), com nome/e-mail da pessoa (link para a edição do participante, onde se aprova marcando a atividade), evento (link para a lista de participantes), nomes das atividades solicitadas e data do pedido; vazia, explica a origem dos pedidos (checkbox de minicurso na página do evento).
- Card **"Pedidos de inscrição"** e seção **"Pedidos de inscrição pendentes"**: visíveis para superadmin e para quem tem papel `admin` em pelo menos um evento (staff puro não vê). O escopo usa `adminEventIds` (não inclui eventos em que a pessoa é apenas staff) e lista no máximo 20 inscrições `pending` de eventos não encerrados, com participante, evento, status da conta (sem conta/aprovada/aguardando confirmação/inativa), situação e data. Em evento `review`, a ação é **Analisar** (reutiliza `/admin/events/:id/participants/:regId/review`); em evento `automatic`, mostra "Aguardando confirmação de e-mail" e link para os participantes, pois a aprovação ocorre automaticamente na confirmação do e-mail.
- `Inscritos` considera participantes registrados por evento.
- `Inscritos Autores` considera participantes distintos com submissão não rascunho.
- `Inscritos Participantes` considera registros `listener` em `event_registrations`.
- `Total de Usuários` conta todos os registros da tabela `users`.
- `Eventos Realizados` conta eventos com status `encerrado` ou eventos publicados com `date_end` anterior à data de hoje (horário do Brasil, UTC-3); rascunhos nunca contam, mesmo com data anterior a hoje.
- `Inscritos em Eventos Futuros` conta registros de inscrição em eventos com `date_start` igual ou posterior à data de hoje (horário do Brasil, UTC-3).

### Relatórios de evento

- O relatório do evento consolida estatísticas de artigos e participantes.
- O relatório exibe `Inscritos com Artigo` como participantes distintos, mesmo quando uma mesma pessoa possui múltiplos artigos.
- O relatório exibe `Inscritos Participantes`.
- O relatório lista participantes com nome, e-mail, órgão/instituição e situação de participação.
- O relatório pode ser impresso/exportado para PDF por meio da impressão do navegador.
- Antes da impressão, a administração pode marcar quais seções do relatório serão incluídas no PDF; o checkbox "Incluir no PDF" inicia marcado apenas nas seções com dados (Informações e Estatísticas do evento sempre marcadas; Atividades, Artigos por tipo/modalidade, Participantes e Decisões iniciam desmarcados quando a listagem está vazia).
- Atividades dos tipos `breakfast` (Café da Manhã), `coffee_break` (Coffee Break) e `lunch` (Almoço) não aparecem no relatório (listagem por tipo nem contadores de atividades/inscrições/presenças/certificados).
- O relatório exibe o card "Participantes que avaliaram" com a contagem de participantes distintos (`COUNT(DISTINCT user_id)`), e não o total de avaliações.
- Por atividade, o relatório exibe a contagem de avaliações e o botão "Ver avaliações (n)", que expande a lista (nome, data e texto) oculta por padrão; atividades sem avaliações não exibem o botão.
- Na coluna "Participação" da listagem de participantes do relatório, inscrições com conta inativa (`is_public = 0`) exibem o badge "Conta inativa", mantendo os badges de papéis/situação existentes; inscrições sem conta vinculada não são afetadas.
- A listagem administrativa de artigos permite baixar, em um único arquivo ZIP, os PDFs submetidos de um evento.

### Revisão

- O dashboard do revisor usa `assignments` e `reports` como fonte de verdade.
- Uma atribuição sem relatório associado é considerada pendente.
- Um artigo revisado é identificado pela existência de `report`, não apenas pelo `status` de `articles`.
- Ao registrar parecer, o sistema atualiza a atribuição e o relatório e mantém o artigo em análise até a deliberação final administrativa, salvo se ele já possuir status final anterior.
- Um mesmo artigo pode possuir múltiplos revisores oficialmente, por meio de múltiplos registros em `assignments`.
- A recomendação do revisor (`approved`, `rejected`, `revision_requested`) representa parecer individual e não deliberação final do artigo.
- A interface administrativa de designação destaca revisores compatíveis com a trilha do artigo com base em `reviewer_areas`.

### Deliberação final

- A aprovação ou reprovação oficial do artigo é resultado da deliberação final administrativa.
- A deliberação final administrativa pode ser registrada em `/admin/reports` e também diretamente na página do artigo.
- A deliberação final permite alterar o `status` do artigo e ajustar a modalidade de apresentação entre `oral` e `poster`.
- Um artigo só deve ser considerado oficialmente `approved` ou `rejected` após ação administrativa explícita.
- O card **"Decisões dos Relatórios por Artigo"** (`/admin/reports?eventId=`) tem formato próprio de impressão: com "Incluir no PDF" selecionado, a tabela de tela é ocultada e um bloco *print-only* mostra, por artigo — **em ordem alfabética pelo título** —, (a) **Título, Tipo (Oral/Pôster), Resultado** (status administrativo: Aprovado/Rejeitado/Em análise/Pendente) **e Nota Média** (média das notas não nulas dos revisores, duas casas em vírgula ou travessão) e, para cada revisor com parecer enviado, (b) **Nome, Nota atribuída e Texto do parecer** (com as quebras de linha do texto). A rota amplia `getAssignmentsByEvent` com `rp.report` e agrega por artigo `scored_count`/`avg_score` e a lista `reviewers` em ordem alfabética.

### Participação em evento

- Todo participante do evento deve estar associado a uma conta cadastrada no sistema.
- **Fluxo "Inscrever-se" para visitante**: na página do evento, a ação de Inscrições aponta para `/evento/:id/inscricao` mesmo sem sessão. A página renderiza um formulário combinado (dados da conta + inscrição) quando não há login. E-mail novo cria conta `pending` (double opt-in) e inscrição `pending` no mesmo envio; e-mail de conta pendente reutiliza a conta e atualiza/cria a inscrição; e-mail de conta aprovada redireciona para `/login?next=/evento/:id/inscricao`, e o `next` é preservado através do login e do onboarding (troca de senha/completar perfil). A inscrição de conta pendente permanece `pending` mesmo em evento `automatic` e é aprovada automaticamente em `/definir-senha`; em evento `review`, permanece pendente para análise do admin. Se uma atividade solicitada estiver sem vagas no momento da confirmação, a inscrição continua pendente para análise. O sucesso usa PRG (`GET /evento/:id/inscricao/sucesso`).
- Participantes sem artigo são registrados em `event_registrations` com `registration_type = 'listener'`.
- Participantes que submetem artigo são registrados em `event_registrations` com `registration_type = 'author'`.
- Usuários com perfil de revisor e/ou administrador também podem acessar a própria área de participante e submeter artigos.
- Se um participante sem artigo posteriormente submete artigo no mesmo evento, sua inscrição é promovida automaticamente para `author`.
- Um participante com múltiplos artigos conta uma única vez nas métricas de inscritos com artigo.
- O participante pode cancelar a inscrição sem artigo até o dia anterior ao início do evento.
- Inscrições já promovidas para `author` não podem ser canceladas pela área do participante.
- Quando o evento oferece subsídio, os dados e anexos da candidatura ficam vinculados à própria inscrição do evento.
- A administração pode criar, editar e remover inscrições manualmente. Toda inscrição manual possui conta vinculada: o admin seleciona uma conta ativa existente ou cria uma conta nova — no mesmo padrão da importação de listas (CSV/XLSX), a senha é aleatória e invisível ao admin, e o participante recebe e-mail com link de uso único (72h) para definir a própria senha; uma inscrição com artigo submetido não pode ser removida diretamente.
- Na inclusão administrativa, quando o evento possui atividades, deve ser selecionada ao menos uma atividade. Os vínculos ficam em `participant_activity_enrollments` e podem ser alterados posteriormente no formulário de edição do participante.
- Na inscrição pública, o próprio participante seleciona as atividades e pode reconfigurar a inscrição na própria página de inscrição (`/evento/:id/inscricao`); uma atividade com presença já registrada não pode ser removida. **As atividades extras (`breakfast`, `coffee_break`, `brunch`, `lunch`, `dinner`) não são opções de escolha do participante**: ficam fora da lista de atividades da inscrição pública, da validação de atividades (`validateRegistrationActivities`/`validateParticipantActivities`) e do formulário administrativo do participante (`getActivitiesForParticipantForm`); a presença nelas continua registrada normalmente na chamada. O administrador mantém a mesma possibilidade de edição no cadastro do participante. A página `/evento/:id/atividades` lista **somente as atividades em que o participante está inscrito** (com avaliações e proteção das que já têm presença); a inscrição em novas atividades não é feita ali — as preferências sem inscrição são marcadas como **interesse** na página do evento.
- **Atividades automáticas para participantes — obrigatórias (`event_activities.required_for_participants`) e padrão (`event_activities.default_for_participants`)**: configuradas no formulário de criação/edição da atividade (checkboxes "Obrigatória para participantes" e "Padrão para todos os participantes", disponíveis apenas quando o papel `participant` é elegível e o tipo não é logístico — extras nunca podem ser automáticas). As duas flags têm a **mesma mecânica** e diferem apenas pelo rótulo/badge ("Obrigatória" em destaque primário; "Padrão" na cor de sucesso): todos os participantes do evento são inscritos automaticamente e a atividade **não aparece como escolha na inscrição** (fica fora de `getPublicEventActivities`; a página de inscrição exibe aviso de que as atividades obrigatórias/padrão já estão incluídas). A união forçada é feita no servidor (`enforceRequiredActivities` na inscrição e re-seleção pública; `enforceRequiredActivitiesAdmin` nos fluxos administrativos), e a validação aceita os ids das automáticas em POSTs de inscrições existentes, então mesmo um POST adulterado mantém a inscrição. **Inscrição retroativa**: ao criar/editar uma atividade com qualquer flag ligada, `applyAutomaticActivityEnrollments` inscreve na hora todos os participantes **aprovados** do evento ainda não inscritos (transação; minicurso respeita vagas — inscreve até esgotar e o redirect informa quantos ficaram de fora); desligar a flag **não remove** inscrições existentes. **Importação por evento** (`/admin/events/:id/import-users`): cada pessoa criada/atualizada e inscrita no evento já entra nas atividades automáticas (sem checagem de vagas, padrão dos fluxos administrativos). Em eventos com inscrição sujeita à análise, a automática entra na `requested_activity_ids` do pedido e é **aprovada automaticamente** na análise (no formulário de análise aparece marcada, travada, sempre incluída e excluída da mensagem "aprovadas todas"). Em `/evento/:id/atividades` a automática inscrita aparece com badge e sem checkbox habilitado (input oculto quando editável); o endpoint de auto-inscrição de minicurso recusa a desmarcação. Badges "Obrigatória"/"Padrão" na listagem administrativa de atividades, na página pública (Cards/Lista), no formulário do participante (marcadas e travadas) e na análise de pedidos. As auditorias existentes continuam válidas; presença e certificados não mudam.
- Em eventos sujeitos à análise, a inscrição pública inicia como `pending`, preserva as atividades solicitadas sem criar vínculos efetivos e não conta como inscrita. A administração pode recusá-la, aprová-la integralmente ou aprová-la parcialmente; somente as atividades aprovadas criam vínculos em `participant_activity_enrollments`.
- Após uma decisão em evento sujeito à análise, o participante não pode alterar os checkboxes de atividades pela área pública; a administração continua podendo ajustar a inscrição e o participante recebe aviso por e-mail quando isso ocorre.
- Independente da inscrição, o participante inscrito e aprovado pode marcar **atividades de interesse** na página pública do evento (`/evento/:id`, visão Cards) via `POST /evento/:id/interesses`: checkboxes somente em atividades elegíveis a participante que **não** sejam minicurso (`activity_type != 'course'`). A escolha é gravada automaticamente a cada marcação/desmarcação (fetch com resposta JSON `{ ok }`, limitador próprio `interestsLimiter` — 120/15 min por IP); sem JavaScript o botão "Salvar interesses" envia o formulário com redirect e aviso (fallback). A escolha fica em `participant_activity_interests`, é substituída a cada salvamento, não afeta presença/certificados/avaliações e aparece na seção "Atividades de meu interesse" de `/evento/:id/atividades`. Usuário logado sem inscrição vê apenas a nota com link para a inscrição (via JSON recebe 403 com `redirectTo`); evento encerrado ou id inválido são recusados com erro; toda alteração é auditada em `participant_audit_logs` (`participant_interests_updated`).
- **Inscrição do participante em minicursos pela página do evento** (visão Cards, 31/08): os cards de atividades do tipo `course` elegíveis a participante trazem um checkbox de **inscrição** gerido por `POST /evento/:id/atividades/inscricao` (fetch/JSON, limitador `activityEnrollLimiter` — 120/15 min por IP). Estados do checkbox: já inscrito → marcado e bloqueado ("✓ Inscrito"); pedido pendente → marcado e bloqueado ("Pedido em análise"); elegível com vagas → clicável; sem inscrição no evento/anônimo/encerrado → desmarcado e bloqueado com dica. Atividades com limite exibem sempre o contador **"Inscritos: N/M"** na linha de estado do card (com "Restam X vagas"/"Esgotado"), mesmo quando já inscrito; a resposta JSON do endpoint inclui `enrolled`/`max`/`remaining`/`full` e o JS atualiza o contador ao vivo após cada marcação/desmarcação. O clique **entra direto** quando não há análise exigida, **dentro de transação com verificação de vagas** (coluna `event_activities.max_participants`, NULL = sem limite; cheio devolve "não possui mais vagas disponíveis"); vai para **análise** (grava a solicitação em `event_registrations.requested_activity_ids`) quando o evento está em modo de análise (`registration_approval_mode = 'review'` — na configuração do evento, "inscrição a ser analisada: administração aprova ou rejeita atividades") OU quando a atividade exige aprovação (`event_activities.requires_approval = 1`). Em eventos de análise, o checkbox "Inscrição nesta atividade exige aprovação" aparece **marcado e travado** no formulário da atividade (com aviso de que é exigência do evento), o valor é **gravado como 1** independentemente do envio (create/update) e o badge "Aprovação obrigatória" aparece na listagem (com sufixo "(do evento)" quando a exigência vem só do evento); em eventos automáticos o checkbox é livre e controla a atividade individualmente. Desmarcar cancela a inscrição (bloqueado se já houver presença registrada) ou retira o pedido pendente. A análise do pedido pelo admin é derivada (solicitados − inscritos − negados): badge "N pedido(s)…" na lista de participantes e, no formulário do participante, cada pedido pendente ganha botões **"Sim (aprovar)" / "Não (negar)"** (`POST /admin/events/:id/participants/:registrationId/activities/decide`): aprovar gera a matrícula e remove o pedido (o admin pode exceder o limite de vagas; o contador "Inscritos: N/M" fica vermelho e exibe "Vagas esgotadas" quando atingido) — **e, se a inscrição no evento ainda estiver em análise (`pending`), aprovar o pedido aprova implicitamente a inscrição** (status → `approved` com `registration_reviewed_at/by`, auditoria `registration_request_reviewed` com `implicit_by_activity: true`, e-mail do resultado da inscrição enfileirado além do e-mail próprio do pedido; a tela de edição avisa o comportamento); negar move o id para `event_registrations.rejected_activity_ids` e o card da pessoa passa a exibir "Pedido negado pela organização" com o checkbox **travado em não inscrito** (o endpoint recusa nova solicitação; para reverter, a administração inscreve a pessoa manualmente, o que limpa a recusa) — **negar não muda o status da inscrição: com inscrição pendente ela permanece para análise normal em "Analisar inscrição"**. Auditorias: `participant_activity_request_approved`, `participant_activity_request_rejected`. O limite também é imposto aos fluxos de auto-inscrição (`POST /evento/:id/atividades` e página de inscrição), que recusam atividades esgotadas com aviso; a inscrição original da página de inscrição continua funcionando normalmente (o checkbox dos cards apenas amplia o acesso ao mesmo fluxo). Auditorias: `participant_activity_enrolled_self`, `participant_activity_unenrolled_self`, `participant_activity_requested`, `participant_activity_request_canceled`.
- Em `/evento/:id/atividades`, cada atividade inscrita exibe um campo de avaliação (máximo 2000 caracteres); texto vazio (apenas espaços) remove a avaliação existente, e o envio acima do limite é rejeitado sem gravar nada.
- Campos de avaliação de atividades não inscritas pelo participante são ignorados no backend (anti-tampering), tanto em evento publicado quanto encerrado.
- Com o evento encerrado, a página de atividades permanece acessível com inscrições travadas (sem checkboxes de envio) e apenas as avaliações das atividades já inscritas podem ser salvas; as inscrições existentes são preservadas.
- Há unicidade por evento para e-mail normalizado e, quando informado, para a conta de usuário vinculada. **Toda inscrição possui conta vinculada**: `event_registrations.user_id` é `NOT NULL` (FK `ON DELETE CASCADE`), e o sync de autor nunca cria inscrição sem autor identificável. A migração idempotente (`services/db-reset.js`) vincula inscrições históricas sem conta por e-mail (contas existentes) ou cria uma conta aprovada com `is_participant = 1`, `password_changed = 0` e senha aleatória desconhecida (o admin usa "Resetar Senha" para enviar o link de definição) antes de reconstruir a tabela com a restrição, recriando índices e triggers de sincronização. O estado "Sem vínculo de conta" deixa de existir.
- Ao excluir administrativamente o último artigo submetido de uma pessoa no evento, a inscrição é preservada e reclassificada de `author` para `listener`; se ainda houver outro artigo submetido, ela permanece como `author`.
- Criações, edições, remoções manuais e a reconciliação decorrente da exclusão de artigo são gravadas em `participant_audit_logs`.
- A edição da participação (`/admin/events/:id/participants/:registrationId/edit`) administra os dados da inscrição e os papéis operacionais da conta vinculada no evento (palestrante, professor, apresentador oral e apresentador pôster, com o artigo aprovado correspondente); papéis de administrador, revisor e participante continuam sendo atribuídos exclusivamente na edição do usuário, após a seleção do evento.

### Presença

- A primeira versão registra uma presença por participante em cada evento.
- Apenas inscrições existentes em `event_registrations` podem receber presença.
- O lançamento é administrativo e registra usuário responsável, data/hora e observação opcional.
- Remover o registro de `attendance_records` devolve o participante à situação sem presença.
- O painel administrativo consolida inscritos, presentes, sem presença e o total individual de presenças no evento.
- O evento também pode conter atividades internas, como palestras, seminários, mesas-redondas e minicursos, com carga horária e presença próprias.
- A presença por atividade é registrada separadamente e permite que o mesmo participante esteja presente em várias atividades do mesmo evento.
- Na chamada da atividade, o administrador escolhe o papel exercido e utiliza ações explícitas para marcar, atualizar ou remover a presença. Alterar o seletor sozinho não grava presença.
- A chamada de uma atividade lista como participantes apenas as pessoas inscritas nela por `participant_activity_enrollments`; palestrantes, professores, revisores e apresentadores também podem aparecer por seus papéis próprios no evento, **desde que compatíveis com os papéis elegíveis da atividade** — e a **lista de presença impressa** (`attendance-print`, com ou sem `session_id`) aplica o mesmo filtro da chamada: só entram na lista as pessoas cujos papéis no evento/atribuições cruzam com os papéis elegíveis da atividade (evitando que holders de outros papéis, ex. staff não inscrito, apareçam na lista impressa).
- A presença simples por evento é identificada por pessoa (`user_id`) e não somente por inscrição: inclui participantes, revisores atribuídos, palestrantes, professores e apresentadores vinculados ao evento, sem duplicar a pessoa que acumula papéis.
- Cada atividade representa uma parte do evento e informa os papéis elegíveis. A presença é lançada por pessoa com o papel efetivamente exercido naquela atividade.
- `event_user_roles` declara os papéis atribuídos à pessoa no evento; `activity_attendance_records.role` registra a atuação efetiva. Marcar ou remover presença não cria nem remove papéis do evento.
- Uma pessoa só pode receber presença em papel que já possua no evento; `participant` decorre de sua inscrição em `event_registrations`.
- Uma atividade pode ser dividida em **etapas** (`activity_sessions`) — ex.: aulas de um minicurso ou períodos de um seminário. Quando existem etapas, a chamada, a lista de presença impressa e a carga horária do certificado passam a ser por etapa; a atividade sem etapas funciona como uma única etapa geral (registro com `session_id` nulo).
- Cada etapa tem data e carga horária próprias; a data da etapa é validada contra o intervalo de início/fim da atividade. A carga horária efetiva de uma atividade é a carga horária definida na atividade (> 0), senão a soma das cargas das etapas (quando a atividade tem carga definida, as etapas ficam sem carga própria: o zeramento é aplicado na gravação da atividade, no salvamento/publicação das etapas e na migração de boot).
- Na página pública de atividades (`/evento/:id/atividades`), cada atividade com etapas exibe a contagem de presenças do usuário e a relação das etapas já frequentadas (em ordem de sequência); a inscrição de atividades frequentadas permanece preservada e não removível.
- O intervalo da atividade (`date_start`/`date_end`) substitui a data única anterior; a presença e a ordenação usam `date_start`.
- Atividades habilitadas para certificação são consolidadas por pessoa e por papel. Para o papel de participante, somente contam atividades em que coexistam inscrição e presença. Uma mesma pessoa pode receber certificados distintos de participante, palestrante, professor ou apresentador, cada um contendo apenas suas atividades e sua carga horária correspondentes.
- O certificado de revisor é a exceção: sua elegibilidade decorre de ao menos um parecer enviado no evento.
- A rota administrativa `/admin/events/:id/attendance` é o painel de chamadas: ela lista as atividades e direciona para a marcação de presença de cada uma. A presença geral não é usada para calcular carga horária nem elegibilidade de certificados.
- Presença por QR Code: o administrador imprime, por etapa (ou atividade sem etapas), uma folha letter com o QR Code do link de presença (`/presenca/:eventId/:activityId(/:sessionId)`). A origem do link vem do campo "URL do Evento" (apenas a origem da URL); sem URL configurada, usa o host de quem imprime. O registro é feito pelo próprio usuário na página pública: exige login (com retorno automático à página via `?next=`), e só é permitido no dia da etapa (ou no período da atividade, sem etapas), em UTC-3. Papéis aceitos: `participant` (exige inscrição no evento e vinculação à atividade), `speaker`, `teacher`, `oral_presenter` e `poster_presenter` (exigem o papel em `event_user_roles`). O registro grava em `activity_attendance_records` com `marked_by` = o próprio usuário e é idempotente por atividade + pessoa + etapa, integrando-se à chamada, à carga horária e à elegibilidade de certificados sem mudança de regra.
- Presença por QR Code do crachá: cada usuário com inscrição ou papel no evento possui um código pessoal por evento (`event_qr_codes`, 10 caracteres, estável), exibido e imprimível em `/evento/:id/qr-presenca`. Na chamada da atividade, o operador lê o QR pela câmera (jsQR servido localmente, sem CDN) ou digita o código; a presença é registrada com o mesmo efeito da marcação manual — papel resolvido automaticamente (mantém o já marcado na etapa; senão `participant` se a pessoa está inscrita na atividade; senão o primeiro papel elegível que a pessoa possui no evento) — e auditada em `participant_audit_logs` com o detalhe `via_qr`. O código é válido apenas para o evento e não dá acesso à conta.

### Salas

- Cada evento gerencia suas salas em `/admin/events/:id/rooms` (somente admin do evento): nome livre, tipo escolhido entre os 9 tipos de `services/rooms.js` (`ROOM_SIZES`), e capacidade livre em lugares (opcional; se preenchida, inteiro maior que zero). Não há mais capacidade fixa por tipo.
- A sala é designada por etapa, pela atividade sem etapas, ou reservada pelo próprio evento (`is_event_reservation = 1`) quando ainda não há atividades, valendo em todos os dias do intervalo do evento.
- Sobreposição de horário na mesma sala e mesmo dia é bloqueada com verificação transacional (checagem e gravação na mesma transação). Nos formulários de atividade/etapa, o seletor traz apenas as salas livres no dia/horário escolhidos, exibindo tipo e capacidade (`roomLabel`).
- Sala com alocações não pode ser excluída (erro na página). A página lista "Aguardando sala" (etapas/atividades sem sala) e oferece os relatórios "Ocupação por dia" e "Agenda por sala". A grade de salas da página pública e as listas de transmissão usam os mesmos rótulos de tipo.

### Autenticação e senha

- Usuários inativos (`is_public = 0`) não conseguem autenticar, e a inativação tem efeito prático imediato: qualquer sessão ativa é derrubada no próximo request (middleware `requireActiveAccount` global, redireciona ao login com aviso). Os usuários inativos **não aparecem** na chamada da atividade nem na lista de presença impressa (PDF), e a impressão do crachá (credenciamento) é bloqueada com mensagem explicativa — a marcação de presença (manual, QR do crachá ou em lote "Marcar todos") permanece bloqueada no backend para a conta inativa. O histórico existente (inscrições, presenças já registradas, elegibilidade) é preservado, e a desmarcação/correção continua permitida. A listagem de participantes do evento continua exibindo o badge "Conta inativa" (visibilidade administrativa para reativação), com o botão "Imprimir crachá" oculto para a pessoa.
- Os formulários com senha possuem controle visual para mostrar ou ocultar caracteres.
- Contas com perfil de revisor podem acessar `/author` e `/submeter/:eventId`, mantendo também o fluxo de revisão.
- Contas com múltiplos perfis mantêm redirecionamento prioritário para `/admin/dashboard`, mas a interface expõe links para `/reviewer` e `/author`.
- O botão `Sair`, em destaque vermelho, deve estar disponível nas páginas do usuário autenticado para encerramento imediato da sessão.
- `safeAfterLoginPath` preserva `/presenca/...`, `/evento/<id>/inscricao`, `/evento/<id>/certificates` e o link legado `/author/certificates`; o destino é consumido uma única vez após o login e também depois de trocar a senha/completar o perfil. A página de login exibe aviso contextual quando há `next` (inscrição ou certificados). O middleware `requireNonAdminAuthorAccess` passa o caminho atual como `?next=` ao redirecionar para o login (validado pela whitelist; rotas fora dela são ignoradas).

### E-mails

- O master switch global (`system_settings.email_enabled`) prevalece sobre todos os demais e só pode ser alterado pelo superadministrador; o switch `events.email_enabled` controla cada evento. Ambos têm default `0`.
- Desligar o global cancela toda mensagem pendente; desligar o evento cancela apenas suas pendências. Mensagens canceladas não são retomadas.
- Solicitação e aprovação de conta usam identidade global neutra. Lembretes, certificados, importações do evento e transmissões usam identidade e logo do evento, quando existentes.
- **Modo de identidade forçada do ambiente (`MAIL_FORCE_ENV_IDENTITY`)**: quando definida com valor não vazio (`0`, `false`, `off` e `no`, case-insensitive, desligam), todos os e-mails enviados pelo processo usam a identidade do `.env` (`MAIL_FROM_NAME`, `MAIL_SIGNATURE`, `MAIL_PLATFORM_NAME`, `MAIL_REPLY_TO`, `MAIL_FROM_ADDRESS`) — inclusive os disparados por evento (lembretes, certificados, transmissões, decisões de inscrição), que normalmente usam a identidade gravada no evento (`events.email_*`, com fallback para o nome do evento e "Equipe organizadora"). O logo do evento é preservado. Desligado por padrão (produção inalterada); destinado a instâncias de teste, que precisam se identificar como teste (ex.: instância `artigo-test` com banco copiado de produção enviava lembretes idênticos aos de produção). Mensagens já enfileiradas mantêm a identidade gravada no outbox — ativar o modo antes de enfileirar.
- Tanto a aprovação de solicitação pública quanto a criação direta de usuário pelo administrador geram mensagem com **link de uso único para o usuário definir a própria senha** (72h, hash em `user_setup_tokens`; cancelamento do e-mail revoga o token). A criação direta (`/admin/users/new`) envia o mesmo e-mail da importação global (`imported-account`, "Sua conta foi criada"). Nenhuma senha é enviada por e-mail.
- O cadastro público usa o e-mail **`account_verification`** ("Confirme seu e-mail para ativar sua conta"), com token `purpose='verify_email'`; além dele, `account_requested` (legado), `registration_submitted`, `registration_reviewed` e `activity_request_reviewed` são autorizados a sair com a conta ainda pendente. Contas inativas continuam bloqueadas para todos os tipos. A definição de senha por esse token ativa a conta; tokens `purpose='setup'` (reset/importação/aprovação manual) nunca aprovam contas pendentes, e `/esqueci-senha` só gera reset para contas já aprovadas e ativas. O e-mail de confirmação inclui o nome do evento e informa se a inscrição será automática ou analisada.
- Criação direta de usuário em `/admin/users/new` exige **apenas nome e e-mail**: a conta nasce no padrão de importação (senha inutilizável — hash aleatório desconhecido, `password_changed=0`, `profile_completed=0`, aprovada e ativa), e o e-mail guia o usuário a definir a senha e completar o perfil no primeiro login; envio de senha no formulário é rejeitado. Com o master global desligado, a mensagem de sucesso informa que o e-mail não foi enfileirado. Demais dados pessoais do formulário permanecem opcionais.
- O lembrete do evento é criado às 09h (America/Sao_Paulo) no dia anterior ao `date_start` do evento para inscritos ativos (conta ativa, aprovada, com e-mail), com deduplicação por evento/pessoa/data de início.
- **Lembrete por atividade (véspera)**: no mesmo gatilho (timer de 5 minutos, a partir das 09h BR e execução imediata no boot), atividades com `date_start` no dia seguinte, em eventos `published` e exceto tipos de convívio (café da manhã, coffee break, brunch, almoço e jantar), geram o e-mail `activity_reminder` (template `activity-reminder`) para os participantes **inscritos na atividade** (`participant_activity_enrollments`; contas ativas, aprovadas, com e-mail — mesmo critério do lembrete de evento). Conteúdo: nome da atividade, tipo (rótulo), data em `dd/mm/aaaa`, horário início–fim, nome e local do evento, botão "Acessar evento" e link do site do evento; assunto "Lembrete: {atividade} acontece amanhã"; deduplicação por atividade/pessoa/data de início; identidade do evento (remetente, assinatura e logo). Atividades "A definir" (sem data) nunca geram lembrete. Respeita o master switch global e o switch do evento (mensagem `suppressed` com envio desativado).
- Alterações de transmissão notificam inscritos ativos da atividade; atividade e etapa são suportadas, remoção também notifica e mudanças feitas em até cinco minutos são consolidadas.
- **Atribuição de revisor a artigo** (`reviewer_assigned`, template `reviewer-assigned`): ao designar um revisor em `POST /admin/articles/:id/assign`, o revisor recebe e-mail (identidade do evento) avisando da atribuição do artigo e de que a análise é feita no **Painel do Revisor** (`APP_BASE_URL/reviewer`, payload `reviewerUrl`), com botão "Abrir Painel do Revisor"; assunto "Você foi designado(a) para revisar um artigo — {evento}". Destinatário exige conta ativa, aprovada e com e-mail (caso contrário nada é enfileirado); deduplicação por atribuição (`reviewer-assigned:<assignment_id>` — reatribuir após remover gera novo aviso); respeita o master switch global e o switch do evento (mensagem `suppressed` com envio desativado). Rótulo nas listas de fila/suprimidos: "Atribuição de revisão".
- Importações exigem autorização explícita na tela de resultado. Novas contas usam token de definição de senha (hash no banco, uso único, 72 horas), sem senha no e-mail.
- Reset administrativo de senha envia e-mail (tipo `password_reset`, template `password-reset`) com o mesmo tipo de token de definição de senha; com o master global desligado nenhuma mensagem é enfileirada e o fluxo cai na página administrativa com a senha temporária.
- A inscrição pública gera mensagem de confirmação imediata no modo automático ou de recebimento para análise no modo sujeito à análise. A decisão administrativa gera mensagem de aprovação, aprovação parcial (com as atividades aprovadas) ou recusa.
- Alterações administrativas nas atividades de uma inscrição geram mensagem ao participante somente quando a seleção efetivamente muda.
- As mensagens transacionais constroem seus links com `APP_BASE_URL` (ex.: área do participante em `APP_BASE_URL/author` no e-mail de resultado de inscrição, de atividades atualizadas e de decisão de pedido de atividade; login com `?switch=1` no e-mail de conta aprovada).
- O e-mail de certificado emitido/reemitido (`certificate_issued`/`certificate_reissued`, template `certificate-issued`) traz o botão **"Acessar meus certificados"** apontando para `/evento/<id>/certificates` do evento do certificado (payload `certificatesUrl`). Sem sessão, o acesso passa pelo login com `?next=` preservado e o usuário cai direto na página de certificados do evento após autenticar (incluindo após troca de senha/completar perfil). Links legados para `/author/certificates` (e-mails anteriores) são redirecionados pelo stub da rota ao evento mais recente com certificado emitido do usuário.
- A fila persiste estados `queued`, `sending`, `sent`, `failed`, `cancelled` e `suppressed`; falha SMTP não desfaz a operação principal.

## Fluxos Principais

### Fluxo de atividades, presença e certificados

1. Admin cria o evento.
2. Admin cadastra e configura suas atividades em `/admin/events/:id/activities` (intervalo de datas, carga horária, papéis elegíveis). Para atividades divididas (minicurso, seminário), o admin adiciona as etapas em `/admin/events/:id/activities/:activityId/sessions`.
3. Participante seleciona as atividades durante a inscrição ou posteriormente em `/evento/:id/atividades`; o administrador pode editar os mesmos vínculos no cadastro do participante.
4. Admin acessa a chamada da atividade, seleciona a etapa (quando houver), o papel exercido e marca, atualiza ou remove a presença daquela etapa. Alternativamente, o admin imprime a folha de presença com QR Code da etapa; no dia, o usuário escaneia o código, autentica-se (se necessário) e marca a própria presença na página pública, no papel que exerce.
5. Admin acessa `/admin/events/:id/certificates` e emite os certificados elegíveis. A elegibilidade é calculada atividade a atividade, por papel: apresentações oral/pôster e mesas-redondas qualificam a pessoa com qualquer presença registrada; palestras, seminários, minicursos e outras atividades com etapas exigem presença em pelo menos o percentual configurado em "Presença mínima (%)" das etapas da atividade (atividade sem etapas qualifica com qualquer presença). Para o papel de participante, cada atividade contabilizada precisa estar certificável e possuir inscrição e presença. Somente atividades qualificadas entram no certificado e na carga horária, que é a carga horária total efetiva da atividade qualificada (carga da atividade > 0, senão soma das cargas das etapas — não importa quantas etapas a pessoa frequentou). A pessoa é elegível quando possui ao menos uma atividade qualificada no papel (revisor: ao menos um parecer).

### Fluxo operacional de artigos

1. Admin cria evento.
2. Admin publica evento.
3. Participante autenticado pode se inscrever no evento como participante dentro da janela de inscrições.
4. Público autenticado e já inscrito submete artigo dentro da janela permitida.
5. Sistema cria artigo com `status = 'pending'`.
6. Sistema registra ou promove a participação do inscrito para `author`.
7. O autor pode editar a submissão enquanto `pending`, dentro do prazo de submissões e sem revisor designado (salvar devolve o artigo a `pending` para reavaliação; rascunhos permanecem editáveis fora do prazo).
8. Admin atribui revisor.
9. Sistema cria `assignment` e move o artigo para `in_review` — a partir daqui a edição pelo autor fica bloqueada.
10. Revisor envia parecer.
11. Sistema grava ou atualiza `report`.
12. Admin acompanha os relatórios e define o status final do artigo.

### Fluxo de autenticação

1. Usuário acessa `/login`.
2. Sistema valida e-mail e senha na tabela `users`.
3. Sistema bloqueia login para `is_public = 0`.
4. Sistema monta a sessão com identidade derivada do banco (superadmin; papéis por evento; conta aprovada).
5. Se `password_changed = 0`, redireciona para `/login/change-password`.
6. Se for o superadmin (`admin@admin.com`), redireciona para `/admin/dashboard`.
7. Caso contrário, se tiver papel `admin` ou `staff` em algum evento, redireciona para `/admin/events`.
8. Caso contrário, se tiver papel `reviewer` em algum evento, redireciona para `/reviewer`.
9. Caso não tenha papel algum, redireciona para `/author` (Área do Participante).

## Rotas Principais

### Públicas

| Rota | Finalidade |
|------|------------|
| `/` | Página inicial com eventos publicados |
| `/evento/:id` | Detalhes do evento; para participante inscrito e aprovado, checkboxes de **atividades de interesse** na visão Cards de "Atividades do Evento" (exceto minicursos), gravados automaticamente via `POST /evento/:id/interesses` (JSON no auto-save; formulário com botão como fallback sem JavaScript); nas atividades do tipo **minicurso**, checkbox de **inscrição** com controle de vagas e aprovação (ver `POST /evento/:id/atividades/inscricao`) |
| `/evento/:id/atividades/inscricao` | `POST` de auto-inscrição do participante em **minicursos** pela página do evento (fetch/JSON, limitador `activityEnrollLimiter`): entra direto quando a atividade não exige aprovação e há vagas, ou vira pedido em `requested_activity_ids` quando a atividade exige aprovação; recusa vagas esgotadas e cancelamento com presença registrada |
| `/evento/:id/conteudo` | Página pública que apresenta o conteúdo do evento a partir do PDF enviado pela administração |
| `/evento/:id/conteudo/pdf` | Exibição direta, em modo inline, do PDF público do evento |
| `/evento/:id/subsidy-template/:type` | Download inline do modelo de carta do subsídio enviado pelo organizador (`motivacao` ou `recomendacao`); 404 quando o modelo ainda não foi enviado ou o evento não oferece subsídio |
| `/evento/:id/inscricao` | Inscrição do participante no evento, automática ou sujeita à análise conforme configuração do evento |
| `/submeter/:eventId` | Formulário de submissão |
| `/author` | Página do participante (participações, rascunhos e submissões; para revisores, card "Artigos Atribuídos para Revisão" com link para a análise em `/reviewer/articles/:id`) |
| `/author/profile` | Perfil do participante: dados cadastrais, formação acadêmica e troca de senha |
| `/author/certificates` | Stub legado (e-mails antigos de certificado): redireciona ao `/evento/<id>/certificates` do evento mais recente com certificado emitido do usuário (fallback `/author`) |
| `/evento/:id/atividades` | Lista **somente as atividades em que o participante está inscrito**, com avaliações (e remoção quando ainda sem presença); em eventos sujeitos à análise, somente para leitura; inclui a seção "Atividades de meu interesse" (o que foi marcado na página do evento) |
| `/evento/:id/qr-presenca` | Crachá do participante: QR Code pessoal de presença (código estável por evento), exibível na tela (exige login e inscrição ou papel no evento) |
| `/evento/:id/qr-presenca/print` | Crachá do participante em **PDF** pronto para impressão (mesmos guards da página) — padrão das demais rotas de impressão do sistema |
| `/presenca/:eventId/:activityId` | Registro de presença por QR Code em atividade sem etapas (exige login) |
| `/presenca/:eventId/:activityId/:sessionId` | Registro de presença por QR Code em etapa específica (exige login) |
| `/cadastro` | Solicitação de cadastro público |
| `/consultar` | Consulta por código |
| `/consultar-certificado` | Verificação pública de certificado por código |
| `/revisores` | Corpo de revisores |
| `/uploads/event-logos/<arquivo>` | Servimento estático do logo do evento (PNG/JPEG) |

### Autenticação

| Rota | Finalidade |
|------|------------|
| `/login` | Login unificado |
| `/login/change-password` | Troca obrigatória de senha |
| `/admin/logout` | Logout admin |
| `/reviewer/logout` | Logout revisor |

### Administração

| Rota | Finalidade |
|------|------------|
| `/admin/dashboard` | Dashboard administrativo |
| `/admin/events` | Gestão de eventos |
| `POST /admin/events/:id/close` | Encerra o evento (published → encerrado) |
| `POST /admin/events/:id/unpublish` | Volta o evento para Rascunho (published → draft); sai da página inicial e as páginas públicas passam a dar 404 |
| `/admin/events/:id/subsidies` | Análise administrativa dos pedidos de subsídio do evento |
| `/admin/events/:id/participants` | Gestão administrativa dos participantes do evento (a coluna "Atividades inscritas" exibe apenas a quantidade; o nome do participante abre a página de atividades; filtro por atividade via `activity_id`, excluindo tipos de convívio) |
| `/admin/events/:id/participants/:registrationId/atividades` | Página dedicada de atividades do participante: cards com checkbox (idênticos aos da edição), contadores, salvar com redirect à listagem |
| `/admin/events/:id/participants/:registrationId/review` | Análise da solicitação de inscrição: aprova todas, algumas ou nenhuma das atividades solicitadas |
| `GET /admin/events/:id/participants/:registrationId/qr-presenca/print` | Impressão do crachá (PDF) de um participante, direto do credenciamento, sem encaminhamento para a área do participante (exige conta vinculada) |
| `/admin/events/:id/import-users` | Importação de participantes via CSV ou XLSX (cria usuário + inscreve no evento) |
| `/admin/events/:id/import-template` | Download do modelo CSV vazio para importação de participantes |
| `/admin/events/:id/import-download-csv` | Download do relatório da importação em CSV (pessoa por pessoa) |
| `/admin/events/:id/import-result` | Resultado da importação com relatório detalhado |
| `/admin/events/:id/rooms` | Gestão de salas: criar/editar (`POST`), excluir (`POST /:roomId/delete`), card "Aguardando sala" e reserva pelo evento (`POST /reservations`) |
| `/admin/events/:id/rooms/availability` | Salas livres num dia/horário (usado nos formulários de atividade/etapa) |
| `/admin/events/:id/rooms/occupancy` | Relatório de ocupação por dia |
| `/admin/events/:id/rooms/agenda` | Relatório de agenda por sala |
| `/admin/users/import` | Importação de usuários via CSV ou XLSX (cria apenas usuário, sem inscrição) |
| `/admin/users/import-template` | Download do modelo CSV vazio para importação de usuários |
| `/admin/users/import/download-csv` | Download do relatório da importação em CSV (pessoa por pessoa) |
| `/admin/users/import/result` | Resultado da importação com relatório detalhado |
| `/admin/backup/download` | Download do backup completo em ZIP (banco + uploads + assets substituíveis), restrito ao `admin@admin.com` |
| `/admin/backup/restore` | Página de confirmação e upload para restauração de backup, restrita ao `admin@admin.com` |
| `/admin/events/:id/attendance` | Painel de chamadas por atividade do evento |
| `/admin/events/:id/activities` | Cadastro de atividades internas do evento (cada atividade tem botão "Participantes (n)" para a listagem filtrada) |
| `/admin/events/:id/activities/:activityId/attendance` | Controle de presença da atividade |
| `GET /admin/events/:id/activities/:activityId/checkin-print?session_id=` | Folha letter de presença com QR Code por etapa (ou da atividade, sem etapas) |
| `POST /admin/events/:id/activities/:activityId/attendance/qr` | Registra presença pelo código do crachá (lido pela câmera com jsQR local ou digitado manualmente) |
| `/admin/events/:id/certificates` | Regras, fundos, emissão e reemissão de certificados |
| `/admin/articles` | Gestão de artigos |
| `/admin/articles/download-all?eventId=:id` | Download ZIP dos PDFs submetidos do evento |
| `/admin/articles/:id` | Detalhe do artigo com pareceres, atribuição de revisores e deliberação final |
| `/admin/users` | Gestão de usuários |
| `/admin/reports` | Relatórios e deliberação final |

### Revisão

| Rota | Finalidade |
|------|------------|
| `/reviewer` | Dashboard do revisor |
| `/reviewer/articles/:id` | Visualização do artigo (com a seção "Arquivos da Submissão") |
| `/reviewer/articles/:id/download` | Download do arquivo do artigo (restrito ao revisor com atribuição; nome simples validado contra path traversal) |
| `/reviewer/articles/:id/subsidy-document/:documentType` | Download de documento do pedido de subsídio do autor (`academic-history`, `motivation-letter` ou `recommendation-letter`; só quando há pedido com o arquivo) |
| `/reviewer/articles/:id/review` | Submissão de parecer |

## Estrutura Técnica

```text
artigos/
├── server.js
├── db.js
├── uploads/
├── services/
├── routes/
│   ├── auth.js
│   ├── events.js
│   ├── articles.js
│   ├── users.js
│   ├── reports.js
│   ├── reviewer.js
│   └── public.js
└── views/
```

Observações estruturais:

- A área do participante continua servida pela rota `/author`, embora hoje cubra participação no evento e submissões.
- O participante possui tela própria de atualização cadastral em `/author/profile`.
- A criação e a edição de eventos já contemplam todas as datas do cronograma público.
- Rotas e templates legados de configuração, distribuição, stats e reviewers foram removidos da aplicação ativa.

## Segurança e Operação

- Senhas armazenadas com hash `bcrypt`.
- Sessão com cookie `httpOnly` e `sameSite=lax`.
- `helmet` com CSP e nonce por requisição; scripts e handlers inline autorizados somente pelo nonce emitido no mesmo request.
- `compression` habilitado.
- `method-override` habilitado para formulários com `_method`.
- `archiver` utilizado para geração de ZIP em streaming no download em lote de artigos.

Variáveis de ambiente em uso:

| Variável | Finalidade | Padrão atual |
|----------|------------|--------------|
| `PORT` | Porta HTTP | `3000` |
| `HOST` | Interface HTTP do processo Node | `127.0.0.1` |
| `TRUST_PROXY` | Proxy ou CIDR confiável para resolução de `req.ip` | `loopback` |
| `SESSION_SECRET` | Chave de sessão forte e obrigatória | sem padrão |
| `SUPER_ADMIN_INITIAL_PASSWORD` | Senha forte para criação/reset do superadministrador | sem padrão |

Observações operacionais:

- O sistema não possui hot reload nativo.
- Mudanças em rotas e templates exigem reinício do servidor.
- Os novos timestamps do sistema passaram a ser gravados em horário local do Brasil (`UTC-3`) nas rotas ativas.
- Bancos novos e resets criam `admin@admin.com` somente quando `SUPER_ADMIN_INITIAL_PASSWORD` atende à política mínima de 12 caracteres, maiúscula, minúscula e número. A senha pública legada `123456` faz o boot falhar até ser redefinida.

## Status Atual

### Implementado

- Modelo unificado de usuários.
- Login unificado.
- Troca obrigatória de senha no primeiro acesso.
- Preenchimento obrigatório do perfil no primeiro acesso, após a troca de senha, com bloqueio de acesso aos painéis até a conclusão.
- Gestão administrativa de usuários.
- Atualização em lote de perfis e status em `/admin/users`.
- Distinção visual entre papel de revisor e conta ativa.
- Exibição do e-mail do usuário autenticado nas áreas principais do sistema.
- Autoatendimento de dados cadastrais do participante em `/author/profile`.
- Validação de CPF nos formulários administrativos e no perfil do participante.
- Combobox padronizado de países nos formulários públicos e administrativos.
- Fluxo de atribuição de revisores.
- Dashboard do revisor baseado em atribuições e pareceres.
- Dashboard administrativo com separação entre artigos sem revisor, em análise e prontos para deliberação final.
- Restrição de submissão por janela real de datas.
- Restrição de inscrição por janela real de datas.
- Restrição de acesso à área de certificados de participação conforme janela do evento.
- Eventos sem período configurado em uma etapa do cronograma não exibem botão de ação correspondente na página pública do evento.
- Cancelamento de inscrição de participante sem artigo antes do início do evento.
- Inscrição em evento com fluxo condicional de subsídio, incluindo dados acadêmicos e upload de documentos obrigatórios.
- Página pública do evento reorganizada em formato de cronograma com ações por etapa.
- Painel `/author` com cards clicáveis apenas para eventos futuros ainda disponíveis para participação.
- Painel `/author` com separação visual entre `Meus Rascunhos` e `Submissões Enviadas`, incluindo continuação e exclusão de rascunhos.
- Página administrativa do artigo com leitura expansível do texto dos pareceres enviados pelos revisores.
- Deliberação final administrativa na própria página do artigo, incluindo mudança de modalidade `Oral/Pôster`.
- Painel do revisor com separação visual entre `Meu Parecer` e `Aguardando deliberação final administrativa`.
- Modal customizado para confirmação de exclusão de artigos na listagem administrativa.
- Botão `Sair` padronizado nas páginas públicas autenticadas do participante e nas telas públicas acessadas com sessão ativa.
- Relatórios por evento com recomendações consolidadas.
- Controle visual de mostrar ou ocultar senha nos formulários principais.
- Navegação cruzada entre área do participante, painel do revisor e dashboard administrativo para usuários com múltiplos perfis.
- Gestão manual de participantes por evento, com criação de conta ou seleção de conta ativa existente, edição, remoção condicionada e auditoria.
- Importação administrativa de participantes via CSV ou XLSX, com auto-detecção de delimitador, detecção flexível de colunas, criação de contas inexistentes e atualização somente da inscrição local quando a conta já existe, além de relatório pessoa por pessoa e download em CSV.
- Painel administrativo de presença organizado por atividade, com acesso direto à chamada de cada parte do evento.
- Cadastro de atividades internas e lançamento manual por atividade, com botões para marcar, atualizar e remover presença; para participante, inscrição e presença compõem conjuntamente a elegibilidade e a carga horária do certificado.
- Certificados de participação com regra de elegibilidade por presença, fundo PNG/JPEG selecionável em miniatura (thumbnails ordenadas alfabeticamente), cor da fonte configurável por evento, prévia inline do certificado antes de salvar a regra, emissão e reemissão versionadas, geração de PDF com toda a fonte na cor selecionada e download autenticado pelo participante dentro da janela do evento.
- Certificados distintos por papel no evento: Participante, Revisor, Palestrante, Professor, Apresentador Oral e Apresentador Pôster, cada um com fundo, cor, título, texto, elegibilidade, emissão e reemissão próprios. A prévia dinâmica usa o fundo e a cor atualmente selecionados no formulário, sem exigir salvamento prévio.
- Certificado próprio por atividade: atividades marcadas com "Certificado próprio" (ex.: minicursos) emitem certificado isolado com a carga horária da própria atividade e presença mínima configurável por atividade (0–100%, padrão 75%); as horas dessas atividades são excluídas da consolidação de todos os certificados por papel; o visual é herdado da regra do papel Participante, e a seção "Certificados por atividade (próprios)" na página de Certificados oferece emissão individual, em lote por atividade e no botão global "Emitir todos"; a verificação pública exibe o nome da atividade.
- Botão "Salvar configuração geral" na página de certificados que replica a cor e o fundo selecionados em todos os tipos de certificado do evento, preservando título, texto e mínimo de presença individuais de cada papel.
- Botão "Visualizar original" na página de certificados do admin renderiza a prévia com as configurações salvas no banco sem modificar os campos do formulário, permitindo comparar o estado persistente com as edições não-salvas.
- Exportação em lote dos certificados emitidos em arquivo ZIP via botão laranja "Exportar todos os certificados emitidos" na página de certificados, com cada certificado como PDF individual nomeado por versão, participante e papel.
- Botão "Baixar" padronizado como `<button>` (classe `secondary`) na coluna de ações da tabela de certificados, sem sublinhado.
- Cores personalizadas para status de elegibilidade e emissão: "Elegível" em `#8AAD34` e "Emitido" em `#329542` (verde escuro) na coluna de elegibilidade dos certificados.
- Contador de certificados emitidos exibido ao lado do rótulo de cada papel de certificado (Participante, Revisor, Palestrante, Professor, Apresentador Oral, Apresentador Pôster).
- Estatística de certificados emitidos incluída no card "Estatísticas do Evento" da página de relatórios do administrador (`/admin/reports?eventId=:id`).
- Padronização da topbar nas views públicas (`event.ejs`, `event-certificates.ejs`): classes `btn-secondary` e `btn-logout` unificadas com `submit.ejs`, CSS `.topbar-nav` com `gap:0.4rem; align-items:center; flex-wrap:wrap` e hover com fundo sutil.
- Botões "Editar" e "Presença" (antes "Fazer chamada") na listagem de atividades (`/admin/events/:id/activities`), estilizados como botões sem sublinhado.
- Atividades cadastradas listadas em cards separados por tipo de atividade (Palestra, Seminário, Mesa-redonda, Minicurso, Apresentação oral, Apresentação pôster, Café da manhã, Coffee Break, Brunch, Almoço, Jantar, Outra), com badges de cor distintos para cada tipo e ordenação alfabética por nome.
- O PDF informa a carga horária consolidada em `hora-aula` ou `horas-aula` somente quando as atividades vinculadas ao certificado totalizam valor maior que zero.
- Texto do corpo do certificado de Professor configurado para aceitar `{atividade}` como substituição pelo nome da atividade ministrada, além do `{event}` pelo nome do evento.
- Seção "Atividades do evento" na página de certificados administrativos com cards separados por tipo de atividade, cards de estatísticas (total de atividades, inscrições vinculadas, presenças registradas) e link de acesso à gestão completa de atividades.
- Emissão em lote dos certificados elegíveis ainda não emitidos.
- Seleção individual das seções incluídas na impressão do relatório em PDF.
- Download em lote dos PDFs submetidos por evento em arquivo ZIP.
- Enxugamento técnico: remoção de rotas individuais legadas de perfis, redirecionamentos de login do revisor, fallback duplicado de eventos, dependência direta não utilizada e colunas antigas de revisão em `articles`.
- Exibição do status do subsídio na página do participante (`/author`): coluna condicional "Subsídio" com badge colorido indicando `Pendente`, `Aprovado` ou `Rejeitado` na tabela de participações, aparecendo apenas quando o usuário possui solicitações de subsídio vinculadas.
- Topbar unificada na página de certificados de participante (`/evento/:id/certificates`): exibe o e-mail da conta logada e o botão "Sair" em vermelho, seguindo o mesmo padrão das demais páginas públicas autenticadas.
- Verificação pública de certificados em `/consultar-certificado`, apresentando dados da emissão somente quando o código informado corresponde a uma emissão válida.
- Correção de renderização na visualização administrativa da área do participante (`/admin/users/:id/participant`): prop `showSubsidyStatus` agora é passada ao template, eliminando erro de renderização EJS.
- Vinculação de atuação por atividade no controle de presença: o dropdown apresenta apenas papéis elegíveis que a pessoa já possui no evento, enquanto botões separados marcam, atualizam ou removem a presença; a operação não altera `event_user_roles`.
- Reescrita da página de presença por atividade com layout topbar/Inter, stats cards (presentes/ausentes/total), tabela com perfis no evento e role na atividade, e validação server-side dos papéis aceitos.
- Correção de coluna ambígua na query de presença por atividade: alias `person_user_id` eliminou erro "ambiguous column name: user_id" causado pela junção de `event_registrations`, `event_user_roles` e `activity_attendance_records`.
- Cadastro de formação acadêmica no formulário de usuário (`/admin/users/new` e `/admin/users/:id/edit`): campos Área de Formação, Curso, Titulação e Status populados a partir dos CSVs `assets/tabela_area.csv` e `assets/tabela_curso_graduacao.csv`, com persistência nas colunas `formacao_area`, `formacao_curso`, `formacao_titulacao` e `formacao_status` da tabela `users`.
- Correção crítica: rotas `POST /consultar` e `POST /consultar-certificado` agora extraem corretamente `access_code` e `certificate_code` de `req.body`, eliminando `ReferenceError` que impedia o funcionamento das consultas.
- Correção crítica: validação CSRF em uploads multipart (`multipart/form-data`) feita **após** o parse do `multer` por rota (via `validateCsrfToken` em `security/csrf.js`), quando o field `_csrf` do body já está disponível; token aceito por body `_csrf` ou header `X-CSRF-Token`, com comparação `timingSafeEqual` (cookie `csrf_token` não usado, mantendo a proteção contra bypass same-site).
- Correção crítica: IDs em `POST /admin/users/bulk-update-flags` são sanitizados com `parseInt()` e filtrados para inteiros positivos antes do `.bind() SQL, eliminando risco de injeção.
- Correção crítica: mensagem de redirect em `POST /admin/users/:id/reset-password` não expõe mais a senha padrão na URL.
- Campos de formação acadêmica (Área, Curso, Titulação e Status) adicionados ao formulário de edição de participante, sincronizados com a conta vinculada do usuário.
- Telefone do participante agora é buscado e salvo tanto na tabela `users` quanto em `event_registrations`, quando há conta vinculada.
- Paginação na listagem de usuários (`/admin/users`): 50 por página (padrão), com opção de 25, 50, 100 ou 200 registros; controles no topo do card com contador, botões Anterior/Próxima, indicador de página e seletor de registros; a paginação só aparece quando o total excede o limite.
- **Filtros e ordenação na listagem de usuários** (`/admin/users`): a busca por nome/e-mail/instituição/CPF combina com o filtro **Primeiro acesso** (`Todos`, `Pendente` — sem senha e/ou perfil —, `Nunca acessou` — senha e perfil pendentes —, `Concluído`), o intervalo **Cadastro de/até** e a ordenação por **data de cadastro** (mais recentes/mais antigos; padrão mais recentes) ou **nome (A-Z)**. A tabela exibe a coluna **Cadastro**; a seção de cadastros pendentes de aprovação exibe **Solicitado em** e ordena da solicitação mais recente para a mais antiga. Filtros preservados na paginação e no seletor de registros por página.
- Relatório de importação com botão de ocultar/mostrar: na página de resultado (`/admin/users/import/result` e `/admin/events/:id/import-users-result`), botão "Ocultar relatório" / "Mostrar relatório" alterna a visibilidade da tabela detalhada, evitando páginas gigantes.
- Mensagens de relatório de importação sem ID do usuário: "Usuário criado" e "Usuário criado e inscrito no evento" não expõem mais o número do ID.
- PDF da lista de presença por atividade reformulado: 1ª linha com nome do evento (fonte 18), 2ª linha com nome da atividade (fonte 14), 3ª linha com data no formato DD-MM-AAAA (fonte 11).
- Botões de presença em lote na chamada de atividade (`/admin/events/:id/activities/:activityId/attendance`): botão verde "Marcar presença (todos)" e botão vermelho "Desmarcar presença (todos)" no cabeçalho do card "Vincular participantes e papéis". Rota `POST /:id/activities/:activityId/attendance-bulk` processa os dois casos, usa papel prioritário configurado na atividade e ignora `admin@admin.com`.
- Escopo por atividade na presença: professor/palestrante figuram na chamada, na lista impressa, no lote, no scan do crachá e no auto-check-in por QR **somente quando vinculados à atividade** em `activity_people` (página "Pessoas" da atividade); o papel `teacher`/`speaker` atribuído na página Papéis do evento não basta. Participante depende de matrícula na atividade; revisor, de atribuição; apresentadores, do papel no evento (correção de 28/09/2026).
- Labels legíveis dos perfis elegíveis na chamada: cabeçalho exibe "Participante, Palestrante" em vez de "participant, speaker".
- Remoção da página de presença geral por evento (`/admin/events/:id/attendance`): removido botão "Presença" da listagem de eventos e da página de participantes; eliminadas as rotas `GET /:id/attendance` e `POST /:id/attendance/:userId` e o template `views/admin/events/attendance.ejs`. Presença gerenciada exclusivamente por atividade.
- Coluna "PARTICIPAÇÃO" na tabela de "Participantes do Evento" do relatório (`/admin/reports?eventId=:id`) exibe badges coloridos para todos os papéis em `event_user_roles` (Participante, Administrador, Revisor, Palestrante, Professor, Apresentador Oral, Apresentador Pôster).
- Card "Atividades do Evento" no relatório administrativo: quatro cards de estatísticas (total de atividades, inscrições vinculadas, presenças registradas, atividades certificáveis), listagem agrupada por tipo de atividade com badges de cor, ordenação alfabética, e para cada atividade: nome, data, carga horária, número de inscritos, número de presentes.
- Linhas brancas do CSV/XLSX ignoradas silenciosamente: linhas totalmente vazias (sem dados em nenhuma coluna) são puladas sem gerar entradas no relatório.
- Refatoração completa da importação de participantes: parser CSV com auto-detecção de delimitador (vírgula ou ponto-e-vírgula), detecção flexível de colunas (exact match first), mapeamento correto de colunas normalizadas para nomes originais.
- Duas rotas de importação: `/admin/events/:id/import-users` cria usuários e inscreve no evento; `/admin/users/import` cria apenas usuários sem inscrição.
- Páginas de resultado em URLs separadas das páginas de upload: POST redireciona para GET de resultado.
- Relatório pessoa por pessoa na importação com status individual (Sucesso, Falha, Ignorado), descrição detalhada e download em CSV via rotas backend.
- Modelo CSV vazio com cabeçalho pré-preenchido disponível para download nas páginas de importação.
- Removidas referências ao Even3: textos, mensagens de erro e templates atualizados para serem genéricos.
- Uniformização de estilos de botões nas páginas de resultado de importação.
- Remoção de logs de debug das rotas de importação.
- Busca de usuários por nome, e-mail, instituição ou CPF em `/admin/users`: campo de busca com filtro case-insensitive, paginação que preserva o termo de busca entre páginas e estado vazio com mensagem contextual.
- Correção da paginação de usuários: o seletor "por página" agora usa `addEventListener` em `<script>` dedicado, resolvendo falha de parsing de JavaScript inline que impedia a mudança de registros por página.
- Correção da paginação de usuários: o seletor "por página" permanece visível mesmo quando o total de registros cabe em uma única página, permitindo alterar o limite.
- Correção do contador de participantes quando filtros retornam zero registros: exibe "0-0 de 0" em vez de "1-1 de N".
- Correção do filtro "Instrutor" na listagem de participantes: substituído `LEFT JOIN` por `EXISTS` para manter ordem correta dos parâmetros SQL.
- Coluna "SUBSÍDIO" usa cores por status: verde para aprovado, vermelho para reprovado e amarelo para pendente.
- Filtro de titulação como dropdown separado: opções "Todas", "Graduado", "Mestre", "Doutor" e "Não especificado" (NULL ou vazio).
- Busca de participantes ampliada para CPF: campo de texto busca por nome, e-mail, instituição e CPF (sem formatação).
- Trigger `trg_sync_user_to_event_registration` propaga `name`, `phone` e `institution` de `users` → `event_registrations` automaticamente.
- Coluna "TIPO" na listagem de participantes (`/admin/events/:id/participants`) agora exibe todos os papéis do `event_user_roles` (Participante, Administrador, Revisor, Palestrante, Professor, Apresentador Oral, Apresentador Pôster) em badges coloridos, substituindo a lógica anterior de "Com artigo" / "Instrutor" / "Participante".
- Novo botão "Imp. Lista Presença" na listagem de atividades (`/admin/events/:id/activities`), gerando PDF com lista dos inscritos para cada atividade (Nome, E-mail, Assinatura).
- Usuário `admin@admin.com` é excluído automaticamente das listas de presença por atividade.
- Correção da geração de PDF de lista de presença: colunas de cabeçalho alinhadas na mesma linha Y, com espaçamento adequado entre texto, linha separadora e primeira linha de dados.
- Fase 0 do plano de evolução (`plano.md`): novos contadores do dashboard (`Total de Usuários`, `Eventos Realizados`, `Inscritos em Eventos Futuros`) em `routes/auth.js` e `views/admin/dashboard.ejs`.
- Fase 0: perfil do participante em `/author/profile` (`routes/public.js`, `views/public/participant-profile.ejs`, `security/validation.js`) com telefone, formação acadêmica e troca opcional de senha (validação da senha atual com bcrypt, `password_changed = 1`).
- Fase 0: opção `Não possui curso de graduação` centralizada em `services/academic-formation.js` (`NO_DEGREE_COURSE`, `getCursosByArea`, `getCursosMap`), presente em todas as áreas de formação; `routes/users.js` e `routes/events.js` reutilizam o serviço em vez de funções locais duplicadas.
- Fase 0: ao selecionar a opção `Não possui curso de graduação`, os campos Titulação e Status são gravados como nulos nas rotas de criação/edição; em `views/complete-profile.ejs` e `views/public/participant-profile.ejs` (Área do Participante) os campos ficam visíveis e bloqueados (`disabled`, valores limpos, `required` desligado — JS `syncTitulacaoVisibility`), e nos formulários administrativos (`views/admin/users/form.ejs`, `views/admin/events/participant-form.ejs`) continuam ocultos. O express-validator de `/login/complete-profile` (`security/validation.js`) aceita Titulação/Status vazios (`optional({ values: 'falsy' })`), validando o `isIn` apenas quando preenchidos.
- Fase 0: status `encerrado` para eventos (`routes/events.js`, `routes/public.js`): normalização em criação/edição, rota `POST /:id/close`, badge e botão na listagem administrativa, select com três estados no formulário; a página pública e a área de certificados permanecem acessíveis com aviso de encerramento, enquanto inscrição e submissão retornam 404.
- Correção: `views/error.ejs` usava `<%= message || '' %>` e levantava `ReferenceError` quando a mensagem não era passada via `locals`; alterado para `<%= locals.message || '' %>`.
- Esquema de backup e restauração (super-admin): uma barreira de manutenção bloqueia novas requisições, drena requisições em andamento e o worker de e-mail, e captura banco (`VACUUM INTO`), uploads e assets em staging. O restore valida ZIP, CRC32, `integrity_check`, `foreign_key_check` e schema; mantém rollback para banco, uploads, fundos e logo e publica a nova conexão somente depois da troca completa.
- Dependência `adm-zip` adicionada para extração do ZIP na restauração.
- Impressão da lista de presença por etapa na página de atividades: para atividades com etapas, a listagem (`/admin/events/:id/activities`) exibe um botão "Imp. Lista · <etapa>" por etapa (link `attendance-print?session_id=`), substituindo o botão único que sempre imprimia a lista da primeira etapa; atividades sem etapas mantêm o botão único original.
- Cor do texto do certificado selecionada por paleta embutida de 64 cores (grade 8x8) no lugar do picker nativo do navegador: o botão exibe a amostra da cor atual e abre a grade por papel de certificado; a escolha atualiza o campo oculto `text_color`, a amostra e a prévia do certificado.
- Elegibilidade de certificados por percentual de presença: o campo "Presenças mínimas" foi substituído por "Presença mínima (%)" (inteiro 0-100, default 75, revisor fixo em 0). Cada atividade certificável é qualificada individualmente por papel: apresentações oral/pôster e mesas-redondas qualificam com qualquer presença; palestras, seminários, minicursos e outras exigem presença em pelo menos o percentual configurado das etapas da atividade (atividade sem etapas qualifica com qualquer presença). A pessoa é elegível quando possui ao menos uma atividade qualificada no papel (participante continua exigindo inscrição); somente atividades qualificadas entram no certificado e na carga horária.
- Presença por QR Code: botão "QR Presença" na listagem de atividades (por etapa, ou único para atividade sem etapas) imprime folha letter com evento, atividade, data, etapa e QR Code centralizado apontando para a página pública de presença; origem do link extraída do campo "URL do Evento" (ou host de quem imprime). Na página, o usuário autenticado (login com retorno automático via `?next=`) escolhe o papel exercido e marca presença — só no dia da etapa ou no período da atividade, UTC-3 — gravando em `activity_attendance_records` (idempotente, `marked_by` = o próprio usuário), integrando-se à chamada e aos certificados.
- Página pública de atividades com contador e etapas de presença: em `/evento/:id/atividades`, o card de cada atividade com etapas passa a exibir quantas presenças o usuário possui e quais etapas frequentou (ex.: "3 de 5 presenças — Aula 1 · Aula 2 · Aula 3"), em `routes/public.js` e `views/public/event-activities.ejs`.
- Presença por QR Code do crachá: código pessoal por usuário e por evento (`event_qr_codes`) exibido em `/evento/:id/qr-presenca` e imprimível em PDF via `/evento/:id/qr-presenca/print`; na chamada da atividade, o operador lê o QR pela câmera (jsQR local, sem CDN) ou digita o código (`POST .../attendance/qr`) e a presença é registrada no papel resolvido, com auditoria `via_qr`; botão "QR de presença" na área do participante.
- CSP com nonce por request: `scriptSrc` e `scriptSrcAttr` aceitam somente o nonce gerado pelo servidor; tags `<script>` e handlers inline recebem esse nonce, sem liberar globalmente `unsafe-inline` para scripts.
- Credenciamento: botão "Imprimir crachá" na coluna "Conta" da listagem de participantes (`/admin/events/:id/participants`) gera o PDF direto via `GET /admin/events/:id/participants/:registrationId/qr-presenca/print`, sem encaminhamento para a área do participante (evita o bug conhecido de conta admin interpretada como participante). O layout do crachá foi extraído para o serviço compartilhado `services/cracha.js` (`renderCrachaPdf`, `ensureEventQrToken`, `getEventQrRoles`, `QR_ROLE_LABELS`), agora usado tanto pela rota pública de autoimpressão quanto pela rota admin; participantes sem conta vinculada não têm crachá (400 com mensagem explicativa). O card exibe logo (quando o evento possui), nome do evento, nome do participante, instituição, papéis, QR Code e o código em destaque, sem os rótulos "QR DE PRESENÇA" e "CÓDIGO DO CRACHÁ".
- Exclusão de usuários e participantes corrigida e com aviso de impacto: o `method-override` (getter por função, depois dos parsers de body) faz o `_method=DELETE` dos formulários chegar à rota DELETE correta (antes caía em `updateUser` com `NOT NULL constraint failed: users.name`); o `confirm()` do "Excluir" usuário detalha que a ação remove papéis em eventos, inscrições em atividades, presenças, crachá e revisões, e sugere desligar "Conta ativa" (inativação, que preserva o histórico) quando o objetivo for apenas bloquear acesso; nota da listagem orienta o mesmo; `updateUser` preserva `name`/`email` existentes quando o body não os envia.
- Inativação de conta (`is_public = 0`) com efeitos práticos: middleware global `requireActiveAccount` derruba a sessão ativa de um usuário inabilitado no próximo request (login com aviso); chamada da atividade exibe "Conta inativa" e bloqueia o botão de marcar; marcação manual, scan do crachá e "Marcar presença (todos)" são rejeitados no backend para conta inativa (desmarcar/corrigir permanece permitido); listagem de participantes exibe o badge. Histórico (inscrições, presenças existentes, elegibilidade) é preservado.
- Logo do evento: upload de PNG/JPEG (até 5 MB) no formulário de criação/edição do evento (`enctype="multipart/form-data"`, campo `logo`), com prévia imediata do arquivo selecionado, preview persistido e checkbox "Remover logo atual"; arquivo em `uploads/event-logos/` (`<timestamp>-<hex>.<ext>`) via `multer`, cujo `fileFilter` aceita imagens válidas com `cb(null, true)`; colunas `logo_path`/`logo_original_name` em `events` (migração idempotente em `services/db-reset.js`); servido em `/uploads/event-logos/` (`server.js`) e exibido no card da home, na página pública do evento, no crachá (`services/cracha.js`, QR reduzido para 216pt com logo), na lista de presença e na folha com QR Code — renderização centralizada em `services/event-logo.js` (`drawEventLogo` com `fit`, `getEventLogoAbsPath` com proteção contra path traversal); o arquivo é removido ao substituir o logo, ao marcar "Remover logo atual" e ao excluir o evento.
- Listagem administrativa de atividades (`/admin/events/:id/activities`): a ordenação dentro de cada card de tipo de atividade passou a ser por data de início (`date_start`; atividades sem data por último, com desempate por nome), substituindo a ordenação alfabética por nome — alinhada à query da rota (`ORDER BY ea.date_start, ea.name`), que antes era sobrescrita pelo sort do template.
- Correção do período do evento deslocado um dia na área do participante (`/author` e prévia `/admin/users/:id/participant`): `new Date('YYYY-MM-DD')` interpretava a data como meia-noite UTC e, em UTC-3, renderizava o dia anterior; o `withSubmissionMeta` de `routes/public.js` e `routes/users.js` passa a parsear a data como meia-noite local (padrão do `formatBRDate`), e a tabela "Minhas Participações" de `views/public/author-dashboard.ejs` usa o helper `formatBRDate`.
- Gestão de salas por evento (`/admin/events/:id/rooms`) com tipos e capacidade livre: tipos Tipo 1/Tipo 2/Tipo 3/Auditório/Mini Auditório/Foyer/Coffee break/Restaurante/Posters (`ROOM_SIZES` em `services/rooms.js`, armazenados em `event_rooms.size`), capacidade informada livremente para qualquer tipo (opcional, inteiro > 0); designação de sala por etapa/atividade ou reserva pelo evento, bloqueio transacional de sobreposição, seletor com apenas salas livres no dia/horário, card "Aguardando sala", relatórios "Ocupação por dia" e "Agenda por sala", e grade "Programação nas Salas" na página pública. Migração idempotente converte tipos legados `small`/`medium`/`large` em `type1`/`type2`/`type3` preservando a capacidade (`services/db-reset.js`).
- Seção "Transmissões" na página pública do evento (`views/public/event.ejs`, após "Programação nas Salas"): lista atividades e etapas com vídeo em ordem cronológica, com link próprio ou herdado da atividade e aviso "Transmissão prevista — link a ser divulgado" quando a flag `has_video` está sem link; exibida somente quando há conteúdo.
- Responsividade mobile: partial compartilhado `views/partials/mobile-fixes.ejs` (injetado em todas as 50 views) com `table-layout`/scroll horizontal em tabelas densas e ajustes de grade; wrappers `.table-scroll` nas tabelas; `minmax(min(100%,Npx),auto)` nas grades responsivas; `overflow` das colunas de agenda corrigido; botões padronizados com a classe base `.btn` (cores via `.btn-secondary`) e `.btn-secondary` ganhou padding/radio próprio onde usado sem a base.
- Grade (dia × hora) da página pública (`views/public/event.ejs`): células passaram a exibir o intervalo de horário início–fim antes do nome da atividade/etapa (mesmo padrão das demais visualizações; fim ausente exibido como `?`); atividade sem etapas com intervalo de vários dias é expandida dia a dia (`date_start`→`date_end`, iteração em UTC com teto de 92 dias) e aparece em **todos os dias** do intervalo, com as colunas de dias derivadas automaticamente.
- Programação nas Salas / Agenda por sala: `assignmentLabel` (`services/rooms.js`) deixou de prefixar atividade sem etapas com "Atividade:" — o item aparece somente com o nome; permanecem `<Atividade>: <Etapa>` para etapas, `Etapa: <nome>` sem atividade e `Reserva do evento` para reservas.
- Página inicial (`GET /` em `routes/public.js` + `views/public/home.ejs`): nova seção **"Eventos Encerrados"** listando eventos `status='encerrado'` (ordem `date_start DESC`) abaixo dos publicados, com badge âmbar "Encerrado" no card; o card foi extraído para o partial `views/public/home-event-card.ejs` reutilizado pelas duas seções (decisão de 14/08 que mantinha encerrados fora da home foi substituída em 30/08).
- Backup/restore (`services/backup.js`): o ZIP passou a incluir as imagens substituíveis de `assets/` sob o prefixo `assets-user/` — **fundos de certificado** (`assets/Fundos/`) e **logo da plataforma** (`assets/Ligem.png`) — que antes não eram empacotados e divergiam entre máquinas (CSVs de código continuam fora); `restoreFromZip` re-aplica essas imagens (com rollback) e passou a validar a **integridade de cada entrada do ZIP** (tamanho + CRC32 via `zlib.crc32`, função `assertZipIntegrityForRestore`) antes de extrair — ZIP baixado/copiado incompleto é rejeitado com erro explorando os arquivos afetados, em vez de restaurar imagens truncadas silenciosamente. `BACKUP_META.json` ganhou `user_assets_file_count`.

### Segurança reforçada (V0.2)

- Proteção CSRF em todos os formulários POST e uploads multipart: token gerado por sessão, validação `timingSafeEqual`, rejeição 403 para requisições sem token ou inválido. O middleware aceita o token **apenas** por header `X-CSRF-Token` ou campo hidden `_csrf` no body (o cookie `csrf_token` **não** é mais aceito após auditoria de segurança de 24/08/2026, que removeu o bypass de CSRF em que o navegador o enviava automaticamente em navegações cross-site). Injeção automática via partial `views/partials/csrf-inject.ejs`. Em requisições `multipart/form-data`, a validação é executada pelo middleware `validateCsrfToken` posicionado logo após o `multer` de cada rota, pois o body só é preenchido nesse momento.
- Rate limiting por rota: login (10/15min), cadastro/inscrição (5/hora), admin sensível (30/min), global (200/15min).
- `express-validator` integrado nas rotas de login, troca de senha, cadastro público, revisão e decisão final, com mensagens de erro localizadas.
- Hardened security: secret de sessão via `SESSION_SECRET` ou `crypto.randomBytes(32)`, cookie `secure` ativado em produção, CSP com `objectSrc: none`, `baseUri` e `formAction` restritos, `referrerPolicy` configurado, payload limit de 1 MB, `noCache` headers.
- Sanitização de IDs numéricos: parâmetros de array em rotas de atualização em lote (ex: `bulk-update-flags`) passam por `parseInt()` e filtro para inteiros positivos antes do `.bind()` SQL, eliminando risco de injeção via valores não numéricos.
- Mensagens de redirect seguras: senhas padrão não são expostas em parâmetros de URL (ex: reset de senha redireciona com mensagem genérica).
- Consultas por código funcionais: rotas de consulta de artigo e certificado por código extraem corretamente os parâmetros de `req.body` antes do `.bind()` SQL.
- Acesso super-administrador: middleware `requireSuperAdmin` restringe funcionalidades sensíveis (reset de banco, backup e restauração) ao `admin@admin.com`. Outros administradores recebem 403.
- Tratamento de erros assíncronos: `validateAndHandle` inclui `.catch()` para evitar requisições penduradas. Handler global de `unhandledRejection` loga erros não tratados.
- `method-override` configurado com getter por função (lê `_method` do body, fallback para query) e posicionado **depois** dos parsers de body, permitindo formulários POST com `_method=DELETE` para exclusão de usuários e participantes.

### Parcial ou pendente de validação

- Decisão final administrativa precisa de validação funcional ponta a ponta.
- A opção `Não possui curso de graduação` em todas as áreas e a ocultação de Titulação/Status (Fase 0) estão implementadas, mas ainda pendem validação funcional ponta a ponta.

### Fora do escopo atual

- Exportação estruturada de relatórios em CSV ou Excel.
- API externa.
- Internacionalização.

## Riscos e Gaps Conhecidos

1. O fluxo completo de deliberação final administrativa ainda requer validação integrada.

## Próximos Passos Recomendados

### Alta prioridade

1. Validar o fluxo completo de evento, submissão, atribuição, parecer e deliberação final administrativa.
2. Auditoria de deliberação final com histórico persistente.
3. Filtros avançados de artigos por trilha e modalidade.

### Média prioridade

1. Melhorar busca e filtros de artigos.
2. Implementar notificações para atribuição e mudança de status.
3. Adicionar histórico de deliberação final e trilha de auditoria de artigos.

### Baixa prioridade

1. Exportação CSV, Excel ou PDF.
2. API REST.
3. Internacionalização.
4. Melhorias adicionais de responsividade.

## Planejamento Proposto

> Plano aprovado para a próxima evolução (4 ciclos: Fase 0 Quick Wins, Fase 1 Aulas + QR Code, Fase 3 E-mails, Fase 2 Auditoria — ordem de execução ajustada em 17/08) registrado em `plano.md`. Esta seção preserva o diagnóstico e os épicos incrementais anteriores.

### Diagnóstico por objetivo

1. `Gerenciar eventos`
   Status atual: implementado, com lacunas administrativas pontuais.
   Base existente: CRUD de eventos, cronograma público, janelas de inscrição, submissão, revisão e certificados de participação.
   Principais lacunas: eventual módulo financeiro, caso entre no escopo (a política para eventos encerrados na área pública foi resolvida em 30/08: aparecem na home sob "Eventos Encerrados").

2. `Gerenciar e analisar submissão de artigos científicos`
   Status atual: implementado em nível operacional.
   Base existente: submissão pública, rascunhos, vínculo com participante, múltiplos revisores, parecer individual, deliberação final administrativa e relatórios por evento.
   Principais lacunas: trilha de auditoria da deliberação final e filtros operacionais mais fortes por trilha e modalidade.

3. `Gerenciar lista de presença nos eventos`
   Status atual: implementado em nível operacional.
   Base existente: `event_registrations`, `attendance_records`, `event_activities` e `activity_attendance_records` permitem lançamentos manuais por evento e por atividade.
   Principais lacunas: filtros operacionais mais fortes e indicadores de frequência detalhados.

4. `Gerenciar e emitir certificados de participação`
   Status atual: implementado em nível operacional.
   Base existente: regras por papel de certificado, consolidação por papel das atividades e da carga horária, emissão e reemissão versionadas, geração em PDF com resumo das atividades, download administrativo e área autenticada do participante.
   Principais lacunas: refinamentos de auditoria operacional.

### Leitura executiva

- `Eventos`: pronto para uso, com algumas lacunas administrativas.
- `Artigos`: pronto para uso, com filtros e download ZIP por evento.
- `Presença`: implementada por evento e por atividade, com consolidação de carga horária.
- `Certificados`: emissão real em PDF com atividades e carga horária separadas por papel, regras por papel, reemissão, download autenticado e verificação pública já disponíveis.

### Épicos e execução incremental

#### Épico 1: gestão administrativa de participantes por evento

Objetivo: consolidar o núcleo administrativo de participação, hoje apoiado em `event_registrations`, para servir de base a presença e certificados.

Entrega incremental 1:

- listar participantes por evento;
- buscar por nome, e-mail e tipo de participação;
- exibir situação consolidada do participante;
- permitir ajuste manual de `registration_type`.

Estado: implementado. A entrega inclui também criação e remoção manual condicionada, índices únicos e auditoria de operações.

Tarefas técnicas por arquivo:

- `db.js`
  Índices de consulta e índices únicos para `event_registrations`, além da tabela `participant_audit_logs`.
- `routes/events.js`
  Adicionar consultas consolidadas de participantes e métricas administrativas por evento.
- `routes/users.js`
  Reaproveitar a lógica já existente de status do participante e extrair helper comum, se necessário.
- `routes/events.js`
  Listagem, criação, edição e remoção administrativa de participantes por evento.
- `views/admin/events/participants.ejs`
  Criar tela de listagem, filtros e ações rápidas.
- `views/admin/events/participant-form.ejs`
  Criar formulário de edição manual da participação.

Critério de pronto:

- admin consegue abrir um evento e gerir os participantes sem depender do fluxo público.

#### Épico 2: modelagem e lançamento de presença

Objetivo: sair de `inscrito` para `presente`.

Entrega incremental 2:

- criar presença por evento como primeira versão;
- permitir lançamento manual de presença;
- consolidar total de presenças por participante.

Estado: implementado para presença simples por evento.

Sugestão inicial de entidades:

- `event_activities`
- `attendance_records`
- `certificate_rules`

Tarefas técnicas por arquivo:

- `db.js`
  Criadas as tabelas `attendance_records`, `event_activities` e `activity_attendance_records`; `activity_certificate_rules` permanece apenas por compatibilidade histórica.
- `routes/events.js`
  Expor resumo de presença por evento no painel administrativo.
- `routes/events.js`
  Rotas para registrar, remover e listar presenças simples por evento.
- `views/admin/events/attendance.ejs`
  Painel de presença por evento com lançamento manual em linha.
- `views/admin/dashboard.ejs`
  Exibir indicadores resumidos de presença quando o módulo estiver ativo.

Critério de pronto:

- admin consegue registrar presença e consultar quem esteve presente em cada evento.

#### Épico 3: presença por atividade, dia ou minicurso

Objetivo: evoluir da presença simples por evento para um controle mais preciso.

Estado: implementado. O sistema calcula presença e carga horária com base nas atividades reais do evento.

Entrega incremental 3:

- cadastrar atividades internas do evento;
- vincular presença por atividade com papel específico (participante, revisor, professor, palestrante, apresentador oral/pôster), mantendo `event_user_roles` como fonte independente dos papéis atribuídos no evento;
- consolidar carga horária por participante;
- conectar presença por atividade à elegibilidade de certificados;
- configurar mínimo de presenças, fundo e texto por papel de certificado no evento;
- incluir listagem de atividades e carga horária no PDF do certificado.

Tarefas técnicas por arquivo:

- `db.js`
  Adicionar colunas `activities_attended` e `total_workload_hours` em `certificate_emissions` via migration; adicionar helper `getWorkloadSummaryByEvent` para consultas de carga horária.
- `routes/events.js`
  Consultar presenças por pessoa e papel, calcular elegibilidade com `event_certificate_rules`, atualizar `issueCertificate` para persistir atividades e carga horária do papel emitido e manter a chamada de cada atividade restrita aos papéis previamente atribuídos.
- `services/certificates.js`
  A geração de PDF inclui a carga horária consolidada em horas-aula somente quando o total das atividades frequentadas for maior que zero.
- `views/admin/events/activities.ejs`
  Reescrever com topbar, grid de cards, badges por tipo de atividade, contagem de presenças e link para gerenciar presença.
- `views/admin/events/activity-attendance.ejs`
  Reescrever com topbar, stats cards (presentes/ausentes/total), formulário de regra de certificado (mínimo + fundo), lista de participantes com botão presente/ausente.
- `views/admin/events/certificates.ejs`
  Reescrever com topbar, colunas de atividades e carga horária, tags das atividades frequentadas pelo participante, badges de elegibilidade.

Critério de pronto:

- admin cadastra atividades, define regras por papel de certificado, marca a atuação/presença, verifica elegibilidade consolidada por papel e emite certificados distintos com atividades e carga horária correspondentes.

#### Épico 4: refinamentos do módulo de artigos

Objetivo: completar o fluxo de artigos com recursos operacionais ainda pendentes.

Entrega incremental 4:

- download em lote de artigos;
- filtros por trilha e modalidade;
- histórico de deliberação final administrativa.

Estado: parcialmente implementado. Filtros por trilha/modalidade/status e download ZIP dos PDFs por evento já estão disponíveis; permanece o histórico de deliberação.

Tarefas técnicas por arquivo:

- `db.js`
  Criar estrutura de auditoria para deliberação final, se a decisão precisar de histórico persistente.
- `routes/articles.js`
  Filtros por trilha, modalidade e status, além do download ZIP dos PDFs por evento.
- `routes/reports.js`
  Registrar justificativa e histórico de deliberação final administrativa.
- `views/admin/articles/list.ejs`
  Filtros, destaques de trilha/modalidade e ação de download em lote.
- `views/admin/articles/detail.ejs`
  Exibir histórico administrativo do artigo.
- `views/admin/reports/list.ejs`
  Exibir justificativas e trilha de decisão.

Critério de pronto:

- administração consegue deliberar, filtrar e exportar artigos com rastreabilidade.

### Ordem recomendada

1. Concluir o histórico de deliberação final administrativa.
2. Evoluir a auditoria operacional dos certificados, se necessário.
3. Reforçar validações server-side e client-side nos formulários principais.
4. Financeiro, se entrar no escopo do produto.

### Backlog técnico priorizado

#### Alta prioridade

1. Histórico de deliberação final administrativa.
2. Validação integrada do fluxo de submissão e deliberação.
3. Reforçar validações server-side e client-side nos formulários principais.
4. Proteções CSRF e endurecimento geral de segurança.

#### Média prioridade

1. Filtros avançados de artigos.
2. Auditoria operacional de certificados.

#### Baixa prioridade

1. QR code para presença.
2. Módulo financeiro.
3. Notificações e automações.


### Observações editoriais e backlog

1. ~~Ampliar o dashboard com contadores para total de eventos realizados, eventos publicados, inscritos totais e inscritos em eventos futuros. Também vale decidir se eventos encerrados continuam visíveis na área pública.~~ Implementado em 2026-08-14 (Fase 0): contadores `Total de Usuários`, `Eventos Realizados` e `Inscritos em Eventos Futuros`; decisão adotada — eventos encerrados ficam fora da listagem inicial, mas permanecem acessíveis por URL (detalhes e certificados) com aviso de encerramento. **Atualizado em 2026-08-30:** a decisão foi substituída — eventos encerrados passaram a aparecer na página inicial, em bloco próprio "Eventos Encerrados".
2. Implementar controle de pagamento. Em uma primeira versão, basta informar cobranças, tabela de valores, pedido de isenção, cupom de desconto e upload de comprovante.
3. Criar uma página única com a listagem dos relatórios possíveis.
Programada

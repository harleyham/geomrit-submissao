# Gerência de Eventos

## Versão atual
V0.36


Aplicação web para gestão de eventos acadêmicos e científicos, com inscrição de participantes, submissão de artigos, revisão por pares, controle de presença e emissão de certificados de participação.

## Funcionalidades

- **Gestão de eventos**: **qualquer usuário autenticado pode criar eventos** — o criador recebe automaticamente o papel de administrador do seu evento e pode delegar papéis (inclusive admin) a pessoas inscritas no evento; a página "Meus Eventos" (`/admin/events`) lista apenas os eventos atribuídos ao usuário (o superadmin `admin@admin.com` vê todos); **alterar a Data de Início do evento propaga o deslocamento em dias para todas as atividades, etapas, salas e janelas do cronograma que não foram editadas manualmente no mesmo save**; cronograma público, janelas de inscrição/submissão/certificados e administração restrita aos eventos atribuídos; a página inicial lista os publicados e, em bloco próprio **"Eventos Encerrados"** (badge âmbar "Encerrado"), os eventos encerrados — que permanecem acessíveis para consulta e certificados
 - **Atividades no evento público**: a seção "Atividades do Evento" da página pública `/evento/:id` oferece três visualizações alternáveis — **Cards** (padrão, agrupados por tipo, no mesmo formato do painel administrativo), **Lista** (com data, horário e sala) e **Grade (dia × hora)** (dias nas colunas, hora de início nas linhas, e cada célula mostra o intervalo **início–fim** e o nome; uma atividade sem etapas com intervalo de vários dias aparece em **todos os dias**); **Grade (dia × hora) – Barras** posiciona cada atividade/etapa como barra retangular da cor do tipo sobre um eixo de horários por dia (eixo dinâmico, 56px/hora; atividades simultâneas dividem o dia em faixas iguais lado a lado; sem término = 1h; etapa sem horário = barra do dia inteiro); cada atividade mostra descrição/ementa, data e horário, e a **sala** (quando não tem etapas); quando tem etapas, cada uma é listada com data, horário e sala; o botão **Etapas** (só aparece quando há etapas) abre a página pública somente-leitura `/evento/:id/atividades/:id/etapas`, e o link "Assistir transmissão" abre o vídeo em nova aba; abaixo da programação, a seção **Transmissões** lista as atividades e etapas com vídeo (link próprio ou herdado da atividade; aviso "Transmissão prevista" quando ainda sem link)
- **Logo do evento**: upload de PNG/JPEG (até 5 MB) no formulário de criação/edição, com prévia imediata do arquivo selecionado e substituição/remoção na edição; exibido nas páginas públicas (card na home e página do evento) e nos materiais impressos (crachá, lista de presença e folha com QR Code)
- **Página pública a partir de PDF**: upload opcional de um PDF de até 50 MB no evento, com substituição e remoção administrativas; eventos publicados ou encerrados disponibilizam o documento em `/evento/:id/conteudo`, com visualização incorporada e link direto para o arquivo
- **Avaliação de atividades**: participante inscrito avalia cada atividade em `/evento/:id/atividades` (texto livre de até 2000 caracteres; com o evento encerrado, as inscrições ficam travadas e apenas as avaliações continuam editáveis); o administrador vê as avaliações na chamada da atividade e no relatório do evento (card "Participantes que avaliaram" e lista expansível por atividade)
- **Importação de participantes**: importação administrativa de planilhas CSV ou XLSX, com auto-detecção de delimitador (vírgula ou ponto-e-vírgula), compatibilidade com quebras de linha Windows (CRLF) e Unix (LF), detecção flexível de colunas, criação/atualização de contas, relatório pessoa por pessoa com status (Sucesso/Falha/Ignorado) e download em CSV; via evento (`/admin/events/:id/import-users`) também inscreve os participantes automaticamente (disponível ao administrador do evento); via usuários (`/admin/users/import`) cria apenas contas sem inscrição (exclusiva do superadmin)
- **Submissão de artigos**: formulário público, rascunhos, múltiplos revisores, parecer individual, deliberação final administrativa; submissões pendentes **editáveis pelo autor** até a designação de revisor e enquanto o prazo de submissões estiver aberto (botão desabilitado com a justificativa quando bloqueado; rascunhos editáveis a qualquer tempo)
- **Área do Participante (`/author`)**: inscrições, rascunhos e submissões; administradores acessam com a própria conta pelo menu superior das telas admin; consultas públicas por código com padrão Post/Redirect/Get, para não reenviar formulário ao voltar no navegador
- **Revisão**: painel do revisor (`/reviewer`) com artigos pendentes, envio de parecer com recomendação e **nota atribuída** (opcional, escala 1–5 com decimais — média de fatores; badges individuais no detalhe administrativo do artigo, além da **Nota Média** do artigo — média aritmética das notas dos revisores, pareceres sem nota fora do cálculo; a listagem administrativa de artigos ordena pela Nota Média pela opção **"Nota — maior primeiro"** do "Ordenar por" (artigos sem nota no fim), e tem o botão verde **"Baixar relatório final de análise"** (PDF com o logo do evento, listagem ordenada pela Nota Média com coluna de decisão (Aprovado/Rejeitado/Pendente) e, ao final, os nomes dos revisores em linhas próprias com espaçamento para assinatura)); a página de análise (`/reviewer/articles/:id`) oferece o download do **arquivo do artigo** e, quando o autor tem pedido de subsídio no evento, dos **documentos do pedido** (histórico escolar, carta de motivação e carta de recomendação); o papel **Revisor** é atribuído por evento (página Papéis) e dá acesso ao painel; a atribuição de revisores a artigos considera apenas os detentores do papel no evento; os artigos atribuídos também aparecem em cards na **Área do Participante** (`/author`), com link direto para a análise
- **Participantes e papéis**: conta única por pessoa, com papéis **exclusivamente por evento** (administrador, staff, revisor, palestrante, professor e apresentador) — não existem mais papéis globais: a atribuição é feita **somente** na página Papéis (`/admin/events/:id/roles`) ou na edição do participante do evento (sincronizadas), para **inscritos no evento**, podendo acumular vários papéis (salvar substitui o conjunto); a atribuição não altera o cadastro da pessoa, e os papéis do superadministrador (`admin@admin.com`) são imutáveis; a área de usuários (`/admin/users`) é exclusiva do superadmin; telefone internacional e formação acadêmica (área, curso, titulação, status) editáveis no cadastro de participantes e usuários
- **Prévia "Área do Participante" (visualização como o usuário)**: o superadmin abre a área de um usuário em `/admin/users/:id/participant` e navega o sistema como ele (inscrições e ações registradas em seu nome); enquanto a prévia está ativa, **todas as páginas** exibem tarja laranja no topo com nome, e-mail e o link "Sair da visualização" (qualquer acesso a `/admin/*` também encerra a prévia e restaura a sessão do admin, já com a identidade correta na página de aterrissagem)
- **Papel Staff**: designação **exclusivamente por evento** (página de Papéis ou edição do participante do evento); opera os seus eventos — gestão de participantes, presença (manual, em lote e por QR) com impressão de listas, QR de check-in e crachás, edição de atividades e etapas existentes, certificados, artigos/revisões e relatórios do evento — sem poder criar/apagar evento, apagar usuário, criar/apagar atividades/etapas, gerir papéis/salas ou acessar outros eventos e módulos administrativos
- **Primeiro acesso**: contas novas com senha temporária devem trocar a senha e completar identificação, contato, instituição e formação acadêmica antes de acessar os painéis
- **Reset de senha (admin)**: o botão "Resetar Senha" na listagem de usuários (exclusiva do superadmin) gera senha temporária (troca obrigatória no primeiro acesso) e envia ao usuário **e-mail com link de uso único** (72h) para definir a nova senha, sem senha no corpo do e-mail; com o envio desativado ou conta sem e-mail, a senha temporária é exibida ao administrador em página do painel para comunicação por canal seguro. Demais usuários trocam a própria senha na Área do Participante (botão **Alterar Senha**)
- **Criação de usuário sem senha**: em `/admin/users/new` (exclusiva do superadmin) o obrigatório é apenas **nome e e-mail**; a conta nasce aprovada e sem senha (padrão de importação) e o usuário recebe **e-mail com link de uso único (72h)** para definir a própria senha e completar os dados pessoais no primeiro acesso
- **Filtros e ordenação da listagem de usuários**: em `/admin/users` (exclusiva do superadmin), a busca por nome/e-mail/instituição/CPF combina com o filtro **Primeiro acesso** (pendente — sem senha e/ou perfil —, nunca acessou — senha e perfil pendentes — ou concluído), intervalo de **data de cadastro** e ordenação por **data de cadastro** (mais recentes/mais antigos) ou nome; a tabela mostra a data/hora de cadastro e a seção de cadastros pendentes exibe a data da solicitação, ordenada da mais recente para a mais antiga
- **Cadastro sem senha (definição por link)**: o formulário público "Solicitar Cadastro" não pede senha — o **e-mail deve ser repetido no campo "Confirme E-mail"**; o envio só é aceito quando os dois valores conferem (validação no navegador e no servidor), e após o envio o usuário é encaminhado para a página de confirmação (/cadastro/sucesso), onde é avisado a verificar inclusive a caixa de Lixo Eletrônico ou Spam. A conta é criada com senha interna inutilizável e, após a aprovação administrativa, o usuário recebe **e-mail com link de uso único (72h)** para definir a própria senha; nenhuma senha transita por e-mail. Quem perder o link usa "Esqueci a senha" na `/login`. Aplica-se também ao e-mail de aprovação do superadministrador ao criar usuários em `/admin/users`.
- **Esqueci a senha (pública)**: link "Esqueci a senha" abaixo de "Solicitar novo cadastro" na `/login` abre o formulário `/login/esqueci-senha`; ao informar o e-mail cadastrado, a pessoa recebe e-mail com **link de uso único de 72h** para `/definir-senha`, onde define a nova senha. A senha atual só é substituída quando o link é efetivamente usado (não usá-lo não reseta nem bloqueia nada); resposta idêntica para e-mail existente ou inexistente contra enumeração de contas, e aviso quando o envio de e-mails está desativado
- **Presença**: atividades/partes configuráveis do evento, com papéis elegíveis e ações explícitas para marcar, atualizar ou remover presença; participantes aparecem somente na chamada das atividades em que estão inscritos; botões de presença em lote ("Marcar presença (todos)" e "Desmarcar presença (todos)") na chamada de cada atividade
- **Presença por QR Code**: botão "QR Presença" na listagem de atividades imprime uma folha letter por etapa (ou da atividade, quando sem etapas) com evento, atividade, data, etapa, **sala** e QR Code (idem na lista de assinaturas); o usuário escaneia o código e marca a própria presença **com tolerância de 10 minutos antes e depois** do período da etapa/atividade (janela por data+hora em UTC-3), no papel que exerce **dentre os papéis elegíveis da atividade** (cruzados com os papéis da pessoa no evento; a lista exibida no check-in e a gravação do backend respeitam a configuração da atividade), exigindo login e vínculo à atividade para participantes. Alternativamente, cada participante possui um QR Code pessoal (crachá) com código estável por evento em `/evento/:id/qr-presenca` (exibível e imprimível); na chamada, o administrador lê o QR pela câmera (jsQR servido localmente) ou digita o código para marcar a presença da pessoa no papel correspondente
- **Inscrição com aprovação configurável**: cada evento pode confirmar inscrições públicas automaticamente ou submetê-las à análise administrativa. Na análise, a organização pode aprovar todas, algumas ou nenhuma das atividades solicitadas; enquanto aguarda decisão, a pessoa não conta como inscrita nem pode alterar a solicitação.
- **Inscrição por atividade**: seleção explícita na inscrição pública ou inclusão administrativa; a página `/evento/:id/atividades` lista **somente as atividades em que o participante está inscrito** (com avaliações; reconfiguração de inscrições pela página de inscrição, e pelo administrador) e mostra contadores de inscritos por atividade; em eventos com análise, a seleção decidida pela organização fica bloqueada ao participante. Na página pública, cada atividade com etapas mostra quantas presenças o participante já tem e quais etapas frequentou
- **Inscrição sempre vinculada a conta**: `event_registrations.user_id` é `NOT NULL` no banco; inscrições históricas sem conta são vinculadas por e-mail (ou recebem conta criada) na migração automática do boot, e a exclusão administrativa de conta com histórico (inscrições, artigos ou certificados) é bloqueada em favor da inativação
- **Atividades de interesse**: o participante inscrito e aprovado marca, nos cards de "Atividades do Evento" em `/evento/:id`, as atividades que deseja assistir (todos os tipos **exceto minicursos**, que exigem inscrição, e atividades extras: café da manhã, coffee break, brunch, almoço e jantar); a escolha é **gravada automaticamente a cada clique** (`POST /evento/:id/interesses` via fetch, com botão "Salvar interesses" como fallback para navegador sem JavaScript) e aparece na seção "Atividades de meu interesse" de `/evento/:id/atividades`, sem interferir na inscrição, presença ou certificados
- **Atividades automáticas (obrigatórias e padrão para todos)**: cada atividade pode ser marcada como **"Obrigatória para participantes"** (badge "Obrigatória") ou **"Padrão para todos os participantes"** (badge "Padrão") — em ambos os casos todos os participantes do evento são inscritos automaticamente (retroativo ao marcar; desmarcar não remove inscrições; minicurso respeita vagas) e a atividade **não aparece como escolha na inscrição** (a página de inscrição informa que elas já estão incluídas). A inclusão vale para inscrições públicas, administrativas, importação por evento e aprovação de pedidos (aprovada automaticamente na análise); POSTs adulterados não removem a inscrição
- **Horários e salas**: atividades e etapas têm hora de início e término (datas e horários são **opcionais** — em branco a atividade fica **A definir**, sem sala até novo prazo); o administrador cadastra quantas salas quiser por evento, classificadas por tipo (Tipo 1, Tipo 2, Tipo 3, Auditório, Mini Auditório, Foyer, Coffee break, Restaurante e Posters) com capacidade livre informada e nomeadas; a sala é designada por etapa, pela atividade sem etapas ou pelo evento (quando ainda não há atividades, reservando-a em todos os dias do intervalo), com bloqueio automático de sobreposição de horário na mesma sala e verificação transacional; nos formulários de atividade/etapa o seletor de sala traz apenas as salas livres no dia/horário escolhidos, e erros de gravação preservam os dados já digitados
- **Agenda e relatórios de salas**: página `/admin/events/:id/rooms` com CRUD de salas, card "Aguardando sala" (etapas e atividades sem etapas pendentes de alocação) e relatórios imprimíveis de ocupação por dia e agenda por sala; na página pública do evento, o bloco "Programação nas Salas" alterna as visualizações por dia e por sala — atividades sem etapas aparecem somente com o próprio nome, etapas como `Atividade: Etapa` e reservas como "Reserva do evento"
- **Certificados**: emissão em PDF por papel no evento (participante, revisor, palestrante, professor e apresentador oral/pôster), com fundo (thumbnails ordenadas alfabeticamente; fundos enviados valem apenas para o evento de origem, fundos padrão são compartilhados), texto, cor, prévia dinâmica, carga horária em horas-aula quando aplicável, reemissão versionada e botão "Salvar configuração geral" para replicar cor e fundo em todos os tipos de certificado; para participante, cada atividade contabilizada exige inscrição e presença; elegibilidade por "Presença mínima (%)": apresentações oral/pôster e mesas-redondas contam com qualquer presença, e palestras, seminários, minicursos e outras exigem o percentual de etapas presente na atividade
- **Certificado próprio por atividade**: atividades marcadas como "Certificado próprio" (ex.: minicursos) emitem um certificado isolado com a carga horária da própria atividade, com presença mínima configurável por atividade (0–100%, padrão 75%); as horas dessas atividades são **excluídas da consolidação de todos os certificados por papel** e não são cobradas duas vezes; o visual do certificado (fundo, cor, título e texto) é herdado da regra do papel **Participante**; emissão individual, em lote por atividade e no botão global "Emitir todos"; a consulta pública exibe o nome da atividade
- **Verificação pública**: consulta pública da autenticidade de certificados pelo código de verificação
- **Carga horária**: prioridade atividade > etapas > 0 — se a atividade tem carga horária definida (> 0), ela é a carga total (e as etapas ficam sem carga própria, zeradas e bloqueadas); sem carga na atividade, a carga é a soma das horas das etapas; certificados de atividades qualificadas valem a carga total efetiva da atividade (não apenas das etapas frequentadas)
- **E-mails transacionais**: fila persistente via SMTP/Zoho com master switch global e por evento (ambos desligados por padrão), confirmação de cadastro/aprovação, recebimento e resultado da análise de inscrição, resultado da análise de pedidos de inclusão em atividade (aprovado/negado), alteração administrativa de atividades, lembrete no dia anterior do evento e das atividades (para os inscritos em cada atividade), certificado emitido/reemitido, atribuição de artigo a revisores (com link para o Painel do Revisor), alterações de transmissão e autorização explícita após importações; mensagens geradas com envio desativado ficam **supensas** e aparecem no dashboard do superadmin com lista consultável e possibilidade de exclusão definitiva; `MAIL_FORCE_ENV_IDENTITY` faz o processo enviar com a identidade do `.env` (modo de teste)
- **Vínculo de papéis por atividade**: seleção do papel que cada pessoa efetivamente exerce em cada atividade, sem alterar seus papéis administrativos no evento; presenças e cargas horárias são consolidadas separadamente para cada certificado

## Fluxo operacional de atividades e certificados

1. O administrador cria o evento.
2. Em `/admin/events/:id/activities`, cadastra as atividades do evento, como palestras, minicursos e apresentações.
3. O participante seleciona suas atividades durante a inscrição pública ou posteriormente em `/evento/:id/atividades`. Quando o evento exige análise, a organização decide quais atividades aprovar e essa seleção fica bloqueada ao participante. O administrador também pode fazer essa ligação na inclusão ou edição do participante.
4. Em `/admin/events/:id/activities/:activityId/attendance`, o administrador abre a chamada de cada atividade, escolhe o papel exercido e usa os botões para marcar, atualizar ou remover a presença; também pode usar os botões de presença em lote ("Marcar presença (todos)" / "Desmarcar presença (todos)"). Alternativamente, o administrador imprime a folha de presença com QR Code da etapa e, no dia, o usuário escaneia o código, autentica-se e marca a própria presença na página pública.
5. Em `/admin/events/:id/certificates`, são emitidos os certificados elegíveis. Para participante, apenas atividades certificáveis com inscrição e presença entram no certificado e na carga horária.

Uma atividade com presença registrada não pode ser removida da inscrição. A mesma pessoa pode receber certificados distintos pelos diferentes papéis exercidos no evento.

## Instalação e primeiro acesso

Requisito: **Node.js >= 22** (versão travada em `.nvmrc`/`.node-version`, atualmente 22.23.2).
O projeto usa módulos nativos (`better-sqlite3`) e bibliotecas que exigem Node >= 22; o `npm install`
é silencioso em versões antigas, mas o servidor **não sobe**.

```bash
git clone https://github.com/harleyham/geomrit-submissao.git
cd geomrit-submissao
node --version            # >= 22
npm install               # package.json + package-lock.json
npm run verify-env        # (opcional) confirme o ambiente
npm start                 # http://localhost:3000
```

Configure o `.env` na raiz do projeto com `PORT`, `SESSION_SECRET` e SMTP. O `npm start` o carrega automaticamente quando o arquivo existe; se preferir rodar direto com `node server.js`, passe `--env-file=.env` ou exporte as variáveis no shell. Detalhes em `manual.md` (Seção 2).

## Stack

| Camada | Tecnologia |
|--------|-----------|
| Backend | Node.js + Express |
| Banco de dados | SQLite (`better-sqlite3`) |
| Templates | EJS |
| Sessão | `express-session` |
| Segurança | `helmet` + `bcryptjs` + `express-rate-limit` + `express-validator` |
| Upload | `multer` |
| Certificados PDF | `pdfkit` |
| QR Code | `qrcode` |
| Compactação | `compression` |
| Download ZIP | `archiver` |

## Estrutura

```
artigos/
├── server.js            # Ponto de entrada do Express
├── db.js                # Schema SQLite e helpers de consulta
├── package.json         # Dependências
├── security/            # Módulos de segurança (CSRF, rate limiting, validação)
├── uploads/             # Arquivos enviados (certificados, artigos, logos e PDFs de conteúdo dos eventos)
├── assets/Fundos/       # Fundos padrão de certificado
├── routes/              # Rotas da API
│   ├── auth.js
│   ├── events.js
│   ├── articles.js
│   ├── users.js
│   ├── reports.js
│   ├── reviewer.js
│   └── public.js
├── scripts/             # Manutenção (ex: reset-admin-password.js — redefine senha via CLI)
├── services/            # Serviços (ex: geração de PDF de certificados)
└── views/               # Templates EJS
```

## Download e Instalação

Consulte o [Manual do Sistema](manual.md) para o procedimento operacional completo, incluindo usuários, eventos, atividades, etapas, presença, certificados, dashboard e relatórios.

### 1. Clonar o repositório

```bash
git clone https://github.com/harleyham/geomrit-submissao.git
cd geomrit-submissao
```

### 2. Instalar dependências

```bash
npm install
```

> O `better-sqlite3` requer compilação nativa. Se falhar, verifique que o sistema possui `build-essential` e `python3` instalados.

### 3. Executar

```bash
# Obrigatória na primeira criação do banco e em resets
export SUPER_ADMIN_INITIAL_PASSWORD='UmaSenhaInicialForte123'
npm start
# ou
node server.js
```

O servidor inicia em `http://localhost:3000`.

### 4. Acesso inicial

O sistema cria automaticamente um administrador padrão:

| Campo | Valor |
|-------|-------|
| E-mail | `admin@admin.com` |
| Senha inicial | Valor forte de `SUPER_ADMIN_INITIAL_PASSWORD` (mínimo de 12 caracteres, com maiúscula, minúscula e número) |

Ao fazer login pela primeira vez, será solicitada a troca de senha.

Em produção com nginx no mesmo host, mantenha `HOST=127.0.0.1` e `TRUST_PROXY=loopback`. Se o proxy estiver em outra máquina ou rede privada, configure `TRUST_PROXY` com o endereço ou CIDR confiável e bloqueie acesso público direto à porta do Node.

## Variáveis de Ambiente

| Variável | Descrição | Padrão |
|----------|-----------|--------|
| `PORT` | Porta HTTP | `3000` |
| `HOST` | Interface HTTP; mantenha loopback quando o nginx estiver no mesmo host | `127.0.0.1` |
| `TRUST_PROXY` | Proxy/CIDR confiável usado para resolver `req.ip` | `loopback` |
| `SESSION_SECRET` | Chave de sessão forte e obrigatória | sem padrão |
| `SUPER_ADMIN_INITIAL_PASSWORD` | Senha forte obrigatória para criar ou resetar o superadministrador | sem padrão |
| `SMTP_HOST` | Servidor SMTP | `smtp.zoho.com` |
| `SMTP_PORT` | Porta SMTP | `465` |
| `SMTP_SECURE` | TLS direto (`true` na porta 465) | `true` |
| `SMTP_USER` | Usuário SMTP | — |
| `SMTP_PASS` | Senha de aplicativo SMTP | — |
| `MAIL_FROM_ADDRESS` | Endereço real de envio | valor de `SMTP_USER` |
| `MAIL_FROM_NAME` | Nome global do remetente | `Equipe de Eventos` |
| `MAIL_PLATFORM_NAME` | Identidade global neutra | `Plataforma de Eventos` |
| `MAIL_SIGNATURE` | Assinatura global | `Equipe de Eventos` |
| `MAIL_REPLY_TO` | Contato global | valor do remetente |
| `MAIL_FORCE_ENV_IDENTITY` | Define que todos os e-mails do processo usam a identidade do `.env` (inclusive os disparados por evento, que normalmente usam a identidade do evento) — modo de teste; desligado por padrão | desligado |
| `APP_BASE_URL` | URL pública usada nos links dos e-mails | `http://localhost:3000` |

## Observações

- O banco de dados SQLite (`artigos.db`) é criado automaticamente na primeira execução.
- Mudanças em rotas ou templates exigem reinício do servidor.
- O sistema não possui hot reload nativo.

## Segurança

| Recurso | Descrição |
|---------|-----------|
| Helmet | Headers de segurança (CSP, referrer policy, X-Content-Type-Options) |
| CSRF | Token por sessão, validação timing-safe, aceito por header (`X-CSRF-Token`) ou body (`_csrf`), validação de uploads multipart após o `multer`, 403 em requisições inválidas |
| Sessão | Cookie `httpOnly`, `sameSite=lax`, `secure` em produção; `regenerate()` no login para prevenir session fixation; `SESSION_SECRET` obrigatória (o servidor recusa o início sem ela, evitando sessões quebradas no reinício) |
| Super-admin | Acesso a reset/backup/usuários e aos cards "Paleta", "Envio global de e-mails" e "Backup e Restauração" do dashboard, só com conta ativa, aprovada, senha trocada e `is_admin` confirmado no banco (não apenas pelo e-mail na sessão); `admin@admin.com` vê e administra todos os eventos do sistema e seus papéis são imutáveis (ninguém atribui/altera/remove papéis dessa conta); os demais administradores são escopados aos seus eventos, não têm acesso a `/admin/users` e veem o dashboard personalizado ("Meu painel") apenas com os dados dos eventos que administram |
| Papéis por evento | Autoridade exclusivamente em `event_user_roles`: papéis (inclusive revisor e staff) podem ser atribuídos a qualquer conta ativa e aprovada, inscrita ou não no evento (não inscrito não gera inscrição); sessões não são promovidas a admin (identidade global derivada do banco a cada request; `is_admin` é só o marcador da linha semente do superadmin); staff tem acesso ao "Meu painel" (`/admin/dashboard`) escopado aos eventos em que é staff, sem os módulos de artigos/revisão |
| Rate Limiting | Tetos por rota (login, cadastro, admin) e teto global; IP baseadio na conexão real (sem `trust proxy`), ignorando `X-Forwarded-For` spoofável |
| Senhas | Hash `bcrypt` com fator 10 (senhas legadas são migradas com hash, não em texto puro); política de complexidade unificada (8+ caracteres, maiúscula, minúscula e número) em todas as vias |
| Validação | `express-validator` nas rotas críticas com mensagens localizadas |
| Payload | Limite de 1 MB em JSON e form-urlencoded |
| Sanitização | IDs numéricos validados com `parseInt()` antes de queries SQL |

## Licença

MIT

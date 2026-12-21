# A Voz do Povo

**Hackathon de Natal — Papo de Dev RJ · 2026**  
**Tema:** Segurança Pública  
**Participante:** Guilherme Oliveira Francisco  
**Área de atuação:** Back-End  
**Formato da entrega:** Aplicação web progressiva (PWA) com Front-end em React + TypeScript (Material Design 3 — Modos Claro e Noturno, build estático publicado na HostGator Plano P) e Back-end em Node.js + TypeScript publicado no Google Cloud Run + Firestore  
**Pitch:** Descritivo completo com diagrama e prints reais no [documento complementar](docs/perguntas-projeto.md#4-faça-o-pitch-do-seu-projeto)  
**Perfil para divulgação em caso de premiação:** [Instagram (@dev__guilherme)](https://www.instagram.com/dev__guilherme/) · [LinkedIn](https://www.linkedin.com/in/guilherme-oliveirafrancisco) · [GitHub](https://github.com/Guilherme-026)

## Sobre o projeto

No Brasil, a segurança pública é dividida entre entes autônomos sem hierarquia entre si — União, Estados e Municípios —, o que gera perda de dados na passagem de bastão e deixa bairros periféricos sem acompanhamento contínuo. Ao mesmo tempo, a população já relata diariamente problemas de rua, transporte e segurança em páginas informais de bairro nas redes sociais, mas essa inteligência viva morre dispersa, vulnerável a boatos e sem continuidade de cobrança, alimentando a desconfiança na política pública.

O **A Voz do Povo (v2.3)** é uma **central comunitária de portais de bairro, alertas anônimos e lembrete real de cobrança cívica** com núcleo Back-End robusto: transforma relatos informais em **dados estruturados sem dados pessoais (Zero-PII)**, permite validação colaborativa contra boatos, traduz a burocracia mostrando **quem e quando cobrar** de forma honesta (baseada apenas em protocolos realmente confirmados pela comunidade) e dá visibilidade pública às **pequenas vitórias** acumuladas em qualquer um dos **5.570 municípios brasileiros**.

> **Aviso institucional e de privacidade:** O **A Voz do Povo** é um projeto demonstrativo desenvolvido para o Hackathon de Natal — Papo de Dev RJ 2026. **Não é um canal oficial de emergência, não substitui 190 / 180 / 181 / 192 / Delegacias e não coleta dados pessoais nem denúncias reais.**

![Diagrama de arquitetura e fluxo de valor do A Voz do Povo](docs/imagens/diagrama-a-voz-do-povo.png)

## Interface real (Material Design 3 — Claro + Noturno + Bot Zap do Bairro)

A interface segue o **Material Design 3** com dois temas alternáveis no topo da aplicação (além de **PWA instalável**, **barra inferior mobile** em telas `<= 860px` e chat interativo **Zap do Bairro**):

- **Modo Claro — Abrigo Cívico:** superfícies leves, leitura clara para informações críticas e foco em tranquilidade cívica.
- **Modo Noturno — Foco Noturno:** alto conforto visual para uso à noite no ponto de ônibus, transporte ou rua, com contraste auditado em todos os cards e modais.
- **Bot "Zap do Bairro":** simulador interativo integrado ao webhook oficial WhatsApp (`POST /api/webhooks/whatsapp`), com microfone nativo, foto com remoção EXIF, bloqueio Zero-PII e redirecionamento imediato de emergências para o `190`.

![Timeline do A Voz do Povo em Modo Claro — Material Design 3](docs/imagens/tela-timeline-claro.png)

![Timeline do A Voz do Povo em Modo Noturno — Material Design 3](docs/imagens/tela-timeline-noturno.png)

![Chat interativo Zap do Bairro com proteção Zero-PII e redirecionamento 190](docs/imagens/tela-zap-do-bairro.png)

## Acesso à entrega

- **Aplicação web (Front-end na HostGator — domínio oficial):** https://avozdopovo-hackathon.com *(em processo final de validação/propagação de DNS e SSL na HostGator — caso ainda apresente indisponibilidade temporária durante o acesso, utilize o link temporário oficial da mesma hospedagem abaixo)*
- **Aplicação web (Front-end na HostGator — link temporário garantido):** http://br598.teste.website/~guil3057/
- **API Back-end v2.3 (Google Cloud Run):** https://a-voz-do-povo-api-1005703407988.us-east1.run.app/api
- **Healthcheck da API:** https://a-voz-do-povo-api-1005703407988.us-east1.run.app/api/health
- **Exportação de Dados Abertos (CSV):** https://a-voz-do-povo-api-1005703407988.us-east1.run.app/api/signals/export
- **Webhook WhatsApp (Meta Cloud API + Simulador):** `GET / POST` https://a-voz-do-povo-api-1005703407988.us-east1.run.app/api/webhooks/whatsapp

**Código-fonte:** https://github.com/Guilherme-026/a-voz-do-povo

## Versão entregue

**Identificação da versão:** Tag [`v2.3.0`](https://github.com/Guilherme-026/a-voz-do-povo/tree/v2.3.0) (branch `main`, hash final registrado no e-mail de submissão)

Esta versão corresponde integralmente à aplicação publicada na HostGator, à API no Cloud Run e aos materiais enviados no primeiro e-mail de submissão, preservada sem alterações de 21 a 25/12/2026, inclusive.

## Funcionalidades e resultados

### Implementado no MVP (`v2.3`)

- **Bot "Zap do Bairro" + Webhook oficial WhatsApp (`GET/POST /api/webhooks/whatsapp`):** aceita tanto o payload oficial da **Meta WhatsApp Cloud API** quanto o **simulador interativo "💬 Mande no Zap"** dentro do app (com microfone gratuito via *Web Speech API*, anexo de foto e exemplos de teste). Extrai automaticamente bairro, cidade, categoria, turno e órgão responsável de mensagens informais, descarta o número do remetente (*Zero-PII*), bloqueia CPF/placas/endereços residenciais, remove EXIF/GPS de fotos e redireciona emergências em andamento para **190 / 180 / 192**.

- **Central de Portais de Bairro e Timeline Social-Noticiosa:** canais comunitários temáticos e regionais (com filtro por portal, cidade, busca sem acento e 5 tipos de publicação: *Alerta Agora*, *Transporte & Via*, *Cobrança no Bairro*, *Aviso do Portal* e *Conquista do Bairro*).
- **Escuta territorial anônima nacional (5.570 municípios):** catálogo com 14 municípios pré-configurados + suporte dinâmico a **qualquer município brasileiro** (com indicação se possui Guarda Municipal ou não) e busca prévia de pontos semelhantes para evitar duplicidades.
- **Blindagem Zero-PII e Anti-Linchamento (`HTTP 422`):** o `PII Guardrail` no Back-End bloqueia CPF, e-mail, telefone, `@perfil`, placas veiculares (padrão antigo e Mercosul, em maiúsculas ou minúsculas), endereços residenciais com número (`Rua/Av. X, 245`) e acusações pessoais/nominais contra cidadãos (`ACUSACAO_PESSOAL`).
- **Prova concreta higienizada + Antes/Depois:** upload opcional de foto do ambiente público (ou link público HTTPS) tanto na abertura quanto na resolução (*Antes/Depois*), com **remoção automática de metadados EXIF/GPS** no servidor e **hash criptográfico SHA-256** verificável.
- **Validação comunitária anti-boato (inspiração Waze & Fogo Cruzado):** ações rápidas **`👍 Ainda está`** × **`✅ Normalizou / Contestar`**, selos de verificação (*Relato inicial*, *Confirmado pela comunidade*, *Normalizou / Contestado*) e **anti-alerta zumbi** (alertas de rua com mais de 24h deixam de aparecer como ocorrência ativa agora).
- **Motor de De/Para Institucional + Lembrete Real de Cobrança (honesto):** traduz o relato para a competência legal (**Município** vs. **Estado** vs. **Conjunta**), nunca inventa avanço automático de órgãos públicos e só ativa a contagem de prazo quando a comunidade confirma que abriu protocolo real no canal oficial (com ordem sequencial e campo opcional para compartilhar o **nº público do protocolo** 156/Ouvidoria).
- **Proteção anti-sabotagem e anti-spam persistente:** encerrar um ponto já confirmado pela comunidade (3+ confirmações) como `RESOLVIDO` exige **2 confirmações independentes**; e ações repetidas da mesma sessão anônima são limitadas (`HTTP 429`) via hash unidirecional **SHA-256** persistido na coleção `interaction_guards` do Firestore (sem armazenar IP bruto ou PII).
- **Dossiê Técnico + Texto Pronto + WhatsApp + Dados Abertos (CSV):** gera texto simples pronto para colar no 156/Ouvidoria, dossiê estruturado/imprimível em PDF, link direto de compartilhamento no WhatsApp (`?ponto=ID`) e exportação **CSV (UTF-8 BOM)** dos dados abertos filtrados, além do ranking **Bairros em foco**.
- **Modal de Emergência Rápida:** acesso imediato a **190 (PM)**, **180 (Mulher)**, **181 (Disque-Denúncia)**, **192 (SAMU)**, **193 (Bombeiros)**, **100 (Direitos Humanos)** e Delegacia Eletrônica.
- **Performance e Escala de Back-End (`v2.2`):** eliminação de leituras **N+1** na listagem da timeline (contador `voicesCount` desnormalizado na listagem; comentários detalhados carregados sob demanda no detalhe/dossiê) e paginação real via `limit` e `offset` com botão **"Carregar mais publicações"**.
- **Experiência Mobile & PWA Instalável:** manifesto web (`manifest.webmanifest`), Service Worker leve (`network-first`), ícone vetorial e **barra de navegação inferior Material Design 3** em celulares (`<= 860px`).

### Separação explícita de dados

- **Dados públicos reais (agregados, sem dados pessoais):** indicadores oficiais agregados (FBSP 2026 / IBGE / MJSP / FGV) e matriz constitucional/legal de competências e canais oficiais reais.
- **Dados sintéticos de demonstração:** os sinais comunitários pré-carregados e portais de exemplo são **fictícios**, não representam pessoas ou ocorrências reais e aparecem claramente identificados na interface e no CSV com o selo **`DEMO` / `DADO_SINTETICO_DEMO`**.

## Tecnologias utilizadas

- **Front-end:** React 19, TypeScript, Vite, Material Design 3 (CSS design tokens Light/Dark), PWA (`manifest.webmanifest` + `sw.js`), pronto para build estático na **HostGator Plano P**.
- **Back-end:** Node.js 22, TypeScript, Express, Zod, API REST em camadas hospedada no **Google Cloud Run** (`us-east1`).
- **Banco de dados e segurança:** Google Cloud Firestore Enterprise (Starter Tier) com regras `firestore.rules` *fail-closed* (`allow read, write: if false` em todas as 5 coleções — acesso exclusivo pela API no servidor), PII Guardrail, remoção de metadados EXIF e hashing criptográfico **SHA-256** (`node:crypto`).
- **Declaração de uso de IA e bibliotecas:** foram utilizadas bibliotecas open-source do ecossistema JavaScript/TypeScript e apoio de IA generativa (assistente de desenvolvimento, validação de UX/acessibilidade e apoio na criação de diagramas/documentação), com toda a arquitetura, regras de negócio, testes e fontes bibliográficas revisados pelo participante.

## Como executar e testar

### Pré-requisitos
- Node.js 22+ e `npm`

### 1. Back-end (API Node.js + TypeScript)
```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

A API sobe em `http://localhost:8080/api` (healthcheck em `/api/health`).

### 2. Testes automatizados do Back-end (unitários + integração HTTP)
```bash
cd backend
npm test
```

Valida 7 suítes completas cobrindo PII Guardrail (incluindo placas minúsculas, `Rua X, 245` e anti-linchamento), remoção de EXIF + integridade SHA-256, motor De/Para, confiabilidade, lembrete real de protocolo sequencial, anti-spam `429`, anti-sabotagem 2/2, CSV, paginação `limit`/`offset` sem N+1 e webhook WhatsApp (`GET/POST /api/webhooks/whatsapp`, incluindo challenge Meta, cidades fora do catálogo como Poá/SP, bloqueio PII e redirecionamento `190`).

### 3. Front-end (React + TypeScript + Vite + PWA)
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Para gerar o pacote estático pronto para subir na `public_html/` da **HostGator (Plano P)** (já incluindo `.htaccess`, `manifest.webmanifest`, `sw.js` e `icon.svg`):
```bash
cd frontend
npm run build
# Envie todo o conteúdo de frontend/dist/ (incluindo .htaccess) para a public_html/ no cPanel
```

## Percurso para avaliação

Para conferir o percurso principal da entrega em poucos minutos na aplicação publicada:

1. **Verifique a interface M3, separação de dados e modo noturno:** na timeline inicial, alterne entre **Claro** e **🌙 Noturno**, observe o selo **`DEMO`** nos exemplos sintéticos, o ranking **Bairros em foco**, o botão **📥 Exportar Dados Abertos (CSV)** e o botão **🚨 Emergência** (190/180/181).
2. **Teste o Bot "💬 Mande no Zap" (Webhook WhatsApp + Zero-PII + 190):** clique em **💬 Mande no Zap**, teste o botão **`🛡️ Testar bloqueio CPF/placa`** (o bot recusa sem salvar nada), digite `"Socorro tem tiroteio agora"` (o bot redireciona imediatamente para `190/180/192`) e experimente enviar um relato informal ou falar no microfone 🎙️ para ver o Back-End extrair cidade, bairro, categoria e órgão automaticamente.
3. **Teste o formulário completo + De/Para + EXIF/SHA-256:** clique em **+ Publicar**, escolha um portal e qualquer município brasileiro (ou cidade fora do catálogo), preencha uma descrição impessoal e anexe opcionalmente uma foto ilustrativa. Observe a classificação automática do órgão responsável (**Município** vs. **Estado**), remoção de EXIF e geração do **hash SHA-256**.
4. **Teste validação comunitária + Lembrete Real + Dossiê:** em um card da timeline, clique em **`👍 Ainda está`** ou **`✅ Normalizou`**, abra **`💬 Vozes · Cobrar`**, confira o lembrete honesto de protocolo (sem escalonamento automático falso), registre uma confirmação de protocolo com código opcional (ex.: `SP156-2026-001`) e abra o **Dossiê / Texto pronto para copiar**.
5. **Teste filtros, busca sem acento e estado vazio:** busque `"Brasilandia"` (sem acento) para conferir o casamento normalizado e depois digite um termo inexistente para validar o estado vazio explicativo.

## Configuração e variáveis de ambiente

Nenhuma credencial real é incluída no repositório. Utilize os arquivos `.env.example` presentes nas pastas `backend/` e `frontend/`:

- **Back-end ([`backend/.env.example`](backend/.env.example)):**
  - `PORT` — porta HTTP do servidor (padrão `8080`, exigido pelo Cloud Run).
  - `CORS_ORIGIN` — URLs permitidas no CORS (separadas por vírgula; em produção, o domínio da HostGator).
  - `DATA_STORE_MODE` — modo de persistência (`memory` para testes/execução local offline ou `firestore` em produção no Cloud Run).
  - `GOOGLE_CLOUD_PROJECT` — ID do projeto Google Cloud (usando Application Default Credentials do ambiente, sem chaves no código).
  - `FIRESTORE_DATABASE_ID` — nome do banco Firestore Enterprise (padrão `a-voz-do-povo-db`).
  - `WHATSAPP_VERIFY_TOKEN` — token de verificação de challenge do webhook Meta WhatsApp Cloud API (`GET /api/webhooks/whatsapp`; valor fictício demonstrativo no `.env.example`).
- **Front-end ([`frontend/.env.example`](frontend/.env.example)):**
  - `VITE_API_BASE_URL` — URL base da API Back-end publicada no Google Cloud Run.

## Organização do projeto

```text
README.md
docs/
  perguntas-projeto.md              # Quatro respostas obrigatórias, pitch e bibliografia
  roadmap-escala.md                 # Plano versionado de escalonamento (v2.4, v3.0 e v4.0)
  imagens/
    diagrama-a-voz-do-povo.png      # Diagrama de fluxo e proposta de valor
    tela-timeline-claro.png         # Print real — Material Design 3 (Abrigo Cívico)
    tela-timeline-noturno.png       # Print real — Material Design 3 (Foco Noturno)
    tela-zap-do-bairro.png          # Print real — Bot comunitário Zap do Bairro
backend/                            # API REST Node.js + TypeScript (Cloud Run + Firestore)
  firestore.rules                   # Regras fail-closed (acesso exclusivo via servidor)
  .env.example
frontend/                           # PWA React + TypeScript + Material Design 3 (HostGator)
  public/                           # manifest.webmanifest, sw.js, icon.svg, .htaccess
  .env.example
```

## Documentação complementar

- [Entendimento do projeto (`docs/perguntas-projeto.md`)](docs/perguntas-projeto.md): respostas às quatro perguntas obrigatórias (motivação, impacto social, funcionamento e pitch) e bibliografia completa (`B1`–`B11`).
- [Roadmap de escalonamento (`docs/roadmap-escala.md`)](docs/roadmap-escala.md): plano detalhado de evolução territorial, institucional e técnica conforme o aumento de usuários (`v2.4`, `v3.0` e `v4.0`).

## Limitações e roadmap de escala

### Limitações atuais do MVP
- Os sinais comunitários pré-carregados e os portais de exemplo são **dados sintéticos** (`DEMO`) criados para demonstrar o fluxo completo sem expor ocorrências ou pessoas reais.
- O armazenamento de evidências visuais leves higienizadas usa o próprio Firestore dentro do Starter Tier gratuito, sem pipeline de visão computacional para desfoque automático (*auto-blur*) de rostos/placas.
- O Bot **Zap do Bairro** roda com simulador web interativo e webhook já pronto no padrão oficial da Meta, sem chip/número WhatsApp Business pago ativo nesta versão.
- A integração automática com o feed do Instagram de portais comunitários parceiros é uma evolução planejada para pós-MVP (exige aprovação OAuth da Meta junto a páginas parceiras reais).
- O sistema não se integra diretamente aos bancos internos de prefeituras ou polícias (que não são abertos ao público), atuando de forma honesta como **central comunitária + guia/lembrete real de protocolo**.
- Os indicadores oficiais agregados servem como contexto territorial e não permitem atribuir causalidade isolada a uma ação individual.

### Ideias para implementar com o aumento de usuários *(detalhado em [`docs/roadmap-escala.md`](docs/roadmap-escala.md))*
- **`v2.4` (500–5 mil usuários — Escala Operacional):** paginação por cursor e índices compostos no Firestore, contadores agregados server-side por portal, **clusterização automática de relatos duplicados** no mesmo ponto, Object Storage + CDN com **desfoque automático (*auto-blur*)** de rostos/placas e sincronização dos **5.570 municípios via API do IBGE**.
- **`v3.0` (5 mil–50 mil usuários — Rede Viva de Portais Parceiros):**
  - **Sincronização automática do Feed do Instagram de portais parceiros** (*Instagram Graph API + Webhooks* via OAuth): sempre que uma página de bairro/transporte publicar um alerta recebido dos seguidores no Instagram, o Back-End captura a postagem, aplica o `PII Guardrail` e o `Motor De/Para` e atualiza a timeline do **A Voz do Povo** sem trabalho dobrado.
  - **WhatsApp oficial (Meta Cloud API) com transcrição de áudio real (Whisper/STT)** plugado no webhook `GET/POST /api/webhooks/whatsapp` já pronto.
  - **Notificações anônimas por bairro/trajeto** via Web Push no PWA (sem conta nem e-mail) + curadoria federada para CONSEGs e portais verificados.
- **`v4.0` (50 mil+ usuários — Ecossistema Cívico Nacional):** mapa territorial anônimo por células/clusters (*k-anonymity*, sem endereço residencial), **API pública aberta + webhooks de saída** para prefeituras/CONSEGs/MP/imprensa e **kit *config-driven* de replicação municipal** sem reescrever o sistema.

## Materiais complementares

- **Diagrama de fluxo e proposta de valor:** [diagrama-a-voz-do-povo.png](docs/imagens/diagrama-a-voz-do-povo.png)
- **Interface Material Design 3 — Modo Claro:** [tela-timeline-claro.png](docs/imagens/tela-timeline-claro.png)
- **Interface Material Design 3 — Modo Noturno:** [tela-timeline-noturno.png](docs/imagens/tela-timeline-noturno.png)
- **Bot comunitário Zap do Bairro:** [tela-zap-do-bairro.png](docs/imagens/tela-zap-do-bairro.png)
- **Roadmap detalhado de escalonamento:** [roadmap-escala.md](docs/roadmap-escala.md)

# A Voz do Povo

**Hackathon de Natal — Papo de Dev RJ · 2026**  
**Tema:** Segurança Pública  
**Participante:** [A PREENCHER: Seu nome completo]  
**Área de atuação:** Back-End  
**Formato da entrega:** Aplicação web (MVP funcional com Front-end em React + TypeScript hospedado na HostGator e Back-end em Node.js + TypeScript hospedado no Google Cloud Run + Firestore)  
**Pitch:** Descritivo completo com prints e diagrama no [documento complementar](docs/perguntas-projeto.md#4-faça-o-pitch-do-seu-projeto) *(ou substituir pelo link do vídeo de até 1min30, caso grave vídeo)*  
**Perfil para divulgação em caso de premiação:** [A PREENCHER: Link do seu LinkedIn / GitHub / Instagram]

## Sobre o projeto

No Brasil, a segurança pública é dividida entre entes autônomos sem hierarquia entre si — União, Estados e Municípios —, o que frequentemente gera perda de dados na passagem de bastão e deixa pontos periféricos sem acompanhamento contínuo. Ao mesmo tempo, a população já relata problemas urbanos e de segurança diariamente em redes sociais e páginas informais de bairro, mas essa inteligência viva morre dispersa, sem estrutura técnica, sem validação e sem retorno, alimentando a desconfiança na política pública.

O **A Voz do Povo** é uma aplicação web cívica com núcleo Back-End voltado a **transformar relatos territoriais informais em dados estruturados e confiáveis**, traduzir a burocracia mostrando **quem e quando cobrar** quando um problema não avança, e oferecer **visibilidade pública** para que a população seja ouvida e acompanhe pequenas vitórias somadas no seu município.

> **Aviso institucional e de privacidade:** O **A Voz do Povo** é um projeto demonstrativo desenvolvido para o Hackathon de Natal — Papo de Dev RJ 2026. **Não é um canal oficial de emergência, não substitui 190 / 180 / 181 / Delegacias e não coleta dados pessoais nem denúncias reais.**

![Diagrama de arquitetura e fluxo de valor do A Voz do Povo](docs/imagens/diagrama-a-voz-do-povo.png)

## Acesso à entrega

- **Aplicação web (Front-end na HostGator):** [A PREENCHER APÓS DEPLOY: https://seu-dominio-hostgator.com.br]
- **API Back-end (Google Cloud Run):** https://a-voz-do-povo-api-1005703407988.us-east1.run.app/api
- **Healthcheck da API:** https://a-voz-do-povo-api-1005703407988.us-east1.run.app/api/health

**Código-fonte, quando aplicável:** https://github.com/Guilherme-026/a-voz-do-povo

## Versão entregue

**Identificação da versão:** [A PREENCHER ANTES DO ENVIO: Link do commit final no GitHub]

Esta versão corresponde integralmente à aplicação publicada e aos materiais enviados no primeiro e-mail de submissão, preservada sem alterações de 21 a 25/12/2026, inclusive.

## Funcionalidades e resultados

### Implementado no MVP *(escopo em desenvolvimento / entrega do hackathon)*

- **Escuta territorial anônima (Privacy by Design):** registro de sinais situacionais/urbanos por município (código IBGE), zona/bairro, categoria e turno — sem login pessoal, nome, CPF, telefone, e-mail ou endereço residencial.
- **PII Guardrail no Back-End:** validação automática que detecta e rejeita (`HTTP 422`) qualquer tentativa de inserir dados pessoais identificáveis (como CPF, telefone ou e-mail) no texto do registro.
- **Prova concreta higienizada e íntegra:** suporte opcional a foto do ambiente/infraestrutura ou link de referência pública, com **remoção automática de metadados EXIF** (GPS e dispositivo) no servidor e geração de **hash SHA-256** para verificação de integridade.
- **Motor de De/Para Institucional:** traduz a linguagem informal do cidadão para taxonomia técnica padronizada de prevenção situacional/segurança urbana e identifica automaticamente o órgão competente (**Município** vs. **Estado**), explicando o motivo legal.
- **Motor de Confiabilidade (anti-ruído):** agrupa sinais equivalentes na mesma zona e eleva o nível de evidência por camadas — `Sinal inicial` → `Corroborado pela comunidade ("Também passo por isso")` → `Cruzado com dado oficial (SINESP/MJSP)`.
- **Régua da Burocracia ("Quem e Quando Cobrar"):** máquina de estados com controle de prazos (SLA), trilha de auditoria e escalonamento automático (Prefeitura/Órgão de 1º nível → Ouvidoria → CONSEG → Câmara Municipal → Ministério Público / pedido via LAI), exibindo os canais oficiais reais.
- **Dossiê Técnico de Cobrança exportável:** geração de relatório estruturado pronto para levar a reuniões do CONSEG, Ouvidorias ou Ministério Público, preservando fontes, hash de evidência e separação entre dados oficiais e sinais comunitários.
- **Mural de Visibilidade e Placar de Pequenas Vitórias:** visão aberta por município com dias sem resposta, nível de corroboração e pontos resolvidos.

### Separação explícita de dados

- **Dados públicos reais (agregados, sem dados pessoais):** indicadores municipais agregados da base nacional do **SINESP / MJSP** e matriz constitucional/legal de competências e canais oficiais reais.
- **Dados sintéticos de demonstração:** os sinais comunitários pré-carregados (focados no piloto em São Paulo) e evidências visuais demonstrativas são **fictícios**, não representam pessoas ou ocorrências reais e aparecem claramente identificados na interface com o selo **`DADO SINTÉTICO (DEMO)`**.

## Tecnologias utilizadas

- **Front-end:** React, TypeScript, Vite (build estático hospedado na **HostGator Plano P**).
- **Back-end:** Node.js, TypeScript, API REST em camadas (hospedada no **Google Cloud Run**).
- **Banco de dados:** Google Cloud Firestore (Starter Tier).
- **Segurança, validação e integridade:** validação de schema, PII Guardrail (regex/regras de bloqueio de dados pessoais), remoção de metadados EXIF e hashing criptográfico **SHA-256** (`crypto` nativo do Node.js).
- **Declaração de uso de IA e bibliotecas:** foram utilizadas bibliotecas open-source do ecossistema JavaScript/TypeScript e apoio de IA generativa (assistente de desenvolvimento e apoio na geração de diagramas/revisão de documentação), com toda a arquitetura, validação de regras, fontes bibliográficas e testes revisados pelo participante.

## Como executar e testar

### Pré-requisitos
- Node.js 22+ e `npm` (ou `bun`)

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

### 3. Front-end (React + TypeScript + Vite)
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Para gerar o pacote estático pronto para subir na `public_html/` da **HostGator (Plano P)** (já incluindo `.htaccess` para roteamento SPA):
```bash
cd frontend
npm run build
# Envie todo o conteúdo de frontend/dist/ (incluindo .htaccess) para a public_html/ no cPanel
```

## Percurso para avaliação

Para conferir o percurso principal da entrega em poucos minutos na aplicação publicada:

1. **Verifique a separação de dados e o aviso institucional:** na tela inicial, observe o banner informando que se trata de um projeto demonstrativo sem coleta de dados pessoais (e que não substitui o 190) e note a distinção visual entre os **indicadores públicos reais (FBSP 2026 / IBGE / MJSP)** e os **sinais comunitários pré-carregados (`DADO SINTÉTICO (DEMO)`)**.
2. **Teste o fluxo completo de escuta + De/Para:** crie um novo sinal territorial selecionando município, zona/bairro, categoria situacional (ex.: *Iluminação pública deficiente*), turno, descrição impessoal e uma imagem ilustrativa opcional. Observe o back-end classificar automaticamente o órgão responsável (**Município — Prefeitura/Iluminação**), remover metadados EXIF e gerar o **hash SHA-256** da evidência.
3. **Teste o caso de borda de privacidade (*PII Guardrail*):** tente enviar uma descrição contendo um CPF ou telefone fictício (ex.: `123.456.789-00`). Verifique que o back-end bloqueia a requisição com erro explícito (`HTTP 422`) e impede o armazenamento.
4. **Teste a corroboração e a régua "Quem e Quando Cobrar":** abra um ponto com prazo vencido no mural, clique em **"Também passo por isso"** para elevar o nível de confiabilidade, inspecione a linha do tempo auditável com o degrau de escalonamento (Ouvidoria / CONSEG / Câmara / Ministério Público / LAI) e clique em **"Gerar Dossiê de Cobrança"**.
5. **Teste de consulta vazia e filtros:** aplique um filtro sem correspondência para conferir o estado vazio explicativo (diferenciando ausência de registros de falha na API).

## Configuração e variáveis de ambiente

Nenhuma credencial real é incluída no repositório. Utilize os arquivos `.env.example` presentes nas pastas `backend/` e `frontend/`:

- **Back-end ([`backend/.env.example`](backend/.env.example)):**
  - `PORT` — porta HTTP do servidor (padrão `8080`, exigido pelo Cloud Run).
  - `CORS_ORIGIN` — URLs permitidas no CORS (separadas por vírgula; em produção, o domínio da HostGator).
  - `DATA_STORE_MODE` — modo de persistência (`memory` para testes/execução local offline ou `firestore` em produção no Cloud Run).
  - `GOOGLE_CLOUD_PROJECT` — ID do projeto Google Cloud (quando `DATA_STORE_MODE=firestore`, usando Application Default Credentials do ambiente sem chaves no código).
  - `FIRESTORE_DATABASE_ID` — nome do banco Firestore Enterprise (padrão `a-voz-do-povo-db`).
- **Front-end (`frontend/.env.example`):**
  - `VITE_API_BASE_URL` — URL base da API Back-end publicada no Google Cloud Run.

## Organização do projeto

```text
README.md
docs/
  perguntas-projeto.md     # Quatro respostas obrigatórias, pitch e bibliografia
  imagens/                 # Diagrama de fluxo e prints da aplicação para o pitch
backend/                   # API REST Node.js + TypeScript (regras, PII Guardrail, SLA, dossiê)
  .env.example
frontend/                  # Interface web React + TypeScript (build estático para HostGator)
  .env.example
```

## Documentação complementar

Consulte o documento de [entendimento do projeto](docs/perguntas-projeto.md), com as respostas às quatro perguntas obrigatórias (motivação, impacto social, funcionamento e pitch), além da bibliografia completa com as fontes que fundamentam o problema e a solução.

## Limitações e próximos passos

### Limitações atuais do MVP
- Os sinais comunitários exibidos na demonstração são **dados sintéticos** criados para validar o fluxo completo sem expor dados ou ocorrências reais.
- O piloto traz a configuração detalhada de canais oficiais para **São Paulo**, embora o schema do back-end já siga o padrão nacional (código IBGE + SINESP).
- As evidências visuais leves higienizadas ficam armazenadas no Firestore no MVP (dentro do limite gratuito do Starter Tier), sem visão computacional automática para borramento de rostos/placas.
- Os indicadores oficiais não permitem atribuir relação direta de causa e efeito isolada para ações individuais de zeladoria ou policiamento.

### Próximos passos
- Integração automatizada com o catálogo completo dos 5.570 municípios brasileiros (código IBGE, links de Ouvidorias locais e CONSEGs).
- Migração do armazenamento de mídias para Object Storage com desfoque automático (*auto-blur*) de rostos e placas antes da publicação.
- Webhooks e API pública de leitura para integração direta com CONSEGs, prefeituras, Guardas/Polícias Municipais e observatórios cidadãos.
- Validação em campo com associações de bairro e CONSEGs para calibrar prazos de SLA e formatos de dossiê aceitos em protocolos oficiais.

## Materiais complementares — opcional

- **Diagrama de fluxo e proposta de valor:** [diagrama-a-voz-do-povo.png](docs/imagens/diagrama-a-voz-do-povo.png)

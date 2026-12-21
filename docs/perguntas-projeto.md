# Entendimento do projeto — A Voz do Povo

[← Apresentação do projeto](../README.md)

## 1. O que motivou você a fazer esse projeto?

**Resposta:**

A motivação para criar o **A Voz do Povo** nasceu da observação direta da realidade cotidiana em regiões periféricas de São Paulo e do contraste entre o que está escrito nas leis de segurança pública e o que o cidadão efetivamente vive nas ruas.

No Brasil, a Constituição Federal (Art. 144) define a segurança pública como dever do Estado e responsabilidade de todos, estruturando a atuação entre União, Estados e Municípios como **entes autônomos**, sem subordinação hierárquica entre si (conforme B1). Embora a Lei nº 13.675/2018 tenha criado o Sistema Único de Segurança Pública (SUSP) para promover integração entre essas esferas (conforme B2), na prática a linha de frente operacional — Polícia Militar no policiamento ostensivo e Polícia Civil na investigação criminal — é administrada pelos governos estaduais. Administrar territórios estaduais imensos com efetivo limitado (que inclusive apresentou queda entre 2019 e 2023, segundo o IBGE — conforme B5) tende a concentrar recursos em áreas centrais e deixar zonas periféricas com acompanhamento rarefeito ou predominantemente reativo.

Ao mesmo tempo, quem está fisicamente presente no território todos os dias é o Município — por meio de iluminação pública, zeladoria, escolas, transporte e, onde existe, a Guarda Municipal. Mesmo após o reconhecimento pelo STF da atuação comunitária das Guardas Municipais (Tema 656, conforme B4) e a recente promulgação da Emenda Constitucional nº 142/2026 (conforme B3), as Guardas continuam sem competência de investigação criminal (polícia judiciária), precisando repassar ocorrências à Polícia Civil estadual; além disso, cerca de 60% das Guardas Municipais não atuam em programas estruturados de prevenção (conforme B6) e apenas cerca de um quarto dos municípios brasileiros possui Guarda Municipal (conforme B5). É exatamente nessa passagem de bastão entre órgãos autônomos e sem integração efetiva que ocorre perda de dados e dispersão de responsabilidades.

Por outro lado, a população **não é apática**: moradores já produzem informações hiperlocais e atualizadas todos os dias em redes sociais, vídeos curtos cobrando buracos e postes apagados e **páginas informais de bairros, trens e ônibus** alimentadas pelos próprios seguidores. Porém, essa energia morre na informalidade — sem padrão, sem filtro contra boatos ou exposição de pessoas e sem continuidade institucional. Pesquisas mostram que a baixa confiança nas instituições e a fricção burocrática alimentam a subnotificação (conforme B9), enquanto a população raramente sabe como funciona a divisão de competências nem **quem e quando cobrar** quando um problema territorial permanece sem solução.

O **A Voz do Povo** nasce dessa dor: criar uma **central comunitária para portais de bairro e moradores**, dando estrutura técnica, proteção contra dados pessoais/boatos e visibilidade pública aos micro-pontos críticos ignorados do território — onde a criminologia mostra que boa parte das ocorrências tende a se concentrar (conforme B11) — conectados aos órgãos competentes e a um **lembrete real e honesto de cobrança cívica**.

## 2. Qual o impacto social do seu projeto?

**Resposta:**

### Públicos atendidos
- **Moradores de regiões periféricas e usuários frequentes do transporte público:** pessoas que convivem diariamente com pontos escuros, entornos escolares abandonados, pontos de ônibus ermos e alertas de via, mas não encontram um canal seguro, rápido e sem cadastro para se informar e cobrar providências.
- **Portais comunitários de bairro, páginas locais de transporte, CONSEGs e associações de moradores:** coletivos que já recebem relatos diários dos seguidores e ganham uma timeline organizada para validar o que ainda está acontecendo, filtrar boatos e transformar reclamações dispersas em cobrança coletiva embasada.
- **Gestores municipais, secretarias de zeladoria/iluminação e Guardas/Polícias Municipais:** agentes que precisam enxergar onde agir preventivamente no espaço urbano (inclusive via ranking *Bairros em foco* e dados abertos em CSV), evitando que investimentos sejam capturados apenas por regiões já favorecidas (conforme B8).
- **Forças estaduais (PM e Polícia Civil), Ouvidorias, imprensa local e órgãos de controle externo (Ministério Público):** instituições que se beneficiam de sinais territoriais padronizados, verificados pela comunidade e livres de dados pessoais sensíveis.

### O que muda na vida dessas pessoas
1. **Saída da invisibilidade periférica:** pequenos pontos críticos recorrentes ganham memória pública e peso coletivo, permitindo somar pequenas melhorias preventivas (como iluminação adequada em áreas de concentração noturna, medida associada por evidências empíricas à redução relevante de crimes noturnos ao ar livre quando bem priorizada — conforme B8).
2. **Educação cívica prática e transparente (fim do "jogo de empurra" e de prazos falsos):** o cidadão descobre na hora se o problema compete à Prefeitura (iluminação, poda, zeladoria, guarda municipal) ou ao Estado (policiamento ostensivo, investigação). Em vez de simular um encaminhamento que não aconteceu na vida real, o sistema mostra **honestamente** se já existe protocolo oficial aberto (inclusive exibindo o nº público do protocolo 156/Ouvidoria compartilhado por outro vizinho) e só aciona o lembrete do próximo órgão — Ouvidoria, CONSEG, Câmara ou Ministério Público / LAI (conforme B10) — após o prazo real vencer.
3. **Participação sem medo de exposição e sem linchamento:** o registro é anônimo por design, focado apenas no espaço público e blindado no Back-End contra dados pessoais, placas de veículos, endereços residenciais exatos e acusações nominais contra pessoas.
4. **Reconstrução gradual da confiança pública:** ao reunir alertas úteis no dia a dia, validação coletiva (*Ainda está* × *Normalizou*) e o **Placar de Conquistas (Pequenas Vitórias)** com opção de foto *Antes/Depois*, o sistema substitui o "buraco negro" dos protocolos comuns por transparência ativa.

### Escalabilidade (potencial de alcance, replicação e evolução por versões)
O projeto foi concebido desde o início para **crescer em alcance social e territorial sem precisar ser refeito do zero**:
- **Cobertura imediata dos 5.570 municípios brasileiros (`v2.3` — atual):** o Back-End utiliza o **código IBGE**, indicadores públicos agregados (FBSP / IBGE / MJSP, conforme B7 e B10) e a matriz constitucional de competências (B1, B2, B3, B4). Além de 14 municípios pré-configurados no catálogo, qualquer cidade do país pode ser registrada dinamicamente — inclusive pelo Bot **Zap do Bairro** — ajustando o roteamento institucional automaticamente conforme o município possua ou não Guarda Municipal.
- **Arquitetura pronta para crescer (`v2.3` — atual):** API REST stateless com paginação real (`limit`/`offset`), eliminação de consultas N+1 na timeline, anti-spam anônimo persistente no banco de dados, exportação de Dados Abertos em CSV, webhook oficial no padrão Meta WhatsApp Cloud API e interface PWA instalável no celular.
- **Plano versionado de escalonamento conforme o aumento de usuários** *(detalhado em [docs/roadmap-escala.md](roadmap-escala.md))* — claramente separado do escopo já entregue no MVP:
  1. **`v2.4` (500 a 5 mil usuários — Curto prazo):** paginação por cursor + índices compostos no banco, contadores agregados server-side por portal, **agrupamento inteligente (clusterização)** de relatos duplicados no mesmo ponto, Object Storage + CDN com **desfoque automático (*auto-blur*)** de rostos e placas, e sincronização dos 5.570 municípios via API oficial do IBGE.
  2. **`v3.0` (5 mil a 50 mil usuários — Médio prazo):** **sincronização automática do feed do Instagram de portais comunitários parceiros** (via *Instagram Graph API + Webhooks* com OAuth oficial — quando uma página de bairro posta uma notícia recebida dos seguidores no Instagram, o Back-End lê a publicação, passa pelo `PII Guardrail` e pelo `Motor De/Para` e atualiza a timeline do **A Voz do Povo** sem trabalho dobrado), ativação de número oficial na **Meta WhatsApp Cloud API** com transcrição de áudios reais (Whisper/STT) e **notificações anônimas por bairro/trajeto** via Web Push no PWA.
  3. **`v4.0` (50 mil+ usuários — Longo prazo):** mapa territorial anônimo por células/clusters (*k-anonymity*, sem endereço residencial), API pública aberta + webhooks de saída para prefeituras/CONSEGs/MP/imprensa e **kit de replicação cívica *config-driven*** para qualquer bairro ou município adotar a solução sem reescrever código.

### Como verificar se o impacto está acontecendo
O impacto esperado pode ser acompanhado por quatro indicadores objetivos (sem exigir adoção real durante o período do hackathon):
1. **Qualidade da validação comunitária:** proporção de relatos que evoluem de *Relato inicial* para *Confirmado pela comunidade* (`Ainda está`) ou são filtrados rapidamente como *Normalizou / Contestado*, reduzindo boatos.
2. **Acerto no roteamento burocrático:** percentual de cobranças direcionadas já na primeira tentativa ao órgão constitucionalmente competente (Município vs. Estado) com protocolo externo confirmado.
3. **Efetividade da cobrança:** redução no tempo médio entre protocolo confirmado e resolução verificada por 2 moradores independentes, acompanhada pelo crescimento acumulado de *Conquistas do Bairro*.
4. **Acompanhamento territorial de médio prazo:** monitoramento dos indicadores públicos oficiais (FBSP / SINESP / estaduais) no território ao longo dos trimestres seguintes, sempre respeitando a ressalva metodológica de que índices criminais sofrem influência de múltiplos fatores e não podem ser atribuídos a uma única intervenção isolada.

## 3. Como o seu projeto funciona?

**Resposta:**

### Percurso principal (do início ao fim)
1. **Timeline de Portais de Bairro e Emergência visível:** ao abrir o app (no computador ou instalado como PWA no celular com barra inferior Material Design 3), o cidadão visualiza uma timeline limpa em **Modo Claro (*Abrigo Cívico*)** ou **Modo Noturno (*Foco Noturno*)**, filtrável por portal comunitário, cidade, tipo de publicação (*Alerta Agora*, *Transporte & Via*, *Cobrança*, *Aviso do Portal*, *Conquista*) e busca tolerante a acentos. Em qualquer tela, o botão **🚨 Emergência** oferece discagem imediata para **190 / 180 / 181 / 192 / 193 / 100** e link para Delegacia Eletrônica.
2. **Escuta anônima via formulário web ou Bot "Zap do Bairro":** o cidadão pode publicar pelo formulário estruturado (com busca prévia de pontos semelhantes abertos no mesmo bairro para evitar duplicidades e anexo opcional de foto/link) **ou** pelo chat interativo **"💬 Mande no Zap"** (`POST /api/webhooks/whatsapp`, pronto no padrão Meta WhatsApp Cloud API), enviando uma frase informal, falando no microfone nativo do navegador (*Web Speech API*) ou anexando foto — com o Back-End extraindo automaticamente cidade, bairro, categoria, turno e órgão responsável, descartando qualquer número de telefone e redirecionando emergências em andamento para o `190`.
3. **Blindagem Zero-PII, Anti-Linchamento e Higienização no Back-End:**
   - **PII Guardrail (`HTTP 422`):** bloqueia CPF, e-mail, telefone, `@perfil`, placas veiculares (antigas e Mercosul, maiúsculas ou minúsculas), endereços com número residencial (`Rua/Av. X, 245`) e acusações nominais/linchamento (`ACUSACAO_PESSOAL`).
   - **Evidence Sanitizer:** valida a imagem, **remove automaticamente metadados EXIF/GPS** no servidor e gera **hash SHA-256** auditável para comprovar a integridade da foto (tanto na abertura quanto na foto opcional de *Antes/Depois* na conquista).
4. **Validação comunitária anti-boato e anti-alerta zumbi:**
   - Outros moradores confirmam com um toque **`👍 Ainda está`** ou sinalizam **`✅ Normalizou / Contestar`** (inspiração Waze), atualizando o selo de verificação do post (inspiração Fogo Cruzado).
   - Alertas de rua (`Alerta Agora`) com mais de **24 horas** recebem automaticamente o marcador de *Alerta anterior*, evitando alarmismo com ocorrências antigas.
   - Um guarda anti-spam anônimo persistido no Firestore (`interaction_guards`, via hash unidirecional `SHA-256` sem armazenar IP) bloqueia flood (`HTTP 429`), e encerrar um ponto já confirmado pela comunidade como `RESOLVIDO` exige **2 confirmações independentes** (proteção anti-sabotagem).
5. **Motor De/Para + Lembrete Real de Cobrança + Dossiê & Dados Abertos:**
   - Classifica automaticamente a competência legal (**Município** vs. **Estado** vs. **Conjunta**) e gera texto simples pronto para colar no 156/Ouvidoria, link de compartilhamento no WhatsApp (`?ponto=ID`) e Dossiê imprimível em PDF.
   - **Lembrete honesto:** o sistema nunca finge que o problema avançou automaticamente entre órgãos; o prazo de referência só começa a contar quando alguém confirma que abriu o protocolo real (passo a passo sequencial, com nº opcional do protocolo externo compartilhado).
   - A barra lateral exibe o ranking **Bairros em foco** e permite baixar os registros filtrados em **CSV de Dados Abertos (UTF-8 BOM)**.

### Tecnologias e decisões arquiteturais
- **Front-end em React 19 + TypeScript (Vite) + Material Design 3 + PWA, pronto para HostGator (Plano P):** build estático leve com `.htaccess`, manifesto web (`manifest.webmanifest`), Service Worker *network-first*, tema claro/noturno sem *flash* de tela e paginação incremental (*"Carregar mais publicações"*).
- **Back-end em Node.js 22 + TypeScript (Express + Zod), publicado no Google Cloud Run com Firestore Enterprise:** conforme orientação da organização do evento (permitindo hospedar o front-end na HostGator e o back-end externamente), o Cloud Run garante API REST escalável com regras *fail-closed* no Firestore (`firestore.rules` bloqueando acesso direto de clientes em todas as 5 coleções), eliminação de consultas N+1 (`voicesCount` desnormalizado na listagem), paginação `limit`/`offset`, 7/7 testes automatizados e tratamento explícito de erros e estados vazios.

### Origem e tratamento dos dados
- **Dados públicos reais (sem dados pessoais):** recortes agregados de indicadores oficiais de segurança pública (**FBSP 2026 / IBGE / MJSP / FGV**, conforme B5–B10) e referências reais de legislação e canais oficiais de Ouvidoria/CONSEG/MP.
- **Dados sintéticos de demonstração:** os sinais territoriais pré-carregados e os portais comunitários de demonstração são **fictícios**, criados programaticamente para validar todos os estados do motor (alerta antigo >24h, lembrete vencido, aviso informativo de portal, corroboração e conquista resolvida) sem expor pessoas, endereços residenciais ou ocorrências reais. Todos aparecem claramente identificados como **`DEMO` / `DADO_SINTETICO_DEMO`** na interface, na API e no CSV.

### O que está no escopo do MVP e limitações atuais
- **No escopo do MVP (`v2.3`):** central de portais de bairro, **Bot "Zap do Bairro" + Webhook oficial WhatsApp (`GET/POST /api/webhooks/whatsapp` no padrão Meta Cloud API com simulador interativo por texto, voz via Web Speech API e foto)**, timeline M3 Claro/Noturno + PWA + barra mobile, cobertura nacional dos 5.570 municípios, PII Guardrail endurecido + anti-linchamento, remoção de EXIF + SHA-256 (incluindo foto Antes/Depois), validação *Ainda está × Normalizou*, anti-alerta zumbi (>24h), anti-spam persistente no Firestore, anti-sabotagem 2/2, lembrete real baseado em protocolo confirmado, dossiê/texto pronto/WhatsApp, exportação CSV de dados abertos, paginação sem N+1 e modal de emergência `190/180/181`.
- **Limitações atuais:** dados comunitários sintéticos para demonstração, ausência de visão computacional para desfoque automático (*auto-blur*) de rostos/placas em fotos, ausência de integração oficial direta com sistemas fechados de prefeituras/polícias, uso do simulador "Zap do Bairro" no lugar de um chip/número WhatsApp Business pago (webhook já pronto para plugar) e ausência de conexão ativa com contas reais do Instagram (prevista como etapa futura via Graph API / Webhooks para portais parceiros).

## 4. Faça o pitch do seu projeto

**Resposta:**

### O problema
No Brasil, quem mora na periferia sente na pele uma desconexão diária: o Estado administra a linha de frente policial em territórios gigantes e muitas vezes só aparece depois que o crime aconteceu; o Município está perto do cidadão, mas atua separado e sem poder de investigação; e, na passagem de bastão entre órgãos autônomos, dados críticos se perdem (conforme B1, B5 e B6). Enquanto isso, a população já se informa e relata problemas todos os dias em páginas informais de bairro e transporte nas redes sociais — mas esses relatos morrem dispersos, misturados a boatos e sem retorno. Sem entender a burocracia e sem saber **quem nem quando cobrar**, o cidadão perde a confiança na política pública (conforme B9).

### A solução: **A Voz do Povo**
O **A Voz do Povo** transforma a energia das páginas de bairro e a voz do cidadão comum em **informação comunitária confiável, transparência e cobrança cívica real**:
- **Útil no dia a dia e sem atrito:** funciona como uma central de portais de bairro e alertas (em **Material Design 3**, com **Modo Claro**, **Modo Noturno** e **PWA instalável no celular**), onde moradores validam em um toque se o problema **`👍 Ainda está`** ou **`✅ Normalizou`**, com botão de emergência `190/180/181` sempre à mão.
- **Entrada conversacional via "Zap do Bairro":** além do formulário web, o cidadão pode relatar em linguagem natural, voz (*Web Speech API*) ou foto no chat **"💬 Mande no Zap"** — já construído sobre um webhook real no padrão da **Meta WhatsApp Cloud API** — que extrai automaticamente cidade, bairro, categoria e órgão competente, redireciona emergências em andamento para o `190` e descarta qualquer número de telefone.
- **Privacidade real e proteção contra abusos:** nosso Back-End bloqueia automaticamente dados pessoais, placas, endereços residenciais exatos e acusações nominais (`HTTP 422`), remove metadados EXIF/GPS das fotos, gera selo **SHA-256**, barra flood via hash anônimo persistente (`HTTP 429`) e exige dupla confirmação contra sabotagem em pontos resolvidos.
- **Cobrança honesta com prazo e evidência:** o motor **De/Para** aponta imediatamente se a responsabilidade é do **Município** ou do **Estado** (para qualquer um dos 5.570 municípios brasileiros), entrega texto pronto para colar no 156/Ouvidoria, compartilha o nº público do protocolo entre vizinhos e ativa o **lembrete real** do próximo órgão (**Ouvidoria → CONSEG → Câmara → Ministério Público / LAI**) apenas quando o protocolo foi de fato confirmado — além de liberar **Dados Abertos em CSV** e o ranking **Bairros em foco**.

### Por que isso importa e como escala
A criminologia mostra que grande parte das ocorrências se concentra em uma pequena fração de micro-lugares da cidade (conforme B11), e estudos da FGV comprovam que prevenção situacional bem direcionada reduz crimes noturnos quando há mapeamento integrado e transparência (conforme B8). Somando **conquistas visíveis** em pontos hoje ignorados, devolvemos confiança à população.

Construído no padrão nacional **IBGE + SINESP**, com arquitetura paginada sem N+1 e cobertura dos **5.570 municípios brasileiros**, o **A Voz do Povo** já nasce preparado para crescer com a base de usuários: nas próximas versões (`v2.4`–`v4.0`, detalhadas em [docs/roadmap-escala.md](roadmap-escala.md)), a plataforma prevê **sincronização automática do feed do Instagram de portais comunitários parceiros** (para que páginas de bairro alimentem a timeline sem trabalho dobrado), ativação de número oficial no WhatsApp com transcrição de áudio real, *auto-blur* de fotos, alertas anônimos por trajeto no PWA e mapa de hotspots anônimo para CONSEGs e prefeituras.

### Visão visual da proposta e da entrega

- **Diagrama de fluxo (Dor → Ações → Resultados esperados):**

![Diagrama de arquitetura e fluxo de valor do A Voz do Povo](imagens/diagrama-a-voz-do-povo.png)

- **Timeline comunitária, Portais de Bairro, Validação Waze e Bairros em foco (Material Design 3 — Modo Claro):**

![Timeline do A Voz do Povo em Modo Claro — Abrigo Cívico](imagens/tela-timeline-claro.png)

- **Conforto visual para uso noturno em deslocamentos e pontos de ônibus (Material Design 3 — Modo Noturno):**

![Timeline do A Voz do Povo em Modo Noturno — Foco Noturno](imagens/tela-timeline-noturno.png)

- **Bot comunitário "Zap do Bairro" (webhook padrão Meta WhatsApp Cloud API, microfone nativo, foto com remoção EXIF, proteção Zero-PII e redirecionamento imediato para o 190):**

![Chat interativo Zap do Bairro — A Voz do Povo](imagens/tela-zap-do-bairro.png)

## Bibliografia

### B1 — Constituição da República Federativa do Brasil de 1988 (Art. 18 e Art. 144)

- **Autor ou instituição:** Brasil — Presidência da República (Casa Civil)
- **Publicação:** 1988 (texto compilado)
- **Link ou identificação da fonte:** https://www.planalto.gov.br/ccivil_03/constituicao/constituicaocompilado.htm
- **Data de acesso:** 18/12/2026
- **Informação utilizada:** Autonomia político-administrativa entre União, Estados, Distrito Federal e Municípios (Art. 18) e definição constitucional de Segurança Pública e divisão de competências entre as forças policiais e guardas municipais (Art. 144).
- **Onde foi utilizada:** Pergunta 1 (motivação), Pergunta 2 (escalabilidade), Pergunta 3 (motor de De/Para institucional) e Pergunta 4 (pitch).

### B2 — Lei nº 13.675, de 11 de junho de 2018 (Institui o SUSP e cria a PNSPDS)

- **Autor ou instituição:** Brasil — Presidência da República (Casa Civil)
- **Publicação:** 11/06/2018
- **Link ou identificação da fonte:** https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13675.htm
- **Data de acesso:** 18/12/2026
- **Informação utilizada:** Instituição do Sistema Único de Segurança Pública (SUSP) e da Política Nacional de Segurança Pública e Defesa Social (PNSPDS), estabelecendo a diretriz de integração e compartilhamento de dados entre União, Estados e Municípios.
- **Onde foi utilizada:** Pergunta 1 (motivação) e Pergunta 2 (escalabilidade).

### B3 — Emenda Constitucional nº 142, de 3 de dezembro de 2026 (ex-PEC 18/2025 — PEC da Segurança Pública)

- **Autor ou instituição:** Brasil — Congresso Nacional / Presidência da República
- **Publicação:** 03/12/2026 (DOU 03/12/2026)
- **Link ou identificação da fonte:** https://www.planalto.gov.br/ccivil_03/constituicao/emendas/emc/emc142.htm (tramitação: https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=2500080)
- **Data de acesso:** 18/12/2026
- **Informação utilizada:** Alterações constitucionais recentes na estrutura de segurança pública brasileira, ampliando o papel constitucional das guardas municipais e reforçando mecanismos de integração e financiamento.
- **Onde foi utilizada:** Pergunta 1 (motivação) e Pergunta 2 (escalabilidade).

### B4 — Recurso Extraordinário nº 608.588 — Tema 656 de Repercussão Geral (Policiamento Urbano por Guardas Municipais)

- **Autor ou instituição:** Supremo Tribunal Federal (STF)
- **Publicação:** 20/02/2025
- **Link ou identificação da fonte:** https://noticias.stf.jus.br/postsnoticias/guardas-municipais-podem-fazer-policiamento-urbano-decide-stf/
- **Data de acesso:** 18/12/2026
- **Informação utilizada:** Tese fixada pelo STF reconhecendo a constitucionalidade de ações de segurança urbana e policiamento ostensivo comunitário pelas guardas municipais, excluída qualquer atividade de polícia judiciária (investigação criminal), que permanece atribuída à Polícia Civil/Federal.
- **Onde foi utilizada:** Pergunta 1 (motivação — limite entre atuação municipal e investigação estadual) e Pergunta 2 (escalabilidade).

### B5 — Pesquisa de Informações Básicas Municipais (MUNIC) e Estaduais (ESTADIC) 2023

- **Autor ou instituição:** Instituto Brasileiro de Geografia e Estatística (IBGE)
- **Publicação:** 31/10/2024
- **Link ou identificação da fonte:** https://agenciadenoticias.ibge.gov.br/agencia-noticias/2012-agencia-de-noticias/noticias/41699-de-2019-a-2023-cai-o-numero-de-municipios-com-estrutura-organizacional-para-direitos-humanos
- **Data de acesso:** 18/12/2026
- **Informação utilizada:** Dados sobre a presença de Guardas Municipais em 1.322 municípios brasileiros (cerca de 24% do total) e redução de efetivos entre 2019 e 2023 na Polícia Militar (-4,4%) e na Polícia Civil (-7,9%).
- **Onde foi utilizada:** Pergunta 1 (motivação) e Pergunta 4 (pitch).

### B6 — Programa CidadeSusp — Atuação Preventiva das Guardas Municipais

- **Autor ou instituição:** Ministério da Justiça e Segurança Pública (MJSP)
- **Publicação:** 03/11/2022
- **Link ou identificação da fonte:** https://www.gov.br/mj/pt-br/assuntos/sua-seguranca/seguranca-publica/cidadesusp/cidadesusp
- **Data de acesso:** 18/12/2026
- **Informação utilizada:** Diagnóstico do MJSP indicando que 60% das Guardas Municipais existentes no país não atuam em programas estruturados de prevenção do crime e da violência.
- **Onde foi utilizada:** Pergunta 1 (motivação) e Pergunta 4 (pitch).

### B7 — 20º Anuário Brasileiro de Segurança Pública (2026)

- **Autor ou instituição:** Fórum Brasileiro de Segurança Pública (FBSP)
- **Publicação:** Julho de 2026
- **Link ou identificação da fonte:** https://publicacoes.forumseguranca.org.br/items/bb542342-3cf8-47a5-a51d-a0eb911914b9
- **Data de acesso:** 18/12/2026
- **Informação utilizada:** Panorama consolidado das estatísticas criminais e da transição da segurança pública no Brasil (dados de 2025), reforçando os desafios de gestão, integração de registros e políticas baseadas em evidências.
- **Onde foi utilizada:** Pergunta 2 (escalabilidade e indicadores), Pergunta 3 (origem dos dados oficiais) e contexto geral do tema Segurança Pública.

### B8 — Iluminação pública, segurança urbana e uso do espaço noturno (Policy Brief)

- **Autor ou instituição:** Fundação Getulio Vargas (FGV — Repositório Digital)
- **Publicação:** Repositório FGV
- **Link ou identificação da fonte:** https://repositorio.fgv.br/items/5c619ad4-d257-4d66-9e02-50e547cb017c
- **Data de acesso:** 18/12/2026
- **Informação utilizada:** Evidências sobre prevenção situacional (redução de até 36% em crimes noturnos de maior gravidade ao ar livre quando bem direcionada a hotspots), necessidade de mapeamento integrado entre crime e iluminação, manutenção contínua e alerta para o risco de captura de investimentos por áreas já favorecidas.
- **Onde foi utilizada:** Pergunta 2 (impacto social) e Pergunta 4 (pitch).

### B9 — Confiança na polícia e subnotificação de crimes no Brasil

- **Autor ou instituição:** Revista de Administração Pública (RAP / SciELO)
- **Publicação:** Fevereiro de 2026
- **Link ou identificação da fonte:** https://www.scielo.br/j/rap/a/7p7j6ystCBVzqqCGhzkVnvt/?lang=pt
- **Data de acesso:** 18/12/2026
- **Informação utilizada:** Relação entre baixa confiança institucional da população e subnotificação de crimes e ocorrências no Brasil (utilizando dados da PNAD Contínua / IBGE).
- **Onde foi utilizada:** Pergunta 1 (motivação — ciclo de desconfiança na política pública e subnotificação).

### B10 — Lei de Acesso à Informação (Lei nº 12.527/2011) e Dados Nacionais de Segurança Pública (SINESP / MJSP)

- **Autor ou instituição:** Brasil — Presidência da República / Ministério da Justiça e Segurança Pública (MJSP)
- **Publicação:** 18/11/2011 (LAI) e Portal de Estatísticas SINESP (consulta 2026)
- **Link ou identificação da fonte:** https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2011/lei/l12527.htm e https://www.gov.br/mj/pt-br/assuntos/sua-seguranca/seguranca-publica/estatistica
- **Data de acesso:** 18/12/2026
- **Informação utilizada:** Base legal para pedidos formais de informação e prazos de resposta de órgãos públicos (LAI) e fonte oficial de estatísticas agregadas nacionais de segurança pública por município (SINESP), sem dados pessoais.
- **Onde foi utilizada:** Pergunta 2 (impacto social e escalabilidade) e Pergunta 3 (lembrete de cobrança e cruzamento com dados públicos oficiais).

### B11 — The Law of Crime Concentration and the Criminology of Place

- **Autor ou instituição:** David Weisburd — *Criminology*, vol. 53, nº 2, pp. 133–157
- **Publicação:** Maio de 2015
- **Link ou identificação da fonte:** https://doi.org/10.1111/1745-9125.12070 (resumo/registro: https://www.researchgate.net/publication/276150162_THE_LAW_OF_CRIME_CONCENTRATION_AND_THE_CRIMINOLOGY_OF_PLACE)
- **Data de acesso:** 18/12/2026
- **Informação utilizada:** Evidência criminológica de que uma parcela desproporcional das ocorrências urbanas se concentra em uma pequena fração de micro-lugares (segmentos de rua/pontos específicos), fundamentando a estratégia de priorizar e resolver pontos críticos ignorados no território.
- **Onde foi utilizada:** Pergunta 1 (motivação) e Pergunta 4 (pitch).

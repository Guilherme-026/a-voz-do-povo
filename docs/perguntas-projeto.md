# Entendimento do projeto — A Voz do Povo

[← Apresentação do projeto](../README.md)

## 1. O que motivou você a fazer esse projeto?

**Resposta:**

A motivação para criar o **A Voz do Povo** nasceu da observação direta da realidade cotidiana em regiões periféricas de São Paulo e do contraste entre o que está escrito nas leis de segurança pública e o que o cidadão efetivamente vive nas ruas.

No Brasil, a Constituição Federal (Art. 144) define a segurança pública como dever do Estado e responsabilidade de todos, estruturando a atuação entre União, Estados e Municípios como **entes autônomos**, sem subordinação hierárquica entre si (conforme B1). Embora a Lei nº 13.675/2018 tenha criado o Sistema Único de Segurança Pública (SUSP) para promover integração entre essas esferas (conforme B2), na prática a linha de frente operacional — Polícia Militar no policiamento ostensivo e Polícia Civil na investigação criminal — é administrada pelos governos estaduais. Administrar territórios estaduais imensos com efetivo limitado (que inclusive apresentou queda entre 2019 e 2023, segundo o IBGE — conforme B5) tende a concentrar recursos em áreas centrais e deixar zonas periféricas com acompanhamento rarefeito ou predominantemente reativo.

Ao mesmo tempo, quem está fisicamente presente no território todos os dias é o Município — por meio de iluminação pública, zeladoria, escolas, transporte e, onde existe, a Guarda Municipal. Mesmo após o reconhecimento pelo STF da atuação comunitária das Guardas Municipais (Tema 656, conforme B4) e a recente promulgação da Emenda Constitucional nº 142/2026 (conforme B3), as Guardas continuam sem competência de investigação criminal (polícia judiciária), precisando repassar ocorrências à Polícia Civil estadual; além disso, cerca de 60% das Guardas Municipais não atuam em programas estruturados de prevenção (conforme B6) e apenas cerca de um quarto dos municípios brasileiros possui Guarda Municipal (conforme B5). É exatamente nessa passagem de bastão entre órgãos autônomos e sem integração efetiva que ocorre perda de dados e dispersão de responsabilidades.

Por outro lado, a população **não é apática**: moradores já produzem informações hiperlocais e atualizadas todos os dias em redes sociais, vídeos curtos cobrando buracos e postes apagados e páginas informais de bairros e transporte público. Porém, essa energia morre na informalidade — sem padrão, sem filtro contra boatos e sem retorno institucional. Pesquisas mostram que a baixa confiança nas instituições e a fricção burocrática alimentam a subnotificação (conforme B9), enquanto a população raramente sabe como funciona a divisão de competências nem **quem e quando cobrar** quando um problema territorial permanece sem solução.

O **A Voz do Povo** nasce dessa dor: dar estrutura técnica e visibilidade pública à voz do cidadão comum, conectando os micro-pontos críticos ignorados do território — onde a criminologia mostra que boa parte das ocorrências tende a se concentrar (conforme B11) — aos órgãos competentes e a uma régua transparente de cobrança cívica.

## 2. Qual o impacto social do seu projeto?

**Resposta:**

### Públicos atendidos
- **Moradores de regiões periféricas e usuários frequentes do espaço público e do transporte:** pessoas que convivem diariamente com pontos escuros, entornos escolares abandonados, pontos de ônibus ermos e ausência recorrente de patrulhamento preventivo, mas não encontram um canal seguro, simples e com retorno para se fazerem ouvir.
- **Conselhos Comunitários de Segurança (CONSEGs), associações de bairro e coletivos locais:** grupos que precisam transformar queixas dispersas da comunidade em pautas priorizadas e embasadas para levar ao poder público.
- **Gestores municipais, secretarias de zeladoria/iluminação e Guardas/Polícias Municipais:** agentes que precisam enxergar onde agir preventivamente no espaço urbano, evitando que investimentos sejam capturados apenas por regiões já favorecidas (conforme B8).
- **Forças estaduais (PM e Polícia Civil) e órgãos de controle externo (Ouvidorias e Ministério Público):** instituições que se beneficiam de sinais territoriais estruturados, livres de ruído e sem dados pessoais sensíveis.

### O que muda na vida dessas pessoas
1. **Saída da invisibilidade periférica:** pequenos pontos críticos recorrentes ganham memória pública e peso coletivo, permitindo somar pequenas melhorias preventivas (como iluminação adequada em áreas de concentração noturna, medida associada por evidências empíricas à redução relevante de crimes noturnos ao ar livre quando bem priorizada — conforme B8).
2. **Educação cívica prática (fim do "jogo de empurra"):** o cidadão descobre na hora se o problema compete à Prefeitura (iluminação, poda, zeladoria, guarda municipal) ou ao Estado (policiamento ostensivo, investigação), e qual é o próximo órgão a cobrar caso o prazo de resposta vença — inclusive com base na Lei de Acesso à Informação (conforme B10).
3. **Participação sem medo de exposição:** o registro é anônimo por design, focado apenas no espaço público e protegido contra envio acidental de dados pessoais, reduzindo o medo de retaliação.
4. **Reconstrução gradual da confiança pública:** ao tornar visíveis tanto os dias sem resposta quanto o **Placar de Pequenas Vitórias** resolvidas no município, o sistema substitui o "buraco negro" dos protocolos comuns por transparência ativa.

### Escalabilidade (potencial de alcance e replicação)
O projeto foi concebido desde o início para **não ficar restrito a uma única cidade**:
- **Padrão nacional de dados:** o Back-End utiliza o **código IBGE de município**, a taxonomia de indicadores públicos agregados do **SINESP / MJSP** (conforme B10) e a matriz constitucional de competências (B1, B2, B3, B4), que se aplicam a todos os **5.570 municípios brasileiros**. O piloto é demonstrado com contexto de São Paulo, mas qualquer prefeitura, CONSEG ou comunidade local pode replicar o mesmo núcleo carregando seu recorte municipal e seus links oficiais de Ouvidoria.
- **Arquitetura replicável via API aberta:** por estruturar os sinais em formato padronizado ("de/para"), o mesmo serviço pode alimentar painéis municipais, portais comunitários e relatórios de controle social sem precisar ser reconstruído do zero.

### Como verificar se o impacto está acontecendo
O impacto esperado pode ser acompanhado por quatro indicadores objetivos (sem exigir adoção real durante o período do hackathon):
1. **Qualidade do engajamento:** proporção de sinais que evoluem de relato isolado para ponto corroborado pela comunidade e com prova concreta higienizada.
2. **Acerto no roteamento burocrático:** percentual de demandas direcionadas já na primeira tentativa ao órgão constitucionalmente competente (Município vs. Estado).
3. **Efetividade da cobrança:** redução no tempo médio de resposta após visibilidade pública/escalonamento e crescimento no número acumulado de pontos resolvidos por município.
4. **Acompanhamento territorial de médio prazo:** monitoramento dos indicadores públicos oficiais (SINESP/estaduais) no território ao longo dos trimestres seguintes, sempre respeitando a ressalva metodológica de que índices criminais sofrem influência de múltiplos fatores e não podem ser atribuídos a uma única intervenção isolada.

## 3. Como o seu projeto funciona?

**Resposta:**

### Percurso principal (do início ao fim)
1. **Escuta anônima com prova concreta opcional:** o cidadão seleciona município (IBGE), zona/bairro, categoria situacional (ex.: *iluminação pública deficiente*, *entorno escolar sem zeladoria*, *ponto de ônibus ermo*, *baixa frequência de ronda preventiva*) e turno crítico, podendo descrever brevemente o cenário urbano e anexar uma **foto do espaço público/infraestrutura** ou um **link de referência pública**.
2. **Higienização e integridade no Back-End:**
   - **PII Guardrail:** o servidor valida os campos de texto e bloqueia (`HTTP 422`) qualquer tentativa de envio de dados pessoais (como CPF, telefone ou e-mail), garantindo anonimato e conformidade.
   - **Evidence Sanitizer:** quando há foto do ambiente, o back-end valida o arquivo, **remove automaticamente metadados EXIF** (coordenadas GPS e dados do aparelho) e gera um **hash SHA-256** registrado na trilha de auditoria para garantir a integridade da prova.
3. **Motor de De/Para Institucional e Confiabilidade:**
   - Traduz o relato informal para uma taxonomia técnica padronizada e identifica automaticamente o órgão responsável (**Município** ou **Estado**), apresentando a explicação legal em linguagem acessível.
   - Agrupa sinais equivalentes na mesma região e calcula o nível de confiabilidade em camadas: `Sinal inicial` → `Corroborado pela comunidade` (via ação *"Também passo por isso"*) → `Cruzado com dado oficial` (comparação contextual com a base agregada do **SINESP/MJSP**).
4. **Régua da Burocracia ("Quem e Quando Cobrar"):**
   - Cada ponto percorre uma **máquina de estados auditável** (`Sinalizado` → `Consolidado` → `Competência mapeada` → `Prazo vencido` → `Pronto para escalonar` → `Ação registrada / Resolvido`) com contador de dias sem resposta.
   - Quando o prazo de referência vence, o motor indica automaticamente o próximo nível de escalonamento (Ouvidoria → CONSEG → Câmara Municipal → Ministério Público / pedido via LAI — Lei 12.527/2011) com links oficiais reais e permite gerar um **Dossiê Técnico de Cobrança** estruturado.
5. **Mural de Visibilidade:** exibe os pontos ativos do município, filtros por categoria/status/confiabilidade, dias sem resposta e o placar acumulado de pontos resolvidos.

### Tecnologias e decisões arquiteturais
- **Front-end em React + TypeScript (Vite), publicado na HostGator (Plano P):** escolhido pela rapidez de desenvolvimento, tipagem segura e compatibilidade total como build estático na hospedagem compartilhada da HostGator.
- **Back-end em Node.js + TypeScript, publicado no Google Cloud Run com Firestore:** conforme orientação da organização do evento (permitindo hospedar o front-end na HostGator e o back-end externamente), o Cloud Run foi escolhido porque o Plano P compartilhado da HostGator não oferece suporte a Node.js — garantindo API REST tipada, escalável e estável durante o período de avaliação, com persistência leve no Firestore (Starter Tier) e tratamento explícito de erros/estados vazios (nunca apresentando indisponibilidade de consulta como valor zero).

### Origem e tratamento dos dados
- **Dados públicos reais (sem dados pessoais):** recortes agregados de indicadores municipais de segurança pública do **SINESP / MJSP** (conforme B10) e referências reais de legislação e canais oficiais de Ouvidoria/CONSEG/MP.
- **Dados sintéticos de demonstração:** os sinais territoriais pré-carregados (no piloto de São Paulo) e eventuais imagens ilustrativas são **fictícios**, criados programaticamente para demonstrar todos os estados do motor (incluindo prazo vencido, escalonamento, corroboração e pontos resolvidos) sem expor pessoas, endereços residenciais ou ocorrências reais. Todos aparecem claramente identificados como **`DADO SINTÉTICO (DEMO)`** na interface e na API.

### O que está no escopo do MVP e limitações atuais
- **No escopo do MVP:** fluxo completo de criação de sinal anônimo, PII Guardrail, higienização de evidência (remoção de EXIF + SHA-256), motor de De/Para institucional, corroboração comunitária, cruzamento contextual com dados oficiais agregados do SINESP, régua de SLA/escalonamento, trilha de auditoria e geração do Dossiê de Cobrança.
- **Limitações atuais:** piloto focado nos canais oficiais de São Paulo (com base pronta para expansão nacional), dados comunitários sintéticos para demonstração, ausência de moderação automática por visão computacional para desfoque de rostos/placas (substituída no MVP por orientação explícita + confirmação obrigatória + remoção de EXIF) e ausência de integração direta por protocolo oficial com sistemas privados de prefeituras/polícias.

## 4. Faça o pitch do seu projeto

**Resposta:**

*(Pitch descritivo — inserir abaixo as capturas de tela reais em `docs/imagens/` após concluir a interface e o deploy, ou substituir pelo link de um vídeo de até 1 minuto e meio.)*

### O problema
No Brasil, quem mora na periferia sente na pele uma desconexão diária: o Estado administra a linha de frente policial em territórios gigantes e muitas vezes só aparece depois que o crime aconteceu; o Município está perto do cidadão, mas atua separado e sem poder de investigação; e, na passagem de bastão entre órgãos autônomos, dados críticos se perdem (conforme B1, B5 e B6). Enquanto isso, a população já relata problemas de segurança e abandono urbano todos os dias nas redes sociais — mas esses relatos morrem na informalidade, sem validação e sem retorno. Sem entender a burocracia e sem saber **quem nem quando cobrar**, o cidadão perde a confiança na política pública.

### A solução: **A Voz do Povo**
O **A Voz do Povo** transforma a voz informal do cidadão em **dado territorial confiável, transparência e cobrança cívica estruturada**:
- **O cidadão é ouvido sem medo:** registra em segundos um ponto crítico do seu bairro (iluminação, entorno escolar, ponto de ônibus ermo, ausência de ronda) com prova concreta opcional — sem nome, sem CPF e sem endereço residencial. Nosso Back-End bloqueia automaticamente dados pessoais (*PII Guardrail*), remove metadados EXIF das imagens e gera um selo de integridade **SHA-256**.
- **A burocracia vira clareza (*De/Para*):** o sistema traduz o relato informal para a linguagem técnica dos órgãos públicos, aponta imediatamente se a responsabilidade é do **Município** ou do **Estado**, agrupa confirmações da comunidade (*"Também passo por isso"*) e cruza com indicadores públicos oficiais do **SINESP**.
- **Cobrança com prazo e evidência:** se o órgão responsável não responde no prazo, o sistema mostra o próximo degrau oficial de cobrança (**Ouvidoria → CONSEG → Câmara → Ministério Público / LAI**) e gera um **Dossiê Técnico de Cobrança** pronto para protocolar.

### Por que isso importa e como escala
A criminologia mostra que grande parte das ocorrências se concentra em uma pequena fração de micro-lugares da cidade (conforme B11), e estudos da FGV comprovam que prevenção situacional bem direcionada reduz crimes quando há mapeamento integrado e transparência (conforme B8). Somando pequenas vitórias visíveis em pontos hoje ignorados, construímos segurança preventiva real e devolvemos confiança à população. Estruturado no padrão nacional **IBGE + SINESP**, o **A Voz do Povo** nasce validado no recorte de São Paulo, mas está pronto para escalar para os **5.570 municípios do Brasil**.

### Visão visual da proposta e da entrega

- **Diagrama de fluxo (Dor → Ações → Resultados):**
  `![Diagrama de arquitetura e fluxo de valor do A Voz do Povo](imagens/diagrama-a-voz-do-povo.png)` *(adicionar imagem em `docs/imagens/` antes do envio)*
- **Mural de visibilidade e placar de pequenas vitórias:**
  `![Mural territorial do A Voz do Povo](imagens/print-mural.png)` *(adicionar print real após concluir o MVP)*
- **Registro anônimo, PII Guardrail e prova concreta higienizada:**
  `![Formulário de sinalização anônima e validação de privacidade](imagens/print-registro-pii.png)` *(adicionar print real após concluir o MVP)*
- **Régua "Quem e Quando Cobrar" e Dossiê de Cobrança:**
  `![Detalhe do ponto com SLA de escalonamento e dossiê exportável](imagens/print-escalonamento-dossie.png)` *(adicionar print real após concluir o MVP)*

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
- **Onde foi utilizada:** Contexto geral da pesquisa do problema e fundamentação do tema Segurança Pública.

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
- **Onde foi utilizada:** Pergunta 2 (impacto social e escalabilidade) e Pergunta 3 (régua de escalonamento e cruzamento com dados públicos oficiais).

### B11 — The Law of Crime Concentration and the Criminology of Place

- **Autor ou instituição:** David Weisburd — *Criminology*, vol. 53, nº 2, pp. 133–157
- **Publicação:** Maio de 2015
- **Link ou identificação da fonte:** https://doi.org/10.1111/1745-9125.12070 (resumo/registro: https://www.researchgate.net/publication/276150162_THE_LAW_OF_CRIME_CONCENTRATION_AND_THE_CRIMINOLOGY_OF_PLACE)
- **Data de acesso:** 18/12/2026
- **Informação utilizada:** Evidência criminológica de que uma parcela desproporcional das ocorrências urbanas se concentra em uma pequena fração de micro-lugares (segmentos de rua/pontos específicos), fundamentando a estratégia de priorizar e resolver pontos críticos ignorados no território.
- **Onde foi utilizada:** Pergunta 1 (motivação) e Pergunta 4 (pitch).

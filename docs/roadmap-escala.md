# Roadmap de Escalonamento e Evolução com o Aumento de Usuários — A Voz do Povo

[← Apresentação do projeto](../README.md) · [Entendimento do projeto e bibliografia](perguntas-projeto.md)

Este documento detalha como o **A Voz do Povo** evolui a partir do MVP entregue no Hackathon de Natal — Papo de Dev RJ 2026 (`v2.3`) conforme cresce a base de moradores e portais comunitários — unindo **escala de alcance territorial/social** (replicação para bairros, portais, CONSEGs e os 5.570 municípios brasileiros sem refazer do zero) e **escala técnica de Back-End e infraestrutura**.

> **Transparência de escopo:** Tudo o que está listado em `v2.4`, `v3.0` e `v4.0` abaixo são **ideias e evoluções planejadas para próximas versões** conforme o crescimento de usuários (não fazem parte do escopo já implementado no MVP `v2.3`).

---

## Visão geral por patamar de usuários

| Versão | Patamar de Usuários | Foco Principal | Ganho Real para a Comunidade |
| --- | --- | --- | --- |
| **`v2.3` (Atual — MVP)** | Validação inicial / Piloto | Núcleo Back-End Zero-PII, Central de Portais, Bot Zap do Bairro (Webhook + Simulador), Lembrete Real, PWA M3 Claro/Noturno | Fluxo completo validado ponta a ponta, cobertura dinâmica dos 5.570 municípios e API stateless em produção |
| **`v2.4` (Curto prazo)** | 500 a 5.000 usuários/mês | Escala de banco, mídia segura (*auto-blur*), clusterização anti-duplicidade e catálogo IBGE completo | Resposta rápida mesmo com alto volume, zero poluição de posts repetidos e mais proteção em fotos |
| **`v3.0` (Médio prazo)** | 5.000 a 50.000 usuários/mês | **Sincronização automática do Feed do Instagram de portais parceiros** + WhatsApp oficial com áudio real + alertas PWA por bairro | Portais alimentam a timeline sem trabalho dobrado; moradores recebem avisos do trajeto sem sair do dia a dia |
| **`v4.0` (Longo prazo)** | 50.000+ usuários / Escala nacional | Mapa territorial anônimo (*k-anonymity*), API Pública Aberta + Webhooks de saída e Kit de Replicação *Config-Driven* | Replicação nacional por municípios, CONSEGs, imprensa e universidades sem reescrever o sistema |

---

## Destaque de crescimento: Sincronização Automática do Feed do Instagram (`v3.0`)

Hoje, grande parte da informação hiperlocal de segurança e transporte nasce em **páginas comunitárias de bairro no Instagram** alimentadas por seguidores. Com o aumento de usuários e parcerias com esses portais, a integração oficial via **Meta / Instagram Graph API + Webhooks** elimina o trabalho dobrado do administrador da página:

1. **Conexão voluntária e oficial (OAuth Meta Business/Creator):** o administrador de um portal comunitário parceiro (ex.: página de bairro, transporte público ou associação de pais) autoriza a leitura do seu feed público e escolhe uma regra de sincronização (ex.: publicações marcadas com hashtag comunitária como `#avozdopovo` ou categoria de utilidade pública).
2. **Ingestão automática pelo Back-End:** quando o portal publica uma foto ou notícia no feed do Instagram, o Back-End recebe o evento via Webhook/sincronização agendada, lê a legenda e o link público do post e extrai automaticamente bairro, cidade, categoria e turno.
3. **Mesma blindagem Zero-PII e Motor De/Para:** antes de entrar na timeline do **A Voz do Povo**, o conteúdo passa obrigatoriamente pelo **`PII Guardrail`** (evitando exposição de pessoas, placas ou endereços residenciais) e pelo **`Motor De/Para`** (identificando se compete ao Município ou ao Estado).
4. **Da postagem efêmera à cobrança estruturada:** o post do Instagram — que normalmente desaparece no algoritmo em 24h — ganha memória pública no **A Voz do Povo**, permite que moradores validem (**`👍 Ainda está`** × **`✅ Normalizou`**), compartilhem o nº do protocolo 156/Ouvidoria e acompanhem o **lembrete real de cobrança** até virar conquista do bairro.

---

## `v2.4` — Escala Operacional, Mídia Segura e Inteligência Anti-Duplicidade (500–5k usuários)

1. **Paginação por cursor e índices compostos no banco de dados:**
   - Evoluir a paginação atual (`limit`/`offset` sem N+1 da `v2.2`) para consultas com **índices compostos + cursor (`startAfter`)** no Firestore, mantendo tempo de resposta constante `O(pageSize)` com dezenas de milhares de registros.
   - Adicionar **contadores agregados server-side por portal e município**, mantendo a tela de Portais precisa em qualquer volume de publicações.
2. **Object Storage + CDN + *Auto-Blur* de privacidade em fotos:**
   - Migrar o armazenamento de fotos higienizadas do documento Firestore para **Cloud Storage / S3 + CDN** (mantendo no banco URL assinada + hash `SHA-256` + trilha de remoção EXIF).
   - Adicionar pipeline assíncrono de **visão computacional (*auto-blur*)** para borrar automaticamente rostos de transeuntes e placas de veículos antes da publicação.
3. **Clusterização automática de relatos duplicados:**
   - Quando vários moradores relatam o mesmo ponto crítico na mesma noite (ex.: mesmo ponto de ônibus escuro ou mesma passarela), o Back-End agrupa automaticamente os relatos semelhantes somando peso comunitário em um único card consolidado em vez de fragmentar a cobrança.
4. **Catálogo automático dos 5.570 municípios via API oficial de Localidades do IBGE:**
   - Sincronizar todos os 5.570 códigos IBGE automaticamente e permitir curadoria colaborativa (via PR/JSON) de links diretos de Ouvidorias municipais, Guardas Municipais e CONSEGs.

---

## `v3.0` — Rede Viva de Portais Parceiros, WhatsApp Oficial e Alertas de Bairro (5k–50k usuários)

1. **Sincronização automática do Feed do Instagram de portais parceiros:** detalhada na seção de destaque acima (Instagram Graph API + Webhooks + `PII Guardrail` + `Motor De/Para`).
2. **Ativação de número oficial na Meta WhatsApp Cloud API + Áudio Real:**
   - Plugar uma conta Meta Business verificada com token permanente no webhook **`GET/POST /api/webhooks/whatsapp`** (já implementado na `v2.3`).
   - Integrar transcrição automática de áudios reais (`audio/ogg` via Whisper ou Google Speech-to-Text) antes do `PII Guardrail`, mantendo o descarte absoluto do número de telefone do remetente (`senderPhoneStored: false`).
3. **Notificações anônimas por bairro/trajeto (Web Push PWA):**
   - Permitir que o morador assine anonimamente (por tópico de bairro/portal no próprio PWA, sem conta nem e-mail) alertas críticos confirmados pela comunidade no seu trajeto de trabalho ou escola e avisos de *Conquistas* resolvidas no bairro.
4. **Curadoria comunitária federada + Reputação anônima anti-boato:**
   - Moradores continuam 100% anônimos, sem login.
   - Coletivos, CONSEGs e portais parceiros verificados ganham selo de curadoria para fixar comunicados locais, consolidar protocolos coletivos e exportar relatórios mensais para reuniões comunitárias, enquanto sinais suspeitos de flood ou boato sofrem moderação comunitária por consenso.

---

## `v4.0` — Ecossistema Cívico Nacional e Replicação Sem Refazer do Zero (50k+ usuários)

1. **Mapa territorial anônimo por células/clusters (*k-anonymity*):**
   - Visualizar concentração de pontos críticos por **micro-região / raio aproximado** (nunca no endereço residencial exato), cruzando visualmente iluminação apagada, paradas de transporte e ausência de ronda com estatísticas públicas oficiais (FBSP / SINESP).
2. **API Pública Aberta e Webhooks de Saída:**
   - Disponibilizar endpoints públicos de leitura (JSON + CSV + RSS) e webhooks de saída filtrados por código IBGE para consumo por **prefeituras, Guardas Municipais, CONSEGs, Defensorias, Ministério Público, universidades e jornalismo de dados**.
3. **Kit de Replicação Cívica (*Config-Driven*):**
   - Empacotar a solução para que qualquer associação de bairro, coletivo local ou prefeitura brasileira configure seu próprio recorte territorial (município IBGE, portais locais e links oficiais de Ouvidoria) via arquivo declarativo sem reescrever o código-fonte.

---

## Princípios inegociáveis em todas as versões

- **Zero-PII por padrão:** nunca exigir cadastro de moradores e nunca armazenar CPF, telefone, e-mail, IP bruto ou número de WhatsApp do denunciante.
- **Honestidade institucional:** nunca simular encaminhamento automático para órgãos públicos fechados; todo lembrete de cobrança permanece baseado em protocolos reais confirmados pela comunidade.
- **Segurança em emergências:** reforçar sempre que o canal é comunitário e preventivo, redirecionando ocorrências em andamento para **190 / 180 / 181 / 192 / 193**.

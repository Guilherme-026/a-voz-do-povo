# Roadmap de Escalonamento — A Voz do Povo

[← Apresentação do projeto](../README.md) · [Entendimento do projeto e bibliografia](perguntas-projeto.md)

Este documento detalha como o **A Voz do Povo** evolui a partir do MVP entregue no Hackathon de Natal — Papo de Dev RJ 2026 (`v2.3`) tanto em **potencial de alcance territorial/social** (replicação para bairros, portais, CONSEGs e os 5.570 municípios brasileiros sem refazer do zero) quanto em **escala técnica de Back-End e infraestrutura**.

> **Transparência de escopo:** Tudo o que está listado em `v2.4`, `v3.0` e `v4.0` abaixo são **evoluções planejadas para próximas versões** (não fazem parte do escopo entregue no MVP `v2.3`).

---

## Linha do tempo de versões

| Versão | Horizonte | Foco Principal | Resultado esperado |
| --- | --- | --- | --- |
| **`v2.3` (Atual — MVP)** | Entregue no Hackathon | Núcleo Back-End Zero-PII, Central de Portais, Bot Zap do Bairro (Webhook + Simulador), Lembrete Real, PWA M3 Claro/Noturno | Fluxo completo validado ponta a ponta, cobertura dinâmica dos 5.570 municípios e API stateless em produção |
| **`v2.4` (Curto prazo)** | 30 dias | Escala de dados, mídia e performance de leitura | Leituras em tempo constante `O(pageSize)`, mídias em Object Storage + *auto-blur* e catálogo completo IBGE |
| **`v3.0` (Médio prazo)** | 60–90 dias | Rede viva de Portais Parceiros (WhatsApp oficial + Instagram) | Ingestão automática sem atrito via WhatsApp oficial com áudio real e sincronização de portais parceiros |
| **`v4.0` (Longo prazo)** | 6+ meses | Ecossistema cívico nacional, mapa por clusters e kit replicável | Replicação *white-label* por municípios/CONSEGs, mapa anônimo por células e API aberta de leitura |

---

## `v2.4` — Escala Operacional, Mídia Segura e Catálogo Nacional Completo (30 dias)

1. **Paginação por cursor e índices compostos no banco de dados:**
   - Evoluir a paginação atual (`limit`/`offset` sem N+1 da `v2.2`) para consultas com **índices compostos + cursor (`startAfter`)** no Firestore, garantindo tempo de resposta constante mesmo com dezenas de milhares de publicações acumuladas.
   - Adicionar **contadores agregados server-side por portal e município** (coleção de métricas pré-calculadas), removendo a dependência da página carregada na tela de Portais.
2. **Object Storage + CDN + *Auto-Blur* de privacidade em fotos:**
   - Migrar o armazenamento de imagens higienizadas do documento Firestore para **Cloud Storage / S3 + CDN** (mantendo no banco apenas URL assinada + hash `SHA-256` + log de remoção EXIF).
   - Adicionar pipeline assíncrono de **visão computacional (*auto-blur*)** para borrar automaticamente rostos de transeuntes e placas de veículos antes da publicação, somando-se à remoção de EXIF/GPS já ativa no MVP.
3. **Catálogo completo via API oficial de Localidades do IBGE (5.570 municípios):**
   - Substituir o catálogo estático de 14 cidades + fallback manual pela sincronização automática dos **5.570 códigos IBGE**, enriquecida por curadoria aberta (via PR/JSON) de links diretos de Ouvidorias municipais, Guardas Municipais e CONSEGs.

---

## `v3.0` — WhatsApp Oficial em Produção e Ponte com Portais do Instagram (60–90 dias)

1. **Ativação de número oficial na Meta WhatsApp Cloud API + Áudio Real:**
   - Conectar uma conta Meta Business verificada e token permanente ao webhook **`GET/POST /api/webhooks/whatsapp`** (já estruturado no padrão oficial da Meta na `v2.3`).
   - Integrar transcrição automática de áudios de voz (`audio/ogg` via Whisper ou Google Speech-to-Text) antes de encaminhar o texto para o mesmo pipeline **`PII Guardrail` → `Motor De/Para` → Publicação anônima**, mantendo o descarte absoluto do número de telefone do cidadão (`senderPhoneStored: false`).
2. **Integração com Portais Comunitários Parceiros (Instagram Graph API / Webhooks):**
   - Permitir que páginas comunitárias parceiras (bairros, transporte público, associações de pais) autorizem via OAuth oficial a sincronização de publicações marcadas como utilidade pública diretamente na timeline do **A Voz do Povo**.
   - Toda postagem sincronizada passa obrigatoriamente pelo `PII Guardrail` e pelo `Motor De/Para`, evitando boatos e exposição de pessoas.
3. **Curadoria comunitária federada (sem login obrigatório para moradores):**
   - Moradores continuam publicando e confirmando **100% anonimamente**.
   - Coletivos e portais parceiros verificados ganham um painel leve para fixar comunicados locais, atualizar protocolos coletivos e exportar relatórios mensais prontos para reuniões do **CONSEG** e audiências públicas.

---

## `v4.0` — Ecossistema Cívico Nacional e Replicação Sem Refazer do Zero (6+ meses)

1. **Mapa territorial anônimo por células/clusters (*k-anonymity*):**
   - Exibir concentração de pontos críticos por **micro-região / raio aproximado** (nunca no endereço residencial exato), permitindo cruzar visualmente iluminação apagada, paradas de transporte e ausência de ronda com indicadores públicos oficiais (FBSP / SINESP).
2. **API Pública Aberta e Webhooks de Saída:**
   - Disponibilizar endpoints públicos de leitura (JSON + CSV + RSS) e webhooks de saída filtrados por código IBGE para consumo por **prefeituras, Guardas Municipais, CONSEGs, Defensorias, Ministério Público, universidades e jornalismo de dados**.
3. **Kit de Replicação Cívica (*Config-Driven*):**
   - Empacotar o projeto para que qualquer associação de bairro, ONG ou prefeitura brasileira suba sua instância ou recorte regional apenas configurando um arquivo declarativo de território (município IBGE, portais locais e canais de Ouvidoria), preservando o mesmo motor **Zero-PII + De/Para + Lembrete Real** sem precisar reescrever o sistema.

---

## Princípios inegociáveis em todas as versões

- **Zero-PII por padrão:** nunca exigir cadastro de moradores e nunca armazenar CPF, telefone, e-mail, IP bruto ou número de WhatsApp do denunciante.
- **Honestidade institucional:** nunca simular encaminhamento automático para órgãos públicos fechados; todo lembrete de cobrança permanece baseado em protocolos reais confirmados pela comunidade.
- **Segurança em emergências:** reforçar sempre que o canal é comunitário e preventivo, redirecionando ocorrências em andamento para **190 / 180 / 181 / 192 / 193**.

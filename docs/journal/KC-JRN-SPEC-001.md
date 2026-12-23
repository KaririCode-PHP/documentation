# KC-JRN-SPEC-001 · Jornadas de System Design no KaririCode Journal

**Versão:** 0.4.0 · **Status:** no portal em EN e PT-BR: o tutorial, os projetos para rodar e os episódios, com navegação entre capítulos; cliente do E02 e D-01 decididos com a coleta KC-JRN-EXP-002; hub de jornadas em página própria ainda proposto · **Data:** 23/12/2026
**Escopo:** padrão editorial, experiência navegável, contrato de evidência e integração com o portal. Não altera ARFA, a especificação central do KaririCode ou a API do Framework.

## 1. Decisão

O Journal publica **jornadas de um sistema de negócio e episódios de decisão**. Uma jornada acompanha o mesmo sistema enquanto novos requisitos e falhas aparecem. Um episódio também é útil isoladamente: restaura o contexto, propõe uma escolha, demonstra as consequências e leva ao PHP executável. O mesmo episódio aparece no mapa da jornada e no índice por problema; não há duas cópias.

**Promessa ao leitor:** “Escolha o que você faria, veja o sistema reagir, confira o código e saiba quando faria diferente.”

**Não objetivos:** curso enciclopédico, cópia do layout ou do currículo da referência, laboratório público que executa PHP arbitrário, cadastro para ler, elementos animados só para decorar, promoção sem prova, repositório novo ou biblioteca nova para publicar o piloto.

| Escolha | Alternativa considerada | Justificativa e custo |
|---|---|---|
| Jornada por objetivo de negócio | Trilha por nome de biblioteca ou padrão | Mantém a intenção enquanto tecnologia e requisitos mudam. Exige manter a continuidade das invariantes. |
| Acesso direto por sintoma | Navegação exclusivamente sequencial | Quem procura uma falha não é obrigado a ler capítulos anteriores. Cada episódio ganha um resumo de entrada. |
| Issues e incidentes como pistas | Tomar relato como diagnóstico ou inventar problema para uma feature | Reduz falsos problemas. Custa reproduzir e registrar versões; ausência de reprodução vira hipótese, não denúncia. |
| Escolha, observação e transferência | Animação narrada sem decisão | O leitor precisa prever e rever a explicação. O dado de interesse é entendimento em caso novo, não cliques. |
| Comparar políticas concorrentes no mesmo núcleo | Mudar stack, banco e regra ao mesmo tempo | Atribui resultado à decisão testada, não a variáveis misturadas. Não mede superioridade entre frameworks. |
| HTML estático, SVG existente e melhoria progressiva | SPA separada ou execução de código no navegador | Preserva URLs, SEO, leitura sem JS e operação na hospedagem atual. A experiência não deve fingir que o JavaScript executa PHP. |
| Só animar mudanças de estado relevantes | Animação em todos os blocos | O movimento deve explicar ordem, perda, espera ou concorrência. Tabela e prosa continuam a explicar o mesmo resultado sem movimento. |
| Referenciar código e resultados em revisão imutável | Copiar snippets e números à mão | Permite reproduzir e identificar conteúdo obsoleto. Exige nova revisão quando fixture, código ou resultado mudam. |
| Framework em código, EIP na explicação | Impor filas ou criar abstrações para ilustrar conceitos | O KaririCode compõe o fluxo; os padrões nomeiam decisões já justificadas. Uma configuração mais simples pode vencer. |

## 2. Vocabulário e unidade editorial

- **Problema:** sintoma buscável, em linguagem de operação, p.ex. “o pedido gravou e a resposta se perdeu”.
- **Regra de negócio:** comportamento que não pode ser quebrado, escrito como condição verificável.
- **Jornada:** objetivo, sistema, contrato de entrada, mapa de episódios e critérios de conclusão.
- **Episódio:** uma decisão com condições de entrada, opções, cenários, oráculo, recomendação e limite.
- **Cena:** estado observável e transição. O que chegou, o que ficou durável e o que o cliente viu são planos diferentes.
- **Simulação:** modelo visual didático, com entradas declaradas; não executa o PHP do laboratório.
- **Resultado funcional:** teste observou uma propriedade num ambiente delimitado.
- **Benchmark:** medição comparativa com protocolo, requisitos equivalentes, unidade, amostras e incerteza. Não usar o termo para contagem de testes.

### Roteiro obrigatório de um episódio

1. **Situação:** quem precisa agir, sintoma, consequência e resultado esperado. Explicar a regra antes de dar nome ao padrão.
2. **Previsão:** pedir uma escolha realista. A opção errada deve ser plausível, nunca uma caricatura.
3. **Experimento:** mudar uma condição por vez, tornar estado durável e resposta observáveis, oferecer ao menos um caso de falha quando relevante.
4. **Implementação:** apontar revisão e arquivo; mostrar a menor diferença de PHP que muda o comportamento. Separar código de aplicação, composição pelo Framework e infraestrutura.
5. **Decisão:** dizer o que passou, recomendação condicional e o que não foi medido. Terminar com uma condição nova para o leitor aplicar o raciocínio.

A prosa dá contexto; números e código recebem links para auditoria. Frases curtas, terminologia introduzida quando necessária. “Recebeu 409” não substitui “não recuperou o recibo”. Localização PT-BR/EN usa identificadores semânticos iguais, mas tradução natural. Não publicar idioma alternativo vazio.

## 3. Experiência, URLs e estados

**Hub:** entrada “Seguir uma jornada” e entrada “Encontrar meu problema”. Exemplo proposto: `/pt-br/journal/jornadas/` e `/journal/journeys/`. Cada mapa lista o que o leitor sabe ao começar e o que pode decidir ao terminar. Busca indexa sintoma, situação e conceito, com rótulos humanos. Situação atual: o índice do Journal mantém juntos os episódios de cada jornada e busca por sintoma; o hub em página própria não existe, e os episódios usam as rotas de artigo (`/journal/<slug>/` e `/pt-br/journal/<slug>/`).

**Episódio:** rota por slug editorial estável, com anterior/próximo e retorno ao mapa; o índice de problemas referencia a mesma URL. URL compartilhada abre episódio/cena válidos. Estado efêmero da simulação não substitui o texto e não depende de conta. Slugs antigos permanecem válidos por alias/redirect; locale tem canonical próprio e alternates quando há par real.

**Layout:** no desktop, cena e explicação próximas; no celular, contexto curto, escolha, cena e explicação nesta ordem. Controles mínimos: anterior/próximo, simular/repetir, pausa quando houver reprodução contínua. A cena revela o estado persistido e a resposta separadamente. O leitor encontra “Ver o PHP” e “Rodar o laboratório” no mesmo episódio.

**Acessibilidade:** navegação integral por teclado, foco visível, nomes de controles, não depender de cor ou animação, respeitar movimento reduzido, sem autoplay ao entrar, versão textual com JS desativado e sem largura mínima que cause rolagem horizontal. Usar WCAG 2.2 AA como objetivo de verificação, não como selo automático. Ícones rotulados; fluxo e resultados devem ser legíveis sem SVG.

**Princípio editorial:** nem toda cena precisa virar componente novo. Experimentar com o player existente; só evoluir seu contrato após demonstrar uma necessidade em mais de uma jornada.

## 4. Contrato de conteúdo e rastreabilidade

Separação de responsabilidades:

| Camada | Guarda | Não guarda |
|---|---|---|
| **Examples** | implementações, locks, fixtures, execução, oráculo e testes | texto promocional ou dados de produção |
| **Documentation** | protocolo versionado, decisão, metadados, origem e evidências brutas (ou links perenes) | uma segunda cópia do código executável |
| **Journal** | narrativa, interação, resumo de resultados e links para código/evidência | resultado inventado pela animação ou métricas manuais sem origem |

Campos do manifesto (`schemaVersion` 0.1), conferidos por `verifyJourneyManifest` em `journal-journey.mjs`:

- **Raiz:** `schemaVersion`, `sourceRevision` (commit do Examples, 40 hex) e `protocol`, com `path`, `sha256` e `record` (o arquivo em que o executor gravou o SHA do protocolo usado na coleta).
- **`journey`:** `id`, `businessGoal` e `invariants[]`.
- **Por episódio:** `id`; `localeSlugs` e `symptoms`, ambos por idioma (`en` e `pt-BR`); `requires[]`; `entryState`; `episodeDecision`; `cases[]`, com os IDs de caso do protocolo; `invariants[]`, subconjunto das invariantes da jornada; `codeRef`; `evidenceRef`; `limitations[]`.

A ordem do array é a ordem de leitura: um episódio só exige episódios anteriores. `codeRef` e `evidenceRef` apontam para a `sourceRevision`, com caminho sem segmentos `.` ou `..`. Opções, oráculo e recomendação de cada episódio ficam no JSON da história no Examples (`journal/*.json`), que o portal renderiza; o manifesto aponta para a evidência e não duplica esse conteúdo.

A evidência é identificada pela revisão (`sourceRevision`), pelo SHA do protocolo (`protocol.sha256`, conferido contra o arquivo e contra `protocol.record`) e pela identidade do caso (`cases[]`, conferida contra as linhas do JSONL). As linhas não trazem identificador de execução: a execução é o próprio arquivo, e a segunda coleta (`jornada-repeticao.jsonl`) é idêntica. Simulação declara cenário e aponta quais etapas são ilustrativas. Cenas não executam regras de negócio: interpretam estados e evidências.

**Invariantes da série:** IDs e slugs são únicos por idioma; as referências entre episódios formam grafo acíclico e seguem a ordem do array; toda invariante da jornada é exercitada por algum episódio; todo episódio define entrada independente; todo caso citado está pré-registrado no protocolo e tem linhas `observed_as_expected` na evidência; todo arquivo citado existe na revisão; escolhas ainda não executadas recebem status explícito; nenhum agregado implica representatividade de produção. Os testes unitários conferem a estrutura sem rede. O prebuild (`scripts/journal.mjs`) busca a `sourceRevision` e confere arquivos, protocolo e casos antes de gerar o Journal. Atalhos para episódio dependem do hub, ainda não implementado.

**Rastreio de issues:** link, versão do relato, comportamento observado, regra comprovada ou inferida, como reproduzir em versão relevante e classificação (defeito, configuração/uso, documentação, comportamento deliberado, já corrigido ou não reproduzido). Anonimizar fixtures; não copiar dados pessoais ou logs sensíveis. Mesmo quando a pilha é concorrente, não atribuir à biblioteca um defeito reproduzido apenas no código de aplicação. O piloto desta proposta usa o caso corporativo e o laboratório já existentes; não é uma alegação nova sobre um issue de concorrente.

## 5. Jornada piloto e formalização do domínio

**J01: Confirmar um pedido sem perder seu recibo.** Um provedor já confirmou o pagamento fictício. O sistema aplica a confirmação; não captura dinheiro.

| Episódio | Escolha | Resultado verificável |
|---|---|---|
| E01 · Da confirmação ao recibo | Em que momento podemos emitir o recibo? | Pedido pendente → pago; estoque 5 → 3; um recibo e um registro de saída; HTTP 201. |
| E02 · Gravou, mas não respondeu | Rejeitar, devolver o mesmo recibo ou encaminhar para consulta? | É possível preservar o estado sem recuperar o recibo. Diferenciar o canal de recuperação. |
| E03 · Mesma operação, outro conteúdo | É nova intenção ou retry? | Mudança de valor, moeda, pedido ou segundo pagamento gera conflito sem alterações: HTTP 422 (D-01). |

**Identidade:** `k = (loja, provedor, id_pagamento, operação)`; o ID de entrega não participa. **Intenção do pagamento na fixture:** `p = (pedido, centavos, moeda)`. Armazenamento abstrato `S = (pedidos, estoque, recibos, outbox)`. Um evento em outbox significa registro, não entrega ao broker.

Para a transição `T(S, k, p)`:

- **Aceitar:** se a confirmação for elegível e inédita, aplicar exatamente uma baixa de duas unidades e criar exatamente um recibo e um registro de saída na mesma transação.
- **Repetir:** se existe recibo para `k` e a intenção coincide, `S' = S`; o modo de resposta depende da alternativa.
- **Conflitar:** se a mesma identidade referir-se a outra intenção, ou houver outro pagamento para o pedido já confirmado, `S' = S` e HTTP 422 `conflicting_confirmation` (D-01).
- **Queda pré-commit:** estado durável não muda; retry válido pode concluir como primeira aceitação.
- **Queda pós-commit e pré-resposta:** estado durável já mudou; retry não altera o estado nem cria outro recibo.
- **Sobreposição local:** dois PIDs distintos alcançam a barreira antes de liberar a primeira transação; só uma aceitação. Não equivale a certificação distribuída.

**Cliente do E02 (decidido na 0.3.0).** Quem chama o endpoint é o serviço de checkout ou de integração de pagamentos do próprio lojista. Ele já recebeu a confirmação do provedor, precisa do recibo para seguir (mostrar ao comprador, notificar) e repete o POST com outro `event_id` depois de um timeout. O webhook do provedor não chama este endpoint: um receptor de webhook responde 2xx ao provedor logo depois de gravar a mensagem e processa depois, como a Stripe recomenda. Assim, o reenvio que um 4xx provoca em remetentes de webhook (a Stripe reenvia por até três dias em produção) fica fora deste endpoint. Com esse cliente, o critério do E02 continua sendo recuperar o recibo no mesmo canal, e a recomendação continua sendo B. O protocolo KC-JRN-EXP-002 registra esse cliente no campo `caller`.

**D-01 · código do conflito (decidido na 0.3.0): 422.** Mesma identidade com outra intenção, ou segundo pagamento para o pedido já pago, responde 422 `conflicting_confirmation`, sem alterar o estado. O RFC 9110 admite os dois códigos: o 409 descreve um conflito com o estado atual que o usuário talvez resolva e reenvie; o 422, um conteúdo entendido cujas instruções não podem ser processadas. O desempate vem do draft-ietf-httpapi-idempotency-key-header-08, que usa 422 para chave reaproveitada com outro conteúdo e reserva o 409 para requisição original ainda em andamento, que o cliente repete depois. Aqui o `payment_id` faz o papel dessa chave, e reenviar o mesmo conteúdo nunca vai dar certo: a confirmação original é definitiva, e uma correção legítima é outra operação. Regra para o cliente: 2xx é concluído; 409 ou 503 com `Retry-After` é tentar depois; 422 é não reenviar o mesmo conteúdo e escalar. O draft ainda não é RFC, e a chave aqui vai no corpo, não no header `Idempotency-Key`: a decisão alinha o vocabulário, não declara conformidade. Consequência para as alternativas: o 409 `already_confirmed` de A e C diz "tente depois" para uma operação já concluída, mais um motivo para B. Fora do laboratório, `starter/postgres` no Examples ainda responde 409 a uma chave reaproveitada com outro conteúdo; alinhá-lo é uma mudança separada.

**Escolha de implementação:** reutilizar caso de uso e lock do checkout com Framework 6.1.0. HTTP entra pelo router/kernel; a política de retorno não invade a regra; read-only no CLI não altera a confirmação; SQLite garante a transação nas condições testadas. A comparação controla exatamente o que muda: política de retorno na repetição ou consulta do operador. O adaptador comparativo é restrito ao harness.

## 6. Experimentos e regras de julgamento

### X01 · Correção e recuperação (executado)

Duas coletas, cada uma com o protocolo congelado por SHA-256 e versionado antes da coleta válida. A [KC-JRN-EXP-001](https://github.com/KaririCode-PHP/examples/blob/eeffcabd2ea3844e9c468ab4962eac71e31e39d8/field-guide/labs/checkout-recovery/protocolo.json) (`543eb7b1…`, revisão `eeffcab`) respondia 409 ao conflito. A [KC-JRN-EXP-002](https://github.com/KaririCode-PHP/examples/blob/6f16e0e7ba3b87fc09767a0450154bf1755b0caa/field-guide/labs/checkout-recovery/protocolo-002.json) (`60ad6e5a…`, revisão `6f16e0e`) registra o cliente do E02 e pré-registra o 422 da D-01. Trocando 422 por 409 nas linhas de `different_intent`, o JSONL da EXP-002 fica idêntico ao da EXP-001: só o código do conflito mudou. A ficha da jornada aponta para a EXP-002. Três alternativas × cinco cenários. O controle A rejeita repetição já aplicada sem recuperar no fluxo; B devolve HTTP 200 e recibo original; C rejeita repetição e permite recuperar o recibo com o CLI do operador local. A e C compartilham a resposta pública: a diferença é o fluxo operacional, não outro algoritmo de escrita.

Objetivo obrigatório do piloto: **recuperação automática no mesmo canal, sem segundo lançamento**. Se for eliminado, a recomendação muda. Com recuperação em nível de operador, C é viável dentro do laboratório; não é equivalente a B para o cliente HTTP. Contabilizar passos de protocolo não é provar menor latência. Congelar contrato e validar estado após cada caso evita que HTTP 200 sozinho passe no teste.

### X02 · Controle de regressão do exemplo (executado)

Reexecutar o contrato anterior de seis cenários, sem a política comparativa, no adaptador KaririCode original. Se houver falha, não avançar com o piloto; o novo episódio não pode perder as garantias do anterior. Guardar também o teste de timeout de bloqueio isolado quando disponível. Este controle não compara stacks. Na EXP-002, o contrato executado é o KC-EX-R03 0.2.0 (`contract-v2.json`, `24782da3…`), igual ao 0.1.0 exceto pelo status do P04 (422); os seis casos passaram, e o bloqueio continuou respondendo 503 com `Retry-After: 1`. O `contract.json` 0.1.0 fica preservado byte a byte como registro da Rodada 3.

### X03 · Integridade do padrão editorial (executado no Documentation)

O README de resultados fixado em `eeffcab` cita um `validacao.log` que nunca foi publicado, e o validador do pacote piloto não está em nenhum repositório. A verificação passou a morar aqui. Os testes de `journal-journey.test.mjs` rodam sem rede e rejeitam: referência a episódio inexistente, ciclo, episódio fora da ordem de `requires`, `requires` ausente, slug duplicado, evidência presa a branch, caminho com `..`, invariante sem episódio, invariante desconhecida, caso fora do protocolo, caso sem linha na evidência, linha que não foi `observed_as_expected`, arquivo inexistente na revisão e protocolo com SHA divergente. O prebuild repete as checagens de evidência contra a `sourceRevision` real antes de gerar o Journal, e o build falha se algo divergir. Um linter não decide se o texto é claro ou a evidência é suficiente.

### X04 · Usabilidade e transferência (protocolo, não executado com pessoas)

Após homologar o preview, convidar devs PHP que não participaram do projeto (preferencialmente dois por perfil junior/pleno/sênior). Dar tarefas, não instruções: abrir caminho pelo sintoma sem passar pelo primeiro capítulo; prever o que sucede após a queda; localizar a regra no código e distinguir de validação/HTTP; aplicar o raciocínio a um evento duplicado com ID de entrega novo. Não soprar a resposta. Registrar primeiro clique, conclusão sem ajuda, retrabalho, tempo, explicação e o que não entendeu, com consentimento, sem gravar dados desnecessários. Referência inicial de triagem: 5 de 6 encontram o episódio e 4 de 6 explicam a transferência; não são inferência populacional. Se testar texto versus animação, alternar ordem/opções entre participantes, usar casos paralelos e não usar o mesmo gabarito duas vezes. Resultados reportados por participante/caso, sem chamar amostra pequena de efeito comprovado.

### X05 · Desempenho de alternativas elegíveis (protocolo, não executado)

Só compare alternativas com o mesmo requisito funcional. Se o objetivo é recuperação automática, A/C como estão não concorrem. Uma alternativa adicional plausível é POST + consulta HTTP autenticada e vinculada à mesma operação; primeiro provar equivalência e validar autorização. Para medir: fixar versões e recursos; misturar novos pedidos e retries com taxas declaradas; usar base limpa por rodada, aquecimento documentado, blocos pareados com ordem alternada e repetições em processo/máquina controlados. Medir p95/p99 até obter recibo válido, sucesso e falhas, requisições por recuperação, CPU e contenção. Contar chegadas não iniciadas se a carga for aberta. Pré-fixar duração, amostras e limiares conforme objetivo operacional; publicar raw e efeitos por rodada; não descartar dados inconvenientes. Não há número de vazão neste piloto.

## 7. Publicação e governança

1. **Entrada:** ficha de origem, objetivo de negócio e hipóteses congeladas.
2. **Laboratório:** fixtures fictícias, lock, comandos, invariantes e controle negativo.
3. **Redação:** fatos e limites revisados; comparar de maneira justa. PT-BR/EN só liberados quando ambos estiverem completos.
4. **Build:** validar schema, referências, links, comandos, publicação/versionamento; rodar navegação, teclado, celular, movimento reduzido e JS desligado. Separar teste de navegador e validação de compreensão por pessoas.
5. **Adoção:** aprovar piloto com leitores antes de expandir. Evoluir manifesto compatível antes de romper schemas/rotas. Usar os gates já aplicáveis de Examples/Documentation e do DevKit; não declarar conformidade de perfil de componente num laboratório.
6. **Operação:** integração via revisão de PR separada. Publicação exige build verificado, aprovação, envio pela Hostinger MCP e smoke das rotas com `scripts/journal-live-smoke.mjs`.

**Pronto para integrar** não significa **no ar**. Para promoção no menu, as duas entradas e os episódios precisam responder corretamente, com os links do código e feedback da navegação verificados. Se o primeiro leitor entende o resultado mas não encontra o PHP, corrigir a experiência antes de acrescentar outro capítulo.

## Artefatos do piloto

- [Ficha dos três episódios](checkout-journey.json)
- [Resultado da EXP-002, comandos e escopo](https://github.com/KaririCode-PHP/examples/blob/6f16e0e7ba3b87fc09767a0450154bf1755b0caa/field-guide/labs/checkout-recovery/results/journal-journey-002/README.pt-BR.md)
- [Casos brutos da EXP-002](https://github.com/KaririCode-PHP/examples/blob/6f16e0e7ba3b87fc09767a0450154bf1755b0caa/field-guide/labs/checkout-recovery/results/journal-journey-002/jornada.jsonl)
- [Resultado da EXP-001](https://github.com/KaririCode-PHP/examples/blob/eeffcabd2ea3844e9c468ab4962eac71e31e39d8/field-guide/labs/checkout-recovery/results/journal-journey/README.pt-BR.md) e [casos brutos](https://github.com/KaririCode-PHP/examples/blob/eeffcabd2ea3844e9c468ab4962eac71e31e39d8/field-guide/labs/checkout-recovery/results/journal-journey/jornada.jsonl), com o conflito em 409

## Admissão de todos os artigos

O [manifesto dos casos do Field Guide](field-guide-journeys.json) classifica Compra, Telemetria e Workspace como casos independentes de decisão. Eles não usam artificialmente o mesmo sistema do checkout de confirmações. Um caso de decisão exige problema, previsão, evidência do comportamento testado e o limite da recomendação. Uma alternativa hipotética fica identificada como não medida. A animação não substitui o PHP, os testes ou a revisão editorial.

O portal admite apenas episódios reconhecidos e renderizados em ambos os idiomas. Os três capítulos do checkout usam as mesmas referências de laboratório, entradas locais e URLs estáveis. A navegação não aponta para artigos que o catálogo não gerou.

## Tutoriais, projetos e esqueletos

O índice abre com o que se constrói e com o que se roda, antes dos problemas. As três partes vêm do mesmo commit do Examples, e o prebuild as grava em `generated-tutorials.json`:

- **Tutorial:** o Examples exporta a página da aplicação e cada capítulo como blocos (texto, comando com a saída, arquivo, alteração). A CI de lá escreve a aplicação a partir do texto, compara cada resposta e confere que o resultado é `06-bookshop`. O portal exige as duas línguas com os mesmos capítulos, passos e códigos de saída, URLs próprias, links que resolvem e fonte no commit fixado. Rotas: `/journal/bookshop/` e `/journal/bookshop/<capítulo>/`, com par em `/pt-br/`.
- **Projetos:** [`runnable.json`](runnable.json) traz título, resumo, requisitos e comandos. Um comando que não é uma linha do README do projeto naquele commit interrompe o build.
- **Esqueletos:** os números vêm da tabela de `labs/ecosystem-integration/skeletons`, com data e versões. O texto da página inicial calcula a diferença a partir deles, e o build para se ela deixar de existir.

A página inicial não tem exemplo próprio: os primeiros passos, as cinco situações da livraria e os geradores são blocos gravados do tutorial, pedidos por capítulo, tipo e trecho (`recorded()`). Se o bloco some ou deixa de ser único, o build para.

## Referências de desenho

- [Designed to Scale](https://designed-to-scale.vercel.app/): referência de navegação por cenas, não fonte dos casos ou identidade do Journal.
- [Checkout Recovery do KaririCode](https://github.com/KaririCode-PHP/examples/tree/main/field-guide/labs/checkout-recovery): caso e implementação pública de origem.
- [Idempotent Receiver](https://www.enterpriseintegrationpatterns.com/patterns/messaging/IdempotentReceiver.html): vocabulário para entregas repetidas, não solução automática da regra de negócio.
- [Stripe: tratamento de eventos duplicados](https://docs.stripe.com/webhooks#handle-duplicate-events): evidência pública da classe de problema; não descreve a execução deste piloto.
- [Stripe: reenvio automático](https://docs.stripe.com/webhooks#automatic-retries): respostas 4xx contam como entrega falha, e o reenvio dura até três dias em produção.
- [draft-ietf-httpapi-idempotency-key-header-08](https://www.ietf.org/archive/id/draft-ietf-httpapi-idempotency-key-header-08.html): rascunho do IETF; 422 para chave reaproveitada com outro conteúdo e 409 para requisição original ainda em andamento.
- [RFC 9110, §15.5.10 (409) e §15.5.21 (422)](https://www.rfc-editor.org/rfc/rfc9110.html#section-15.5.10): semântica dos dois códigos considerados na D-01.
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/): referência de critérios de acessibilidade.

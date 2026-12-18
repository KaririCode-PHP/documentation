# KC-EX-TEL-01 · A telemetria já cobre a leitura atrasada

**Decisão:** não abrir outro exemplo de telemetria nem mexer no núcleo para a recuperação por sequência. O Field Guide já demonstra esse comportamento e tem testes de persistência entre chamadas do CLI. O teste deste registro é uma checagem diagnóstica do material existente, não uma nova API.

## O que provei

Executei nove leituras no CLI real. Cada chamada encerrou seu processo; a próxima inicializou a aplicação novamente e abriu o mesmo banco. Depois de cada chamada, uma conexão SQLite separada verificou a sequência, temperatura, estado térmico e lista de alertas. Usei PHP 8.4.28:

| Base | Revisão | Framework |
| --- | --- | --- |
| Examples main | `7c1ba7f8f6b5dc83f911b121f7bf49df7a378519` | 4.4.0 |
| Candidato [Examples #54](https://github.com/KaririCode-PHP/examples/pull/54) | `af51b8e9aa50aa8abd383b80f219b1397f26b97c` | 6.1.0 |

A suíte já existente do Field Guide passou nas duas bases. O teste diagnóstico
também produziu as mesmas nove respostas e estados persistidos em ambas.

| Entrada | Decisão | Última leitura consecutiva | Alertas persistidos |
| --- | --- | ---: | --- |
| 1 a 79,5 °C | `recorded` | 1 | nenhum |
| 2 a 80,1 °C | `alert` | 2 | 2 |
| 4 a 81,2 °C, enviada duas vezes antes da 3 | `gap` nas duas | 2 | 2 |
| 3 a 79,0 °C | `recorded` | 3 | 2 |
| 4 a 81,2 °C, agora reenviada | `alert` | 4 | 2 e 4 |
| 4 idêntica, 4 com valor diferente, 3 antiga | `duplicate`, `conflict`, `stale` | 4 | 2 e 4 |

O caso tem um efeito visível: a leitura atrasada mostra que o forno esfriou
antes de esquentar novamente. Se a origem não reenviar a 4, o exemplo não a
recupera sozinho; ele não mantém um buffer da leitura rejeitada. O cursor
representa **a última leitura consecutiva gravada**, não a maior recebida.

## Uma ressalva importante para quem integra

O CLI retorna `ok: true` também para `gap`. Significa que a entrada foi
processada e recebeu uma decisão, **não** que a leitura foi gravada ou que uma
fila deve confirmar a mensagem. Um adaptador real precisa interpretar
`status` e definir a política de reenvio. O presente exemplo não autentica
sensores, não envia ACK por rede e não promete entrega de alertas entre sistemas.

Esse é um caso de **ordem por sequência**. Não é ordenação por horário de
medição, janelas de evento ou tolerância em minutos. O [guia do Apache Beam](https://beam.apache.org/documentation/programming-guide/#watermarks-and-late-data)
é uma referência para essa outra classe de problema, não um concorrente
medido neste teste. Também não se simulou queda abrupta neste probe: a suíte
original tem um teste separado para falha transacional de gravação do alerta.

## Evidência e reprodução

- [Guia de telemetria existente, na revisão testada](https://github.com/KaririCode-PHP/examples/blob/7c1ba7f8f6b5dc83f911b121f7bf49df7a378519/field-guide/articles/telemetry.md).
- [Teste CLI existente](https://github.com/KaririCode-PHP/examples/blob/7c1ba7f8f6b5dc83f911b121f7bf49df7a378519/field-guide/tests/telemetry-cli.php).
- [Script, contrato e saídas (JSONL)](evidence/telemetry-triage/) ficam arquivados nesta revisão da Documentation.
- O pacote traz `probe.php`, `contract.json` e os JSONL. Instale as dependências
  travadas no `field-guide` de um clone de Examples e rode
  `php probe.php /caminho/para/examples` a partir do pacote.
- Um controle negativo local trocou a decisão `gap` por aceitação e mostrou que
  o probe falha na primeira leitura 4 fora de ordem.
- Reabrir somente com demanda documentada por um invariante novo: política
  para uma lacuna permanente, entrada baseada no horário do evento ou entrega
  confirmada do alerta por um sistema externo. Primeiro verificar o que o guia
  ensina e qual contrato é de aplicação; não partir direto para outra pasta.

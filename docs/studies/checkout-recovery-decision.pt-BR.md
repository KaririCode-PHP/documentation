# KC-EX-R03-D01 · Manter a recuperação do checkout fora do núcleo

**Rodada 7 · Decisão proposta para revisão:** não criar componente nem API pública de idempotência, retry ou outbox a partir deste piloto. Manter o caso de uso no Examples. Esta decisão cobre a revisão `d31c447535000a177280984f9d299069a0656d8a` do [Examples #55](https://github.com/KaririCode-PHP/examples/pull/55), com KaririCode Framework 6.1.0.

## O teste que decide

Retirei apenas a entrada HTTP do KaririCode e liguei o mesmo caso de uso a um adaptador mínimo de PHP. O controle rodou **sem diretório vendor e sem autoloader do Composer**. Código de negócio, esquema SQLite, fixture, interpretação da confirmação e contrato permaneceram idênticos. Em seguida, instalei o lock e rodei a variante original KaririCode na mesma bancada local.

| Cenário | PHP nativo | KaririCode |
| --- | --- | --- |
| P01: confirma e operador consulta | 201 e recibo idêntico | Igual |
| P02: processo cai após commit e sem resposta | 0 bytes HTTP; retry 200 com recibo original | Igual |
| P03: outro ID de entrega para o mesmo pagamento | 200, sem nova baixa | Igual |
| P04: intenção incompatível ou outro pagamento para pedido já pago | 409, sem alterar o estado | Igual |
| P05: duas requisições se sobrepõem | 201 + 200, um efeito | Igual |
| P06: processo cai antes do commit | Estado pendente; retry 201 | Igual |
| Espera real pelo bloqueio SQLite | 503 + Retry-After: 1; retry 200 | Igual |

Atualização de 18/12/2026: desde a coleta KC-JRN-EXP-002 (decisão D-01 da [KC-JRN-SPEC-001](../journal/KC-JRN-SPEC-001.md)), o P04 responde 422 em vez de 409, sem alterar o estado. Os demais resultados da tabela valem como registrados na revisão `d31c447`.

Os resultados dos cenários foram idênticos fora do identificador do adaptador. O teste não mede desempenho. PHP 8.4.28, SQLite 3.46.1 e processos Linux locais, sem provedor autenticado, sem broker e sem dados ou tráfego reais. P05 comprova sobreposição das requisições; o timeout de bloqueio foi exercitado no teste adicional, não inferido de P05.

## O que fica em cada camada

| Camada | Responsabilidade que este exemplo demonstra | Decisão |
| --- | --- | --- |
| Entrada KaririCode | Boot, contêiner, roteamento e emissão da resposta HTTP. | Preservar o adaptador do tutorial. O controle nativo é um instrumento de prova, não substituto nem recomendação de implantação. |
| Aplicação | Identificar o pagamento e sua intenção, distinguir replay de conflito e escolher a hora de responder. | Manter explícito no caso de uso. Uma chave HTTP genérica não sabe o que constitui o mesmo pagamento. |
| Persistência | Serializar a gravação e comprometer pedido, estoque, recibo e outbox juntos; traduzir contenção em nova tentativa. | Usar o armazenamento da aplicação. Não substituir garantias transacionais por um cache ou middleware HTTP. |
| Integrações externas | Autenticação de provedor e publicação da outbox. | Fora do contrato. Não prometer entrega única, nem deduzir suporte de produção. |

**Mudança real já feita no Examples:** declarar `ext-pdo_sqlite` no Composer, sem alterar as versões travadas. A seção de pré-requisitos e limites também já está no Journal. Não há um segundo problema de componente a corrigir no recorte.

## Como reproduzir
nNo catálogo, o [patch está em Base64](evidence/checkout-recovery-r7/control.patch.b64). Baixe o arquivo e rode `base64 -d control.patch.b64 > control.patch` antes de aplicar.

No checkout de Examples acima, aplique `control.patch` numa cópia limpa e descartável. Rode primeiro o controle **sem instalar dependências**:

```sh
git apply --directory=field-guide/labs/checkout-recovery /caminho/control.patch
cd field-guide/labs/checkout-recovery
php tests/run.php php-reference
php tests/busy.php php-reference
composer install --no-interaction --no-plugins --no-scripts
php tests/run.php kariri
php tests/busy.php kariri
```

Execute `git apply` a partir da raiz do repositório. Os JSONL registram os testes e o SHA do contrato. A validação estrita do Composer, o lint e o scan de segredos do DevKit 1.9.1 foram executados sobre o escopo da prova; isto não é certificação de um componente.

## Quando reabrir

Reabrir se outro fluxo, como conciliação retomável, demonstrar **o mesmo mecanismo técnico repetido** ou um caso reproduzível em que a solução local não preserve um invariante. A evidência mínima é um caso falhando, um teste negativo que o detecte e a comparação com a alternativa mais simples no Examples. Se o problema for exclusivo do domínio ou do adaptador de persistência, mantenha a solução ali. O próximo estudo é a conciliação por lote; ele não assume que checkout e conciliação precisam da mesma abstração.

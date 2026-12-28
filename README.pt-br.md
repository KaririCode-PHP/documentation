# KaririCode Engineering Portal

[Comece aqui](https://github.com/KaririCode-PHP/examples/blob/main/adoption/README.md) para testar uma aplicação local, o Sanitizer ou o Devkit isolado. As três opções usam recursos públicos. Consulte o perfil testado e as instruções de atualização no guia.

[![CI](https://github.com/KaririCode-PHP/documentation/actions/workflows/portal.yml/badge.svg)](https://github.com/KaririCode-PHP/documentation/actions/workflows/portal.yml)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22.12-339933)](package.json)
[![PHP](https://img.shields.io/badge/PHP-8.4-777BB4)](registry/toolchain.json)
[![License](https://img.shields.io/badge/license-MIT-green)](LICENSE)

Documentação orientada a fontes, exploração arquitetural e evidências de engenharia para o ecossistema KaririCode PHP.

O Engineering Portal apresenta conhecimento versionado extraído dos
repositórios canônicos pelo [KaririCode DevKit](https://github.com/KaririCode-PHP/devkit).
Combina uma experiência institucional em Astro com documentação Starlight,
referências de API, grafos arquiteturais e rastreabilidade. Os repositórios
dos componentes permanecem como fontes de verdade.

[English](README.md)

## Sumário

- [Situação](#situação)
- [Visão geral](#visão-geral)
- [Recursos](#recursos)
- [Requisitos](#requisitos)
- [Instalação](#instalação)
- [Engineering Journal](#engineering-journal)
- [Uso](#uso)
- [Centros de engenharia](#centros-de-engenharia)
- [Registro de componentes](#registro-de-componentes)
- [Arquitetura](#arquitetura)
- [Ecossistema](#ecossistema)
- [Desenvolvimento](#desenvolvimento)
- [Documentação](#documentação)
- [Segurança](#segurança)
- [Contribuição](#contribuição)
- [Licença](#licença)

## Situação

O portal está em preview. A toolchain de documentação está fixada no release
v1.6.0 do KaririCode DevKit em
[registry/toolchain.json](registry/toolchain.json). O registro fixa contract
2.12.3, exception 2.0.5 e DevKit 1.6.0 pelas tags de release assinadas, e
framework, parser e processor-pipeline por snapshots de código-fonte revisados.
A aceitação em preview não autoriza a publicação em produção.

O lockfile está versionado. O workflow verifica componentes reais, repetibilidade
do build, links, navegador e ativação e rollback locais. Consulte o resultado
do workflow para a revisão atual. O logo e o favicon oficiais do KaririCode estão
aplicados. O portal está publicado em https://kariricode.org a partir de um build
estático enviado manualmente; localização integral, toolchain lançada e
publicação remota automatizada com rollback ainda não foram concluídas.
Aprovação de preview não autoriza publicação em produção.

## Visão geral

O DevKit extrai e verifica artefatos estruturados; o portal admite esses
artefatos e os apresenta como uma base de conhecimento estática, pesquisável e
versionada. Cada componente preserva seus caminhos, revisões e identidades de
conteúdo. Relações e evidências declaradas não certificam comportamento em
execução, execução de testes ou conformidade contratual.

## Recursos

- **Documentação versionada**: Markdown canônico, declarações de API e traduções.
- **Exploração arquitetural**: dependências, namespaces, federação e ciclos.
- **Rastreabilidade**: relações explícitas entre especificações, implementação,
  testes e fontes de evidência.
- **Centros de engenharia**: catálogo filtrável, arquitetura, engenharia e
  observatório orientado às fontes.
- **Automação de conhecimento**: aquisição Git imutável, proveniência, toolchain
  PHP fixada e admissão independente.
- **Build verificado**: instalação bloqueada, inventário SHA-256,
  repetibilidade no mesmo ambiente e aceitação estática e de navegador.
- **Deployment de preview**: staging POSIX local, ativação atômica,
  restauração em falha de saúde e rollback explícito.

## Requisitos

- Node.js 22.12 ou superior e npm.
- Git e acesso à rede para instalação inicial e aquisição de fontes.
- PHP 8.4 para geração real com a toolchain DevKit fixada.
- Chromium, provisionado pelo Playwright, para aceitação visual.
- Filesystem POSIX com links simbólicos para o adaptador local.

Docker e Kubernetes não são obrigatórios.

## Instalação

```bash
git clone https://github.com/KaririCode-PHP/documentation.git
cd documentation
npm run lock:verify
npm ci
```

O repositório é um projeto de site estático, não um pacote Composer ou npm
publicado. O grafo de dependências está em [package-lock.json](package-lock.json).

## Engineering Journal

O Journal ([inglês](https://kariricode.org/journal/), [português do
Brasil](https://kariricode.org/pt-br/journal/)) ensina com o código do
[Examples](https://github.com/KaririCode-PHP/examples), lido em um commit fixado:

- **Construa.** O [tutorial](https://github.com/KaririCode-PHP/examples/tree/main/tutorials)
  é uma página para a aplicação e uma para cada capítulo. A CI do Examples segue o
  texto a partir de uma pasta vazia e compara cada resposta, e a página inicial mostra
  blocos do mesmo registro. O [tutorials.mjs](tutorials.mjs) o admite, e o build para
  quando uma página pede um bloco que não existe mais.
- **Rode.** O [runnable.json](docs/journal/runnable.json) lista as aplicações e os
  laboratórios a apresentar. Cada comando precisa ser uma linha do README do projeto.
- **Estude.** Os artigos comparam duas formas de resolver um problema de produção. A
  [KC-JRN-SPEC-001](docs/journal/KC-JRN-SPEC-001.md) os define, e o prebuild só os
  admite se a [jornada do checkout](docs/journal/checkout-journey.json) e os
  [outros casos](docs/journal/field-guide-journeys.json) baterem com a evidência:
  arquivos citados, SHA-256 do protocolo e resultados observados. O
  [catálogo de estudos de engenharia](docs/studies/README.md) reúne a evidência por
  trás de alguns.

Edite as lições, as demonstrações e as traduções no Examples, nunca aqui.

Depois do merge no Examples, revise as mudanças no script de build, no lockfile,
no HTML e nos assets de navegador antes de fixar o SHA do merge em
`registry/journal.json` por PR. O prebuild e o predev buscam esse commit exato,
rodam o gerador com dependências travadas e descartam o checkout. O portal
estático resultante inclui diagramas, transcrições, fontes e licenças locais.
Publique o diretório `dist` verificado como uma unidade; a hospedagem não precisa
de processo Node nem de acesso ao GitHub em tempo de execução.

## Uso

Construa a prévia real em um checkout limpo:

```bash
workspace="$(mktemp -d)"
npm run components:accept -- "$workspace/acceptance"
npm run components:prepare -- "$workspace/acceptance"
npm run build
npm run preview
```

Abra a URL local informada pelo Astro. A aceitação adquire as revisões
fixadas e a toolchain, verifica os artefatos e federa os componentes admitidos.
A preparação exige diretório de conteúdo gerado novo. Utilize outro checkout
limpo ou remova somente as saídas geradas documentadas antes de repetir.

Para uma fixture sintética (não é documentação real):

```bash
workspace="$(mktemp -d)"
node scripts/fixture.mjs "$workspace/fixture.json"
npm run prepare:docs -- --preview "$workspace/fixture.json"
npm run build
npm run preview
```

Não combine os dois exemplos de preparação no mesmo workspace gerado.

## Centros de engenharia

| Centro | Finalidade |
|---|---|
| Ecosystem Explorer | Descobrir versões, guias e superfícies de API |
| Architecture Center | Ler os princípios, as camadas e os níveis de conformidade da ARFA, o nível que cada componente declara, e as dependências, ciclos e métricas de namespaces declarados |
| Engineering Center | Navegar por especificações, contratos, rastreabilidade e evidências |
| Engineering Observatory | Inspecionar inventário de conhecimento e suas limitações |
| API reference | Consultar declarações extraídas e suas fontes |
| Knowledge search | Pesquisar documentação gerada com Pagefind |

As páginas iniciais em inglês e português apontam para traduções disponíveis.
A interface documental e os centros ainda não estão integralmente localizados.

## Registro de componentes

[registry/components.json](registry/components.json) seleciona os componentes e
fixa suas revisões Git; um componente com release também nomeia a tag assinada.
Snapshots exigem a opção explícita de preview.

```bash
npm run registry:plan -- --preview registry/components.json
```

A aquisição verifica repositório, revisão, tag quando fornecida e identidade
Composer; uma tag fornecida precisa ser anotada e assinada por uma chave de
`registry/allowed_signers`. Não seleciona automaticamente a tag mais recente. Consulte
[Registro](docs/REGISTRY.md) e [Geração de conhecimento](docs/KNOWLEDGE.md).

## Arquitetura

```mermaid
flowchart LR
    R["Repositórios canônicos"] --> A["Aquisição Git fixada"]
    A --> K["Exportação DevKit"]
    K --> V["Proveniência e admissão"]
    V --> F["Federação de conhecimento"]
    F --> P["Astro / Starlight"]
    P --> Q["Gates de build e experiência"]
    Q --> E["Artefato de preview verificado"]
    E --> D["Ativação atômica local"]
```

O cache reutiliza apenas exportações; admissão e hidratação são refeitas.
Inventários estáticos vinculam caminhos, tamanhos e hashes SHA-256.
A política de publicação vincula o site ao manifesto de conhecimento,
lockfile e evidências de qualidade. Produção exige autorização separada.

## Ecossistema

| Repositório | Responsabilidade |
|---|---|
| [Contract](https://github.com/KaririCode-PHP/contract) | Contratos compartilhados |
| [DevKit](https://github.com/KaririCode-PHP/devkit) | Extração e verificação reutilizáveis |
| [Framework](https://github.com/KaririCode-PHP/framework) | Kernel de aplicação |
| [Parser](https://github.com/KaririCode-PHP/parser) | Parsing e análise PHP |
| [Processor Pipeline](https://github.com/KaririCode-PHP/processor-pipeline) | Pipelines componíveis |
| Documentation (este repositório) | Apresentação e publicação do conhecimento |

## Desenvolvimento

```bash
npm test
npm run lock:verify
npm ci
node scripts/check-knowledge.mjs
```

Depois de preparar e construir a prévia real como indicado em Uso:

```bash
node scripts/check-real-build.mjs "$workspace/acceptance"
npm run site:audit -- dist "$workspace/link-audit.json"
npx playwright install chromium
npm run site:browser -- "$workspace/acceptance" "$workspace/browser-report.json"
```

| Gate | Escopo |
|---|---|
| Testes Node | Modelos, registro, políticas, integridade e deployment |
| Integração de conhecimento | Ponte PHP, proveniência, hidratação e cache |
| Build estático | Fixtures, componentes reais, rotas e repetibilidade |
| Experiência | Links, budgets, interações e amostras de acessibilidade |
| Publicação | Identidade das evidências e prontidão de preview |
| Deployment | Staging, ativação e rollback locais |

O [workflow de verificação](.github/workflows/portal.yml) contém a sequência
completa e preserva relatórios e capturas. Repetibilidade no mesmo ambiente
não garante reprodutibilidade entre máquinas. Amostras Axe não certificam WCAG.
As métricas de desempenho são laboratoriais, não Core Web Vitals de usuários reais.

## Documentação

| Guia | Finalidade |
|---|---|
| [Arquitetura](docs/ARCHITECTURE.md) | Limites e ciclo de vida |
| [Registro](docs/REGISTRY.md) | Seleção e aquisição imutável |
| [Geração de conhecimento](docs/KNOWLEDGE.md) | Toolchain, exportações, cache e aceitação |
| [Integridade do build](docs/BUILD-INTEGRITY.md) | Lockfile, inventários e repetibilidade |
| [Experiência de engenharia](docs/ENGINEERING-EXPERIENCE.md) | Interface institucional e centros |
| [Qualidade da experiência](docs/EXPERIENCE-QUALITY.md) | Navegador, links, acessibilidade e budgets |
| [Busca, mecanismos de resposta e acessibilidade](docs/SEARCH-AI-ACCESSIBILITY.md) | SEO, GEO, llms.txt, dados estruturados, gates WCAG 2.2, CSP e IndexNow |
| [Site da especificação ARFA](docs/ARFA-SITE.md) | arfa.kariricode.org: a página da ARFA 1.3, seu build, gates e publicação |
| [Site da KaririCode Specification](docs/SPEC-SITE.md) | spec.kariricode.org: a especificação, gerada a partir de uma versão fixada e assinada de KaririCode-PHP/specification, seu build, gates e publicação |
| [Publicação](docs/PUBLICATION.md) | Prontidão e deployment local |
| [Migração](docs/MIGRATION.md) | Separação do DevKit |
| [Padrão README](https://github.com/KaririCode-PHP/devkit/blob/main/docs/README-STANDARD.md) | Convenções editoriais |

## Segurança

Use checkouts e toolchain confiáveis, workspaces isolados e evidências locais
confiáveis. A ponte de conhecimento não executa configurações ou scripts dos
componentes. O adaptador local não realiza deployment remoto. Hashes identificam
conteúdo, não autenticam o publicador.

Relate vulnerabilidades de forma privada em
[GitHub security advisories](https://github.com/KaririCode-PHP/documentation/security/advisories/new);
não abra uma issue pública.

## Contribuição

Perguntas e relatos de erros devem ser encaminhados às
[issues do GitHub](https://github.com/KaririCode-PHP/documentation/issues).
Use texto canônico em inglês, Conventional Commits e o padrão README.
Valide a revisão exata antes de abrir uma PR. As apresentações dos
componentes devem mostrar as capacidades reais e casos de uso
representativos; veja
[como apresentar um componente](docs/KNOWLEDGE.md#authoring-component-introductions).
Alterações no conhecimento
canônico pertencem aos componentes; mecanismos reutilizáveis de extração,
ao DevKit. As PRs devem passar pelos gates aplicáveis.

## Licença

[MIT](https://github.com/KaririCode-PHP/devkit/blob/main/LICENSE) © Walmir Silva / KaririCode Framework

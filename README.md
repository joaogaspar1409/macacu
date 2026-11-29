# Onde fica? – Jogo de mapas (Atlas Macacu)

O jogador escolhe uma escala, recebe um nome e uma dica, e precisa clicar no lugar certo do mapa. São 10 rodadas, com cronômetro e ranking separado por escala.

| Escala | O que aparece no mapa |
|---|---|
| Cachoeiras de Macacu | 61 localidades, rios Macacu, Guapiaçu e São João, rodovias estaduais (RJ-116, RJ-122, RJ-120 e RJ-126) e municípios vizinhos |
| Estado do Rio de Janeiro | 92 municípios e estados vizinhos |
| Brasil | 26 estados e o Distrito Federal, e países vizinhos |
| Mundo | 161 países (os muito pequenos e os territórios ficaram de fora) |

Dá para abrir o jogo já numa escala: `.../index.html?escala=rj` (ou `cachoeiras`, `brasil`, `mundo`).

## Arquivos
- `index.html`: a página do jogo.
- `css/style.css`: o visual, inspirado no Atlas Macacu.
- `js/escalas/*.js`: os mapas de cada escala. Cada um só é baixado quando a escala é escolhida.
- `js/dicas.js`: dicas das localidades de Cachoeiras de Macacu.
- `js/dicas-escalas.js`: dicas dos municípios do RJ, dos estados e dos países. **Para mudar uma dica, edite só o texto entre aspas.**
- `js/config.js`: número de rodadas e configuração do ranking online.
- `js/jogo.js` e `js/ranking.js`: o funcionamento do jogo.
- `firestore.rules`: regras de segurança do ranking no Firebase.

## Publicar no GitHub Pages
1. Envie todos os arquivos desta pasta ao repositório, mantendo as subpastas `css`, `js` e `js/escalas`.
2. No repositório: **Settings → Pages → Branch: main / (root) → Save**.
3. Observação: o jogo não abre com dois cliques no `index.html` no computador. Ele precisa estar num servidor, como o GitHub Pages.

## Ranking online (Firebase)
As partidas ficam na coleção `ranking_localidades`, cada uma com o campo `escala`. As partidas antigas (sem esse campo) contam como Cachoeiras de Macacu.
1. Em **Firestore → Regras**, cole o conteúdo de `firestore.rules` e publique. (Sem as regras novas, o Firebase recusa as partidas das escalas novas.)
2. Para apagar um nome impróprio, apague o documento pelo próprio Console do Firebase.

## Ajustes rápidos
- Número de rodadas: `rodadas: 10` em `js/config.js`.
- Cores: no início de `css/style.css`.
- Termos usados nas dicas: localidades e municípios fazem **limite**, estados fazem **divisa**, países fazem **fronteira**.

## Fontes
Localidades: CIGEO/SEPLAGH – Prefeitura de Cachoeiras de Macacu (Lei nº 2.428/2019). Rios: base hidrográfica municipal. Rodovias: malha rodoviária estadual. Municípios e estados: IBGE, Malha Municipal 2025. Países: Natural Earth (domínio público). Dicas das localidades: Atlas Macacu (2022) e livro didático municipal.

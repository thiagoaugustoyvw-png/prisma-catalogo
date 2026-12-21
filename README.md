# Prisma Catálogo — plugin/addon para Stremio

Plugin do Stremio com catálogo de **filmes e séries já lançados**, organizado nesta ordem:

1. Filmes • Lançamentos
2. Séries • Lançamentos
3. Canais Abertos Oficiais
4. Filmes • Populares
5. Séries • Populares
6. Filmes por gênero: Ação, Ficção Científica, Comédia, Drama, Terror, Animação, Família, Romance, Crime, Aventura, Fantasia, Suspense, Documentário, Mistério, Guerra e Faroeste
7. Séries pelos mesmos gêneros
8. Clássicos Livres e Animações Livres

## Canais abertos oficiais

O catálogo de canais abre o serviço oficial de cada emissora:

- TV Globo — Globoplay
- SBT — +SBT
- Record — RecordPlus
- Band — Bandplay
- RedeTV!
- TV Cultura — Cultura Play
- TV Brasil — EBC
- Canal Gov — EBC

Alguns serviços pedem conta gratuita e a disponibilidade do sinal ao vivo depende da região e das regras da emissora. O addon não extrai nem redistribui o sinal; ele apenas abre o endereço oficial.

## Filmes e séries lançados

Os catálogos de lançamentos, populares e gêneros usam os metadados públicos do Cinemeta, o catálogo oficial do Stremio, com capas, ano, gêneros e busca. Este addon é de **catálogo**, sem torrent: ele não fornece links torrent nem reprodução de filmes e séries comerciais. Ao abrir um título, o Stremio mostra as fontes dos outros addons/serviços que o usuário tiver instalados.

Os clássicos e animações livres continuam com reprodução direta do Internet Archive, mostrando qualidade, formato, tamanho e servidor.

## Como instalar

Um addon do Stremio precisa ficar hospedado em um endereço HTTPS. Depois de publicar esta pasta em um serviço como Render, Railway ou outro servidor Node:

1. Abra o endereço público do addon.
2. Toque em **Instalar no Stremio**.
3. Se o botão não abrir, copie o endereço terminado em `/manifest.json`.
4. No Stremio, abra **Addons**, cole esse endereço na busca e instale.

Exemplo:

```text
https://SEU-ENDERECO/manifest.json
```

## Publicar no Render

1. Envie esta pasta para um repositório GitHub.
2. No Render, escolha **New > Blueprint** e selecione o repositório, ou crie um **Web Service** Node.
3. Use:
   - Build command: `npm install`
   - Start command: `npm start`
4. Quando o serviço abrir, use o endereço público dele para instalar no Stremio.

O arquivo `render.yaml` já está incluído.

## Rodar no computador para testar

Requer Node.js 18 ou mais novo.

```bash
npm start
```

Depois abra:

```text
http://localhost:7000/manifest.json
```

No Stremio do mesmo computador, esse endereço pode ser usado para teste. Para celular e TV, o addon precisa do endereço HTTPS público.

## Estrutura

- `server.js` — servidor do addon, sem dependências externas;
- `package.json` — comando de início;
- `render.yaml` — publicação no Render;
- `public/logo.jpg` — logo do Prisma.

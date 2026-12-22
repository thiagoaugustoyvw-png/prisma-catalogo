# Prisma Catálogo — plugin/addon para Stremio

Plugin do Stremio com catálogo de **filmes e séries já lançados**, organizado nesta ordem:

1. Filmes Lançamentos Prisma
2. Séries Lançamentos Prisma
3. TV Ao Vivo Prisma
4. Filmes Populares Prisma
5. Séries Populares Prisma
6. Gêneros de filmes: Ação Prisma, Ficção Científica Prisma, Comédia Prisma, Drama Prisma, Terror Prisma, Animação Prisma, Família Prisma, Romance Prisma, Crime Prisma, Aventura Prisma, Fantasia Prisma, Suspense Prisma, Documentário Prisma, Mistério Prisma, Guerra Prisma e Faroeste Prisma
7. Gêneros de séries, com os mesmos nomes exibidos: Ação Prisma, Ficção Científica Prisma etc.
8. Por streaming: Filmes Netflix, Séries Netflix, Filmes Amazon, Séries Amazon, Filmes Disney+, Séries Disney+, Filmes Max, Séries Max, Filmes Globoplay, Séries Globoplay, Filmes Paramount+, Séries Paramount+, Filmes Apple TV+, Séries Apple TV+, Filmes Claro tv+ e Séries Claro tv+ (catálogo do Brasil)
9. Filmes Clássicos Prisma e Filmes Animações Prisma

Os catálogos por streaming mostram os títulos populares de cada serviço no Brasil. É só catálogo: a reprodução continua vindo dos outros addons/serviços instalados no Stremio.

## TV ao vivo (M3U/HLS)

Desde a versão 2.1.0, os canais com sinal público em M3U/HLS reproduzem **direto no Stremio**: SBT, Band, RedeTV!, TV Cultura, TV Brasil, Canal Gov, Canal Educação, TV Câmara e SBT News. Cada um também mantém a opção reserva de abrir o serviço oficial da emissora.

TV Globo (Globoplay) e Record (RecordPlus) protegem o sinal com conta gratuita e região, então continuam abrindo o serviço oficial.

A lista M3U dos canais que tocam direto também fica em `/canais.m3u` no endereço público do addon, para usar em players IPTV.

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

## Trailers em português

Ao abrir um filme ou série, o addon mostra a opção **Prisma Trailer** com trailer dublado ou legendado em português (YouTube), quando disponível.

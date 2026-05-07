# Restaurantes

Base inicial do sistema de restaurantes em Next.js + Supabase, com autenticação interna por perfil, áreas protegidas e rota pública preparada para o cardápio.

## Stack

- Next.js App Router + TypeScript
- Tailwind CSS
- Supabase SSR (`@supabase/ssr`)
- PostgreSQL/Supabase para auth, banco e storage

## Perfis implementados

- `MASTER`
- `ADMIN_RESTAURANTE`
- `GARCOM`

O cliente não faz login nesta etapa.

## Rotas

- `/login`
- `/master`
- `/restaurante`
- `/garcom`
- `/cardapio/[restaurantId]`

## Variáveis de ambiente

Copie `.env.example` para `.env.local` e preencha:

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SERVICE_ROLE_KEY=
APP_BASE_URL=http://localhost:3000
```

## Desenvolvimento local com Supabase

1. Instale dependências:

```bash
npm install
```

2. Suba o Supabase local:

```bash
npm run supabase:start
```

3. Rode a aplicação:

```bash
npm run dev
```

Ou faça os dois passos de uma vez, com geração automática do `.env.local`:

```bash
npm run dev:local
```

O seed local cria:

- Restaurante demo: `Bistrô da Praça`
- `MASTER`: `master@restaurantes.local`
- `ADMIN_RESTAURANTE`: `admin@restaurantes.local`
- `GARCOM`: `garcom@restaurantes.local`
- Senha local para todos: `DevPass@123`

## Bootstrap remoto

Para popular um projeto hospedado do Supabase com o mesmo restaurante e os três usuários iniciais:

```bash
npm run bootstrap:remote
```

Esse script usa `SUPABASE_SERVICE_ROLE_KEY` e atualiza auth + tabela `profiles`.

## Scripts úteis

- `npm run dev`
- `npm run dev:local`
- `npm run build`
- `npm run typecheck`
- `npm run test`
- `npm run supabase:start`
- `npm run supabase:reset`
- `npm run bootstrap:remote`

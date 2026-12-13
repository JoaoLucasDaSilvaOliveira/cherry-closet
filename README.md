# Cherry Closet 🍒

Vitrine de brechó com catálogo, favoritos, drops e painel administrativo. A compra é concluída na plataforma do anúncio. A página /bio reúne os atalhos para compartilhar no Instagram.

## Rodar no computador

Use Node.js 24 ou superior. Execute `npm ci` e `npm run dev`. Abra o endereço indicado no terminal e acesse /admin para gerenciar a loja.

- `npm run dev` usa a branch de desenvolvimento via .env.development.local. Começa em 4173 e tenta outra porta se necessário.
- `npm start` usa a base principal via .env. Alterações aqui afetam a mesma base da publicação. Para trocar a porta use PORT.
- DATABASE_URL já definida no ambiente tem precedência. Sem conexão configurada, apenas o servidor local usa SQLite em DATA_DIR (padrão data). Essa cópia não sincroniza com Neon. O painel local usa data/senha.txt na ausência de ADMIN_PASSWORD. Não envie esses arquivos ao Git.

## Vercel e Netlify

Importe o projeto pela raiz com Node 24, comando `npm run build` e saída `dist`. A Vercel usa vercel.json e api/[action].js. A Netlify usa netlify.toml e netlify/functions/cherry.mjs. O deploy precisa incluir as funções.

Cadastre duas variáveis secretas no ambiente de execução das funções, sem prefixo VITE_. Use DATABASE_URL da base principal (.env) em produção e a URL isolada de .env.development.local para previews. Defina ADMIN_PASSWORD com uma senha longa, exclusiva e diferente da provisória. Não coloque a senha no navegador, no Git ou em arquivos públicos. Reimplante após mudar as variáveis.

Verifique /api/shop, /admin, uma foto enviada e um produto por link direto. Para instalar o painel no iPhone, abra /admin em HTTPS no Safari e use Compartilhar → Adicionar à Tela de Início. O painel requer conexão.

## Persistência

O esquema cherry guarda o estado em JSONB com controle de versão, índice de busca textual GIN atualizado por trigger, sessões de 24 horas, limite de tentativas e uploads WebP em bytea. As fotos de origem ficam em public/. Os favoritos ficam no aparelho. O navegador reduz arquivos grandes antes do limite de 4 MB da API. Monitore o tamanho do banco e o tráfego das fotos conforme o catálogo crescer. Apagar uma ficha não apaga o arquivo correspondente.

Rode `npm run backup` para exportar a base principal em backups/ com o SQLite e as fotos referenciadas, sem senhas e sessões. Guarde uma cópia fora da máquina com a versão do site. A exportação não é agendada. Para restaurar em uma base vazia, defina DATABASE_URL do destino e DATA_DIR da cópia, e rode `npm run migrate`. A migração não substitui um catálogo existente. Para copiar o SQLite local use `npm run backup:sqlite`.

## Verificação

Use `npm test` para regras financeiras, filtros, busca e persistência local. Para o teste de navegador, instale Chromium com `npx playwright install chromium` e rode `npm run check`. O teste usa dados temporários. O script checks/cloud.mjs grava um upload e incrementa a versão do catálogo. Use apenas em uma branch de teste.

Para iniciar um banco Neon vazio, rode o servidor local uma vez sem DATABASE_URL para criar o SQLite. Depois, configure DATABASE_URL em .env e execute `npm run migrate` antes da publicação.

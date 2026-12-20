# Cherry Closet 🍒

Vitrine de brechó com catálogo, favoritos, drops e painel administrativo. A compra é concluída na plataforma do anúncio. A página /bio reúne os atalhos para compartilhar no Instagram.

## Rodar no computador

Use Node.js 24 ou superior. Execute `npm ci` e `npm run dev`. Abra o endereço indicado no terminal e acesse /admin para gerenciar a loja.

- `npm run dev` inicia o servidor de desenvolvimento Next.js (App Router com SPA no cliente). Por padrão usa a porta 3000 (ou `-p 4173` se preferir).
- `npm run build` compila a aplicação Next.js em `.next` e `npm start` executa o servidor de produção. Alterações com `.env` apontando para a base principal afetam a mesma base da publicação.
- DATABASE_URL já definida no ambiente tem precedência. Sem conexão configurada, apenas o servidor local usa SQLite em DATA_DIR (padrão data). Essa cópia não sincroniza com Neon. O painel local usa data/senha.txt na ausência de ADMIN_PASSWORD. Não envie esses arquivos ao Git.

## Vercel

Importe o projeto pela raiz com Node 24 e preset **Next.js**. As rotas `/api/[action]`, `/api/reminders` e `/uploads/[file]` são atendidas pelos Route Handlers em `app/`. O arquivo `vercel.json` configura apenas o cron diário (`/api/schedule`) e o trigger da fila de lembretes (`app/api/reminders/route.js`).

Cadastre duas variáveis secretas no ambiente de execução das funções, sem prefixo `NEXT_PUBLIC_`. Use DATABASE_URL da base principal (.env) em produção e a URL isolada de .env.development.local para previews. Defina ADMIN_PASSWORD com uma senha longa, exclusiva e diferente da provisória. Não coloque a senha no navegador, no Git ou em arquivos públicos. Reimplante após mudar as variáveis.

Verifique /api/shop, /admin, uma foto enviada e um produto por link direto. Para instalar o painel no iPhone, abra /admin em HTTPS no Safari e use Compartilhar → Adicionar à Tela de Início. O painel requer conexão.

## Persistência

O esquema cherry guarda o estado em JSONB com controle de versão, índice de busca textual GIN atualizado por trigger, sessões de 24 horas, limite de tentativas e uploads WebP em bytea. As fotos de origem ficam em public/. Os favoritos ficam no aparelho. O navegador reduz arquivos grandes antes do limite de 4 MB da API. Monitore o tamanho do banco e o tráfego das fotos conforme o catálogo crescer. Apagar uma ficha não apaga o arquivo correspondente.

Rode `npm run backup` para exportar a base principal em backups/ com o SQLite e as fotos referenciadas, sem senhas e sessões. Guarde uma cópia fora da máquina com a versão do site. A exportação não é agendada. Para restaurar em uma base vazia, defina DATABASE_URL do destino e DATA_DIR da cópia, e rode `npm run migrate`. A migração não substitui um catálogo existente. Para copiar o SQLite local use `npm run backup:sqlite`.

## Verificação

Use `npm test` para regras financeiras, filtros, busca e persistência local. Para o teste de navegador, instale Chromium com `npx playwright install chromium` e rode `npm run check`. O teste usa dados temporários. O script checks/cloud.mjs grava um upload e incrementa a versão do catálogo. Use apenas em uma branch de teste.

Para iniciar um banco Neon vazio, rode o servidor local uma vez sem DATABASE_URL para criar o SQLite. Depois, configure DATABASE_URL em .env e execute `npm run migrate` antes da publicação.

## Entregas no painel

Ao marcar uma peça como Vendida, preencha o nome da cliente, endereço completo e data e hora de Brasília. Escolha Presencial para combinar a visita ou Online · Correios para agendar a postagem. Em vendas antigas, use Agendar entrega.

Em Entregas, use Ver rota para abrir o Google Maps ou Copiar endereço para preparar o envio. Depois, marque como entregue ou postada. Use Desfazer conclusão para voltar às pendências. Cancelar venda remove o registro do financeiro, a entrega, os dados da cliente e os lembretes. A peça volta ao estado anterior, disponível ou reservada. Vendas antigas sem histórico voltam como disponíveis. Use Desfazer antes de sair da aba ou fazer outra alteração para recuperar a venda e a entrega.

No iPhone com iOS 16.4 ou superior, abra o painel pelo ícone da Tela de Início. Em Entregas, toque em Ativar avisos e autorize. Os lembretes são por dispositivo. Para interromper, use Desativar avisos antes de sair da conta.

O envio usa Neon e Vercel Queues em produção. Configure CRON_SECRET como segredo aleatório na Vercel. O cron diário repõe as próximas 48 horas e o salvamento agenda os horários próximos. As chaves VAPID são geradas no Neon. O primeiro aviso sai às 8h ou duas horas antes para compromissos antecipados, quando couber no dia. O segundo sai uma hora antes. Cadastros tardios recebem o aviso aplicável enquanto a entrega ainda está pendente.

## Drops

Em Campanhas, abra Nova campanha e escolha Drop. Defina a estreia em horário de Brasília e a entrada no catálogo. O destaque dura um dia por padrão. Você pode escolher uma semana ou ajustar a data e a hora manualmente.

Toque em Nova peça do drop, preencha a ficha e confirme. Repita para cada peça. Toque em Salvar na campanha para gravar o conjunto. Antes da estreia, a loja e a bio exibem a contagem regressiva. Durante o destaque, as peças ficam na página do drop e no Garimpo rápido. Quando o destaque acaba, elas entram automaticamente no catálogo.

## Descontos

Na ficha de uma peça, informe o desconto e escolha % ou R$. Deixe o campo vazio para remover o desconto. Confira o preço final antes de salvar e atualize os anúncios nas plataformas de venda.

Em uma promoção, escolha Todas as peças para aplicar um desconto geral ou Por peça para definir cada valor abaixo da peça selecionada. Promoções exigem desconto em cada peça.

A loja aplica a oferta que mais reduz o preço. Ao fim da campanha, volta a valer o desconto da ficha. A divulgação mostra o maior desconto efetivo por unidade entre as peças participantes ainda à venda.

### Reagendar ou adiar

Em Entregas → Pendentes, use Editar entrega para trocar a data e o horário. Se ainda não tiver outra data, toque em Adiar entrega. A peça fica em A combinar, com os dados da cliente salvos e os lembretes pausados. Toque em Retomar entrega, escolha a nova data e salve para reativá-los.

Para vendas antigas que ficaram sem entrega, use Agendar entrega de uma venda anterior. Escolha a peça e informe novamente os dados da cliente. Essas ações preservam a venda no financeiro.

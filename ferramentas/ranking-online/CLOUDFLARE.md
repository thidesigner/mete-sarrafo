# Ranking online no Cloudflare (passo a passo do pai)

O banco já foi criado na conta do Cloudflare: **D1 `jogo-andre-ranking`**, com a tabela `rank`.
Falta só publicar o programinha (Worker), pelo site do Cloudflare, sem comando nenhum:

1. Entre em https://dash.cloudflare.com → **Workers & Pages** → **Create** → **Create Worker** (pode ser "Hello World").
2. Dê o nome `ranking-jogo` e clique **Deploy**.
3. Clique **Edit code**, apague tudo e cole o conteúdo de `ferramentas/ranking-online/worker.js` (deste repositório). Clique **Deploy**.
4. Volte no Worker → **Settings** (ou **Bindings**) → **Add binding** → **D1 database**:
   - Variable name: `DB`
   - Database: `jogo-andre-ranking`
   Salve (ele publica de novo sozinho).
5. Copie o endereço do Worker (algo como `https://ranking-jogo.<seu-nome>.workers.dev`).
   Abrindo `…workers.dev/rank.json` no navegador deve aparecer `{}`.
6. Mande no chat do Claude: **"liga o ranking online: <endereço>"**.

O Claude põe o endereço em `RANK_ONLINE` (`fonte/online.js`), testa e publica.

Regras do programinha (iguais às do Firebase em `regras.json`): só apelido e números; os números só sobem; cada envio sobe no máximo um tanto; ninguém consegue apagar nem diminuir. Não precisa de chave nenhuma no jogo.
Teste do programinha: `node ferramentas/ranking-online/teste-worker.mjs`.

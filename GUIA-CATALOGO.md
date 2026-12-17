# Como editar o catálogo da Router

O catálogo permite adicionar itens ao carrinho, ajustar quantidades, remover itens e enviar a lista com observações pelo WhatsApp. O carrinho fica salvo no navegador. Não cobra pagamentos nem reserva estoque. A Router confirma modelos, valores e disponibilidade na conversa.

1. Abra catalogo.json no GitHub e clique no lápis (Edit this file).
2. Edite nome, categoria e descricao. Para adicionar um cartão, duplique uma linha e separe os itens com vírgula. Não coloque vírgula depois do último item.
3. Em icone, use: computer, keyboard, scan, wifi, printer ou chip.
4. Clique em Commit changes para salvar. Quando a integração com a Vercel estiver ativa, o site será reconstruído automaticamente. Confira o resultado em Deployments na Vercel.

Exemplo de um item:

```json
{"nome":"Equipamentos para PDV","categoria":"Automação","icone":"scan","descricao":"Impressoras térmicas e leitores para o caixa."}
```

Para remover um cartão, exclua seu objeto e ajuste a vírgula entre os itens. Use o histórico do GitHub para recuperar versões anteriores.

Cada objeto em catalogo.json é um item do catálogo: pode representar uma linha de produtos ou um produto específico com nome e especificações reais. Não invente preços ou disponibilidade. O nome deve ser único e estável: ele identifica o item no carrinho salvo. Não há painel administrativo, fotos de produtos, preços ou controle de estoque nesta versão.

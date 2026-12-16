# Como editar o catálogo da Router

O catálogo atual é uma vitrine de categorias com consulta pelo WhatsApp. Não tem painel administrativo, preços ou controle de estoque.

1. Abra catalogo.json no GitHub e clique no lápis (Edit this file).
2. Edite nome, categoria e descricao. Para adicionar um cartão, duplique uma linha e separe os itens com vírgula. Não coloque vírgula depois do último item.
3. Em icone, use: computer, keyboard, scan, wifi, printer ou chip.
4. Clique em Commit changes para salvar. Quando a integração com a Vercel estiver ativa, o site será reconstruído automaticamente. Confira o resultado em Deployments na Vercel.

Exemplo de um item:

```json
{"nome":"Equipamentos para PDV","categoria":"Automação","icone":"scan","descricao":"Impressoras térmicas e leitores para o caixa."}
```

Para remover um cartão, exclua seu objeto e ajuste a vírgula entre os itens. Use o histórico do GitHub para recuperar versões anteriores.

Para cadastrar produtos individuais com fotos, preço e estoque por um painel, será necessário implementar essa funcionalidade.

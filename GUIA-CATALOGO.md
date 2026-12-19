# Como editar o catálogo de Vendas da Router

O catálogo é editado pelo **painel**: https://SEU-DOMINIO/admin

1. Entre com o e-mail e a senha de administrador.
2. **Categorias:** adicione, renomeie, reordene (↑ ↓) ou exclua. Produtos de uma categoria excluída aparecem em "Outros".
3. **Produtos:** clique em **+ Novo produto**. Preencha nome, categoria, descrição e, se quiser, envie uma foto (ela é reduzida e convertida automaticamente). Sem foto, o site mostra o ícone escolhido.
4. **Ocultar** tira o produto do site sem apagar. **Excluir** apaga.
5. As mudanças aparecem no site na hora, sem precisar publicar de novo.

Os dados ficam no Supabase (tabelas `rt_categories` e `rt_products`, fotos no bucket `rt-fotos`). O arquivo `catalogo.json` é só o conteúdo de reserva usado na pré-renderização e se o banco estiver fora do ar.

O carrinho não cobra pagamentos nem reserva estoque: a Router confirma modelos, valores e disponibilidade no WhatsApp.

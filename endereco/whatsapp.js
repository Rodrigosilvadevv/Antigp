document.getElementById("form-endereco").addEventListener("submit", function(e) {
    e.preventDefault();

    // 1. LÊ O CARRINHO QUE VEIO DA OUTRA PÁGINA
    const carrinho = JSON.parse(localStorage.getItem("cart")) || [];

    // Se por acaso o carrinho estiver vazio, avisa e não envia
    if (carrinho.length === 0) {
        alert("Seu carrinho está vazio! Volte para adicionar produtos.");
        return;
    }

    // 2. CAPTURA OS DADOS DO ENDEREÇO
    const form = e.target;
    // Garante que pega os valores mesmo se tiver espaços extras
    const cliente = {
        nome: form.nome.value.trim(),
        telefone: form.telefone.value.trim(),
        cep: form.cep.value.trim(),
        rua: form.rua.value.trim(),
        numero: form.numero.value.trim(),
        complemento: form.complemento.value.trim(),
        bairro: form.bairro.value.trim(),
        cidade: form.cidade.value.trim(),
        estado: form.estado.value
    };

    // 3. INICIA A MONTAGEM DA MENSAGEM
    let mensagem = `*📦 NOVO PEDIDO - PERARABIC*\n\n`;
    
    // --- DADOS DO CLIENTE ---
    mensagem += `*👤 DADOS DO CLIENTE*\n`;
    mensagem += `Nome: ${cliente.nome}\n`;
    mensagem += `WhatsApp: ${cliente.telefone}\n`;
    mensagem += `\n*📍 ENDEREÇO DE ENTREGA*\n`;
    mensagem += `Rua: ${cliente.rua}, ${cliente.numero}\n`;
    if (cliente.complemento) mensagem += `Complemento: ${cliente.complemento}\n`;
    mensagem += `Bairro: ${cliente.bairro}\n`;
    mensagem += `Cidade/UF: ${cliente.cidade} - ${cliente.estado}\n`;
    mensagem += `CEP: ${cliente.cep}\n\n`;

    // --- ITENS DO CARRINHO (AGRUPADOS) ---
    mensagem += `*🛒 ITENS DO PEDIDO*\n`;
    
    // Lógica para agrupar itens repetidos (ex: 2x Perfume A)
    const itensAgrupados = {};
    let valorTotal = 0;

    carrinho.forEach(item => {
        valorTotal += item.price;
        if (itensAgrupados[item.name]) {
            itensAgrupados[item.name].qtd++;
            itensAgrupados[item.name].totalItem += item.price;
        } else {
            itensAgrupados[item.name] = {
                qtd: 1,
                price: item.price,
                totalItem: item.price
            };
        }
    });

    // Escreve os itens na mensagem
    for (let nomeProduto in itensAgrupados) {
        const item = itensAgrupados[nomeProduto];
        // Formato: 2x Nome do Produto | R$ 200,00
        mensagem += `• ${item.qtd}x ${nomeProduto} | R$ ${item.totalItem.toFixed(2).replace(".", ",")}\n`;
    }

    // --- TOTAL FINAL ---
    mensagem += `\n*💰 TOTAL A PAGAR: R$ ${valorTotal.toFixed(2).replace(".", ",")}*`;

    // 4. ENVIA PARA O WHATSAPP
    const mensagemURL = encodeURIComponent(mensagem);
    const numeroDestino = "5541992931394"; 

    // Opcional: Limpar o carrinho após enviar o pedido com sucesso
    // localStorage.removeItem("cart"); 

    window.open(`https://wa.me/${numeroDestino}?text=${mensagemURL}`, "_blank");
});
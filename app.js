import express from 'express';
import cors from 'cors';
import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import { MercadoPagoConfig, Payment } from 'mercadopago';
import nodemailer from 'nodemailer';

const app = express();
app.use(express.json());
app.use(cors());

// 1. CONFIGURAÇÃO DO MERCADO PAGO
const client = new MercadoPagoConfig({ 
    accessToken: 'TEST-470b87d6-7e4e-4273-b43b-7dc47aaeeccde' 
});

// 2. CONFIGURAÇÃO DO E-MAIL
// Certifique-se de que a senha de app não tenha espaços ao colar aqui
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: 'rodrigoss1053@gmail.com',
        pass: '1234123412341234' // REMOVA OS ESPAÇOS DA SENHA AQUI
    }
});

async function abrirBanco() {
    return open({
        filename: './banco.db',
        driver: sqlite3.Database
    });
}

async function iniciar() {
    try {
        const db = await abrirBanco();
        await db.exec(`
            CREATE TABLE IF NOT EXISTS vendas (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                cliente_email TEXT,
                itens_pedido TEXT,
                valor_total REAL,
                status_pagamento TEXT,
                codigo_pedido TEXT,
                data_pedido DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `);
        console.log("✅ Banco de dados e tabelas prontos!");
    } catch (err) {
        console.error("❌ Erro ao iniciar banco:", err);
    }
}
iniciar();

// 3. ROTA DE PAGAMENTO
app.post('/processar-pagamento', async (req, res) => {
    try {
        const { token, payment_method_id, transaction_amount, installments, payer, itens } = req.body;
        
        // Verificação de segurança para não dar erro de 'map'
        if (!itens || !Array.isArray(itens)) {
            return res.status(400).json({ error: "Carrinho vazio ou inválido." });
        }

        const payment = new Payment(client);
        
        const paymentData = {
            body: {
                transaction_amount: Number(transaction_amount),
                token,
                description: "Compra na Loja Perarabic",
                installments: Number(installments),
                payment_method_id,
                payer
            }
        };

        const result = await payment.create(paymentData);
        const codigoPedido = 'PERA-' + Math.random().toString(36).substr(2, 9).toUpperCase();

        if (result.status === 'approved' || result.status === 'pending') {
            const db = await abrirBanco();
            const itensTexto = itens.map(i => `${i.quantity}x ${i.name}`).join(', ');

            await db.run(
                `INSERT INTO vendas (cliente_email, itens_pedido, valor_total, status_pagamento, codigo_pedido) VALUES (?, ?, ?, ?, ?)`,
                [payer.email, itensTexto, transaction_amount, result.status, codigoPedido]
            );

            const listaItensHTML = itens.map(i => `<li>${i.quantity}x ${i.name} - R$ ${(i.price * i.quantity).toFixed(2)}</li>`).join('');
            
            const templateEmail = `
                <div style="font-family: sans-serif; border: 1px solid #ddd; padding: 20px;">
                    <h2>Pedido Confirmado: ${codigoPedido}</h2>
                    <p><strong>Itens:</strong></p>
                    <ul>${listaItensHTML}</ul>
                    <p><strong>Total:</strong> R$ ${Number(transaction_amount).toFixed(2)}</p>
                    <p><strong>Status:</strong> ${result.status}</p>
                </div>
            `;

            // Envia e-mails
            await transporter.sendMail({
                from: '"Perarabic" <rodrigoss1053@gmail.com>',
                to: payer.email,
                subject: `Pedido Confirmado - ${codigoPedido}`,
                html: templateEmail
            });

            await transporter.sendMail({
                from: '"Vendas Perarabic" <rodrigoss1053@gmail.com>',
                to: 'rodrigoss1053@gmail.com', 
                subject: `💰 Nova Venda! - ${codigoPedido}`,
                html: templateEmail
            });
        }

        res.status(201).json({ status: result.status, codigoPedido });

    } catch (error) {
        console.error("❌ Erro no Servidor:", error);
        res.status(500).json({ error: "Erro interno no servidor." });
    }
});

app.listen(3000, () => console.log('🚀 Servidor rodando em http://localhost:3000'));
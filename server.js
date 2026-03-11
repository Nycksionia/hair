const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const path = require('path');
//const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');

const app = express();
const db = new sqlite3.Database('./data/salao.db');

app.use(express.json());
app.use(express.static('public'));

// WhatsApp Client
const waClient = new Client({
    authStrategy: new LocalAuth(),
    puppeteer: { 
        headless: false,  // Abre Chrome visível
        args: ['--no-sandbox']
    }
});

waClient.on('ready', () => {
    console.log('✅ WhatsApp conectado!');
});

waClient.on('disconnected', () => {
    console.log('WA desconectado, reconectando...');
    waClient.initialize();
});

waClient.on('message', async (msg) => {
    const from = msg.from;
    const texto = msg.body.toLowerCase().trim();

    if (confirmacoesPendentes[from]) {
        const pend = confirmacoesPendentes[from];
        if (texto === '1' || texto.includes('sim')) {
            db.run(`UPDATE agendamentos SET confirmado = 1 WHERE id = ?`, [pend.id_agend]);
            await waClient.sendMessage(from,
                `✅ *AGENDAMENTO CONFIRMADO*!\n👤 ${pend.cliente}\n🕒 ${pend.data_hora}`
            );
        } else {
            await waClient.sendMessage(from, '❌ Agendamento cancelado.');
        }
        delete confirmacoesPendentes[from];
    }
});

waClient.initialize();

// --- FUNÇÃO DE BACKUP DIÁRIO ---
function realizarBackup() {
    const dataAtual = new Date().toISOString().split('T')[0];
    const origem = path.join(__dirname, 'data', 'salao.db');
    const pastaBackup = path.join(__dirname, 'backups');

    if (!fs.existsSync(pastaBackup)) fs.mkdirSync(pastaBackup);

    const destino = path.join(pastaBackup, `backup_hair_${dataAtual}.db`);

    if (fs.existsSync(origem)) {
        fs.copyFileSync(origem, destino);
        console.log(`✅ Backup realizado: ${destino}`);
    }
}

// --- INICIALIZAÇÃO DO BANCO ---
db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS configuracao_salao (id INTEGER PRIMARY KEY, razao_social TEXT, nome_fantasia TEXT, cnpj_cpf TEXT, endereco TEXT, whatsapp TEXT)`);
    db.run(`CREATE TABLE IF NOT EXISTS clientes (id INTEGER PRIMARY KEY AUTOINCREMENT, nome TEXT, cpf TEXT, whatsapp TEXT, data_nascimento DATE)`);
    db.run(`CREATE TABLE IF NOT EXISTS profissionais (id INTEGER PRIMARY KEY AUTOINCREMENT, nome TEXT, cpf TEXT, whatsapp TEXT, endereco TEXT)`);
    db.run(`CREATE TABLE IF NOT EXISTS servicos (id INTEGER PRIMARY KEY AUTOINCREMENT, grupo TEXT, descricao TEXT, tempo_padrao INTEGER, valor REAL)`);
    db.run(`CREATE TABLE IF NOT EXISTS agendamentos (id INTEGER PRIMARY KEY AUTOINCREMENT, cliente_id INTEGER, prof_id INTEGER, servico_id INTEGER, data_hora DATETIME, confirmado INTEGER DEFAULT 0)`);
    db.run(`CREATE TABLE IF NOT EXISTS financeiro (id INTEGER PRIMARY KEY AUTOINCREMENT, tipo TEXT, valor REAL, data_prevista DATE, status TEXT DEFAULT 'Pendente')`);
});

realizarBackup();

// Suas rotas existentes (1-4,6,7) permanecem iguais...
// [Cole aqui TODAS as suas rotas de ITEM 1 a 7, inclusive /api/agendamentos/lista]

/* NOVA ROTA AGENDAMENTOS COM WHATSAPP */
app.post('/api/agendamentos', (req, res) => {
    const { cliente_id, prof_id, servico_id, data_hora } = req.body;
    db.run(`INSERT INTO agendamentos (cliente_id, prof_id, servico_id, data_hora) VALUES (?, ?, ?, ?)`,
        [cliente_id, prof_id, servico_id, data_hora], function (err) {
            if (err) return res.status(500).json({ success: false });

            const novoId = this.lastID;

            // Envia WhatsApp
            db.get(`SELECT nome, whatsapp FROM clientes WHERE id = ?`, [cliente_id], async (err, cliente) => {
                if (cliente && cliente.whatsapp && waClient.info) {
                    const numero = cliente.whatsapp.replace(/[^0-9]/g, '') + '@c.us';
                    const msg = `Olá ${cliente.nome}! 👋\n\n*Confirma seu horário?*\n🕒 ${data_hora}\n\n*1* = SIM\n*2* ou qualquer coisa = NÃO`;

                    try {
                        await waClient.sendMessage(numero, msg);
                        confirmacoesPendentes[numero] = {
                            id_agend: novoId,
                            cliente: cliente.nome,
                            data_hora: data_hora
                        };
                        console.log(`📤 WhatsApp enviado: ${cliente.whatsapp}`);
                    } catch (e) {
                        console.error('Erro WhatsApp:', e);
                    }
                } else {
                    console.log('Sem WhatsApp ou cliente não encontrado');
                }
            });

            res.json({ success: true, id: novoId });
        }
    );
});

const PDFDocument = require('pdfkit');

app.get('/api/relatorio-pdf', (req, res) => {
    const doc = new PDFDocument();
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=relatorio.pdf');
    doc.pipe(res);
    doc.fontSize(20).text('Relatório HAIR', 100, 100);
    // Adicione dados do BD aqui
    doc.end();
});


const PORT = 3000;
app.listen(PORT, () => {
    console.log(`🚀 Servidor HAIR + WhatsApp em http://localhost:${PORT}`);
});
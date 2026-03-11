const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const app = express();

const db = new sqlite3.Database('./data/salao.db');

app.use(express.json());
app.use(express.static('public'));

// --- INICIALIZAÇÃO DO BANCO ---
db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS configuracao_salao (id INTEGER PRIMARY KEY, razao_social TEXT, nome_fantasia TEXT, cnpj_cpf TEXT, endereco TEXT, whatsapp TEXT)`);
    db.run(`CREATE TABLE IF NOT EXISTS clientes (id INTEGER PRIMARY KEY AUTOINCREMENT, nome TEXT, cpf TEXT UNIQUE, whatsapp TEXT, data_nascimento DATE)`);
    db.run(`CREATE TABLE IF NOT EXISTS profissionais (id INTEGER PRIMARY KEY AUTOINCREMENT, nome TEXT, cpf TEXT UNIQUE, whatsapp TEXT, endereco TEXT)`);
    db.run(`CREATE TABLE IF NOT EXISTS servicos (id INTEGER PRIMARY KEY AUTOINCREMENT, grupo TEXT, descricao TEXT, tempo_padrao INTEGER, valor REAL)`);
    db.run(`CREATE TABLE IF NOT EXISTS agendamentos (id INTEGER PRIMARY KEY AUTOINCREMENT, cliente_id INTEGER, prof_id INTEGER, servico_id INTEGER, data_hora DATETIME, confirmado INTEGER DEFAULT 0)`);
    db.run(`CREATE TABLE IF NOT EXISTS financeiro (id INTEGER PRIMARY KEY AUTOINCREMENT, tipo TEXT, valor REAL, data_prevista DATE, status TEXT DEFAULT 'Pendente', tipo_gasto TEXT DEFAULT 'E')`);
});

// --- ROTAS DA EMPRESA ---
app.get('/api/salao/verificar', (req, res) => {
    db.get(`SELECT COUNT(*) as total FROM configuracao_salao`, [], (err, row) => {
        res.json({ configurado: row && row.total > 0 });
    });
});

app.get('/api/salao/dados', (req, res) => {
    db.get(`SELECT nome_fantasia FROM configuracao_salao LIMIT 1`, [], (err, row) => {
        res.json(row || { nome_fantasia: "Sistema HAIR" });
    });
});

app.get('/api/salao/dados_completos', (req, res) => {
    db.get(`SELECT * FROM configuracao_salao LIMIT 1`, [], (err, row) => {
        res.json(row || {});
    });
});

app.post('/api/salao', (req, res) => {
    const { razao, fantasia, cnpj, endereco, whatsapp } = req.body;
    const sql = `INSERT OR REPLACE INTO configuracao_salao (id, razao_social, nome_fantasia, cnpj_cpf, endereco, whatsapp) VALUES (1, ?, ?, ?, ?, ?)`;
    db.run(sql, [razao, fantasia, cnpj, endereco, whatsapp], (err) => {
        res.json({ success: !err });
    });
});

// --- ROTAS DE CLIENTES ---
app.get('/api/clientes', (req, res) => {
    db.all(`SELECT * FROM clientes ORDER BY nome`, [], (err, rows) => res.json(rows || []));
});

app.post('/api/clientes', (req, res) => {
    const { nome, cpf, whatsapp, nascimento } = req.body;
    const sql = `INSERT INTO clientes (nome, cpf, whatsapp, data_nascimento) VALUES (?, ?, ?, ?)`;
    db.run(sql, [nome, cpf, whatsapp, nascimento], function (err) {
        if (err && err.message.includes("UNIQUE")) return res.status(400).json({ success: false, message: "CPF já cadastrado!" });
        res.json({ success: !err, id: this.lastID });
    });
});

// --- ROTAS DE PROFISSIONAIS ---
app.get('/api/profissionais', (req, res) => {
    db.all(`SELECT * FROM profissionais ORDER BY nome`, [], (err, rows) => res.json(rows || []));
});

app.post('/api/profissionais', (req, res) => {
    const { nome, cpf, whatsapp, endereco } = req.body;
    const sql = `INSERT INTO profissionais (nome, cpf, whatsapp, endereco) VALUES (?, ?, ?, ?)`;
    db.run(sql, [nome, cpf, whatsapp, endereco], function (err) {
        if (err && err.message.includes("UNIQUE")) return res.status(400).json({ success: false, message: "CPF já cadastrado!" });
        res.json({ success: !err });
    });
});

// --- ROTAS DE SERVIÇOS ---
app.get('/api/servicos', (req, res) => {
    db.all(`SELECT * FROM servicos ORDER BY descricao`, [], (err, rows) => res.json(rows || []));
});

app.post('/api/servicos', (req, res) => {
    const { grupo, descricao, tempo_padrao, valor } = req.body;
    const sql = `INSERT INTO servicos (grupo, descricao, tempo_padrao, valor) VALUES (?, ?, ?, ?)`;
    db.run(sql, [grupo, descricao, tempo_padrao, valor], (err) => res.json({ success: !err }));
});

// --- ROTAS DE AGENDAMENTOS ---
app.post('/api/agendamentos', (req, res) => {
    const { cliente_id, prof_id, servico_id, data_hora } = req.body;
    const sql = `INSERT INTO agendamentos (cliente_id, prof_id, servico_id, data_hora) VALUES (?, ?, ?, ?)`;
    db.run(sql, [cliente_id, prof_id, servico_id, data_hora], function (err) {
        res.json({ success: !err, id: this.lastID });
    });
});

app.get('/api/agendamentos/lista', (req, res) => {
    const { data } = req.query;
    const sql = `SELECT a.data_hora, c.nome as cliente, p.nome as profissional, s.descricao as servico, s.valor as valor_servico 
                 FROM agendamentos a 
                 JOIN clientes c ON a.cliente_id = c.id 
                 JOIN profissionais p ON a.prof_id = p.id 
                 JOIN servicos s ON a.servico_id = s.id 
                 WHERE date(a.data_hora) = ? ORDER BY a.data_hora ASC`;
    db.all(sql, [data], (err, rows) => res.json(rows || []));
});

app.get('/api/agendamentos/todos', (req, res) => {
    const sql = `SELECT a.data_hora, c.nome as cliente, p.nome as profissional, s.descricao as servico 
                 FROM agendamentos a JOIN clientes c ON a.cliente_id = c.id 
                 JOIN profissionais p ON a.prof_id = p.id 
                 JOIN servicos s ON a.servico_id = s.id 
                 ORDER BY a.data_hora DESC LIMIT 50`;
    db.all(sql, [], (err, rows) => res.json(rows || []));
});

// --- ROTAS FINANCEIRAS ---
app.post('/api/financeiro', (req, res) => {
    const { tipo, valor, data, tipo_gasto } = req.body;
    const sql = `INSERT INTO financeiro (tipo, valor, data_prevista, status, tipo_gasto) VALUES (?, ?, ?, 'Confirmado', ?)`;
    db.run(sql, [tipo, valor, data, tipo_gasto], (err) => res.json({ success: !err }));
});

app.get('/api/financeiro/pendencias', (req, res) => {
    const { data } = req.query;
    db.all(`SELECT * FROM financeiro WHERE data_prevista = ? AND status = 'Pendente'`, [data], (err, rows) => res.json(rows || []));
});

app.get('/api/relatorios', (req, res) => {
    const { inicio, fim } = req.query;
    const sql = `SELECT tipo, valor, data_prevista, tipo_gasto FROM financeiro 
                 WHERE data_prevista BETWEEN ? AND ? AND status = 'Confirmado' ORDER BY data_prevista ASC`;
    db.all(sql, [inicio, fim], (err, rows) => res.json(rows || []));
});

const PORT = 3000;
app.listen(PORT, () => console.log(`🚀 Servidor rodando em http://localhost:${PORT}`));
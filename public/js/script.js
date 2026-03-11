// --- 1. VARIÁVEIS GLOBAIS ---
let listaClientesGlobal = [];

// --- 2. NAVEGAÇÃO ---
function showSection(sectionId) {
    const todasSessoes = document.querySelectorAll('.form-section');
    todasSessoes.forEach(sec => { sec.style.display = 'none'; });

    const target = document.getElementById('sec-' + sectionId);
    if (target) {
        target.style.display = 'block';
        if (sectionId === 'salao') carregarDadosEmpresaParaEdicao();
        if (sectionId !== 'salao') {
            const form = target.querySelector('form');
            if (form) form.reset();
        }
    }

    if (sectionId === 'clientes') carregarListaClientes();
    if (sectionId === 'financeiro') verificarContasDoDia();
    if (sectionId === 'relatorios') configurarDatasRelatorio();
    if (sectionId === 'dashboard') carregarAgendaDoDia();
    if (sectionId === 'profissionais') carregarListaProfissionais();
    if (sectionId === 'servicos') carregarListaServicos();
    if (sectionId === 'agendamento') {
        carregarDadosAgendamento();
        carregarListaAgendamentosGeral();
    }
}

// --- 3. CARREGAMENTOS ---

async function carregarDadosEmpresaParaEdicao() {
    try {
        const res = await fetch('/api/salao/dados_completos');
        const d = await res.json();
        if (d.razao_social) {
            document.getElementById('razao').value = d.razao_social;
            document.getElementById('fantasia').value = d.nome_fantasia;
            document.getElementById('cnpj').value = d.cnpj_cpf;
            document.getElementById('end_salao').value = d.endereco;
            document.getElementById('zap_salao').value = d.whatsapp;
        }
    } catch (e) { console.error(e); }
}

function configurarDatasRelatorio() {
    const agora = new Date();
    const primeiroDia = new Date(agora.getFullYear(), agora.getMonth(), 1).toISOString().split('T')[0];
    const ultimoDia = new Date(agora.getFullYear(), agora.getMonth() + 1, 0).toISOString().split('T')[0];
    document.getElementById('rel_inicio').value = primeiroDia;
    document.getElementById('rel_fim').value = ultimoDia;
}

async function carregarAgendaDoDia() {
    const campoData = document.getElementById('filtro-data-agenda');
    if (!campoData.value) campoData.value = new Date().toISOString().split('T')[0];
    const data = campoData.value;

    try {
        const res = await fetch(`/api/agendamentos/lista?data=${data}`);
        const agenda = await res.json();
        const tbody = document.getElementById('lista-agenda-dia');
        const displayFat = document.getElementById('dash-fin-hoje');

        let somaTotal = 0;
        tbody.innerHTML = agenda.map(a => {
            somaTotal += parseFloat(a.valor_servico || 0);
            return `<tr><td>${a.data_hora.slice(11, 16)}</td><td>${a.cliente}</td><td>${a.servico}</td><td>${a.profissional}</td></tr>`;
        }).join('');

        displayFat.innerText = `+ R$ ${somaTotal.toFixed(2)}`;
        displayFat.style.color = '#00008B';
    } catch (e) { console.error(e); }
}

async function carregarDadosAgendamento() {
    const [resCli, resProf, resServ] = await Promise.all([
        fetch('/api/clientes').then(r => r.json()),
        fetch('/api/profissionais').then(r => r.json()),
        fetch('/api/servicos').then(r => r.json())
    ]);
    document.getElementById('agen_cliente').innerHTML = '<option value="">Cliente...</option>' + resCli.map(c => `<option value="${c.id}">${c.nome}</option>`).join('');
    document.getElementById('agen_prof').innerHTML = '<option value="">Profissional...</option>' + resProf.map(p => `<option value="${p.id}">${p.nome}</option>`).join('');
    document.getElementById('agen_servico').innerHTML = '<option value="">Serviço...</option>' + resServ.map(s => `<option value="${s.id}">${s.descricao}</option>`).join('');
}

// --- 4. SUBMITS (CADASTROS) ---

// Empresa
document.getElementById('form-salao')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const dados = {
        razao: document.getElementById('razao').value,
        fantasia: document.getElementById('fantasia').value,
        cnpj: document.getElementById('cnpj').value,
        endereco: document.getElementById('end_salao').value,
        whatsapp: document.getElementById('zap_salao').value
    };
    const res = await fetch('/api/salao', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dados) });
    const r = await res.json();
    if (r.success) { alert("Empresa salva!"); carregarNomeNoTopo(); showSection('dashboard'); }
});

// Clientes
document.getElementById('form-cliente')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const dados = { nome: document.getElementById('cli_nome').value, cpf: document.getElementById('cli_cpf').value, whatsapp: document.getElementById('cli_zap').value, nascimento: document.getElementById('cli_nasc').value };
    const res = await fetch('/api/clientes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dados) });
    const r = await res.json();
    if (r.success) { alert("Cliente salvo!"); e.target.reset(); carregarListaClientes(); } else alert(r.message || "Erro");
});

// Profissionais
document.getElementById('form-prof')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const dados = { nome: document.getElementById('prof_nome').value, cpf: document.getElementById('prof_cpf').value, whatsapp: document.getElementById('prof_zap').value, endereco: document.getElementById('prof_end').value };
    const res = await fetch('/api/profissionais', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dados) });
    const r = await res.json();
    if (r.success) { alert("Profissional salvo!"); e.target.reset(); carregarListaProfissionais(); }
});

// Serviços
document.getElementById('form-serv')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const dados = { grupo: document.getElementById('serv_grupo').value, descricao: document.getElementById('serv_desc').value, tempo_padrao: document.getElementById('serv_tempo').value, valor: document.getElementById('serv_valor').value.replace(',', '.') };
    const res = await fetch('/api/servicos', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dados) });
    if ((await res.json()).success) { alert("Serviço salvo!"); e.target.reset(); carregarListaServicos(); }
});

// Agendamento
document.getElementById('form-agendamento')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const dados = { cliente_id: document.getElementById('agen_cliente').value, prof_id: document.getElementById('agen_prof').value, servico_id: document.getElementById('agen_servico').value, data_hora: document.getElementById('agen_data').value };
    const res = await fetch('/api/agendamentos', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dados) });
    if ((await res.json()).success) { alert("Agendado!"); e.target.reset(); carregarAgendaDoDia(); carregarListaAgendamentosGeral(); }
});

// Financeiro
document.getElementById('form-financeiro')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const dados = { tipo: document.getElementById('fin_tipo').value, valor: document.getElementById('fin_valor').value, data: document.getElementById('fin_data').value, tipo_gasto: document.querySelector('input[name="tipo_gasto"]:checked').value };
    const res = await fetch('/api/financeiro', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dados) });
    if ((await res.json()).success) { alert("Lançado!"); e.target.reset(); }
});

// --- 5. GRIDS E RELATÓRIOS ---

async function carregarListaClientes() {
    const res = await fetch('/api/clientes');
    const dados = await res.json();
    document.getElementById('corpo-tabela-clientes').innerHTML = dados.map(c => `<tr><td>${c.nome}</td><td>${c.cpf}</td><td>${c.whatsapp}</td><td>${c.data_nascimento}</td></tr>`).join('');
}

async function carregarListaProfissionais() {
    const res = await fetch('/api/profissionais');
    const dados = await res.json();
    document.getElementById('corpo-tabela-profissionais').innerHTML = dados.map(p => `<tr><td>${p.nome}</td><td>${p.whatsapp}</td><td>${p.endereco}</td></tr>`).join('');
}

async function carregarListaServicos() {
    const res = await fetch('/api/servicos');
    const dados = await res.json();
    document.getElementById('corpo-tabela-servicos').innerHTML = dados.map(s => `<tr><td>${s.grupo}</td><td>${s.descricao}</td><td>${s.tempo_padrao}m</td><td align="right">R$ ${parseFloat(s.valor).toFixed(2)}</td></tr>`).join('');
}

async function carregarListaAgendamentosGeral() {
    const res = await fetch('/api/agendamentos/todos');
    const dados = await res.json();
    document.getElementById('corpo-tabela-agendamentos').innerHTML = dados.map(a => `<tr><td>${new Date(a.data_hora).toLocaleString()}</td><td>${a.cliente}</td><td>${a.servico}</td><td>${a.profissional}</td></tr>`).join('');
}

async function gerarRelatorio() {
    const inicio = document.getElementById('rel_inicio').value;
    const fim = document.getElementById('rel_fim').value;
    const res = await fetch(`/api/relatorios?inicio=${inicio}&fim=${fim}`);
    const dados = await res.json();

    let fat = 0, gasE = 0, gasP = 0;
    const tbody = document.querySelector('#tabela-detalhes tbody');
    tbody.innerHTML = dados.map(item => {
        const v = parseFloat(item.valor);
        const isRec = item.tipo === 'Receber';
        if (isRec) fat += v; else (item.tipo_gasto === 'E' ? gasE += v : gasP += v);
        return `<tr style="color: ${isRec ? '#00008B' : 'red'}"><td>${item.data_prevista}</td><td>${item.tipo} ${isRec ? '' : (item.tipo_gasto === 'E' ? '🏢' : '👤')}</td><td align="right">R$ ${v.toFixed(2)}</td></tr>`;
    }).join('');

    const totalGas = gasE + gasP;
    document.getElementById('res_faturamento').innerText = `+ R$ ${fat.toFixed(2)}`;
    document.getElementById('res_gastos').innerText = `- R$ ${totalGas.toFixed(2)}`;
    document.getElementById('resumo-financeiro-final').style.display = 'block';
    document.getElementById('total-final-receitas').innerText = `+ R$ ${fat.toFixed(2)}`;
    document.getElementById('total-final-gastos').innerText = `- R$ ${totalGas.toFixed(2)}`;
    document.getElementById('total-empresa').innerText = `- R$ ${gasE.toFixed(2)}`;
    document.getElementById('total-pessoal').innerText = `- R$ ${gasP.toFixed(2)}`;
    document.getElementById('saldo-geral-final').innerText = `R$ ${(fat - totalGas).toFixed(2)}`;
    document.getElementById('periodo-relatorio-texto').innerText = `${inicio} até ${fim}`;
}

async function carregarNomeNoTopo() {
    const res = await fetch('/api/salao/dados');
    const d = await res.json();
    document.getElementById('topo-nome-fantasia').innerText = d.nome_fantasia;
}

window.onload = () => { carregarNomeNoTopo(); document.getElementById('menu-principal').style.display = 'flex'; showSection('dashboard'); };
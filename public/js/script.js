// --- VARIÁVEIS GLOBAIS ---
let dadosSalaoTemporarios = null;
let listaClientesGlobal = []; // ESSENCIAL PARA O WHATSAPP FUNCIONAR

// --- NAVEGAÇÃO ---
// --- NAVEGAÇÃO COM LIMPEZA DE TELA ---
function showSection(sectionId) {
    // 1. Esconde todas as seções
    document.querySelectorAll('.form-section').forEach(sec => {
        sec.style.display = 'none';
    });

    if (sectionId === 'dashboard') carregarAgendaDoDia();  // <-- ADICIONE

    // 2. Localiza a seção alvo
    const target = document.getElementById('sec-' + sectionId);
    if (target) {
        target.style.display = 'block';

        // 3. LIMPEZA AUTOMÁTICA
        const form = target.querySelector('form');
        // Importante: não limpamos o formulário do SALÃO para não perder o que foi digitado antes de confirmar
        if (form && sectionId !== 'salao') {
            form.reset();

            const areaZap = document.getElementById('exibir-zap-cliente');
            if (areaZap) areaZap.style.display = 'none';
        }
    }

    // 4. Gatilhos de carregamento (ADICIONE A LINHA DOS PROFISSIONAIS AQUI)
    if (sectionId === 'financeiro') verificarContasDoDia();
    if (sectionId === 'agendamento') carregarDadosAgendamento();
    if (sectionId === 'profissionais') carregarListaProfissionais(); // <--- ESTA LINHA FALTAVA
    //if (sectionId === 'dashboard') carregarResumoDashboard(); 
}

// --- ITEM 1: CONFIGURAÇÃO DO SALÃO ---
document.getElementById('form-salao').addEventListener('submit', function (e) {
    e.preventDefault();

    // 1. Armazena temporariamente para conferência
    dadosSalaoTemporarios = {
        razao: document.getElementById('razao').value,
        fantasia: document.getElementById('fantasia').value,
        cnpj: document.getElementById('cnpj').value,
        endereco: document.getElementById('end_salao').value,
        whatsapp: document.getElementById('zap_salao').value
    };

    // 2. Trava os campos
    Array.from(this.elements).forEach(el => el.disabled = true);

    // 3. Troca os botões (Garanta que a div confirmacao-salao exista no HTML)
    document.getElementById('botoes-salvar').style.display = 'none';
    const areaConfirma = document.getElementById('confirmacao-salao');
    if (areaConfirma) areaConfirma.style.display = 'flex';
});

// --- FUNÇÕES DOS BOTÕES (PRECISAM ESTAR NO ESCOPO GLOBAL) ---

function refazerCadastro() {
    //console.log("Botão Refazer clicado"); // Isso ajuda a testar no F12
    const form = document.getElementById('form-salao');

    // 1. Destrava os campos
    Array.from(form.elements).forEach(el => el.disabled = false);

    // 2. Volta os botões originais
    document.getElementById('botoes-salvar').style.display = 'block';
    document.getElementById('confirmacao-salao').style.display = 'none';

    // 3. Foco no primeiro campo
    document.getElementById('razao').focus();
}

async function confirmarCadastroFinal() {
    // Aqui você já tem o código que salva os dados
    const success = await salvarDados('/api/salao', dadosSalaoTemporarios);
    if (success) {
        alert('Configuração salva com sucesso!');
        // Mostrar o menu principal
        document.getElementById('menu-principal').style.display = 'flex'; // ou 'block'
        // Esconder a seção de configuração
        document.getElementById('sec-salao').style.display = 'none';
        // Carregar o nome no topo
        carregarNomeNoTopo();
        // Mostrar a seção do dashboard
        showSection('dashboard');
    }
}

// --- SALVAMENTO GENÉRICO ---
async function salvarDados(endpoint, dados, formId = null) {
    try {
        const response = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(dados)
        });
        const result = await response.json();
        if (result.success) {
            //alert('Operação realizada com sucesso!');
            if (formId) document.getElementById(formId).reset();
            return result.id || true; // Retorna o ID se existir
        }
    } catch (error) {
        console.error('Erro:', error);
        alert('Erro de conexão com o servidor.');
    }
    return false;
}

// Eventos de Submissão
document.getElementById('form-cliente').addEventListener('submit', (e) => {
    e.preventDefault();
    const dados = {
        nome: document.getElementById('cli_nome').value,
        cpf: document.getElementById('cli_cpf').value,
        whatsapp: document.getElementById('cli_zap').value,
        nascimento: document.getElementById('cli_nasc').value
    };
    salvarDados('/api/clientes', dados, 'form-cliente');
});

document.getElementById('form-prof').addEventListener('submit', (e) => {
    e.preventDefault();
    const dados = {
        nome: document.getElementById('prof_nome').value,
        cpf: document.getElementById('prof_cpf').value,
        whatsapp: document.getElementById('prof_zap').value,
        endereco: document.getElementById('prof_end').value
    };
    salvarDados('/api/profissionais', dados, 'form-prof');
});

document.getElementById('form-serv').addEventListener('submit', async (e) => {
    e.preventDefault();
    const dados = {
        grupo: document.getElementById('serv_grupo').value,
        descricao: document.getElementById('serv_desc').value,
        tempo_padrao: document.getElementById('serv_tempo').value,
        valor: document.getElementById('serv_valor').value // ADICIONADO
    };
    await salvarDados('/api/servicos', dados, 'form-serv');
    // Adicione aqui uma função carregarListaServicos() se quiser grid neles também
});

// --- ITEM 5: AGENDAMENTO (CARREGAMENTO COMPLETO) ---
function openModalCliente() { document.getElementById('modalCliente').style.display = 'flex'; }
function closeModalCliente() { document.getElementById('modalCliente').style.display = 'none'; }

async function carregarDadosAgendamento() {
    // 1. Carregar Clientes
    const resCli = await fetch('/api/clientes');
    listaClientesGlobal = await resCli.json();
    const selectCli = document.getElementById('agen_cliente');
    selectCli.innerHTML = '<option value="">Selecione o Cliente...</option>';
    listaClientesGlobal.forEach(c => selectCli.innerHTML += `<option value="${c.id}">${c.nome}</option>`);

    // 2. Carregar Profissionais (Adicionado)
    const resProf = await fetch('/api/profissionais');
    const profissionais = await resProf.json();
    const selectProf = document.getElementById('agen_prof');
    selectProf.innerHTML = '<option value="">Selecione o Profissional...</option>';
    profissionais.forEach(p => selectProf.innerHTML += `<option value="${p.id}">${p.nome}</option>`);

    // 3. Carregar Serviços (Adicionado)
    const resServ = await fetch('/api/servicos');
    const servicos = await resServ.json();
    const selectServ = document.getElementById('agen_servico');
    selectServ.innerHTML = '<option value="">Selecione o Serviço...</option>';
    servicos.forEach(s => {
        selectServ.innerHTML += `<option value="${s.id}" data-categoria="${s.grupo}">${s.descricao}</option>`;
    });
}

// Escuta a mudança no campo de cliente para mostrar o WhatsApp
document.getElementById('agen_cliente').addEventListener('change', function () {
    const clienteId = this.value;
    const areaZap = document.getElementById('exibir-zap-cliente');
    const spanZap = document.getElementById('zap-cliente-selecionado');

    if (clienteId) {
        const cliente = listaClientesGlobal.find(c => c.id == clienteId);
        if (cliente) {
            spanZap.innerText = cliente.whatsapp || "Não informado";
            areaZap.style.display = 'block';
        }
    } else {
        areaZap.style.display = 'none';
    }
});

// Fundo dinâmico (Ajustado)
document.getElementById('agen_servico').addEventListener('change', function () {
    const option = this.options[this.selectedIndex];
    const cat = option.getAttribute('data-categoria');
    const sec = document.getElementById('sec-agendamento');
    sec.classList.remove('bg-cabelo', 'bg-barba', 'bg-unha', 'bg-cilios');
    if (cat) sec.classList.add('bg-' + cat.toLowerCase());
});

async function salvarClienteRapido() {
    const nomeInput = document.getElementById('quick_nome');
    const zapInput = document.getElementById('quick_zap');
    if (!nomeInput.value) return alert("Digite o nome!");

    const response = await fetch('/api/clientes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nome: nomeInput.value, whatsapp: zapInput.value })
    });
    const result = await response.json();

    if (result.success) {
        await carregarDadosAgendamento();
        document.getElementById('agen_cliente').value = result.id;
        // Dispara o evento de change manualmente para mostrar o zap
        document.getElementById('agen_cliente').dispatchEvent(new Event('change'));

        nomeInput.value = ''; zapInput.value = '';
        closeModalCliente();
    }
}

// --- FINANCEIRO E RELATÓRIOS (Mantidos) ---
async function verificarContasDoDia() {
    const hoje = new Date().toISOString().split('T')[0];
    const res = await fetch(`/api/financeiro/pendencias?data=${hoje}`);
    const pendencias = await res.json();
    const areaAlerta = document.getElementById('alerta-pendencias');
    const lista = document.getElementById('lista-pendencias');
    if (pendencias.length > 0) {
        areaAlerta.style.display = 'block';
        lista.innerHTML = '';
        pendencias.forEach(item => {
            lista.innerHTML += `<li>${item.tipo}: R$ ${item.valor.toFixed(2)} <button onclick="confirmarMovimentacao(${item.id})">Confirmar</button></li>`;
        });
    } else { areaAlerta.style.display = 'none'; }
}

async function confirmarMovimentacao(id) {
    const response = await fetch(`/api/financeiro/confirmar/${id}`, { method: 'PUT' });
    if ((await response.json()).success) { alert('Confirmado!'); verificarContasDoDia(); }
}

async function gerarRelatorio() {
    const inicio = document.getElementById('rel_inicio').value;
    const fim = document.getElementById('rel_fim').value;
    if (!inicio || !fim) return alert("Selecione o período!");
    const response = await fetch(`/api/relatorios?inicio=${inicio}&fim=${fim}`);
    const dados = await response.json();
    let fat = 0, gas = 0;
    const tbody = document.querySelector('#tabela-detalhes tbody');
    tbody.innerHTML = '';
    dados.forEach(item => {
        const v = parseFloat(item.valor);
        if (item.tipo === 'Receber') fat += v; else gas += v;
        tbody.innerHTML += `<tr><td>${item.data_prevista}</td><td>${item.tipo}</td><td style="text-align:right">R$ ${v.toFixed(2)}</td></tr>`;
    });
    document.getElementById('res_faturamento').innerText = `R$ ${fat.toFixed(2)}`;
    document.getElementById('res_gastos').innerText = `R$ ${gas.toFixed(2)}`;
    document.getElementById('res_lucro').innerText = `R$ ${(fat - gas).toFixed(2)}`;
}

// --- INICIALIZAÇÃO ---
async function verificarConfiguracaoInicial() {
    try {
        const response = await fetch('/api/salao/verificar');
        const data = await response.json();
        const menu = document.getElementById('menu-principal');
        if (data.configurado) {
            // Já existe configuração, esconder a seção de configuração
            document.getElementById('sec-salao').style.display = 'none';

            // Mostrar o menu principal
            document.getElementById('menu-principal').style.display = 'flex';

            // Carregar o nome do salão no topo
            carregarNomeNoTopo();

            // Mostrar a seção do dashboard
            showSection('dashboard');
        } else {
            // Ainda não configurou, mostrar a seção de configuração
            document.getElementById('sec-salao').style.display = 'block';

            // Esconder o menu principal
            document.getElementById('menu-principal').style.display = 'none';

            // Mostrar a seção de configuração
            showSection('salao');
        }
    } catch (e) { console.error(e); }
}

async function carregarNomeNoTopo() {
    const res = await fetch('/api/salao/dados');
    const dados = await res.json();
    if (dados?.nome_fantasia) document.getElementById('topo-nome-fantasia').innerText = dados.nome_fantasia;
}

// Função para carregar e exibir a lista de profissionais
async function carregarListaProfissionais() {
    try {
        const response = await fetch('/api/profissionais');
        const profissionais = await response.json();

        const tbody = document.getElementById('corpo-tabela-profissionais');
        tbody.innerHTML = ''; // Limpa a tabela antes de preencher

        profissionais.forEach(p => {
            tbody.innerHTML += `
                <tr>
                    <td style="padding: 10px; border: 1px solid #ddd;">${p.nome}</td>
                    <td style="padding: 10px; border: 1px solid #ddd;">${p.cpf || '---'}</td>
                    <td style="padding: 10px; border: 1px solid #ddd;">${p.whatsapp}</td>
                    <td style="padding: 10px; border: 1px solid #ddd;">${p.endereco || '---'}</td>
                </tr>
            `;
        });
    } catch (error) {
        console.error('Erro ao carregar profissionais:', error);
    }
}

// Atualize o evento de submit para recarregar a lista após salvar
document.getElementById('form-prof').addEventListener('submit', async (e) => {
    e.preventDefault();
    const dados = {
        nome: document.getElementById('prof_nome').value,
        cpf: document.getElementById('prof_cpf').value,
        whatsapp: document.getElementById('prof_zap').value,
        endereco: document.getElementById('prof_end').value
    };

    const sucesso = await salvarDados('/api/profissionais', dados, 'form-prof');
    if (sucesso) {
        carregarListaProfissionais(); // Atualiza a grid na hora
    }
});

// Chame a função ao mostrar a seção de profissionais
function showSection(sectionId) {
    // ... seu código de navegação existente ...
    if (sectionId === 'profissionais') carregarListaProfissionais();
}

// Carrega agenda do dia
async function carregarAgendaDoDia() {
    const data = document.getElementById('filtro-data-agenda').value || new Date().toISOString().split('T')[0];
    const res = await fetch(`/api/agendamentos/lista?data=${data}`);
    const agendamentos = await res.json();
    const tbody = document.getElementById('lista-agenda-dia');
    tbody.innerHTML = '';
    let totalEsperado = 0;
    agendamentos.forEach(a => {
        tbody.innerHTML += `<tr><td>${a.data_hora.slice(11, 16)}</td><td>${a.cliente}</td><td>${a.servico}</td><td>${a.profissional}</td></tr>`;
        // Some valores se backend retornar (adicione valor na rota /api/agendamentos/lista)
    });
    document.getElementById('dash-fin-hoje').innerText = `R$ ${totalEsperado.toFixed(2)}`;
}

// Form agendamento
document.getElementById('form-agendamento').addEventListener('submit', async (e) => {
    e.preventDefault();
    const dados = {
        cliente_id: document.getElementById('agen_cliente').value,
        prof_id: document.getElementById('agen_prof').value,
        servico_id: document.getElementById('agen_servico').value,
        data_hora: document.getElementById('agen_data').value
    };
    const success = await salvarDados('/api/agendamentos', dados);
    if (success) alert('Agendamento confirmado!');
});

// Funções para configuração salão
async function confirmarCadastroFinal() {
    if (!dadosSalaoTemporarios) return alert('Preencha os dados primeiro!');

    const success = await salvarDados('/api/salao', dadosSalaoTemporarios);
    if (success) {
        alert('✅ Configuração salva!');
        document.getElementById('menu-principal').style.display = 'flex';
        document.getElementById('sec-salao').style.display = 'none';
        carregarNomeNoTopo();
        showSection('dashboard');
    }
}

function refazerCadastro() {
    const form = document.getElementById('form-salao');
    Array.from(form.elements).forEach(el => el.disabled = false);
    document.getElementById('botoes-salvar').style.display = 'block';
    document.getElementById('confirmacao-salao').style.display = 'none';
    document.getElementById('razao').focus();
}

window.onload = () => { verificarConfiguracaoInicial(); };
window.confirmarCadastroFinal = confirmarCadastroFinal;
window.refazerCadastro = refazerCadastro;
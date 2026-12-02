// Conexão com o Supabase (a mesma chave pública do site do cliente)
const SUPABASE_URL = 'https://vdtjxggeydahypakbjuk.supabase.co';
const SUPABASE_KEY = 'sb_publishable_-6bDgGkCzH7D-P_A4KRCyQ_QEa4dSsR';
const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// Barbearia do dono que está logado
let estabelecimento = null;

// Mostra uma tela e esconde as outras (igual ao app.js)
function mostrarTela(id) {
  document.querySelectorAll('.tela').forEach((tela) => tela.classList.remove('ativa'));
  document.querySelector(`#${id}`).classList.add('ativa');
  window.scrollTo(0, 0);
}

// Ao abrir a página: já está logado? Vai direto pro painel.
async function iniciar() {
  const { data } = await db.auth.getSession();

  if (data.session) {
    await abrirPainel(data.session.user);
  } else {
    mostrarTela('tela-login');
  }
}

// Busca a barbearia cujo dono é o usuário logado e mostra o painel
async function abrirPainel(usuario) {
  const { data, error } = await db
    .from('estabelecimentos')
    .select('id, nome, slug')
    .eq('dono_id', usuario.id)
    .single();

  if (error) {
    console.error(error);
    await db.auth.signOut();
    mostrarErro('Este usuário não é dono de nenhuma barbearia.');
    mostrarTela('tela-login');
    return;
  }

  estabelecimento = data;
  document.querySelector('#painel-nome').textContent = estabelecimento.nome;
  mostrarTela('tela-painel');
  carregarAgenda();
  carregarServicos();
  carregarSemana();
  carregarFolgas();
}

function mostrarErro(texto) {
  const erro = document.querySelector('#login-erro');
  erro.textContent = texto;
  erro.classList.remove('escondido');
}

// Formulário de login
document.querySelector('#form-login').addEventListener('submit', async (evento) => {
  evento.preventDefault(); // não recarrega a página

  const botao = document.querySelector('#botao-entrar');
  botao.disabled = true;
  botao.textContent = 'Entrando...';

  const { data, error } = await db.auth.signInWithPassword({
    email: document.querySelector('#login-email').value.trim(),
    password: document.querySelector('#login-senha').value,
  });

  botao.disabled = false;
  botao.textContent = 'Entrar';

  if (error) {
    console.error(error);
    mostrarErro('E-mail ou senha incorretos.');
    return;
  }

  document.querySelector('#login-erro').classList.add('escondido');
  await abrirPainel(data.user);
});

// Botão Sair
document.querySelector('#botao-sair').addEventListener('click', async () => {
  await db.auth.signOut();
  document.querySelector('#login-senha').value = '';
  mostrarTela('tela-login');
});

// ===== AGENDA DO DIA =====

// Data no formato do banco: "2026-12-02" (mesmo truque do app.js)
function isoDia(data) {
  return data.toLocaleDateString('sv-SE');
}

// Hora "09:00" a partir do texto do banco
function formatarHora(texto) {
  return new Date(texto).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

// Dia que está aparecendo na agenda (começa em hoje)
let diaAgenda = new Date();

// Avança ou volta dias: mudarDia(1) = amanhã, mudarDia(-1) = ontem
function mudarDia(quantidade) {
  diaAgenda.setDate(diaAgenda.getDate() + quantidade);
  carregarAgenda();
}

document.querySelector('#dia-anterior').addEventListener('click', () => mudarDia(-1));
document.querySelector('#dia-seguinte').addEventListener('click', () => mudarDia(1));
document.querySelector('#botao-hoje').addEventListener('click', () => {
  diaAgenda = new Date();
  carregarAgenda();
});

async function carregarAgenda() {
  const lista = document.querySelector('#lista-agenda');
  lista.innerHTML = '<p class="aviso">Carregando agenda...</p>';

  document.querySelector('#agenda-titulo').textContent = diaAgenda.toLocaleDateString('pt-BR', {
    weekday: 'long', day: 'numeric', month: 'long'
  });

  // Intervalo do dia inteiro, no horário de Brasília
  const dia = isoDia(diaAgenda);
  const amanha = new Date(diaAgenda);
  amanha.setDate(amanha.getDate() + 1);

  const { data: agendamentos, error } = await db
    .from('agendamentos')
    .select('id, inicio, fim, nome_cliente, telefone, status, servicos(nome)') // servicos(nome) = "junta" o nome do serviço
    .eq('estabelecimento_id', estabelecimento.id)
    .gte('inicio', `${dia}T00:00:00-03:00`)            // a partir de 00:00 deste dia
    .lt('inicio', `${isoDia(amanha)}T00:00:00-03:00`)  // antes de 00:00 do dia seguinte
    .order('inicio');

  if (error) {
    console.error(error);
    lista.innerHTML = '<p class="erro">Erro ao carregar a agenda.</p>';
    return;
  }

  if (agendamentos.length === 0) {
    lista.innerHTML = '<p class="aviso">Nenhum agendamento neste dia.</p>';
    return;
  }

  lista.innerHTML = '';
  agendamentos.forEach((ag) => lista.appendChild(criarCartao(ag)));
}

// Monta o cartão de um agendamento
function criarCartao(ag) {
  const cartao = document.createElement('div');
  cartao.className = 'agendamento';
  if (ag.status === 'cancelado') cartao.classList.add('cancelado');

  // Link do WhatsApp do cliente (55 = Brasil)
  const numero = ag.telefone.replace(/\D/g, '');
  const whatsapp = numero.length <= 11 ? `55${numero}` : numero;

  // textContent (e não innerHTML) para o nome do cliente: evita que alguém
  // digite código HTML no nome e ele seja executado no painel
  cartao.innerHTML = `
    <div class="agendamento-hora">${formatarHora(ag.inicio)}<span>${formatarHora(ag.fim)}</span></div>
    <div class="agendamento-info">
      <strong class="ag-nome"></strong>
      <span class="ag-servico"></span>
      <a target="_blank">💬 WhatsApp</a>
    </div>`;
  cartao.querySelector('.ag-nome').textContent = ag.nome_cliente;
  cartao.querySelector('.ag-servico').textContent =
    ag.status === 'cancelado' ? `${ag.servicos.nome} · cancelado` : ag.servicos.nome;
  cartao.querySelector('a').href = `https://wa.me/${whatsapp}`;

  // Só agendamentos confirmados têm o botão Cancelar
  if (ag.status === 'confirmado') {
    const botao = document.createElement('button');
    botao.className = 'botao-cancelar';
    botao.textContent = 'Cancelar';
    botao.addEventListener('click', () => cancelar(ag));
    cartao.appendChild(botao);
  }

  return cartao;
}

// Cancela: não apaga, só muda o status (fica no histórico e libera o horário)
async function cancelar(ag) {
  const certeza = confirm(`Cancelar o horário de ${ag.nome_cliente} às ${formatarHora(ag.inicio)}?`);
  if (!certeza) return;

  const { error } = await db
    .from('agendamentos')
    .update({ status: 'cancelado' })
    .eq('id', ag.id);

  if (error) {
    console.error(error);
    alert('Não foi possível cancelar. Tente de novo.');
    return;
  }

  carregarAgenda(); // recarrega a lista já atualizada
}

// ===== ABAS =====
// Cada aba tem data-aba="id-da-seção". Clicou: mostra aquela seção e esconde as outras.
document.querySelectorAll('.aba').forEach((aba) => {
  aba.addEventListener('click', () => {
    document.querySelectorAll('.aba').forEach((a) => a.classList.remove('ativa'));
    document.querySelectorAll('.secao').forEach((secao) => secao.classList.add('escondido'));

    aba.classList.add('ativa');
    document.querySelector(`#${aba.dataset.aba}`).classList.remove('escondido');
  });
});

// ===== SERVIÇOS =====

async function carregarServicos() {
  const lista = document.querySelector('#lista-editar-servicos');
  lista.innerHTML = '<p class="aviso">Carregando serviços...</p>';

  // O dono vê também os inativos (a regra de RLS do dono permite)
  const { data: servicos, error } = await db
    .from('servicos')
    .select('id, nome, duracao_minutos, preco, ordem, ativo')
    .eq('estabelecimento_id', estabelecimento.id)
    .order('ordem');

  if (error) {
    console.error(error);
    lista.innerHTML = '<p class="erro">Erro ao carregar os serviços.</p>';
    return;
  }

  lista.innerHTML = '';
  servicos.forEach((servico) => lista.appendChild(criarFormServico(servico)));
}

// Monta o formulário de UM serviço. Sem "servico.id" = serviço novo.
function criarFormServico(servico) {
  const form = document.createElement('form');
  form.className = 'form-editar';
  form.innerHTML = `
    <label class="mini-campo">Nome
      <input name="nome" required maxlength="60">
    </label>
    <div class="form-linha">
      <label class="mini-campo">Duração (min)
        <input name="duracao" type="number" min="5" step="5" required>
      </label>
      <label class="mini-campo">Preço (R$)
        <input name="preco" type="number" min="0" step="0.01" placeholder="a consultar">
      </label>
      <label class="mini-campo">Posição
        <input name="ordem" type="number" min="1" required>
      </label>
    </div>
    <label class="form-check">
      <input name="ativo" type="checkbox"> Aparece no site
    </label>
    <div class="form-rodape">
      <button type="submit" class="botao-principal">Salvar</button>
      <span class="form-status"></span>
    </div>`;

  // Preenche com .value (seguro, igual ao textContent)
  form.elements.nome.value = servico.nome;
  form.elements.duracao.value = servico.duracao_minutos;
  form.elements.preco.value = servico.preco ?? ''; // ?? = se for null, usa ''
  form.elements.ordem.value = servico.ordem;
  form.elements.ativo.checked = servico.ativo;
  if (!servico.ativo) form.classList.add('inativo');

  form.addEventListener('submit', (evento) => {
    evento.preventDefault();
    salvarServico(form, servico);
  });

  return form;
}

async function salvarServico(form, servico) {
  const status = form.querySelector('.form-status');
  const botao = form.querySelector('button');
  botao.disabled = true;
  status.className = 'form-status';
  status.textContent = 'Salvando...';

  // Os dados como o banco espera (Number() transforma o texto do campo em número)
  const dados = {
    nome: form.elements.nome.value.trim(),
    duracao_minutos: Number(form.elements.duracao.value),
    preco: form.elements.preco.value === '' ? null : Number(form.elements.preco.value),
    ordem: Number(form.elements.ordem.value),
    ativo: form.elements.ativo.checked,
  };

  let resposta;
  if (servico.id) {
    // Já existe: atualiza (update)
    resposta = await db.from('servicos').update(dados).eq('id', servico.id);
  } else {
    // Novo: cria (insert) e pega o id que o banco gerou
    resposta = await db
      .from('servicos')
      .insert({ ...dados, estabelecimento_id: estabelecimento.id })
      .select('id')
      .single();
    if (!resposta.error) servico.id = resposta.data.id; // a partir de agora, é update
  }

  botao.disabled = false;

  if (resposta.error) {
    console.error(resposta.error);
    status.className = 'form-status erro';
    status.textContent = 'Erro ao salvar.';
    return;
  }

  form.classList.toggle('inativo', !dados.ativo);
  status.textContent = '✓ Salvo';
}

// Botão "+ Novo serviço": um formulário em branco no fim da lista
document.querySelector('#botao-novo-servico').addEventListener('click', () => {
  const lista = document.querySelector('#lista-editar-servicos');
  const proximaPosicao = lista.children.length + 1;
  const form = criarFormServico({ nome: '', duracao_minutos: 30, preco: null, ordem: proximaPosicao, ativo: true });
  lista.appendChild(form);
  form.elements.nome.focus();
});

// ===== HORÁRIOS DE TRABALHO =====

// Índice = número do dia no banco (0 = domingo ... 6 = sábado)
const NOMES_DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

// Dias que já existem no banco (para saber se é update, insert ou delete)
let diasSalvos = [];

async function carregarSemana() {
  const { data: horarios, error } = await db
    .from('horarios_trabalho')
    .select('dia_semana, hora_inicio, ultimo_inicio')
    .eq('estabelecimento_id', estabelecimento.id);

  if (error) {
    console.error(error);
    return;
  }

  diasSalvos = horarios.map((h) => h.dia_semana);

  const lista = document.querySelector('#lista-semana');
  lista.innerHTML = `
    <div class="dia-semana-linha dia-semana-cabecalho">
      <span>Dia</span><span>Abre às</span><span>Último início</span>
    </div>`;

  NOMES_DIAS.forEach((nome, numero) => {
    // .find = procura o horário deste dia (undefined se estiver fechado)
    const horario = horarios.find((h) => h.dia_semana === numero);

    const linha = document.createElement('div');
    linha.className = 'dia-semana-linha';
    linha.dataset.dia = numero;
    linha.innerHTML = `
      <label class="form-check"><input type="checkbox" class="dia-aberto"> ${nome}</label>
      <input type="time" class="dia-inicio" step="1800">
      <input type="time" class="dia-ultimo" step="1800">`;

    const aberto = linha.querySelector('.dia-aberto');
    const inicio = linha.querySelector('.dia-inicio');
    const ultimo = linha.querySelector('.dia-ultimo');

    // O banco devolve "09:00:00"; o campo de hora quer "09:00" (.slice(0, 5) = 5 primeiros caracteres)
    aberto.checked = Boolean(horario);
    inicio.value = horario ? horario.hora_inicio.slice(0, 5) : '09:00';
    ultimo.value = horario ? horario.ultimo_inicio.slice(0, 5) : '20:00';

    // Dia fechado: horas ficam desativadas
    const atualizar = () => {
      inicio.disabled = !aberto.checked;
      ultimo.disabled = !aberto.checked;
    };
    aberto.addEventListener('change', atualizar);
    atualizar();

    lista.appendChild(linha);
  });
}

document.querySelector('#form-semana').addEventListener('submit', async (evento) => {
  evento.preventDefault();
  const status = document.querySelector('#semana-status');
  status.className = 'form-status';
  status.textContent = 'Salvando...';

  // Uma "tarefa" (pedido ao banco) para cada dia que mudou
  const tarefas = [];

  for (const linha of document.querySelectorAll('#lista-semana [data-dia]')) {
    const dia = Number(linha.dataset.dia);
    const aberto = linha.querySelector('.dia-aberto').checked;
    const inicio = linha.querySelector('.dia-inicio').value;
    const ultimo = linha.querySelector('.dia-ultimo').value;
    const jaExiste = diasSalvos.includes(dia);

    if (aberto && inicio > ultimo) {
      status.className = 'form-status erro';
      status.textContent = `${NOMES_DIAS[dia]}: o último início não pode ser antes da abertura.`;
      return;
    }

    const doDia = (consulta) => consulta.eq('estabelecimento_id', estabelecimento.id).eq('dia_semana', dia);

    if (aberto && jaExiste) {
      tarefas.push(doDia(db.from('horarios_trabalho').update({ hora_inicio: inicio, ultimo_inicio: ultimo })));
    } else if (aberto && !jaExiste) {
      tarefas.push(db.from('horarios_trabalho').insert({
        estabelecimento_id: estabelecimento.id, dia_semana: dia, hora_inicio: inicio, ultimo_inicio: ultimo
      }));
    } else if (!aberto && jaExiste) {
      tarefas.push(doDia(db.from('horarios_trabalho').delete()));
    }
  }

  // Promise.all = manda todos os pedidos juntos e espera todos terminarem
  const respostas = await Promise.all(tarefas);
  const falhou = respostas.find((r) => r.error);

  if (falhou) {
    console.error(falhou.error);
    status.className = 'form-status erro';
    status.textContent = 'Erro ao salvar.';
    return;
  }

  status.textContent = '✓ Salvo';
  carregarSemana(); // atualiza a lista "diasSalvos"
});

// ===== FOLGAS =====

async function carregarFolgas() {
  const lista = document.querySelector('#lista-folgas');

  // Só as folgas de hoje em diante (as antigas não interessam mais)
  const { data: folgas, error } = await db
    .from('folgas')
    .select('data, motivo')
    .eq('estabelecimento_id', estabelecimento.id)
    .gte('data', isoDia(new Date()))
    .order('data');

  if (error) {
    console.error(error);
    return;
  }

  if (folgas.length === 0) {
    lista.innerHTML = '<p class="aviso">Nenhuma folga marcada.</p>';
    return;
  }

  lista.innerHTML = '';
  folgas.forEach((folga) => {
    const item = document.createElement('div');
    item.className = 'folga';
    item.innerHTML = `<div><strong></strong><br><span></span></div>
      <button class="botao-cancelar">Remover</button>`;

    // T12:00 = meio-dia, para o fuso não "voltar" a data um dia
    item.querySelector('strong').textContent = new Date(`${folga.data}T12:00:00`)
      .toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
    item.querySelector('span').textContent = folga.motivo || 'Sem motivo';
    item.querySelector('button').addEventListener('click', () => removerFolga(folga.data));

    lista.appendChild(item);
  });
}

document.querySelector('#form-folga').addEventListener('submit', async (evento) => {
  evento.preventDefault();
  const form = evento.target;
  const status = document.querySelector('#folga-status');
  status.className = 'form-status';

  const { error } = await db.from('folgas').insert({
    estabelecimento_id: estabelecimento.id,
    data: form.elements.data.value,
    motivo: form.elements.motivo.value.trim() || null,
  });

  if (error) {
    console.error(error);
    status.className = 'form-status erro';
    // 23505 = código do Postgres para "valor repetido" (a regra unique)
    status.textContent = error.code === '23505' ? 'Essa data já é folga.' : 'Erro ao salvar.';
    return;
  }

  form.reset(); // limpa os campos
  status.textContent = '✓ Folga adicionada';
  carregarFolgas();
});

async function removerFolga(data) {
  if (!confirm('Remover esta folga? O dia volta a aceitar agendamentos.')) return;

  const { error } = await db
    .from('folgas')
    .delete()
    .eq('estabelecimento_id', estabelecimento.id)
    .eq('data', data);

  if (error) {
    console.error(error);
    alert('Não foi possível remover.');
    return;
  }
  carregarFolgas();
}

iniciar();

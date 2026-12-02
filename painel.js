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

iniciar();

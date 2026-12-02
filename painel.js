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

iniciar();

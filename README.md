<div align="center">

<img src="img/logo.webp" alt="Logo da Brahiers Barbearia" width="160">

# ✂️ Brahiers Barbearia · Agendamento Online

**Agende seu corte em poucos toques, direto pelo celular.**

![Status](https://img.shields.io/badge/status-est%C3%A1vel-2ea44f?style=for-the-badge)
![Mobile first](https://img.shields.io/badge/mobile-first-ff9800?style=for-the-badge)
![Modo escuro](https://img.shields.io/badge/modo-escuro-24292f?style=for-the-badge)

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?style=flat-square&logo=supabase&logoColor=white)
![Netlify](https://img.shields.io/badge/Netlify-00C7B7?style=flat-square&logo=netlify&logoColor=white)
![Telegram](https://img.shields.io/badge/Avisos-Telegram-26A5E4?style=flat-square&logo=telegram&logoColor=white)

</div>

---

## 💈 Sobre o projeto

Sistema de agendamento feito sob medida para a **Brahiers Barbearia**. O cliente escolhe o serviço, o dia e um horário livre, e a vaga fica reservada na hora, sem ligação e sem troca de mensagens. O barbeiro é avisado automaticamente e organiza tudo num painel próprio.

> [!NOTE]
> Esta é a versão **exclusiva do Brahier** e está estável.
> Uma nova plataforma para várias barbearias, o **Combinado!**, está sendo construída em um projeto separado.

## ✨ Funcionalidades

### 📱 Para o cliente

| | |
| --- | --- |
| 💇 **Serviços** | Lista com duração e preço de cada serviço |
| 📅 **Calendário** | Só aparecem os dias e horários realmente livres |
| ⏱️ **Duração certa** | Cada serviço ocupa o tempo que precisa na agenda |
| ✅ **Confirmação** | Resumo antes de enviar e reserva imediata |
| 💬 **WhatsApp** | Botão para falar com o barbeiro, se quiser |
| 🌙 **Modo escuro** | Visual claro ou escuro, como o cliente preferir |

### 🧔 Para o barbeiro

| | |
| --- | --- |
| 🔐 **Painel com login** | Área restrita só para a barbearia |
| 📊 **Agenda do dia** | Resumo, calendário e cancelamento de horários |
| ✂️ **Serviços** | Criar, editar, excluir e organizar a ordem |
| 🕘 **Horários e folgas** | Define quando atende e quando fecha |
| 🎨 **Cor do site** | Escolhe a cor que combina com a barbearia |
| 🔔 **Aviso automático** | Recebe cada novo agendamento no Telegram |

## 🛠️ Tecnologias

| Camada | Ferramenta |
| --- | --- |
| 🎨 Interface | HTML, CSS e JavaScript puro, mobile first |
| 🗄️ Banco e login | [Supabase](https://supabase.com) (PostgreSQL com regras de acesso por usuário) |
| 🚀 Hospedagem | [Netlify](https://www.netlify.com) |
| 🔔 Avisos | Robô do Telegram |

## 📁 Estrutura

```
📦 sistema-agendamento
 ┣ 📄 index.html   → telas do cliente
 ┣ 📄 app.js       → lógica do agendamento
 ┣ 📄 painel.html  → telas do painel
 ┣ 📄 painel.js    → lógica do painel
 ┣ 🎨 style.css    → visual (celular e computador)
 ┣ 🌙 tema.js      → modo claro e escuro
 ┗ 🖼️ img/         → logo
```

## 🔒 Segurança

- 🛡️ Cada barbearia só enxerga os próprios dados, com regras aplicadas direto no banco.
- 🔑 Chaves e tokens secretos ficam guardados no servidor, nunca no código.
- 📵 O cliente não precisa criar conta: só informa nome e telefone.

## 💻 Rodando no computador

1. Abra a pasta no **VS Code**.
2. Clique com o botão direito no `index.html` e escolha **Open with Live Server**.
3. No endereço, acrescente `?b=` seguido do identificador da barbearia.

## 🔄 Fluxo de trabalho

```mermaid
flowchart LR
    A[🌿 Novo branch] --> B[📝 Pull Request]
    B --> C[✅ Merge na main]
    C --> D[🚀 Publicação automática]
    C --> E[💻 git pull no computador]
```

## 🗺️ Próximos passos

- [x] Site do cliente
- [x] Painel do barbeiro
- [x] Aviso automático pelo Telegram
- [ ] Apresentação oficial para a barbearia
- [ ] Migração para a plataforma **Combinado!**

---

<div align="center">

Feito com 💙 e muito ☕ por **[Sant](https://github.com/santisantos13)**

</div>

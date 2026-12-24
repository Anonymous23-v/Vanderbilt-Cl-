# VANDERBILT CLÃ — Portal Oficial e Painel Administrativo

Aplicação web full-stack independente, preparada para execução e hospedagem em qualquer plataforma compatível com **Node.js 22+**, sem depender de GitHub ou de repositórios externos.

> **HONRA • PODER • LEALDADE • LEGADO**  
> **VIDA NA BANDA**  
> *Um nome. Uma família. Um legado.*

---

## Estrutura do Projeto

- **`src/`** — Frontend React + Vite + Tailwind CSS v4 (portal público, formulário, comprovativo PDF/PNG e painel administrativo `/admin`).
- **`server.ts` e `server/`** — Backend Express com validação Zod, autenticação por `scrypt` e sessões persistentes com tokens `Bearer`.
- **`data/vanderbilt.sqlite`** — Base de dados SQLite persistente (criada automaticamente no primeiro arranque, sem registos fictícios).

---

## Requisitos

- **Node.js 22+** (com `npm`)
- Disco persistente para manter o ficheiro `data/vanderbilt.sqlite` entre reinicializações.

---

## Instalação e Execução Local

1. Descompacte ou copie os ficheiros do projeto para a pasta desejada no seu computador ou servidor.
2. Instale as dependências:
   ```bash
   npm install
   ```
3. Crie o ficheiro `.env` a partir do exemplo:
   ```bash
   cp .env.example .env
   ```
4. Configure as variáveis de ambiente (veja a secção abaixo).
5. Compile o frontend:
   ```bash
   npm run build
   ```
6. Inicie o servidor de produção:
   ```bash
   NODE_ENV=production npm start
   ```
   A aplicação ficará disponível em `http://localhost:3000` (ou na porta definida em `PORT`).

Para desenvolvimento local:
```bash
npm run dev
```

---

## Variáveis de Ambiente (`.env`)

| Variável | Descrição | Valor Padrão |
| :--- | :--- | :--- |
| `PORT` | Porta HTTP onde o servidor Node.js escuta. | `3000` |
| `DATABASE_PATH` | Caminho para o ficheiro SQLite persistente. Em servidores com volume persistente, aponte para esse diretório (ex.: `/var/data/vanderbilt.sqlite`). | `./data/vanderbilt.sqlite` |
| `ADMIN_USERNAME` | Utilizador da conta administrativa principal quando definida por ambiente. | `vanderbilt_admin` |
| `ADMIN_PASSWORD` | Palavra-passe administrativa definida no servidor. **Se ficar vazia**, o painel `/admin` exibirá um formulário único de criação da primeira conta da liderança e bloquear-se-á após a criação. | *(vazio)* |
| `SESSION_TTL_HOURS` | Duração máxima das sessões administrativas (em horas). | `24` |
| `APP_URL` | URL público onde a aplicação está hospedada. | *(opcional)* |

---

## Configuração Inicial do Painel Administrativo

1. Aceda a `/admin` no navegador (ou clique em **Administração** no menu ou rodapé).
2. **Sem `ADMIN_PASSWORD` configurado:** o sistema apresenta o formulário único **Configuração Inicial** para definir o utilizador e a palavra-passe da liderança (mínimo 8 caracteres). A senha é armazenada apenas como hash `scrypt` na base de dados SQLite e o ecrã de configuração fecha-se permanentemente após o primeiro registo.
3. **Com `ADMIN_PASSWORD` configurado:** a conta definida nas variáveis de ambiente assume precedência imediata e o painel abre diretamente no formulário de login.

---

## Funcionalidades Incluídas

- Portal institucional responsivo (Android, iPhone, tablets e computadores).
- Hierarquia oficial do Vanderbilt Clã (Alfa, Beta, Conselheiros e Membro Sénior).
- Dez regras oficiais e juramento da família com duas confirmações obrigatórias.
- Cadastro de novos membros validado no frontend e no backend.
- Comprovativo oficial com protocolo único, data/hora, estado, download em **PDF** e **PNG**, e acesso ao grupo oficial no WhatsApp com aviso de que a entrada não garante aprovação automática.
- Consulta pública de estado por protocolo (com nome abreviado para proteger dados pessoais).
- Painel administrativo protegido com estatísticas, pesquisa, filtros, aprovação/rejeição, observações internas, exportação CSV e término seguro de sessão.

---

## Hospedagem em Qualquer Plataforma Node.js (sem GitHub)

Pode publicar diretamente via upload de ficheiros (SFTP/painel da hospedagem/CLI) em VPS, Render, Railway, Fly.io ou cPanel/Node.js App:

- **Comando de build:** `npm install && npm run build`
- **Comando de arranque:** `NODE_ENV=production node server.ts` (ou `NODE_ENV=production npm start`)
- **Persistência obrigatória:** monte um volume persistente e aponte `DATABASE_PATH` para dentro desse volume (ex.: `/data/vanderbilt.sqlite`).
- **Segurança recomendada:** configure `ADMIN_USERNAME` e `ADMIN_PASSWORD` nas variáveis de ambiente do painel de hospedagem e sirva o site sempre sobre HTTPS.
- **Cópia de segurança:** faça backup periódico do ficheiro `vanderbilt.sqlite` (e dos ficheiros `-wal`/`-shm` se o servidor estiver ativo).

# 📅 Agendly — Agendamento Inteligente & Gestão de Serviços

<p align="center">
  <img src="docs/screenshots/layout.png" alt="Agendly Plataforma Completa" width="100%">
</p>

**Agendly** é uma plataforma SaaS moderna, de alta conversão e resiliente de agendamento online e gerenciamento completo para clínicas, consultórios, salões e profissionais autônomos. Desenvolvida sob os princípios de **Spec-Driven Development (SDD)**, com garantia estrita de concorrência (*zero double-booking via advisory locks em nível de banco*) e interface limpa projetada em **Angular** e **Go**.

---

## 🚀 Destaques e Funcionalidades

- **Prevenção Concorrente de Conflitos**: Bloqueio transacional de slots em nível de banco via *PostgreSQL Transaction Advisory Locks* (`pg_advisory_xact_lock`), eliminando race conditions de duplo agendamento.
- **Landing Page SaaS de Alta Conversão**: Apresentação completa com Hero interativo, seções explicativas, cards de diferenciais, planos e contato.
- **Agendamento Público em 3 Passos (`/agendar`)**: Cálculo reativo de disponibilidade por especialista, intervalo de amortização (buffer pós-atendimento) e botão de confirmação instantânea via **WhatsApp**.
- **Painel Administrativo Completo (`/admin/*`)**:
  - **Agenda de Atendimentos (`/admin/agenda`)**: Visualização em lista e cartões de status (Confirmados, Pendentes, Concluídos, Cancelados), com ações rápidas para WhatsApp, confirmação e cancelamento.
  - **Gestão de Especialistas & Profissionais (`/admin/especialistas`)**: Cadastro de profissionais, controle de escala semanal dia a dia (início, fim e intervalos de almoço) e gaveta lateral de detalhes.
  - **Catálogo de Serviços (`/admin/servicos`)**: Configuração de preços em centavos, duração, intervalo buffer e controle de visibilidade pública.
  - **Base de Clientes (`/admin/clientes`)**: Histórico de atendimentos, total investido e contato direto via WhatsApp.
  - **Dashboard & KPIs (`/admin/dashboard`)**: Métricas de receita realizada, receita prevista, taxa de cancelamento e evolução diária com gráficos interativos.
- **Acesso Demo em 1 Clique**: Botão de login instantâneo na tela `/login` para demonstração rápida sem digitação manual.
- **Modo Escuro / Dark Mode Nativo**: Alternância de tema claro/escuro com paleta preta neutra de alto contraste e destaques em verde esmeralda.
- **Seeder Idempotente Automático**: Ao iniciar, o banco de dados é populado automaticamente com especialistas, serviços, clientes e consultas da semana.

---

## 📸 Demonstração Visual (Screenshots)

### 🖥️ Painel Administrativo

| Dashboard & KPIs | Agenda de Atendimentos |
| :---: | :---: |
| ![Dashboard & KPIs](docs/screenshots/04-admin-dashboard.png) | ![Agenda de Atendimentos](docs/screenshots/05-admin-agenda.png) |

| Gestão de Especialistas & Escala | Catálogo de Serviços & Buffers |
| :---: | :---: |
| ![Especialistas](docs/screenshots/06-admin-professionals.png) | ![Serviços](docs/screenshots/07-admin-services.png) |

| Base de Clientes & Pacientes | Tela de Login com Demo em 1 Clique |
| :---: | :---: |
| ![Clientes](docs/screenshots/08-admin-customers.png) | ![Login](docs/screenshots/03-login.png) |

### 🌐 Área Pública & Agendamento

| Landing Page de Alta Conversão | Fluxo de Agendamento em 3 Etapas |
| :---: | :---: |
| ![Landing Page](docs/screenshots/01-landing-page.png) | ![Agendamento Online](docs/screenshots/02-booking.png) |

---

## 🛠️ Stack Tecnológica

### Backend
- **Go 1.23+**
- **Roteador HTTP**: `github.com/go-chi/chi/v5` com middlewares de CORS, recuperação e logging
- **Driver PostgreSQL**: `github.com/jackc/pgx/v5` com pool de conexões de alto desempenho (`pgxpool`)
- **Autenticação**: Stateless JWT HMAC-SHA256 (`github.com/golang-jwt/jwt/v5`) e hash seguro bcrypt (`golang.org/x/crypto/bcrypt`)
- **Testes Unitários**: `github.com/stretchr/testify` com 100% de aprovação na suíte de testes de disponibilidade e concorrência

### Banco de Dados
- **PostgreSQL 16** (com extensão nativa `uuid-ossp`)
- Armazenamento temporal padronizado em UTC (`timestamptz`) e timezone de negócio em `America/Sao_Paulo`.

### Frontend
- **Angular 19/21** com Standalone Components e Signals (`signal`, `computed`, `effect`)
- **PrimeNG** com tema Aura customizado na paleta esmeralda Agendly
- **PrimeFlex** para layout responsivo em Viewport Shell 100%
- **Chart.js** integrado para métricas do painel

---

## 📁 Estrutura do Projeto

```
├── cmd/
│   └── api/
│       └── main.go                  # Bootstrap, DI, migrations automáticas e servidor HTTP
├── internal/
│   ├── config/                      # Configurações e variáveis de ambiente
│   ├── domain/                      # Entidades de domínio (User, Service, Appointment, Customer, WorkingHours)
│   ├── repository/                  # Interfaces de persistência e implementação PostgreSQL (pgxpool)
│   ├── service/                     # Regras de negócio (Availability, Atomic Booking, Dashboard KPIs, Auth)
│   └── http/                        # Roteamento Chi, Handlers REST e Middlewares JWT/CORS
├── migrations/                      # Migrations SQL versionadas
├── seed/                            # Seeder idempotente com dados de demonstração
├── frontend/                        # Aplicação Angular
│   ├── src/
│   │   ├── app/
│   │   │   ├── core/                # Serviços HTTP, Interceptor JWT, AuthGuard
│   │   │   ├── models/              # Interfaces TypeScript de DTOs
│   │   │   └── pages/               # Landing page, Agendamento público, Login, Painel Admin
├── specs/                           # Especificações completas do projeto (SDD)
├── Dockerfile.backend               # Build multi-stage Go
├── Dockerfile.frontend              # Build multi-stage Angular + Nginx
├── docker-compose.yml               # Orquestração completa de containers
├── Makefile                         # Comandos de automação
└── README.md
```

---

## ⚡ Como Executar a Aplicação

### 1. Via Docker Compose (Recomendado)

```bash
docker compose up --build -d
```

Serviços disponíveis:
- **Frontend (Landing Page & Painel)**: [http://localhost:4200](http://localhost:4200)
- **Backend API**: [http://localhost:8080](http://localhost:8080)
- **PostgreSQL**: `localhost:5432` (banco `agendapro`, usuário `postgres`, senha `postgres`)

### 2. Execução Local para Desenvolvimento

#### Passo 1: Iniciar o Banco PostgreSQL
```bash
docker compose up -d postgres
```

#### Passo 2: Iniciar a API Backend (Go)
```bash
make run-backend
# Ou: go run ./cmd/api
```

#### Passo 3: Iniciar o Frontend (Angular)
```bash
make run-frontend
# Ou: cd frontend && npm start
```
Acesse [http://localhost:4200](http://localhost:4200) no seu navegador.

---

## 🔑 Credenciais de Demonstração

Para acessar o painel administrativo (`/admin/agenda`):
- **Botão Rápido**: Clique em **"Entrar como Demonstração"** na tela de login (`/login`).
- **Ou digite**:
  - **E-mail**: `admin@demo.com`
  - **Senha**: `Demo@123`

---

## 🧪 Suíte de Testes Unitários

O projeto conta com suíte de testes cobrindo as regras essenciais de agendamento e concorrência:

```bash
make test
```

| ID | Teste | Comportamento Verificado |
| :--- | :--- | :--- |
| **UT-01** | `TestComputeSlots_EmptyDay_FullSchedule` | Geração exata de 9 slots entre 08:00 e 18:00 considerando almoço (12:00-13:00) |
| **UT-02** | `TestComputeSlots_LunchIntervalCollision` | Descarte de horários que colidem com intervalo de almoço |
| **UT-03** | `TestComputeSlots_ExistingConfirmedAppointment` | Omissão de slot já reservado por consulta confirmada |
| **UT-04** | `TestComputeSlots_CanceledAppointmentIgnored` | Liberação imediata de slot previamente cancelado |
| **UT-05** | `TestComputeSlots_MinNoticeThirtyMinutes` | Aplicação de antecedência mínima de 30 minutos para o mesmo dia |
| **UT-06** | `TestComputeSlots_TimezoneConversion` | Conversão correta de `America/Sao_Paulo` (UTC-3) para UTC |
| **UT-07** | `TestAtomicBooking_SimulatedLockConflict` | Isolamento concorrente via lock atômico: 1 booking confirmado e 2º rejeitado com 409 Conflict |
| **UT-08** | `TestDashboardMetrics_Calculations` | Cálculo de receita realizada, prevista e taxa de cancelamento |

---

## 📄 Licença
Distribuído sob licença MIT.

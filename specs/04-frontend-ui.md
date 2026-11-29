# Frontend & UI Specification - AgendaPro

## 1. Frontend Architecture & Guidelines

- **Framework**: Angular 21 (Standalone Components, no `NgModule`).
- **State & Reactivity**: Angular Signals (`signal()`, `computed()`, `effect()`) for reactive state.
- **Component & UI Library**: PrimeNG v18+ with PrimeFlex utility classes and SCSS.
- **Form Handling**: Reactive Forms with custom validators for Brazilian phone/WhatsApp formatting.
- **Localization**: UI text, badges, currency formatters (`R$ 0,00`), date formats (`DD/MM/YYYY`), and confirmation messages are in **Brazilian Portuguese (pt-BR)**.

---

## 2. Public Booking Experience: `/agendar`

Mobile-first responsive flow optimized for speed, clarity, and friction-free booking.

```
┌────────────────────────────────────────────────────────┐
│  AgendaPro  |  Agendamento Online                      │
├────────────────────────────────────────────────────────┤
│  [ (1) Serviço & Profissional ] > [ (2) Data & Hora ] > [ (3) Identificação ]
└────────────────────────────────────────────────────────┘
```

### 2.1 Step 1: Seleção de Serviço e Profissional
- **Component**: `BookingStepServiceComponent`
- **UI Elements**:
  - Grid de Cards interativos com lista de serviços retornados de `GET /api/public/services`.
  - Cada card exibe: Nome do serviço, descrição, duração (`XX min`), valor formatado (`R$ XX,XX`).
  - Dropdown/Avatar selector de profissional: lista profissionais disponíveis ou opção *"Qualquer profissional disponível"*.
  - Estado: Signal `selectedService = signal<Service | null>(null)` e `selectedProfessional = signal<User | null>(null)`.
  - Botão *"Avançar"* habilitado apenas quando ambos estiverem definidos.

### 2.2 Step 2: Seleção de Data e Horário
- **Component**: `BookingStepDateTimeComponent`
- **UI Elements**:
  - `p-calendar` em modo *inline* desabilitando datas passadas e dias em que o profissional não atende.
  - Ao selecionar a data, dispara chamada reativa para `GET /api/public/availability`.
  - Exibição de skeleton loader durante a requisição.
  - Grade de botões/chips com os horários disponíveis (`localTime`, ex: `08:00`, `09:00`, `14:00`).
  - Se nenhum horário estiver disponível: mensagem visual amigável *"Nenhum horário disponível nesta data. Escolha outro dia."*
  - Estado: Signal `selectedDate = signal<Date>(new Date())` e `selectedSlot = signal<Slot | null>(null)`.

### 2.3 Step 3: Identificação do Cliente e Confirmação
- **Component**: `BookingStepCustomerComponent`
- **UI Elements**:
  - Resumo do agendamento (Card com Serviço, Profissional, Data e Horário selecionados).
  - Formulário com campos:
    - **Nome Completo** (Obrigatório, min 3 caracteres).
    - **WhatsApp / Celular** (Obrigatório, máscara `(99) 99999-9999` com conversão para formato internacional E.164 `+55...`).
    - **E-mail** (Opcional, com validação de formato).
    - **Observações** (Opcional).
  - Botão de Ação: *"Confirmar Agendamento"*.

### 2.4 Modal de Sucesso & Confirmação via WhatsApp
- **Component**: `BookingSuccessDialogComponent`
- Ao concluir a chamada `POST /api/public/appointments`:
  - Abre modal de celebração (ícone de check verde, detalhes do agendamento).
  - Botão de Ação Principal em destaque (verde WhatsApp): **"Confirmar pelo WhatsApp"**.
  - O link redireciona para a URL gerada:
    `https://wa.me/5511999990001?text=Ol%C3%A1%2C%20agendei%20Consulta%20Geral%20para%2029%2F11%20%C3%A0s%2009%3A00%20no%20AgendaPro!`

---

## 3. Autenticação Administrativa: `/login`

- **Component**: `LoginComponent`
- **Layout**: Card centralizado com logo do AgendaPro e design limpo.
- **Campos**:
  - Email (Input com validação).
  - Senha (Input password com toggle de visualização).
  - Botão *"Entrar"* (Consome `POST /api/auth/login`).
- **Botão Demo em Destaque**:
  - Botão estilizado com badge visual: **"Entrar como Demo (1 clique)"**.
  - Aciona o endpoint `POST /api/auth/demo-login`, armazena o token JWT no `localStorage` via `AuthService` e redireciona imediatamente para `/admin/agenda`.

---

## 4. Painel Administrativo (`/admin/*`)

Protegido por `AuthGuard`. Utiliza layout com Topbar (perfil, logout) e Sidebar de navegação.

### 4.1 `/admin/agenda` (Visão de Agendamentos)
- **Component**: `AdminCalendarComponent`
- **Recursos**:
  - Visualização em modo Tabela Diária / Semanal ou Timeline.
  - Filtros rápidos por: Profissional, Status (`TODOS`, `PENDENTES`, `CONFIRMADOS`, `CONCLUÍDOS`, `CANCELADOS`).
  - Tags de status com cores do PrimeNG:
    - `CONFIRMED`: Verde (`p-tag severity="success"`).
    - `PENDING`: Amarelo/Laranja (`p-tag severity="warning"`).
    - `COMPLETED`: Azul (`p-tag severity="info"`).
    - `CANCELED`: Vermelho (`p-tag severity="danger"`).
  - Ações rápidas em cada agendamento:
    - *Concluir* (`status = COMPLETED`).
    - *Cancelar* (`status = CANCELED`) com modal de confirmação.
    - *Abrir WhatsApp do cliente*: link direto `wa.me/<phone>`.

### 4.2 `/admin/dashboard` (Métricas e KPIs)
- **Component**: `AdminDashboardComponent`
- **Recursos**:
  - Filtro de período por `p-calendar` (Hoje, Esta Semana, Este Mês, Intervalo customizado).
  - Cards de KPI:
    - **Receita Realizada**: Total em R$ de agendamentos concluídos.
    - **Receita Prevista**: Total em R$ somando agendamentos confirmados e pendentes.
    - **Taxa de Cancelamento**: Percentual visual com indicador de status.
    - **Total de Atendimentos**: Contagem numérica de agendamentos.
  - Gráfico de linha/área (Chart.js via PrimeNG `p-chart`) demonstrando distribuição de atendimentos e faturamento por dia.

### 4.3 `/admin/servicos` (Gestão de Serviços)
- **Component**: `AdminServicesComponent`
- **Recursos**:
  - `p-table` com pesquisa global e paginação.
  - Colunas: Nome, Preço (R$), Duração (min), Buffer (min), Agendamento Público (`p-inputSwitch`), Ações.
  - Modal (`p-dialog`) para Criar / Editar Serviço:
    - Inputs numéricos formatados para preço em centavos (`p-inputNumber currency="BRL"`).
    - Configuração de minutos de execução e minutos de intervalo pós-atendimento (buffer).
    - Checkbox de exibição na página pública de agendamento.
  - Ação de exclusão lógica (desativação).

### 4.4 `/admin/clientes` (Gestão de Clientes)
- **Component**: `AdminCustomersComponent`
- **Recursos**:
  - Lista com busca por nome, telefone ou e-mail.
  - Visualização da data de cadastro e total de consultas realizadas.
  - Botão de ação rápida: Ícone do WhatsApp verde em cada linha, abrindo conversa diretamente no WhatsApp Web ou App.
  - Drawer lateral (`p-sidebar`) ao clicar em um cliente para exibir o histórico cronológico de todos os agendamentos já realizados por ele.

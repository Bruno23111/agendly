import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { AgendlyLogoComponent } from '../../shared/components/logo/agendly-logo.component';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterLink, ButtonModule, TagModule, AgendlyLogoComponent],
  template: `
    <div class="home-wrapper min-h-screen surface-ground text-900 overflow-x-hidden">
      <!-- 1. Header / Navbar -->
      <header class="sticky top-0 z-5 glass-panel border-bottom-1 surface-border px-4 py-3">
        <div class="max-w-7xl mx-auto flex align-items-center justify-content-between">
          <!-- Logo -->
          <div class="flex align-items-center cursor-pointer" routerLink="/">
            <app-agendly-logo [iconSize]="38" fontSize="1.45rem" [subtitle]="true"></app-agendly-logo>
          </div>

          <!-- Desktop Navigation -->
          <nav class="hidden lg:flex align-items-center gap-4 text-sm font-semibold text-700">
            <a href="#recursos" class="hover:text-primary transition-colors no-underline">O que oferecemos</a>
            <a href="#passos" class="hover:text-primary transition-colors no-underline">Como Funciona</a>
            <a href="#precos" class="hover:text-primary transition-colors no-underline">Planos</a>
            <a href="#contato" class="hover:text-primary transition-colors no-underline">Contato</a>
          </nav>

          <!-- Right Actions -->
          <div class="flex align-items-center gap-3">
            <a routerLink="/login" class="text-xs md:text-sm font-bold text-700 hover:text-primary no-underline transition-colors px-2">
              Entrar
            </a>
            <a routerLink="/agendar" class="btn-agendly px-3 md:px-4 py-2 border-round-lg text-xs md:text-sm font-bold no-underline inline-flex align-items-center gap-2">
              <span>Agendar Agora</span>
              <i class="pi pi-arrow-right text-xs"></i>
            </a>
          </div>
        </div>
      </header>

      <!-- 2. Hero Section -->
      <section class="relative pt-6 pb-8 px-4 overflow-hidden hero-gradient">
        <div class="max-w-7xl mx-auto text-center relative z-2">
          <!-- Top Pill -->
          <div class="inline-flex align-items-center gap-2 px-3 py-1.5 border-round-pill bg-mint border-1 border-primary-200 text-primary-800 text-xs font-bold mb-4 shadow-sm">
            <span class="w-1.5rem h-1.5rem border-circle bg-primary text-white flex align-items-center justify-content-center text-xs">
              <i class="pi pi-check text-xs"></i>
            </span>
            <span>Sistema Inteligente de Agendamentos & WhatsApp</span>
          </div>

          <!-- Main Headline -->
          <h1 class="text-4xl md:text-6xl font-extrabold tracking-tight m-0 mb-3 text-900 max-w-5xl mx-auto line-height-1">
            Deixe o <span class="text-gradient">Agendly</span> Cuidar da Sua Agenda — e dos Seus Clientes
          </h1>

          <!-- Subtitle -->
          <p class="text-600 text-base md:text-xl max-w-3xl mx-auto mb-5 line-height-3">
            Plataforma moderna para clínicas, consultórios e prestadores de serviços. Agendamento em 3 etapas, zero risco de duplicidade de horários e confirmação instantânea no WhatsApp.
          </p>

          <!-- CTAs -->
          <div class="flex flex-column sm:flex-row align-items-center justify-content-center gap-3 mb-6">
            <a routerLink="/agendar" class="btn-agendly px-5 py-3 border-round-xl text-base font-bold no-underline inline-flex align-items-center gap-2 shadow-md">
              <i class="pi pi-calendar-plus text-lg"></i>
              <span>Fazer Agendamento Online</span>
            </a>
            <a routerLink="/login" class="px-5 py-3 border-round-xl surface-card text-900 border-1 surface-border hover:surface-100 text-base font-bold no-underline inline-flex align-items-center gap-2 transition-all shadow-sm">
              <i class="pi pi-bolt text-primary text-lg"></i>
              <span>Acessar Painel Demo (1 clique)</span>
            </a>
          </div>

          <!-- Small Trust text -->
          <div class="flex align-items-center justify-content-center gap-4 text-xs text-500 font-medium">
            <span><i class="pi pi-shield text-primary mr-1"></i> Isolamento com Advisory Lock</span>
            <span><i class="pi pi-whatsapp text-green-600 mr-1"></i> WhatsApp Integrado</span>
            <span><i class="pi pi-bolt text-yellow-500 mr-1"></i> Alta Performance Go 1.23</span>
          </div>
        </div>

        <!-- Hero App Showcase Mockup Window -->
        <div class="max-w-6xl mx-auto mt-6 relative z-2">
          <div class="browser-mockup card-elevated surface-card border-round-2xl border-1 surface-border shadow-2xl overflow-hidden">
            <!-- Window Title Bar -->
            <div class="bg-surface-50 px-4 py-3 border-bottom-1 surface-border flex align-items-center justify-content-between">
              <div class="flex align-items-center gap-2">
                <span class="w-3rem h-0.75rem flex gap-1.5">
                  <span class="w-0.75rem h-0.75rem border-circle bg-red-400 block"></span>
                  <span class="w-0.75rem h-0.75rem border-circle bg-yellow-400 block"></span>
                  <span class="w-0.75rem h-0.75rem border-circle bg-green-400 block"></span>
                </span>
                <span class="text-xs text-500 font-semibold ml-2">agendly.app/admin/dashboard</span>
              </div>
              <div class="flex align-items-center gap-2 text-xs font-bold text-primary bg-primary-50 px-2.5 py-1 border-round-pill">
                <i class="pi pi-sync pi-spin text-xs"></i> Sincronização em Tempo Real
              </div>
            </div>

            <!-- Inner App Preview Content -->
            <div class="p-4 md:p-5 surface-50">
              <!-- KPI Mini Row -->
              <div class="grid mb-4">
                <div class="col-12 sm:col-3">
                  <div class="surface-card p-3 border-round-xl border-1 surface-border shadow-sm">
                    <span class="text-xs text-500 font-bold uppercase">Receita Realizada</span>
                    <div class="text-xl font-extrabold text-900 mt-1">R$ 2.150,00</div>
                    <span class="text-xs text-green-600 font-bold"><i class="pi pi-check"></i> 8 consultas</span>
                  </div>
                </div>
                <div class="col-12 sm:col-3">
                  <div class="surface-card p-3 border-round-xl border-1 surface-border shadow-sm">
                    <span class="text-xs text-500 font-bold uppercase">Receita Prevista</span>
                    <div class="text-xl font-extrabold text-primary mt-1">R$ 3.800,00</div>
                    <span class="text-xs text-primary font-bold"><i class="pi pi-clock"></i> 7 confirmadas</span>
                  </div>
                </div>
                <div class="col-12 sm:col-3">
                  <div class="surface-card p-3 border-round-xl border-1 surface-border shadow-sm">
                    <span class="text-xs text-500 font-bold uppercase">Total Agendamentos</span>
                    <div class="text-xl font-extrabold text-900 mt-1">17</div>
                    <span class="text-xs text-500">Semana atual</span>
                  </div>
                </div>
                <div class="col-12 sm:col-3">
                  <div class="surface-card p-3 border-round-xl border-1 surface-border shadow-sm">
                    <span class="text-xs text-500 font-bold uppercase">Taxa Cancelamento</span>
                    <div class="text-xl font-extrabold text-red-600 mt-1">11.7%</div>
                    <span class="text-xs text-red-500 font-bold">2 cancelamentos</span>
                  </div>
                </div>
              </div>

              <!-- Appointments Preview Table -->
              <div class="surface-card border-round-xl border-1 surface-border p-3 shadow-sm">
                <div class="flex justify-content-between align-items-center mb-3">
                  <span class="font-bold text-sm text-900">Próximos Atendimentos Confirmados</span>
                  <a routerLink="/admin/agenda" class="text-xs font-bold text-primary no-underline hover:underline">Ver Agenda Completa &rarr;</a>
                </div>
                <div class="overflow-x-auto">
                  <table class="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr class="text-500 border-bottom-1 surface-border">
                        <th class="pb-2">HORÁRIO</th>
                        <th class="pb-2">CLIENTE</th>
                        <th class="pb-2">SERVIÇO</th>
                        <th class="pb-2">PROFISSIONAL</th>
                        <th class="pb-2">STATUS</th>
                      </tr>
                    </thead>
                    <tbody class="text-700">
                      <tr class="border-bottom-1 surface-border">
                        <td class="py-2.5 font-bold text-900">Hoje às 09:00</td>
                        <td>Mariana Silva</td>
                        <td>Consulta Geral / Diagnóstico</td>
                        <td>Dra. Camila Rocha</td>
                        <td><span class="bg-green-100 text-green-700 px-2 py-0.5 border-round font-bold">Confirmado</span></td>
                      </tr>
                      <tr class="border-bottom-1 surface-border">
                        <td class="py-2.5 font-bold text-900">Hoje às 11:00</td>
                        <td>Rodrigo Albuquerque</td>
                        <td>Procedimento Avançado</td>
                        <td>Dr. Lucas Mendes</td>
                        <td><span class="bg-blue-100 text-blue-700 px-2 py-0.5 border-round font-bold">Concluído</span></td>
                      </tr>
                      <tr>
                        <td class="py-2.5 font-bold text-900">Amanhã às 14:00</td>
                        <td>Beatriz Costa</td>
                        <td>Retorno & Acompanhamento</td>
                        <td>Dra. Camila Rocha</td>
                        <td><span class="bg-green-100 text-green-700 px-2 py-0.5 border-round font-bold">Confirmado</span></td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 3. Key Features / Value Props ("Criado para Negócios que Vivem de Agendamentos") -->
      <section id="recursos" class="py-8 px-4 surface-card border-top-1 border-bottom-1 surface-border">
        <div class="max-w-7xl mx-auto">
          <div class="text-center max-w-3xl mx-auto mb-6">
            <span class="text-xs font-bold uppercase text-primary tracking-wider bg-mint px-3 py-1 border-round-pill">
              Recursos de Alta Tecnologia
            </span>
            <h2 class="text-3xl md:text-5xl font-extrabold text-900 mt-3 mb-2 tracking-tight">
              Criado para Negócios que Vivem de Agendamentos
            </h2>
            <p class="text-600 text-base">
              Desenvolvido com foco absoluto em confiabilidade matemática de horários, rapidez de agendamento e conforto para sua equipe.
            </p>
          </div>

          <!-- Grid of 6 Cards (matching layout.png structure) -->
          <div class="grid">
            <!-- 01 -->
            <div class="col-12 md:col-4">
              <div class="card-elevated p-4 surface-card border-round-2xl h-full border-1 surface-border card-hoverable">
                <div class="w-3rem h-3rem border-circle bg-mint text-primary font-extrabold flex align-items-center justify-content-center text-sm mb-3">
                  01
                </div>
                <h3 class="text-lg font-bold text-900 mb-2">Zero Double-Booking</h3>
                <p class="text-600 text-sm line-height-3 m-0">
                  Bloqueio transacional atômico no PostgreSQL com <em>advisory locks</em>. Duas pessoas nunca reservam o mesmo horário, mesmo clicando no exato milissegundo.
                </p>
              </div>
            </div>

            <!-- 02 -->
            <div class="col-12 md:col-4">
              <div class="card-elevated p-4 surface-card border-round-2xl h-full border-1 surface-border card-hoverable">
                <div class="w-3rem h-3rem border-circle bg-mint text-primary font-extrabold flex align-items-center justify-content-center text-sm mb-3">
                  02
                </div>
                <h3 class="text-lg font-bold text-900 mb-2">Gestão de Equipe & Expedientes</h3>
                <p class="text-600 text-sm line-height-3 m-0">
                  Horários semanais individualizados por profissional, com proteção estrita para intervalos de almoço e dias de folga configuráveis.
                </p>
              </div>
            </div>

            <!-- 03 -->
            <div class="col-12 md:col-4">
              <div class="card-elevated p-4 surface-card border-round-2xl h-full border-1 surface-border card-hoverable">
                <div class="w-3rem h-3rem border-circle bg-mint text-primary font-extrabold flex align-items-center justify-content-center text-sm mb-3">
                  03
                </div>
                <h3 class="text-lg font-bold text-900 mb-2">Multi-Serviços com Amortização</h3>
                <p class="text-600 text-sm line-height-3 m-0">
                  Configuração de minutos de execução e tempo de preparação pós-atendimento (<em>buffer minutes</em>), evitando salas ocupadas e atrasos em cascata.
                </p>
              </div>
            </div>

            <!-- 04 -->
            <div class="col-12 md:col-4">
              <div class="card-elevated p-4 surface-card border-round-2xl h-full border-1 surface-border card-hoverable">
                <div class="w-3rem h-3rem border-circle bg-mint text-primary font-extrabold flex align-items-center justify-content-center text-sm mb-3">
                  04
                </div>
                <h3 class="text-lg font-bold text-900 mb-2">Métricas e KPIs em Tempo Real</h3>
                <p class="text-600 text-sm line-height-3 m-0">
                  Acompanhamento instantâneo de receita realizada, previsão financeira e taxa de cancelamentos por período com gráficos de evolução.
                </p>
              </div>
            </div>

            <!-- 05 -->
            <div class="col-12 md:col-4">
              <div class="card-elevated p-4 surface-card border-round-2xl h-full border-1 surface-border card-hoverable">
                <div class="w-3rem h-3rem border-circle bg-mint text-primary font-extrabold flex align-items-center justify-content-center text-sm mb-3">
                  05
                </div>
                <h3 class="text-lg font-bold text-900 mb-2">WhatsApp Direto Integrado</h3>
                <p class="text-600 text-sm line-height-3 m-0">
                  Confirmação em 1 clique enviada para o WhatsApp do profissional e do cliente. Sem custos ocultos de provedores terceiros ou burocracia.
                </p>
              </div>
            </div>

            <!-- 06 -->
            <div class="col-12 md:col-4">
              <div class="card-elevated p-4 surface-card border-round-2xl h-full border-1 surface-border card-hoverable">
                <div class="w-3rem h-3rem border-circle bg-mint text-primary font-extrabold flex align-items-center justify-content-center text-sm mb-3">
                  06
                </div>
                <h3 class="text-lg font-bold text-900 mb-2">Privacidade, Segurança & Go</h3>
                <p class="text-600 text-sm line-height-3 m-0">
                  Motor de altíssima eficiência em Go 1.23, tokens JWT HMAC-SHA256, criptografia de senhas bcrypt e armazenamento estrito em UTC com timezone de São Paulo.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 4. How It Works Section ("Comece em Minutos, Escale no Seu Ritmo") -->
      <section id="passos" class="py-8 px-4 surface-ground">
        <div class="max-w-7xl mx-auto">
          <div class="flex flex-column md:flex-row justify-content-between align-items-start md:align-items-end mb-6 gap-3">
            <div>
              <span class="text-xs font-bold uppercase text-primary tracking-wider bg-mint px-3 py-1 border-round-pill">
                Simples e Intuitivo
              </span>
              <h2 class="text-3xl md:text-5xl font-extrabold text-900 mt-3 m-0 tracking-tight">
                Comece em Minutos, Escale no Seu Ritmo
              </h2>
            </div>
            <a routerLink="/agendar" class="btn-agendly px-4 py-2.5 border-round-lg text-sm font-bold no-underline">
              Testar Fluxo Agora &rarr;
            </a>
          </div>

          <div class="grid">
            <!-- Step 1 -->
            <div class="col-12 sm:col-6 lg:col-3">
              <div class="card-elevated p-4 surface-card border-round-2xl h-full border-1 surface-border">
                <div class="text-xs font-bold text-primary mb-1">PASSO 01</div>
                <h4 class="text-lg font-bold text-900 mb-2">Selecione o Procedimento</h4>
                <p class="text-600 text-sm line-height-3 m-0">
                  O cliente visualiza seu cardápio de serviços, valores transparentes e escolhe com quem deseja ser atendido.
                </p>
              </div>
            </div>

            <!-- Step 2 -->
            <div class="col-12 sm:col-6 lg:col-3">
              <div class="card-elevated p-4 surface-card border-round-2xl h-full border-1 surface-border">
                <div class="text-xs font-bold text-primary mb-1">PASSO 02</div>
                <h4 class="text-lg font-bold text-900 mb-2">Escolha Data e Hora</h4>
                <p class="text-600 text-sm line-height-3 m-0">
                  O motor calcula os slots livres em tempo real, organizando horários da manhã e tarde sem conflitos de expediente.
                </p>
              </div>
            </div>

            <!-- Step 3 -->
            <div class="col-12 sm:col-6 lg:col-3">
              <div class="card-elevated p-4 surface-card border-round-2xl h-full border-1 surface-border">
                <div class="text-xs font-bold text-primary mb-1">PASSO 03</div>
                <h4 class="text-lg font-bold text-900 mb-2">Confirme no WhatsApp</h4>
                <p class="text-600 text-sm line-height-3 m-0">
                  O cliente informa nome e WhatsApp e recebe na hora o botão de confirmação com link personalizado da consulta.
                </p>
              </div>
            </div>

            <!-- Step 4 -->
            <div class="col-12 sm:col-6 lg:col-3">
              <div class="card-elevated p-4 surface-card border-round-2xl h-full border-1 surface-border">
                <div class="text-xs font-bold text-primary mb-1">PASSO 04</div>
                <h4 class="text-lg font-bold text-900 mb-2">Gerencie no Painel</h4>
                <p class="text-600 text-sm line-height-3 m-0">
                  Sua equipe acompanha o fluxo na agenda diária, conclui atendimentos e analisa os indicadores de faturamento.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 5. Pricing Section ("Planos que Crescem com seu Negócio") -->
      <section id="precos" class="py-8 px-4 surface-card border-top-1 surface-border">
        <div class="max-w-7xl mx-auto">
          <div class="text-center max-w-3xl mx-auto mb-6">
            <span class="text-xs font-bold uppercase text-primary tracking-wider bg-mint px-3 py-1 border-round-pill">
              Investimento Transparente
            </span>
            <h2 class="text-3xl md:text-5xl font-extrabold text-900 mt-3 mb-2 tracking-tight">
              Planos que Crescem com seu Negócio
            </h2>
            <p class="text-600 text-base">
              Tenha controle total da sua operação com a melhor relação custo-benefício do mercado.
            </p>
          </div>

          <div class="max-w-28rem mx-auto">
            <div class="card-elevated p-5 surface-card border-round-3xl border-2 border-primary shadow-xl relative overflow-hidden">
              <div class="absolute top-0 right-0 bg-primary text-white text-xs font-bold px-3 py-1 border-round-bottom-left">
                PLANO RECOMENDADO
              </div>

              <div class="mb-4">
                <h3 class="text-xl font-bold text-900 m-0">Plano Profissional Completo</h3>
                <p class="text-500 text-xs mt-1">Tudo o que sua clínica precisa para operar com excelência.</p>
              </div>

              <div class="flex align-items-baseline gap-1 mb-4">
                <span class="text-4xl font-extrabold text-900">R$ 89,90</span>
                <span class="text-500 text-sm">/mês</span>
              </div>

              <ul class="list-none p-0 m-0 mb-5 flex flex-column gap-3 text-sm text-700">
                <li class="flex align-items-center gap-2">
                  <i class="pi pi-check text-primary font-bold"></i>
                  <span>Agendamentos ilimitados</span>
                </li>
                <li class="flex align-items-center gap-2">
                  <i class="pi pi-check text-primary font-bold"></i>
                  <span>Profissionais ilimitados na equipe</span>
                </li>
                <li class="flex align-items-center gap-2">
                  <i class="pi pi-check text-primary font-bold"></i>
                  <span>Confirmação instantânea via WhatsApp</span>
                </li>
                <li class="flex align-items-center gap-2">
                  <i class="pi pi-check text-primary font-bold"></i>
                  <span>Dashboard financeiro e indicadores KPIs</span>
                </li>
                <li class="flex align-items-center gap-2">
                  <i class="pi pi-check text-primary font-bold"></i>
                  <span>Suporte prioritário e atualizações contínuas</span>
                </li>
              </ul>

              <a routerLink="/agendar" class="btn-agendly w-full py-3 border-round-xl text-center font-bold text-sm block no-underline shadow-md">
                Começar a Usar Agora
              </a>
            </div>
          </div>
        </div>
      </section>

      <!-- 6. Contact Section -->
      <section id="contato" class="py-8 px-4 surface-ground border-top-1 surface-border">
        <div class="max-w-4xl mx-auto">
          <div class="card-elevated p-5 md:p-6 surface-card border-round-3xl border-1 surface-border shadow-lg">
            <div class="grid">
              <div class="col-12 md:col-5 pr-md-4">
                <span class="text-xs font-bold uppercase text-primary tracking-wider bg-mint px-3 py-1 border-round-pill">
                  Fale Conosco
                </span>
                <h2 class="text-2xl md:text-3xl font-extrabold text-900 mt-3 mb-2 tracking-tight">
                  Tire Suas Dúvidas
                </h2>
                <p class="text-600 text-sm line-height-3 mb-4">
                  Nossa equipe de especialistas está pronta para ajudar a estruturar a agenda do seu negócio.
                </p>

                <div class="flex flex-column gap-3 text-sm text-700">
                  <div class="flex align-items-center gap-2">
                    <i class="pi pi-envelope text-primary"></i>
                    <span>contato&#64;agendly.app</span>
                  </div>
                  <div class="flex align-items-center gap-2">
                    <i class="pi pi-whatsapp text-green-600"></i>
                    <span>+55 (11) 99999-0000</span>
                  </div>
                </div>
              </div>

              <div class="col-12 md:col-7 pt-4 pt-md-0">
                <form (submit)="$event.preventDefault()" class="flex flex-column gap-3">
                  <div>
                    <label class="block text-xs font-bold uppercase text-600 mb-1">Seu Nome</label>
                    <input type="text" class="w-full p-3 border-1 border-200 border-round-lg text-sm" placeholder="Nome completo" />
                  </div>
                  <div>
                    <label class="block text-xs font-bold uppercase text-600 mb-1">E-mail Profissional</label>
                    <input type="email" class="w-full p-3 border-1 border-200 border-round-lg text-sm" placeholder="seu&#64;email.com" />
                  </div>
                  <div>
                    <label class="block text-xs font-bold uppercase text-600 mb-1">Mensagem</label>
                    <textarea rows="3" class="w-full p-3 border-1 border-200 border-round-lg text-sm" placeholder="Como podemos ajudar sua clínica?"></textarea>
                  </div>
                  <button type="submit" class="btn-agendly py-3 border-round-lg font-bold text-sm">
                    Enviar Mensagem
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 7. Footer -->
      <footer class="surface-card border-top-1 surface-border py-6 px-4">
        <div class="max-w-7xl mx-auto flex flex-column sm:flex-row justify-content-between align-items-center gap-4">
          <div class="flex align-items-center gap-2">
            <app-agendly-logo [iconSize]="32" fontSize="1.25rem"></app-agendly-logo>
            <span class="text-xs text-500 ml-2">&copy; 2026 Agendly. Todos os direitos reservados.</span>
          </div>

          <div class="flex align-items-center gap-4 text-xs font-semibold text-600">
            <a routerLink="/agendar" class="hover:text-primary no-underline transition-colors">Agendamento</a>
            <a routerLink="/login" class="hover:text-primary no-underline transition-colors">Acesso Admin</a>
            <span class="text-500">Desenvolvido com Spec-Driven Development</span>
          </div>
        </div>
      </footer>
    </div>
  `,
  styles: [`
    .hero-gradient {
      background: radial-gradient(circle at 50% 0%, rgba(16, 185, 129, 0.08) 0%, transparent 70%),
                  #F8FAFC;
    }
  `]
})
export class HomeComponent {}

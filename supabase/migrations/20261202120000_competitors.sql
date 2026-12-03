-- Competitors: other courses on the same subjects, for trainers to compare their own against.
--
-- Global trainers only: assigned trainers and everyone else can neither read nor change it. Values are written as found on
-- each course's own page; null means the page does not say. `source` = 'notes' marks a row
-- whose page could not be read, so its values come from notes taken elsewhere.

create table public.competitors (
  id uuid primary key default gen_random_uuid(),
  provider text not null check (char_length(btrim(provider)) between 1 and 200),
  title text not null check (char_length(btrim(title)) between 1 and 300),
  url text check (url is null or (char_length(url) <= 2000 and url ~ '^https?://')),
  source text not null default 'page' check (source in ('page', 'notes')),
  checked_on date,
  hours numeric(6, 1) check (hours is null or hours > 0),
  format text check (format is null or char_length(format) <= 2000),
  workload text check (workload is null or char_length(workload) <= 2000),
  schedule text check (schedule is null or char_length(schedule) <= 2000),
  price text check (price is null or char_length(price) <= 2000),
  funding text check (funding is null or char_length(funding) <= 2000),
  certification text check (certification is null or char_length(certification) <= 2000),
  audience text check (audience is null or char_length(audience) <= 2000),
  topics text check (topics is null or char_length(topics) <= 2000),
  approach text check (approach is null or char_length(approach) <= 2000),
  assessment text check (assessment is null or char_length(assessment) <= 2000),
  next_edition text check (next_edition is null or char_length(next_edition) <= 2000),
  -- Whether the course says it covers each subject: 'yes', 'partial', 'no', or null (not stated).
  covers_data_protection text check (covers_data_protection in ('yes', 'partial', 'no')),
  covers_ai_act text check (covers_ai_act in ('yes', 'partial', 'no')),
  covers_medical_devices text check (covers_medical_devices in ('yes', 'partial', 'no')),
  covers_patient_communication text check (covers_patient_communication in ('yes', 'partial', 'no')),
  covers_hands_on_prompting text check (covers_hands_on_prompting in ('yes', 'partial', 'no')),
  covers_workflow text check (covers_workflow in ('yes', 'partial', 'no')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index competitors_order_idx on public.competitors (provider, title);

create trigger competitors_set_updated_at
  before update on public.competitors
  for each row execute function private.set_updated_at();

alter table public.competitors enable row level security;

revoke all on table public.competitors from anon, authenticated, service_role;
grant select, insert, update, delete on table public.competitors to authenticated, service_role;

create policy competitors_read on public.competitors
  for select to authenticated
  using ((select private.is_global_trainer()));

create policy competitors_insert on public.competitors
  for insert to authenticated
  with check ((select private.is_global_trainer()));

create policy competitors_update on public.competitors
  for update to authenticated
  using ((select private.is_global_trainer()))
  with check ((select private.is_global_trainer()));

create policy competitors_delete on public.competitors
  for delete to authenticated
  using ((select private.is_global_trainer()));

-- The courses found on 30 November 2026 (AI for health professionals, in Portugal).
insert into public.competitors (
  provider,
  title,
  url,
  source,
  checked_on,
  hours,
  format,
  workload,
  schedule,
  price,
  funding,
  certification,
  audience,
  topics,
  approach,
  assessment,
  next_edition,
  covers_data_protection,
  covers_ai_act,
  covers_medical_devices,
  covers_patient_communication,
  covers_hands_on_prompting,
  covers_workflow
) values
  ('Universidade Católica Portuguesa · FCSE Porto', 'Inteligência Artificial na Saúde', 'https://fcse.porto.ucp.pt/node/34986', 'page', '2026-11-30', 50, 'Online', '50 horas (12 de contacto, 38 de trabalho autónomo) · 2 ECTS', '16, 23 e 30 de maio e 6 de junho, das 9h00 às 12h00 (o ano não é indicado)', 'Candidatura: 50 € (não reembolsável). Sem propina. 2.ª via do certificado: 48,60 €', 'PRR: Programa Impulso Mais Digital, projeto Digital4Health', 'Microcredencial, 2 ECTS. Exige 80% de presença e nota positiva', 'Médicos, enfermeiros e outros profissionais de saúde residentes em Portugal, com licenciatura na área da saúde e cédula profissional ou declaração da entidade empregadora', 'Introdução à IA numa perspetiva científica · Modelos de linguagem e engenharia de prompts · Implementação da IA na saúde e em contexto clínico', 'Teórico-prática: vídeo-aulas, casos práticos, análise de artigos científicos e pesquisa em bases de dados', '30% contínua (questionários, fórum, casos clínicos curtos) e 70% teste final individual online de 1 hora. Aprovação com 9,5 em 20', 'Só as datas de maio e junho acima; o ano não é indicado', null, null, null, null, 'partial', 'partial'),
  ('Escola Nacional de Saúde Pública · NOVA', 'Inteligência Artificial em Saúde', 'https://www.ensp.unl.pt/curso/inteligencia-artificial-em-saude/', 'page', '2026-11-30', null, 'Online, em português', '4 ECTS · menos de 6 meses (horas não indicadas)', null, 'Candidatura: 51 € (não reembolsável). Propina: 900 €', 'Bolsas PRR na edição de 2024/2025; para a edição atual não é indicado', '4 ECTS', 'Todos os profissionais de saúde, em especial gestores e especialistas em ciência de dados', 'Fundamentos (ciência de dados, big data, decisão baseada em dados) · Técnicas (machine learning, deep learning, visão computacional, PLN, voz, GeoAI, edge AI, aprendizagem federada) · Governança, regulação e risco · Liderança, estratégia e implementação · Projeto de grupo e exame final', 'Descrito como eminentemente prático, com projetos e discussões', 'Projeto de grupo, exame final e apresentação do projeto', 'Candidaturas fechadas; sem datas', null, null, null, null, null, 'partial'),
  ('Bwizer', 'Inteligência Artificial para Profissionais de Saúde: Maximizar a Produtividade', 'https://www.bwizer.com/pt/formacoes/curso-online-inteligencia-artificial-para-profissionais-de-saude-maximizar-a-produtividade-10894.html', 'page', '2026-11-30', 7, 'Online, síncrono (em direto). Máximo de 50 participantes', '7 horas, em 2 sessões', '3 e 4 de julho de 2027, das 9h30 às 13h00', '169,15 € até 25/05/2027 · 229 € até 15/06/2027 · 260 € até 01/07/2027. Pagamento em 2 a 8 prestações, com custo adicional', 'Elegível para o Cheque-Formação + Digital, segundo a página', 'Entidade certificada pela DGERT; certificado de formação profissional emitido no SIGO. Exige 80% de presença', 'Fisioterapeutas, enfermeiros, médicos, nutricionistas, osteopatas, terapeutas ocupacionais, psicólogos, finalistas e outras profissões', 'Fundamentos de IA generativa · Prompts eficazes · Produtividade na saúde (pesquisa de evidência, registos clínicos, materiais para doentes, comunicação, tarefas administrativas) · Uso ético e seguro (enviesamentos, privacidade, alucinações) · Tendências e agentes de IA', 'Formador em direto, com sessão prática, exercícios e casos. Materiais digitais, guias de prompts e ligações a ferramentas no fim', null, '3 e 4 de julho de 2027', 'yes', null, null, 'partial', 'yes', 'partial'),
  ('Academia SPMS', 'IA em Saúde: Utilização Segura e Responsável na Prática Clínica', 'https://academia.spms.min-saude.pt/ia-em-saude-utilizacao-segura-e-responsavel-na-pratica-clinica/', 'notes', '2026-11-30', 20, 'Sessões síncronas e autoestudo', '20 horas', null, null, null, 'Certificado no SIGO', 'Profissionais de entidades do SNS e do Ministério da Saúde, mediante protocolo', 'Ferramentas de IA e enquadramento ético, legal e regulamentar', null, null, null, null, null, null, null, null, null),
  ('NobleProg', 'Ajuste Fino de IA para a Saúde: Diagnóstico Médico e Análise Preditiva', 'https://www.nobleprog.pt/cursos-ai-for-healthcare', 'page', '2026-11-30', 14, 'Ao vivo com formador, online ou presencial', '14 horas', null, 'Não indicado no catálogo', null, null, 'Sobretudo perfis técnicos (programação, dados, engenharia)', null, null, null, '27 de janeiro de 2027, Hotel Melia Braga (provisória)', 'partial', null, null, null, null, null),
  ('NobleProg', 'IA Generativa e Engenharia de Prompts na Saúde', 'https://www.nobleprog.pt/cursos-ai-for-healthcare', 'page', '2026-11-30', 8, 'Ao vivo com formador (modalidade não indicada)', '8 horas', null, 'Não indicado no catálogo', null, null, 'Sobretudo perfis técnicos (programação, dados, engenharia)', null, null, null, null, null, null, null, null, 'yes', null),
  ('NobleProg', 'IA para Saúde utilizando Google Colab', 'https://www.nobleprog.pt/cursos-ai-for-healthcare', 'page', '2026-11-30', 14, 'Ao vivo com formador, online ou presencial', '14 horas', null, 'Não indicado no catálogo', null, null, 'Sobretudo perfis técnicos (programação, dados, engenharia)', null, null, null, null, null, null, null, null, null, null),
  ('NobleProg', 'ChatGPT para o Setor da Saúde', 'https://www.nobleprog.pt/cursos-ai-for-healthcare', 'page', '2026-11-30', 14, 'Ao vivo com formador, online ou presencial', '14 horas', null, 'Não indicado no catálogo', null, null, 'Sobretudo perfis técnicos (programação, dados, engenharia)', null, null, null, '24 de fevereiro de 2027, Hotel Tivoli Coimbra (provisória)', null, null, null, null, 'yes', null),
  ('NobleProg', 'IA Generativa em Saúde: A Transformação da Medicina e do Cuidado ao Doente', 'https://www.nobleprog.pt/cursos-ai-for-healthcare', 'page', '2026-11-30', 21, 'Ao vivo com formador, online ou presencial', '21 horas', null, 'Não indicado no catálogo', null, null, 'Sobretudo perfis técnicos (programação, dados, engenharia)', null, null, null, null, null, null, null, null, null, null),
  ('NobleProg', 'Aplicações do Ollama no Sector da Saúde', 'https://www.nobleprog.pt/cursos-ai-for-healthcare', 'page', '2026-11-30', 14, 'Ao vivo com formador (modalidade não indicada)', '14 horas', null, 'Não indicado no catálogo', null, null, 'Sobretudo perfis técnicos (programação, dados, engenharia)', null, null, null, null, 'partial', null, null, null, null, null),
  ('NobleProg', 'Agentes de IA para Saúde e Diagnóstico', 'https://www.nobleprog.pt/cursos-ai-for-healthcare', 'page', '2026-11-30', 14, 'Ao vivo com formador, online ou presencial', '14 horas', null, 'Não indicado no catálogo', null, null, 'Sobretudo perfis técnicos (programação, dados, engenharia)', null, null, null, null, 'partial', null, null, null, null, null),
  ('NobleProg', 'IA na Saúde', 'https://www.nobleprog.pt/cursos-ai-for-healthcare', 'page', '2026-11-30', 21, 'Ao vivo com formador, online ou presencial', '21 horas', null, 'Não indicado no catálogo', null, null, 'Sobretudo perfis técnicos (programação, dados, engenharia)', null, null, null, null, null, null, null, null, null, null),
  ('NobleProg', 'IA Agente em Saúde', 'https://www.nobleprog.pt/cursos-ai-for-healthcare', 'page', '2026-11-30', 14, 'Ao vivo com formador (modalidade não indicada)', '14 horas', null, 'Não indicado no catálogo', null, null, 'Sobretudo perfis técnicos (programação, dados, engenharia)', null, null, null, null, null, null, null, null, null, null),
  ('NobleProg', 'IA Multimodal para a Saúde', 'https://www.nobleprog.pt/cursos-ai-for-healthcare', 'page', '2026-11-30', 21, 'Ao vivo com formador, presencial ou online', '21 horas', null, 'Não indicado no catálogo', null, null, 'Sobretudo perfis técnicos (programação, dados, engenharia)', null, null, null, '16 de dezembro de 2026, Porto (provisória)', null, null, null, null, null, null),
  ('NobleProg', 'IA na Periferia para Cuidados de Saúde', 'https://www.nobleprog.pt/cursos-ai-for-healthcare', 'page', '2026-11-30', 14, 'Ao vivo com formador, online ou presencial', '14 horas', null, 'Não indicado no catálogo', null, null, 'Sobretudo perfis técnicos (programação, dados, engenharia)', null, null, null, '13 de janeiro de 2027, Melia Ria Aveiro; 10 de fevereiro de 2027, Eurostars Cascais Hotel (provisórias)', null, null, null, null, null, null),
  ('NobleProg', 'LangGraph em Cuidados de Saúde: Orquestração de Workflows para Ambientes Regulamentados', 'https://www.nobleprog.pt/cursos-ai-for-healthcare', 'page', '2026-11-30', 35, 'Ao vivo com formador (modalidade não indicada)', '35 horas', null, 'Não indicado no catálogo', null, null, 'Sobretudo perfis técnicos (programação, dados, engenharia)', null, null, null, null, 'partial', null, null, null, null, 'partial'),
  ('NobleProg', 'Engenharia de Prompts para Saúde', 'https://www.nobleprog.pt/cursos-ai-for-healthcare', 'page', '2026-11-30', 14, 'Ao vivo com formador, online ou presencial', '14 horas', null, 'Não indicado no catálogo', null, null, 'Sobretudo perfis técnicos (programação, dados, engenharia)', null, null, null, '30 de dezembro de 2026, Mercure Lisboa Almada (provisória)', null, null, null, null, 'yes', null),
  ('NobleProg', 'TinyML em Saúde: IA em Dispositivos Vestíveis', 'https://www.nobleprog.pt/cursos-ai-for-healthcare', 'page', '2026-11-30', 21, 'Ao vivo com formador, com laboratório', '21 horas', null, 'Não indicado no catálogo', null, null, 'Sobretudo perfis técnicos (programação, dados, engenharia)', null, null, null, null, null, null, null, null, null, null),
  ('NobleProg', 'IA e AR/VR em Saúde', 'https://www.nobleprog.pt/cursos-ai-for-healthcare', 'page', '2026-11-30', 14, 'Ao vivo com formador, online ou presencial', '14 horas', null, 'Não indicado no catálogo', null, null, 'Sobretudo perfis técnicos (programação, dados, engenharia)', null, null, null, null, 'partial', null, null, null, null, null);

-- Competitors: how each course is delivered (e-learning, b-learning or in person) and where,
-- so the back-office table can show both at a glance. Both stay empty when the page does not
-- say, as for courses offered "online or in person" without saying which edition is which.

alter table public.competitors
  add column delivery text check (delivery in ('e_learning', 'b_learning', 'in_person')),
  add column location text check (char_length(location) <= 2000);

comment on column public.competitors.delivery is
  'e_learning (fully online), b_learning (online and in person) or in_person; null when not stated.';
comment on column public.competitors.location is
  'Where the course is held, as the page says; "Online" for e-learning.';

-- The courses added on 30 November and 2 December 2026, matched by title, read from each
-- one's format, schedule and next edition.
update public.competitors as c
set delivery = v.delivery, location = v.location
from (values
  -- Education
  ('Utilização da Inteligência Artificial para Facilitar Processos Educativos e Apoiar Professores', 'e_learning', 'Online'),
  ('IA: Usos Éticos e Pedagógicos da Inteligência Artificial na Escola', 'b_learning', 'Escola Secundária Júlio Dantas e online'),
  ('IA e Ética: desafios e oportunidades', 'e_learning', 'Online'),
  ('Do Prompt à Sala de Aula: Manual sobre IA para Educadores', 'e_learning', 'Online'),
  ('Ensinar e Aprender com IA: Aprendizagens Essenciais, Avaliação e Feedback Formativo', 'e_learning', 'Online'),
  ('Inteligência Artificial na Educação: Inovar e transformar', 'e_learning', 'Online'),
  ('Ferramentas digitais e IA: aprendizagem e inovação', 'b_learning', 'Pavilhão do Conhecimento (Lisboa) e online'),
  ('Introdução Prática à Inteligência Artificial (Curso de IA para Professores)', 'e_learning', 'Online'),
  ('Microcredencial "Inteligência Artificial na Educação no Ensino Superior" – 2.ª Edição', 'b_learning', 'Na instituição do participante e online'),
  ('Inteligência Artificial Generativa aplicada às práticas de Ensino', 'e_learning', 'Online'),
  ('Pós-Graduação em Inteligência Artificial e Tecnologias Emergentes na Aprendizagem', 'e_learning', 'Online'),
  ('IA para educadores', 'e_learning', 'Online'),
  ('IA na Escola – Ensinar melhor sem fazer os alunos pensar menos', 'in_person', 'Prior Velho'),
  ('Formação em Inteligência Artificial para Professores e Formadores', 'e_learning', 'Online'),
  ('Experience AI para professores', 'in_person', 'Lisboa, Coimbra e Porto, ou escolas parceiras'),
  -- Health
  ('Inteligência Artificial para Profissionais de Saúde: Maximizar a Produtividade', 'e_learning', 'Online'),
  ('Inteligência Artificial em Saúde', 'e_learning', 'Online'),
  ('Inteligência Artificial na Saúde', 'e_learning', 'Online'),
  ('ChatGPT para o Setor da Saúde', null, 'Online ou presencial (Coimbra)'),
  ('Engenharia de Prompts para Saúde', null, 'Online ou presencial (Almada)'),
  ('Agentes de IA para Saúde e Diagnóstico', null, 'Online ou presencial'),
  ('Ajuste Fino de IA para a Saúde: Diagnóstico Médico e Análise Preditiva', null, 'Online ou presencial (Braga)'),
  ('IA e AR/VR em Saúde', null, 'Online ou presencial'),
  ('IA Generativa em Saúde: A Transformação da Medicina e do Cuidado ao Doente', null, 'Online ou presencial'),
  ('IA Multimodal para a Saúde', null, 'Presencial (Porto) ou online'),
  ('IA na Periferia para Cuidados de Saúde', null, 'Online ou presencial (Aveiro, Cascais)'),
  ('IA na Saúde', null, 'Online ou presencial'),
  ('IA para Saúde utilizando Google Colab', null, 'Online ou presencial'),
  -- Law
  ('I Curso de Pós-Graduação em Direito e Inteligência Artificial', 'e_learning', 'Online'),
  ('Postgraduate Course "AI in Legal Practice and Its Regulation" (Pós-Graduação AI & Law)', 'b_learning', 'Lisboa e online'),
  ('Legal Leadership 360º: Innovation, AI and Business Impact', 'b_learning', 'Lisboa (Campus de Campolide) e online'),
  ('Postgraduate course AI in the European Legal Framework', 'e_learning', 'Online'),
  ('Sessão Formativa: Descomplicar a IA e o RGPD para Advogados (painel da manhã)', 'in_person', 'Covilhã'),
  ('Advocacia na Era da IA: Mais Tempo para Pensar. Mais Rigor para Decidir', 'in_person', 'Funchal'),
  ('Agentes ao Serviço do Direito: Criar Assistentes com IA sem Programação', 'e_learning', 'Online'),
  ('Inteligência Artificial, RGPD e AI ACT para Advogados', 'e_learning', 'Online (a 2.ª edição foi presencial)'),
  ('Do Pedido ao Resultado: Construir Prompts Eficazes com IA', 'e_learning', 'Online'),
  ('Inteligência Artificial para Advogados – LLMs generalistas e Agentes de IA na prática jurídica: ChatGpt, Gemini, Claude e Perplexity (Formação Prática sobre Inteligência Artificial para Advogados)', 'in_person', 'Caldas da Rainha, Sintra e Montijo'),
  ('Temas de Deontologia Profissional: o Segredo Profissional e os Novos Desafios da IA', 'in_person', 'Quinta do Conde (Sesimbra)'),
  ('OSAE por Perto – Literacia tecnológica: desmistificar a IA', 'in_person', 'Rio Maior'),
  ('Academias de IA – módulo AI for Legal', 'e_learning', 'Online'),
  ('IA aplicada à Contratação Pública', 'e_learning', 'Online'),
  ('Legal AI para Advogados e Juristas', 'in_person', 'Lisboa'),
  ('Direito e Prática da Inteligência Artificial – Curso Intensivo, 3ª Edição', 'in_person', 'Lisboa'),
  ('Inteligência Artificial e Direito (Formação Livre)', 'e_learning', 'Online')
) as v (title, delivery, location)
where c.title = v.title
  and c.checked_on in ('2026-11-30', '2026-12-02');

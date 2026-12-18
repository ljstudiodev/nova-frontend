/**
 * Artigos estáticos do menu de ajuda — estrutura multilíngue.
 * Cada campo textual é um objeto { pt, en, es }.
 *
 * Para adicionar um artigo: copie um objeto existente, incremente o id,
 * escolha uma categoria de HELP_CATEGORIES e preencha todas as línguas.
 *
 * Categorias disponíveis: 'Aprendizado' | 'Descoberta' | 'Compras' | 'Conta' | 'Geral'
 */

export const HELP_CATEGORIES = ['Aprendizado', 'Descoberta', 'Compras', 'Conta', 'Geral']

export const CATEGORY_LABELS = {
  Aprendizado: { pt: 'Aprendizado', en: 'Learning',    es: 'Aprendizaje'     },
  Descoberta:  { pt: 'Descoberta',  en: 'Discovery',   es: 'Descubrimiento'  },
  Compras:     { pt: 'Compras',     en: 'Purchases',   es: 'Compras'         },
  Conta:       { pt: 'Conta',       en: 'Account',     es: 'Cuenta'          },
  Geral:       { pt: 'Geral',       en: 'General',     es: 'General'         },
}

export const helpArticles = [
  // ── Artigos originais ────────────────────────────────────────────────────────

  {
    id: 1,
    category: 'Aprendizado',
    title: {
      pt: 'Como começar um curso',
      en: 'How to start a course',
      es: 'Cómo comenzar un curso',
    },
    summary: {
      pt: 'Aprenda a encontrar, adquirir e iniciar um curso na plataforma.',
      en: 'Learn how to find, acquire and start a course on the platform.',
      es: 'Aprende a encontrar, adquirir e iniciar un curso en la plataforma.',
    },
    content: [
      {
        heading: { pt: 'Encontrando um curso',    en: 'Finding a course',      es: 'Encontrar un curso'       },
        text:    { pt: 'Acesse o catálogo pelo menu em "Cursos". Você pode filtrar por categoria ou usar a busca no topo da página para encontrar o curso desejado.',
                   en: 'Access the catalog via the "Courses" menu. You can filter by category or use the search bar at the top of the page to find the desired course.',
                   es: 'Accede al catálogo desde el menú en "Cursos". Puedes filtrar por categoría o usar la búsqueda en la parte superior de la página para encontrar el curso deseado.' },
      },
      {
        heading: { pt: 'Adquirindo o curso',    en: 'Acquiring the course',   es: 'Adquirir el curso'        },
        text:    { pt: 'Na página do curso, clique em "Adicionar ao carrinho" ou "Comprar agora". Cursos gratuitos têm o botão "Inscrever-se" — a matrícula é imediata, sem necessidade de pagamento.',
                   en: 'On the course page, click "Add to cart" or "Buy now". Free courses have an "Enroll" button — enrollment is immediate, no payment required.',
                   es: 'En la página del curso, haz clic en "Agregar al carrito" o "Comprar ahora". Los cursos gratuitos tienen el botón "Inscribirse" — la inscripción es inmediata, sin necesidad de pago.' },
      },
      {
        heading: { pt: 'Iniciando as aulas',    en: 'Starting classes',       es: 'Comenzar las clases'      },
        text:    { pt: 'Depois de matriculado, acesse "Meus Cursos" no menu. Clique no curso e depois na primeira aula disponível. O player de vídeo carregará automaticamente.',
                   en: 'After enrollment, access "My Courses" in the menu. Click on the course and then on the first available lesson. The video player will load automatically.',
                   es: 'Después de inscribirte, accede a "Mis Cursos" en el menú. Haz clic en el curso y luego en la primera clase disponible. El reproductor de vídeo se cargará automáticamente.' },
      },
      {
        heading: { pt: 'Dica',   en: 'Tip',   es: 'Consejo' },
        text:    { pt: 'O seu progresso é salvo automaticamente. Se você fechar o navegador no meio de uma aula, o vídeo continuará de onde parou na próxima vez.',
                   en: 'Your progress is saved automatically. If you close the browser in the middle of a lesson, the video will resume from where you left off next time.',
                   es: 'Tu progreso se guarda automáticamente. Si cierras el navegador en medio de una clase, el vídeo continuará desde donde lo dejaste la próxima vez.' },
      },
    ],
  },

  {
    id: 2,
    category: 'Aprendizado',
    title: {
      pt: 'Assistindo aulas — player e recursos',
      en: 'Watching lessons — player and features',
      es: 'Ver clases — reproductor y funciones',
    },
    summary: {
      pt: 'Conheça os controles do player, retomada automática e overlay de próxima aula.',
      en: 'Learn about player controls, auto-resume and next lesson overlay.',
      es: 'Conoce los controles del reproductor, reanudación automática y el overlay de la próxima clase.',
    },
    content: [
      {
        heading: { pt: 'Controles do player',    en: 'Player controls',        es: 'Controles del reproductor' },
        text:    { pt: 'O player possui: play/pause, barra de progresso, controle de volume, velocidade de reprodução (0.5× a 2×) e tela cheia.',
                   en: 'The player includes: play/pause, progress bar, volume control, playback speed (0.5× to 2×) and full screen.',
                   es: 'El reproductor incluye: reproducir/pausar, barra de progreso, control de volumen, velocidad de reproducción (0.5× a 2×) y pantalla completa.' },
      },
      {
        heading: { pt: 'Retomada automática',    en: 'Auto-resume',            es: 'Reanudación automática'   },
        text:    { pt: 'Ao abrir uma aula que você já assistiu parcialmente, o vídeo retoma automaticamente de onde você parou. O progresso é salvo na nuvem.',
                   en: 'When opening a lesson you have partially watched, the video automatically resumes from where you left off. Progress is saved in the cloud.',
                   es: 'Al abrir una clase que ya viste parcialmente, el vídeo se reanuda automáticamente desde donde lo dejaste. El progreso se guarda en la nube.' },
      },
      {
        heading: { pt: 'Overlay "Próxima Aula"',   en: '"Next Lesson" overlay',   es: 'Overlay "Próxima Clase"'  },
        text:    { pt: 'Nos últimos 30 segundos da aula, um painel aparece no vídeo mostrando a próxima aula. Clique nele para ir direto para o próximo conteúdo.',
                   en: 'In the last 30 seconds of a lesson, a panel appears on the video showing the next lesson. Click it to go directly to the next content.',
                   es: 'En los últimos 30 segundos de la clase, aparece un panel en el vídeo mostrando la próxima clase. Haz clic para ir directamente al siguiente contenido.' },
      },
      {
        heading: { pt: 'Problema no vídeo?',   en: 'Video issue?',   es: '¿Problema con el vídeo?' },
        text:    { pt: 'Se o vídeo travar ou não carregar, tente recarregar a página. Se o problema persistir, verifique sua conexão de internet ou entre em contato com o suporte.',
                   en: 'If the video freezes or does not load, try refreshing the page. If the problem persists, check your internet connection or contact support.',
                   es: 'Si el vídeo se congela o no carga, intenta recargar la página. Si el problema persiste, verifica tu conexión a internet o contacta con el soporte.' },
      },
    ],
  },

  {
    id: 3,
    category: 'Aprendizado',
    title: {
      pt: 'Fazendo um exame',
      en: 'Taking an exam',
      es: 'Realizando un examen',
    },
    summary: {
      pt: 'Entenda as regras, tipos de questão, timer e como ver seu resultado.',
      en: 'Understand the rules, question types, timer and how to see your results.',
      es: 'Entiende las reglas, tipos de preguntas, temporizador y cómo ver tu resultado.',
    },
    content: [
      {
        heading: { pt: 'Tipos de exame',   en: 'Exam types',   es: 'Tipos de examen' },
        text:    { pt: 'Existem dois tipos: exames de módulo (podem ser refeitos) e exame final (realizado apenas uma vez). O exame final é identificado com um aviso vermelho no topo da tela.',
                   en: 'There are two types: module exams (can be retaken) and final exam (taken only once). The final exam is identified with a red warning at the top of the screen.',
                   es: 'Hay dos tipos: exámenes de módulo (se pueden repetir) y examen final (solo se realiza una vez). El examen final se identifica con un aviso rojo en la parte superior de la pantalla.' },
      },
      {
        heading: { pt: 'Tipos de questão',   en: 'Question types',   es: 'Tipos de preguntas' },
        text:    { pt: 'As questões podem ser de múltipla escolha (selecione a alternativa correta) ou dissertativas (resposta em texto livre, avaliada pelo instrutor).',
                   en: 'Questions can be multiple choice (select the correct option) or open-ended (free text answer, graded by the instructor).',
                   es: 'Las preguntas pueden ser de opción múltiple (selecciona la alternativa correcta) o abiertas (respuesta en texto libre, evaluada por el instructor).' },
      },
      {
        heading: { pt: 'Timer',   en: 'Timer',   es: 'Temporizador' },
        text:    { pt: 'Se o exame tiver tempo limite, um cronômetro aparece no canto superior. Quando o tempo acabar, suas respostas são enviadas automaticamente.',
                   en: 'If the exam has a time limit, a countdown timer appears in the top corner. When time runs out, your answers are submitted automatically.',
                   es: 'Si el examen tiene límite de tiempo, aparece un temporizador en la esquina superior. Cuando se acabe el tiempo, tus respuestas se envían automáticamente.' },
      },
      {
        heading: { pt: 'Nota mínima para aprovação',   en: 'Minimum passing grade',   es: 'Nota mínima para aprobar' },
        text:    { pt: 'A nota de corte é exibida no subtítulo da tela. Você precisa atingir esse percentual para ser aprovado e liberar o certificado do curso.',
                   en: 'The passing grade is displayed in the screen subtitle. You need to reach this percentage to pass and unlock the course certificate.',
                   es: 'La nota de corte se muestra en el subtítulo de la pantalla. Debes alcanzar ese porcentaje para aprobar y desbloquear el certificado del curso.' },
      },
      {
        heading: { pt: 'Resultado',   en: 'Result',   es: 'Resultado' },
        text:    { pt: 'Após enviar o exame, você é redirecionado para a tela de resultado com sua pontuação, as questões certas, erradas e o gabarito.',
                   en: 'After submitting the exam, you are redirected to the results screen with your score, correct answers, incorrect answers and the answer key.',
                   es: 'Después de enviar el examen, eres redirigido a la pantalla de resultados con tu puntuación, las preguntas correctas, incorrectas y las respuestas.' },
      },
    ],
  },

  {
    id: 4,
    category: 'Aprendizado',
    title: {
      pt: 'Acompanhando seu progresso',
      en: 'Tracking your progress',
      es: 'Seguimiento de tu progreso',
    },
    summary: {
      pt: 'Veja suas conquistas, porcentagem de conclusão e badges ganhos.',
      en: 'View your achievements, completion percentage and earned badges.',
      es: 'Ve tus logros, porcentaje de finalización y badges obtenidos.',
    },
    content: [
      {
        heading: { pt: 'Progresso por curso',   en: 'Progress per course',   es: 'Progreso por curso' },
        text:    { pt: 'Em "Meus Cursos", cada card mostra uma barra de progresso com a porcentagem de aulas assistidas. Um curso é concluído quando você assiste a todas as aulas e é aprovado no exame final.',
                   en: 'In "My Courses", each card shows a progress bar with the percentage of lessons watched. A course is completed when you watch all lessons and pass the final exam.',
                   es: 'En "Mis Cursos", cada tarjeta muestra una barra de progreso con el porcentaje de clases vistas. Un curso se completa cuando ves todas las clases y apruebas el examen final.' },
      },
      {
        heading: { pt: 'Painel de progresso',   en: 'Progress dashboard',   es: 'Panel de progreso' },
        text:    { pt: 'Acesse "Meu Progresso" no menu para ver um resumo completo: horas assistidas, cursos concluídos e evolução ao longo do tempo.',
                   en: 'Access "My Progress" in the menu to see a complete summary: hours watched, completed courses and progress over time.',
                   es: 'Accede a "Mi Progreso" en el menú para ver un resumen completo: horas vistas, cursos completados y evolución a lo largo del tiempo.' },
      },
      {
        heading: { pt: 'Badges',   en: 'Badges',   es: 'Insignias' },
        text:    { pt: 'Badges são conquistas desbloqueadas ao atingir marcos — como concluir o primeiro curso ou ser aprovado com nota máxima. Acesse "Minhas Badges" para ver todas as suas conquistas.',
                   en: 'Badges are achievements unlocked by reaching milestones — such as completing the first course or passing with the highest grade. Access "My Badges" to see all your achievements.',
                   es: 'Las insignias son logros desbloqueados al alcanzar hitos — como completar el primer curso o aprobar con la nota máxima. Accede a "Mis Insignias" para ver todos tus logros.' },
      },
      {
        heading: { pt: 'Certificados',   en: 'Certificates',   es: 'Certificados' },
        text:    { pt: 'Ao concluir um curso com aprovação no exame final, seu certificado fica disponível na seção de badges para download em PDF.',
                   en: 'Upon completing a course and passing the final exam, your certificate is available in the badges section for PDF download.',
                   es: 'Al completar un curso y aprobar el examen final, tu certificado estará disponible en la sección de insignias para descargar en PDF.' },
      },
    ],
  },

  {
    id: 5,
    category: 'Descoberta',
    title: {
      pt: 'Lista de desejos (Wishlist)',
      en: 'Wishlist',
      es: 'Lista de deseos (Wishlist)',
    },
    summary: {
      pt: 'Salve cursos que você quer fazer mais tarde e organize sua fila de aprendizado.',
      en: 'Save courses you want to take later and organize your learning queue.',
      es: 'Guarda cursos que quieres hacer más tarde y organiza tu lista de aprendizaje.',
    },
    content: [
      {
        heading: { pt: 'Adicionando à Wishlist',   en: 'Adding to Wishlist',   es: 'Agregar a la Wishlist' },
        text:    { pt: 'Na página de qualquer curso do catálogo, clique no ícone de coração para salvar. O curso aparecerá na sua lista de desejos.',
                   en: 'On any catalog course page, click the heart icon to save it. The course will appear in your wishlist.',
                   es: 'En la página de cualquier curso del catálogo, haz clic en el ícono de corazón para guardarlo. El curso aparecerá en tu lista de deseos.' },
      },
      {
        heading: { pt: 'Acessando sua Wishlist',   en: 'Accessing your Wishlist',   es: 'Acceder a tu Wishlist' },
        text:    { pt: 'Clique em "Lista de Desejos" no menu. Você pode buscar por nome para encontrar um curso salvo rapidamente.',
                   en: 'Click "Wishlist" in the menu. You can search by name to quickly find a saved course.',
                   es: 'Haz clic en "Lista de Deseos" en el menú. Puedes buscar por nombre para encontrar rápidamente un curso guardado.' },
      },
      {
        heading: { pt: 'Removendo da Wishlist',   en: 'Removing from Wishlist',   es: 'Eliminar de la Wishlist' },
        text:    { pt: 'Dentro da Wishlist, clique no ícone de lixeira no card do curso para remover. A remoção é imediata.',
                   en: 'Inside the Wishlist, click the trash icon on the course card to remove it. Removal is immediate.',
                   es: 'Dentro de la Wishlist, haz clic en el ícono de papelera en la tarjeta del curso para eliminarlo. La eliminación es inmediata.' },
      },
    ],
  },

  {
    id: 6,
    category: 'Compras',
    title: {
      pt: 'Carrinho e checkout',
      en: 'Cart and checkout',
      es: 'Carrito y pago',
    },
    summary: {
      pt: 'Como adicionar cursos ao carrinho, finalizar a compra e acessar o pedido.',
      en: 'How to add courses to the cart, complete the purchase and access the order.',
      es: 'Cómo agregar cursos al carrito, finalizar la compra y acceder al pedido.',
    },
    content: [
      {
        heading: { pt: 'Adicionando ao carrinho',   en: 'Adding to cart',   es: 'Agregar al carrito' },
        text:    { pt: 'Na página de um curso pago, clique em "Adicionar ao carrinho". Você pode continuar navegando e adicionar mais cursos antes de fechar o pedido.',
                   en: 'On a paid course page, click "Add to cart". You can continue browsing and add more courses before closing the order.',
                   es: 'En la página de un curso de pago, haz clic en "Agregar al carrito". Puedes continuar navegando y agregar más cursos antes de cerrar el pedido.' },
      },
      {
        heading: { pt: 'Finalizando a compra',   en: 'Completing the purchase',   es: 'Finalizar la compra' },
        text:    { pt: 'No carrinho, clique em "Finalizar compra". Você será direcionado para a tela de checkout onde deve preencher os dados de pagamento.',
                   en: 'In the cart, click "Checkout". You will be directed to the checkout screen where you must fill in the payment details.',
                   es: 'En el carrito, haz clic en "Finalizar compra". Serás dirigido a la pantalla de pago donde debes completar los datos de pago.' },
      },
      {
        heading: { pt: 'Confirmação do pedido',   en: 'Order confirmation',   es: 'Confirmación del pedido' },
        text:    { pt: 'Após o pagamento aprovado, você verá a tela de confirmação. Os cursos são liberados imediatamente — acesse "Meus Cursos" para começar.',
                   en: 'After payment is approved, you will see the confirmation screen. Courses are released immediately — access "My Courses" to start.',
                   es: 'Después de que se apruebe el pago, verás la pantalla de confirmación. Los cursos se liberan inmediatamente — accede a "Mis Cursos" para comenzar.' },
      },
      {
        heading: { pt: 'Histórico de compras',   en: 'Purchase history',   es: 'Historial de compras' },
        text:    { pt: 'Você pode ver todos os seus pedidos clicando no menu do usuário (canto superior direito) → "Histórico de compras".',
                   en: 'You can view all your orders by clicking on the user menu (top right corner) → "Purchase history".',
                   es: 'Puedes ver todos tus pedidos haciendo clic en el menú de usuario (esquina superior derecha) → "Historial de compras".' },
      },
    ],
  },

  {
    id: 7,
    category: 'Conta',
    title: {
      pt: 'Editando seu perfil e senha',
      en: 'Editing your profile and password',
      es: 'Editar tu perfil y contraseña',
    },
    summary: {
      pt: 'Atualize seus dados pessoais, foto e senha de acesso.',
      en: 'Update your personal data, photo and access password.',
      es: 'Actualiza tus datos personales, foto y contraseña de acceso.',
    },
    content: [
      {
        heading: { pt: 'Acessando o perfil',   en: 'Accessing the profile',   es: 'Acceder al perfil' },
        text:    { pt: 'Clique no ícone do usuário no canto superior direito e selecione "Perfil".',
                   en: 'Click on the user icon in the top right corner and select "Profile".',
                   es: 'Haz clic en el ícono de usuario en la esquina superior derecha y selecciona "Perfil".' },
      },
      {
        heading: { pt: 'Editando dados pessoais',   en: 'Editing personal data',   es: 'Editar datos personales' },
        text:    { pt: 'Na tela de perfil, clique em "Editar" para alterar seu nome, telefone e outras informações. Clique em "Salvar" para confirmar.',
                   en: 'On the profile screen, click "Edit" to change your name, phone and other information. Click "Save" to confirm.',
                   es: 'En la pantalla de perfil, haz clic en "Editar" para cambiar tu nombre, teléfono y otra información. Haz clic en "Guardar" para confirmar.' },
      },
      {
        heading: { pt: 'Alterando a senha',   en: 'Changing the password',   es: 'Cambiar la contraseña' },
        text:    { pt: 'Na aba "Segurança" do perfil, preencha sua senha atual e depois a nova senha duas vezes para confirmar. A senha deve ter no mínimo 8 caracteres.',
                   en: 'In the "Security" tab of the profile, enter your current password and then the new password twice to confirm. The password must have at least 8 characters.',
                   es: 'En la pestaña "Seguridad" del perfil, ingresa tu contraseña actual y luego la nueva contraseña dos veces para confirmar. La contraseña debe tener al menos 8 caracteres.' },
      },
    ],
  },

  {
    id: 8,
    category: 'Geral',
    title: {
      pt: 'Perguntas frequentes',
      en: 'Frequently asked questions',
      es: 'Preguntas frecuentes',
    },
    summary: {
      pt: 'Respostas rápidas para as dúvidas mais comuns sobre a plataforma.',
      en: 'Quick answers to the most common questions about the platform.',
      es: 'Respuestas rápidas a las preguntas más comunes sobre la plataforma.',
    },
    content: [
      {
        heading: { pt: 'Posso assistir as aulas offline?',   en: 'Can I watch lessons offline?',   es: '¿Puedo ver las clases sin conexión?' },
        text:    { pt: 'No momento, as aulas são transmitidas online e não estão disponíveis para download.',
                   en: 'At the moment, lessons are streamed online and are not available for download.',
                   es: 'Por el momento, las clases se transmiten en línea y no están disponibles para descarga.' },
      },
      {
        heading: { pt: 'Quanto tempo tenho para concluir um curso?',   en: 'How long do I have to complete a course?',   es: '¿Cuánto tiempo tengo para completar un curso?' },
        text:    { pt: 'Depois de matriculado, você tem acesso ilimitado ao curso — não há prazo de vencimento.',
                   en: 'Once enrolled, you have unlimited access to the course — there is no expiration date.',
                   es: 'Una vez inscrito, tienes acceso ilimitado al curso — no hay fecha de vencimiento.' },
      },
      {
        heading: { pt: 'Posso pedir reembolso?',   en: 'Can I request a refund?',   es: '¿Puedo solicitar un reembolso?' },
        text:    { pt: 'Sim, dentro de 7 dias após a compra e desde que você não tenha assistido mais de 20% do conteúdo. Entre em contato com o suporte para solicitar.',
                   en: 'Yes, within 7 days of purchase and as long as you have not watched more than 20% of the content. Contact support to request.',
                   es: 'Sí, dentro de los 7 días posteriores a la compra y siempre que no hayas visto más del 20% del contenido. Contacta con soporte para solicitarlo.' },
      },
      {
        heading: { pt: 'O certificado tem validade?',   en: 'Does the certificate have an expiration date?',   es: '¿El certificado tiene fecha de vencimiento?' },
        text:    { pt: 'Os certificados não têm prazo de validade. Ficam disponíveis para download a qualquer momento em "Minhas Badges".',
                   en: 'Certificates do not have an expiration date. They are available for download at any time under "My Badges".',
                   es: 'Los certificados no tienen fecha de vencimiento. Están disponibles para descarga en cualquier momento en "Mis Insignias".' },
      },
      {
        heading: { pt: 'Como altero meu e-mail de cadastro?',   en: 'How do I change my registered email?',   es: '¿Cómo cambio mi correo electrónico registrado?' },
        text:    { pt: 'Por segurança, a alteração de e-mail deve ser feita pelo suporte. Entre em contato informando seu e-mail atual e o novo e-mail desejado.',
                   en: 'For security reasons, email changes must be done through support. Contact us providing your current email and the new desired email.',
                   es: 'Por seguridad, el cambio de correo electrónico debe realizarse a través del soporte. Contáctanos indicando tu correo actual y el nuevo correo deseado.' },
      },
    ],
  },

  // ── Novos artigos ────────────────────────────────────────────────────────────

  {
    id: 9,
    category: 'Aprendizado',
    title: {
      pt: 'Criando uma trilha',
      en: 'Creating a learning trail',
      es: 'Crear una ruta de aprendizaje',
    },
    summary: {
      pt: 'Saiba o que são trilhas, como acessá-las e acompanhar seu progresso dentro delas.',
      en: 'Learn what trails are, how to access them and track your progress within them.',
      es: 'Aprende qué son las rutas, cómo acceder a ellas y seguir tu progreso dentro de ellas.',
    },
    content: [
      {
        heading: { pt: 'O que é uma trilha?',   en: 'What is a trail?',   es: '¿Qué es una ruta de aprendizaje?' },
        text:    { pt: 'Uma trilha é uma sequência curada de cursos organizados para levar você do básico ao avançado em uma área de conhecimento específica. Ao seguir uma trilha, você tem um caminho de aprendizado estruturado e progressivo.',
                   en: 'A trail is a curated sequence of courses organized to take you from beginner to advanced in a specific area of knowledge. By following a trail, you have a structured and progressive learning path.',
                   es: 'Una ruta es una secuencia seleccionada de cursos organizados para llevarte del nivel básico al avanzado en un área de conocimiento específica. Al seguir una ruta, tienes un camino de aprendizaje estructurado y progresivo.' },
      },
      {
        heading: { pt: 'Acessando as trilhas',   en: 'Accessing trails',   es: 'Acceder a las rutas' },
        text:    { pt: 'No menu principal, clique em "Treinamentos" e depois em "Trilhas de Carreira". Você verá as trilhas disponíveis organizadas por área.',
                   en: 'In the main menu, click on "Trainings" and then "Career Trails". You will see available trails organized by area.',
                   es: 'En el menú principal, haz clic en "Entrenamientos" y luego en "Rutas de Carrera". Verás las rutas disponibles organizadas por área.' },
      },
      {
        heading: { pt: 'Iniciando uma trilha',   en: 'Starting a trail',   es: 'Iniciar una ruta' },
        text:    { pt: 'Na página da trilha, clique em "Iniciar Trilha". Os cursos serão adicionados automaticamente à sua conta. Você pode começar pelo primeiro curso ou retomar de onde parou.',
                   en: 'On the trail page, click "Start Trail". The courses will be automatically added to your account. You can start with the first course or pick up where you left off.',
                   es: 'En la página de la ruta, haz clic en "Iniciar Ruta". Los cursos se agregarán automáticamente a tu cuenta. Puedes empezar por el primer curso o retomar desde donde lo dejaste.' },
      },
      {
        heading: { pt: 'Progresso da trilha',   en: 'Trail progress',   es: 'Progreso de la ruta' },
        text:    { pt: 'Em "Minhas Trilhas", você acompanha o percentual de conclusão de cada trilha. Ao concluir todos os cursos de uma trilha, um badge especial é desbloqueado.',
                   en: 'In "My Trails", you can track the completion percentage of each trail. Upon completing all courses in a trail, a special badge is unlocked.',
                   es: 'En "Mis Rutas", puedes seguir el porcentaje de finalización de cada ruta. Al completar todos los cursos de una ruta, se desbloquea una insignia especial.' },
      },
    ],
  },

  {
    id: 10,
    category: 'Compras',
    title: {
      pt: 'Como realizar uma compra de curso',
      en: 'How to purchase a course',
      es: 'Cómo realizar la compra de un curso',
    },
    summary: {
      pt: 'Passo a passo para comprar um curso pago: do catálogo ao acesso liberado.',
      en: 'Step-by-step guide to buying a paid course: from the catalog to unlocked access.',
      es: 'Paso a paso para comprar un curso de pago: del catálogo al acceso liberado.',
    },
    content: [
      {
        heading: { pt: 'Passo 1 — Encontre o curso',   en: 'Step 1 — Find the course',   es: 'Paso 1 — Encuentra el curso' },
        text:    { pt: 'Navegue pelo catálogo ou use a busca para encontrar o curso desejado. Na página do curso, confira a ementa, duração e avaliações antes de comprar.',
                   en: 'Browse the catalog or use the search to find the desired course. On the course page, check the syllabus, duration and reviews before buying.',
                   es: 'Navega por el catálogo o usa la búsqueda para encontrar el curso deseado. En la página del curso, revisa el temario, la duración y las reseñas antes de comprar.' },
      },
      {
        heading: { pt: 'Passo 2 — Adicione ao carrinho',   en: 'Step 2 — Add to cart',   es: 'Paso 2 — Agrega al carrito' },
        text:    { pt: 'Clique em "Adicionar ao carrinho". Você pode adicionar quantos cursos quiser antes de finalizar. O ícone do carrinho no topo exibe a quantidade de itens.',
                   en: 'Click "Add to cart". You can add as many courses as you want before checking out. The cart icon at the top shows the number of items.',
                   es: 'Haz clic en "Agregar al carrito". Puedes agregar tantos cursos como quieras antes de finalizar. El ícono del carrito en la parte superior muestra la cantidad de artículos.' },
      },
      {
        heading: { pt: 'Passo 3 — Checkout e pagamento',   en: 'Step 3 — Checkout and payment',   es: 'Paso 3 — Checkout y pago' },
        text:    { pt: 'Abra o carrinho e clique em "Finalizar compra". Preencha os dados de pagamento (cartão de crédito, boleto ou PIX) e confirme o pedido.',
                   en: 'Open the cart and click "Checkout". Fill in the payment details (credit card, bank slip or PIX) and confirm the order.',
                   es: 'Abre el carrito y haz clic en "Finalizar compra". Completa los datos de pago (tarjeta de crédito, transferencia bancaria o PIX) y confirma el pedido.' },
      },
      {
        heading: { pt: 'Passo 4 — Acesse o curso',   en: 'Step 4 — Access the course',   es: 'Paso 4 — Accede al curso' },
        text:    { pt: 'Após a confirmação do pagamento, o curso aparece em "Meus Cursos" imediatamente. Você receberá também um e-mail de confirmação com o resumo da compra.',
                   en: 'After payment confirmation, the course appears in "My Courses" immediately. You will also receive a confirmation email with a purchase summary.',
                   es: 'Después de la confirmación del pago, el curso aparece en "Mis Cursos" inmediatamente. También recibirás un correo electrónico de confirmación con el resumen de la compra.' },
      },
    ],
  },

  {
    id: 11,
    category: 'Compras',
    title: {
      pt: 'Como visualizar compras realizadas',
      en: 'How to view past purchases',
      es: 'Cómo ver las compras realizadas',
    },
    summary: {
      pt: 'Acesse seu histórico de pedidos, veja detalhes de cada compra e baixe recibos.',
      en: 'Access your order history, view details of each purchase and download receipts.',
      es: 'Accede a tu historial de pedidos, ve los detalles de cada compra y descarga recibos.',
    },
    content: [
      {
        heading: { pt: 'Acessando o histórico',   en: 'Accessing the history',   es: 'Acceder al historial' },
        text:    { pt: 'Clique no ícone do usuário no canto superior direito e selecione "Histórico de Compras". Todos os seus pedidos aparecerão listados do mais recente ao mais antigo.',
                   en: 'Click on the user icon in the top right corner and select "Purchase History". All your orders will be listed from the most recent to the oldest.',
                   es: 'Haz clic en el ícono de usuario en la esquina superior derecha y selecciona "Historial de Compras". Todos tus pedidos aparecerán listados del más reciente al más antiguo.' },
      },
      {
        heading: { pt: 'Detalhes do pedido',   en: 'Order details',   es: 'Detalles del pedido' },
        text:    { pt: 'Clique em um pedido para ver os detalhes: cursos adquiridos, valor pago, método de pagamento e data da transação.',
                   en: 'Click on an order to see the details: courses purchased, amount paid, payment method and transaction date.',
                   es: 'Haz clic en un pedido para ver los detalles: cursos adquiridos, monto pagado, método de pago y fecha de la transacción.' },
      },
      {
        heading: { pt: 'Baixando o recibo',   en: 'Downloading the receipt',   es: 'Descargar el recibo' },
        text:    { pt: 'Na tela de detalhes do pedido, clique em "Baixar recibo" para obter um PDF com o comprovante da compra. O recibo fica disponível para download a qualquer momento.',
                   en: 'On the order details screen, click "Download receipt" to get a PDF with the purchase proof. The receipt is available for download at any time.',
                   es: 'En la pantalla de detalles del pedido, haz clic en "Descargar recibo" para obtener un PDF con el comprobante de compra. El recibo está disponible para descarga en cualquier momento.' },
      },
      {
        heading: { pt: 'Pedido não aparece?',   en: 'Order not showing?',   es: '¿El pedido no aparece?' },
        text:    { pt: 'Se uma compra recente não aparecer no histórico, aguarde alguns minutos e atualize a página. Se o problema persistir, entre em contato com o suporte informando o comprovante de pagamento.',
                   en: 'If a recent purchase does not appear in the history, wait a few minutes and refresh the page. If the problem persists, contact support with the payment proof.',
                   es: 'Si una compra reciente no aparece en el historial, espera unos minutos y actualiza la página. Si el problema persiste, contacta con soporte con el comprobante de pago.' },
      },
    ],
  },

  {
    id: 12,
    category: 'Aprendizado',
    title: {
      pt: 'Insígnias e certificados',
      en: 'Badges and certificates',
      es: 'Insignias y certificados',
    },
    summary: {
      pt: 'Entenda como ganhar insígnias, onde encontrá-las e como baixar seus certificados.',
      en: 'Understand how to earn badges, where to find them and how to download your certificates.',
      es: 'Entiende cómo obtener insignias, dónde encontrarlas y cómo descargar tus certificados.',
    },
    content: [
      {
        heading: { pt: 'O que são insígnias?',   en: 'What are badges?',   es: '¿Qué son las insignias?' },
        text:    { pt: 'Insígnias são recompensas digitais concedidas ao atingir marcos de aprendizado, como concluir um curso, completar uma trilha ou ser aprovado com nota máxima em um exame.',
                   en: 'Badges are digital rewards granted upon reaching learning milestones, such as completing a course, finishing a trail or achieving the highest grade on an exam.',
                   es: 'Las insignias son recompensas digitales otorgadas al alcanzar hitos de aprendizaje, como completar un curso, terminar una ruta o obtener la nota máxima en un examen.' },
      },
      {
        heading: { pt: 'Como ganhar insígnias',   en: 'How to earn badges',   es: 'Cómo obtener insignias' },
        text:    { pt: 'Cada insígnia possui critérios específicos exibidos na sua página. Exemplos: "Conclua seu primeiro curso", "Seja aprovado em 5 exames", "Complete uma trilha inteira".',
                   en: 'Each badge has specific criteria displayed on its page. Examples: "Complete your first course", "Pass 5 exams", "Complete an entire trail".',
                   es: 'Cada insignia tiene criterios específicos que se muestran en su página. Ejemplos: "Completa tu primer curso", "Aprueba 5 exámenes", "Completa una ruta entera".' },
      },
      {
        heading: { pt: 'Onde ver minhas insígnias',   en: 'Where to see my badges',   es: 'Dónde ver mis insignias' },
        text:    { pt: 'Acesse "Minhas Insígnias" pelo menu do usuário. As insígnias conquistadas aparecem coloridas; as ainda não conquistadas aparecem em cinza como metas futuras.',
                   en: 'Access "My Badges" via the user menu. Earned badges appear in color; not yet earned badges appear in grey as future goals.',
                   es: 'Accede a "Mis Insignias" desde el menú de usuario. Las insignias obtenidas aparecen en color; las que aún no has obtenido aparecen en gris como metas futuras.' },
      },
      {
        heading: { pt: 'Baixando certificados',   en: 'Downloading certificates',   es: 'Descargar certificados' },
        text:    { pt: 'O certificado é gerado automaticamente ao concluir um curso e ser aprovado no exame final. Clique sobre a insígnia do curso e depois em "Baixar certificado (PDF)" para salvar ou imprimir.',
                   en: 'The certificate is automatically generated upon completing a course and passing the final exam. Click on the course badge and then on "Download certificate (PDF)" to save or print.',
                   es: 'El certificado se genera automáticamente al completar un curso y aprobar el examen final. Haz clic en la insignia del curso y luego en "Descargar certificado (PDF)" para guardar o imprimir.' },
      },
      {
        heading: { pt: 'Compartilhando conquistas',   en: 'Sharing achievements',   es: 'Compartir logros' },
        text:    { pt: 'Em cada insígnia você encontra um botão de compartilhamento para postar diretamente no LinkedIn ou copiar o link da conquista.',
                   en: 'On each badge you will find a share button to post directly to LinkedIn or copy the achievement link.',
                   es: 'En cada insignia encontrarás un botón de compartir para publicar directamente en LinkedIn o copiar el enlace del logro.' },
      },
    ],
  },

  {
    id: 13,
    category: 'Geral',
    title: {
      pt: 'Modo escuro',
      en: 'Dark mode',
      es: 'Modo oscuro',
    },
    summary: {
      pt: 'Como ativar o modo escuro e fazer a plataforma se adaptar automaticamente ao seu sistema.',
      en: 'How to enable dark mode and make the platform automatically adapt to your system settings.',
      es: 'Cómo activar el modo oscuro y hacer que la plataforma se adapte automáticamente a tu sistema.',
    },
    content: [
      {
        heading: { pt: 'Ativando o modo escuro',   en: 'Enabling dark mode',   es: 'Activar el modo oscuro' },
        text:    { pt: 'Clique no ícone de lua/sol localizado na barra de navegação superior para alternar entre o modo claro e o modo escuro. A preferência é salva automaticamente.',
                   en: 'Click the moon/sun icon in the top navigation bar to toggle between light and dark mode. The preference is saved automatically.',
                   es: 'Haz clic en el ícono de luna/sol ubicado en la barra de navegación superior para alternar entre el modo claro y el modo oscuro. La preferencia se guarda automáticamente.' },
      },
      {
        heading: { pt: 'Modo automático (sistema)',   en: 'Automatic mode (system)',   es: 'Modo automático (sistema)' },
        text:    { pt: 'A plataforma detecta automaticamente as preferências de aparência do seu sistema operacional. Se o seu dispositivo estiver no modo escuro, a plataforma seguirá essa configuração.',
                   en: 'The platform automatically detects your operating system appearance preferences. If your device is in dark mode, the platform will follow that setting.',
                   es: 'La plataforma detecta automáticamente las preferencias de apariencia de tu sistema operativo. Si tu dispositivo está en modo oscuro, la plataforma seguirá esa configuración.' },
      },
      {
        heading: { pt: 'Preferência salva por dispositivo',   en: 'Preference saved per device',   es: 'Preferencia guardada por dispositivo' },
        text:    { pt: 'A configuração do tema é armazenada localmente no seu navegador. Se acessar a plataforma em outro dispositivo ou navegador, a preferência pode ser diferente.',
                   en: 'The theme setting is stored locally in your browser. If you access the platform on another device or browser, the preference may be different.',
                   es: 'La configuración del tema se almacena localmente en tu navegador. Si accedes a la plataforma en otro dispositivo o navegador, la preferencia puede ser diferente.' },
      },
    ],
  },

  {
    id: 14,
    category: 'Conta',
    title: {
      pt: 'Como trocar o idioma',
      en: 'How to change the language',
      es: 'Cómo cambiar el idioma',
    },
    summary: {
      pt: 'Altere o idioma da plataforma para português, inglês ou espanhol em poucos cliques.',
      en: 'Change the platform language to Portuguese, English or Spanish in a few clicks.',
      es: 'Cambia el idioma de la plataforma a portugués, inglés o español en pocos clics.',
    },
    content: [
      {
        heading: { pt: 'Acessando as configurações de idioma',   en: 'Accessing language settings',   es: 'Acceder a la configuración de idioma' },
        text:    { pt: 'Clique no ícone do usuário no canto superior direito e selecione "Configurações". Na seção "Idioma", escolha o idioma desejado.',
                   en: 'Click on the user icon in the top right corner and select "Settings". In the "Language" section, choose the desired language.',
                   es: 'Haz clic en el ícono de usuario en la esquina superior derecha y selecciona "Configuraciones". En la sección "Idioma", elige el idioma deseado.' },
      },
      {
        heading: { pt: 'Idiomas disponíveis',   en: 'Available languages',   es: 'Idiomas disponibles' },
        text:    { pt: 'A plataforma está disponível em três idiomas: Português (pt), Inglês (en) e Espanhol (es). A mudança é aplicada imediatamente em toda a interface.',
                   en: 'The platform is available in three languages: Portuguese (pt), English (en) and Spanish (es). The change is applied immediately throughout the interface.',
                   es: 'La plataforma está disponible en tres idiomas: Portugués (pt), Inglés (en) y Español (es). El cambio se aplica inmediatamente en toda la interfaz.' },
      },
      {
        heading: { pt: 'Preferência salva',   en: 'Saved preference',   es: 'Preferencia guardada' },
        text:    { pt: 'O idioma selecionado é salvo no seu navegador. Na próxima vez que você acessar a plataforma, o idioma escolhido será carregado automaticamente.',
                   en: 'The selected language is saved in your browser. The next time you access the platform, the chosen language will be loaded automatically.',
                   es: 'El idioma seleccionado se guarda en tu navegador. La próxima vez que accedas a la plataforma, el idioma elegido se cargará automáticamente.' },
      },
      {
        heading: { pt: 'Conteúdo dos cursos',   en: 'Course content',   es: 'Contenido de los cursos' },
        text:    { pt: 'Atenção: o idioma da interface é independente do idioma do conteúdo dos cursos. Os vídeos e materiais são exibidos no idioma em que foram criados.',
                   en: 'Note: the interface language is independent of the language of course content. Videos and materials are displayed in the language they were created in.',
                   es: 'Nota: el idioma de la interfaz es independiente del idioma del contenido de los cursos. Los vídeos y materiales se muestran en el idioma en que fueron creados.' },
      },
    ],
  },
]

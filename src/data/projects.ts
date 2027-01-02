export const projectData = [
  {
    title: "pixel-desk: Escritorio Pixel-Art en 2.5D para Linux",
    slug: "pixel-desk",
    description:
      "Escritorio para Linux (X11) con forma de habitación pixel-art en 2.5D, hecho con Go, WebKitGTK y three.js, sin Electron. Cada objeto abre una app o una herramienta, y con Tab se cambia entre cinco cuartos: tablero kanban, monitor del sistema, calendario con suscripciones ICS y un rack que vigila servidores. Incluye un tema a juego para LXQt, xfwm4, rofi e iconos.",
    shortDescription:
      "Mi escritorio de Linux convertido en una habitación pixel-art: cada objeto abre algo y todo se maneja con el teclado.",
    githubLink: "https://github.com/xeland314/pixel-desk",
    tags: ["Go", "three.js", "WebKitGTK", "Linux", "X11", "LXQt", "Pixel-art"],
    image: "/images/optimized/projects/pixel-desk/card.avif",
  },
  {
    title: "Inventario de TI con Escáner de QR y Códigos de Barras",
    slug: "inventario",
    description:
      "Sistema de inventario de tecnología multi-sede hecho con Go, Astro y SQLite. Lee códigos QR y de barras con un lector USB especializado (detectado por evdev y transmitido en tiempo real por WebSocket), con respaldo por cámara del móvil. Genera etiquetas QR imprimibles, guarda evidencia fotográfica cifrada con AES-256-GCM y cuenta piezas por imagen con IA local.",
    shortDescription:
      "Inventario de equipos y piezas que lee QR y códigos de barras con un lector USB especializado, en un solo binario de Go.",
    githubLink: "https://github.com/xeland314/inventario",
    tags: ["Go", "Astro", "React", "SQLite", "QR", "Código de barras", "WebSocket"],
    image: "/images/optimized/projects/inventario/card.avif",
  },
  {
    title: "WindowsDiagnosis: Diagnóstico y Auditoría con PowerShell",
    slug: "windows-diagnosis",
    description:
      "Conjunto de scripts de PowerShell sin dependencias que generan reportes HTML portables: salud del equipo, caza de persistencia y amenazas, evidencia de seguridad para la LOPDP (Ecuador) y compatibilidad con Windows 11. Se lanza con un menú: irm xeland314.github.io/win | iex. Compatible con PowerShell 5.1 y 7.",
    shortDescription:
      "Reportes HTML de diagnóstico, seguridad y cumplimiento para Windows con scripts de PowerShell sin instalar nada.",
    githubLink: "https://github.com/xeland314/WindowsDiagnosis",
    tags: ["PowerShell", "Windows", "Seguridad", "Auditoría", "LOPDP"],
    image: "/images/optimized/projects/windows-diagnosis/card.avif",
  },
  {
    title: "Calendario de Adviento Digital Interactivo",
    slug: "interactive-advent-calendar",
    description:
      "Calendario de adviento digital en React con animaciones y diseño festivo. Permite abrir cajas según el día correspondiente revelando mensajes o regalos virtuales.",
    shortDescription:
      "Abre regalos virtuales cada día con animaciones festivas, ideal para campañas de marketing navideño.",
    githubLink: "https://github.com/xeland314/advent-calendar",
    demoLink: "https://xeland314.github.io/advent-calendar/",
    tags: ["React", "Frontend", "PixelArt", "TailwindCSS"],
    image: "/images/optimized/projects/advent_calendar/card.avif",
  },
  {
    title: "Juego Clásico de Tetris en Java",
    slug: "tetris",
    description:
      "Un clásico juego de Tetris desarrollado en Java utilizando Swing. Este proyecto incluye características como niveles de dificultad, puntuaciones y una interfaz gráfica intuitiva.",
    shortDescription:
      "Desafía tus reflejos con niveles progresivos y sistema de puntuación en tiempo real.",
    githubLink: "https://github.com/xeland314/PoliTetris",
    demoLink: "https://github.com/xeland314/PoliTetris/releases",
    tags: ["Java", "Swing"],
    image: "/images/optimized/projects/tetris/card.avif",
    isVisible: false,
  },
  {
    title: "Analizador de Chats de WhatsApp",
    slug: "chat-analyzer",
    description:
      "Una herramienta de análisis de chats de WhatsApp desarrollada en Dart/Flutter, con sus fórmulas comprobadas en Lean 4. Disponible en Windows, Linux y Android. Provee una interfaz sencilla para entender la interacción de un grupo de WhatsApp, estadísticas por usuario y análisis de sentimientos. Todo de manera local sin enviar datos fuera de tu dispositivo. Puedes analizar hasta 100,000 mensajes en menos de 10 segundos.",
    shortDescription:
      "Analiza hasta 100,000 mensajes en menos de 10 segundos, 100% local y sin enviar tus datos a la nube.",
    githubLink: "https://github.com/xeland314/chat_analyzer_ui",
    demoLink: "https://xeland314.github.io/chat_analyzer_ui/",
    tags: ["WhatsApp", "Dart", "Flutter", "Lean 4", "Multiplataforma"],
    image: "/images/optimized/projects/chat-analyzer/card.avif",
  },
  {
    title: "GymApp 1.0 - Sistema de Gestión para Gimnasios [LEGACY]",
    slug: "gymapp-v1",
    description:
      "Aplicación de escritorio monolítica en Python y PyQt5 para gestión de gimnasios. Proyecto universitario del 2021 que digitalizó la gestión de membresías y registro de usuarios.",
    shortDescription:
      "Sistema legacy para gestión de gimnasios con control de membresías y facturación básica.",
    githubLink: null,
    demoLink: null,
    tags: ["Python", "PyQt5", "SQLite", "Legacy", "Desktop App"],
    image: "/images/optimized/projects/gymapp1/imagen1.avif",
  },
  {
    title: "Juego de Memoria de Cartas",
    slug: "memory-game",
    description:
      "Un juego de memoria interactivo creado con HTML, CSS y JavaScript. Desafía a los jugadores a encontrar pares de cartas en el menor tiempo posible.",
    shortDescription:
      "Entrena tu memoria y concentración encontrando pares en el menor tiempo posible.",
    githubLink: "https://github.com/xeland314/memory-game",
    demoLink: "https://xeland314.github.io/memory-game/",
    tags: ["Html", "Css", "JavaScript"],
    image: "/images/optimized/projects/memorygame/card.avif",
    isVisible: false,
  },
  {
    title: "Encriptador de Texto Seguro",
    slug: "text-encryptor",
    description:
      "Proyecto desarrollado como parte del reto Alura Latam. Este encriptador de texto permite cifrar y descifrar mensajes utilizando técnicas básicas de criptografía.",
    shortDescription:
      "Protege tus mensajes sensibles cifrándolos y descifrándolos al instante, directamente en tu navegador.",
    githubLink: "https://github.com/xeland314/encriptador-de-texto",
    demoLink: "https://xeland314.github.io/encriptador-de-texto/",
    tags: ["Html", "Css", "JavaScript"],
    image: "/images/optimized/projects/encriptador/card.avif",
    isVisible: false,
  },
  {
    title: "Calculadora en C",
    slug: "lexical-analyzer",
    description:
      "Un analizador léxico que reconoce y recupera errores en las distintas etapas de compilación. Este proyecto destaca por su uso de expresiones regulares para reconocer sistemas numéricos, operadores aritméticos y funciones matemáticas.",
    shortDescription:
      "Detecta y recupera errores de sintaxis automáticamente usando expresiones regulares en C y Go.",
    githubLink: "https://github.com/xeland314/Analizador-lexico",
    tags: ["C", "Compiladores", "Expresiones Regulares", "Golang"],
    image: "/images/optimized/projects/analizador-lexico/card.avif",
  },
  {
    title: "Conversor de Unidades",
    slug: "unit-converter",
    description:
      "Un conversor de unidades desarrollado para el Challenge #2 de Oracle Next Education. Permite convertir entre diferentes unidades de longitud, tiempo, temperatura y divisas con una interfaz gráfica sencilla.",
    shortDescription:
      "Convierte entre unidades de longitud, tiempo, temperatura y divisas al instante con interfaz intuitiva.",
    githubLink: "https://github.com/xeland314/conversor-de-unidades",
    tags: ["Java", "Swing", "Conversion De Unidades"],
    image: "/images/optimized/projects/conversor-de-unidades/card.avif",
    isVisible: false,
  },
  {
    title: "Solver de Programación Lineal con Interfaz Gráfica",
    slug: "simplex",
    description:
      "Herramienta integral para Programación Lineal con múltiples interfaces: DSLs (String-based y Pythonic), Command-Line, y una GUI avanzada con PySide6 que incluye visualización gráfica.",
    shortDescription:
      "Resuelve problemas de optimización con DSLs flexibles y visualiza resultados gráficamente al instante.",
    githubLink: "https://github.com/xeland314/simplex",
    demoLink: "https://github.com/xeland314/simplex/releases",
    tags: ["Python", "Optimizacion", "Simplex", "DSLs", "PySide6", "GUI"],
    image: "/images/optimized/projects/simplex/card.avif",
  },
  {
    title: "Buscador de Ubicaciones para Ecuador con Autocompletado",
    slug: "autocompleter",
    description:
      "Un buscador de ubicaciones para Ecuador con autocompletado avanzado. Utiliza un servidor Nominatim local, caché con Redis y un sistema de 'refuerzo' para aprender de las selecciones del usuario y mejorar la relevancia de los resultados.",
    shortDescription:
      "Encuentra direcciones en Ecuador más rápido con autocompletado inteligente que aprende de tus búsquedas.",
    githubLink: "https://github.com/xeland314/autocompleter",
    tags: ["FastAPI", "Python", "Nominatim", "Redis", "Reinforcement Learning"],
    image: "/images/optimized/projects/autocompleter/card.avif",
    isVisible: false,
  },
  {
    title: "Acortador de URLs con Gestión de Acceso",
    slug: "urlshortener",
    description:
      "Servicio de acortador de URLs completo y eficiente, construido con Django, Django REST Framework y HTMX. Permite crear URLs públicas, privadas (con token) y protegidas con contraseña, con gestión de usuarios y tareas asíncronas con Celery.",
    shortDescription:
      "Crea enlaces cortos públicos, privados o con contraseña en segundos, con panel de gestión incluido.",
    githubLink: "https://github.com/xeland314/urlshortener",
    tags: ["Django", "DRF", "Python", "Celery", "HTMX", "Redis"],
    image: "/images/optimized/projects/shortener/card.avif",
  },
  {
    title: "Estimador de Proyectos de Software",
    slug: "codecraft-estimator",
    description:
      "Estimador de proyectos de software impulsado por IA. La herramienta calcula el tiempo y costo de proyectos, gestiona riesgos y permite el aumento de tareas y módulos, basándose en una fórmula de estimación de tres puntos.",
    shortDescription:
      "Calcula tiempo, costo y riesgos de tu proyecto con IA en minutos, ideal para propuestas comerciales.",
    githubLink: "https://github.com/xeland314/codecraft-estimator",
    demoLink: "https://codecraft-estimator.vercel.app/",
    tags: ["IA", "TypeScript", "Next.js"],
    image: "/images/optimized/projects/codecraft-estimator/card.avif",
    isVisible: false,
  },
  {
    title: "API de Geocodificación con Caché Inteligente",
    slug: "geocoding-api",
    description:
      "Un wrapper de API de geocodificación que integra múltiples servicios (Nominatim, Here, Geoapify) bajo una arquitectura de doble caché. Utiliza Redis para las consultas recientes (cache de corto plazo) y SQLite para el almacenamiento de largo plazo, optimizando el rendimiento y reduciendo las peticiones externas.",
    shortDescription:
      "Obtén coordenadas y direcciones más rápido con doble caché y respaldo de múltiples proveedores.",
    githubLink: "https://github.com/xeland314/geocoding-api",
    tags: [
      "FastAPI",
      "Python",
      "Geocodificación",
      "Nominatim",
      "Here API",
      "Geoapify",
      "Redis",
      "SQLite",
    ],
    image: "/images/optimized/projects/geocoding-api/card.avif",
  },
  {
    title: "Dashboard de Métricas para Redes Sociales",
    slug: "post-metrics",
    description:
      "Plataforma integral de análisis para marcas personales, diseñada para rastrear, visualizar y optimizar el rendimiento en múltiples redes sociales. Combina una arquitectura robusta en Go, un frontend moderno en React con estética Cyberpunk, e inteligencia estratégica potenciada por Google Gemini.",
    shortDescription:
      "Rastrea y optimiza tu rendimiento en redes con análisis estratégico impulsado por IA, todo en un dashboard unificado.",
    githubLink: "https://github.com/xeland314/post_metrics",
    tags: ["Go", "React", "SQLite", "IA", "Gemini", "TailwindCSS", "Cyberpunk"],
    image: "/images/optimized/projects/post-metrics/card.avif",
    isVisible: false,
  },
  {
    title: "Presentador de Diapositivas Markdown en C",
    slug: "slides-c",
    description:
      "Presentador de diapositivas minimalista y de alto rendimiento escrito en C utilizando X11, Cairo y Pango. Diseñado para renderizar archivos Markdown directamente en pantalla con una estética moderna y profesional. Soporta múltiples lenguajes a través de ports funcionales.",
    shortDescription:
      "Muestra presentaciones Markdown con rendimiento máximo y estética profesional, sin dependencias pesadas.",
    githubLink: "https://github.com/xeland314/slides.c",
    tags: ["C", "X11", "Cairo", "Pango", "Markdown", "High-Performance"],
    image: "/images/optimized/projects/slides-c/card.avif",
  },
  {
    title: "Explorador Visual de Distribuciones Estadísticas",
    slug: "statlens",
    description:
      "Explorador de distribuciones estadísticas moderno con 13 modelos de probabilidad (Binomial, Normal, Poisson, Gamma, F, etc.). Incluye gráficas dinámicas con Matplotlib, renderizado de fórmulas LaTeX, calculadora de intervalos y exportación a Excel. Construido con Python 3.12 y PySide6.",
    shortDescription:
      "Visualiza 13 modelos de probabilidad con gráficas dinámicas y fórmulas LaTeX, ideal para estudiantes e investigadores.",
    githubLink: "https://github.com/xeland314/statlens",
    tags: ["Python", "PySide6", "Matplotlib", "LaTeX", "Estadística"],
    image: "/images/optimized/projects/statlens/card.avif",
  },
  {
    title: "Visualizador de Información del Sistema en WebAssembly",
    slug: "zigfetch",
    description:
      "Visualizador de información del sistema al estilo neofetch compilado a WebAssembly (WASI). El mismo binario corre de forma nativa en Linux y dentro de una terminal en el navegador, leyendo datos del SO, GPU, RAM y resolución en ambos entornos.",
    shortDescription:
      "Muestra datos de tu sistema en el navegador o Linux con el mismo binario, sin instalación ni configuración.",
    githubLink: "https://github.com/xeland314/zigfetch",
    tags: ["Zig", "WASM", "WASI", "WebAssembly", "Low-Level"],
    image: "/images/optimized/projects/zigfetch/card.avif",
    isVisible: false,
  },
  {
    title: "Generador de Videos de Código Animado",
    slug: "code-to-video",
    description:
      "Genera videos animados de código siendo escrito directamente en tu navegador. Ideal para tutoriales y redes sociales. Permite personalizar el lenguaje, el tema y la velocidad de escritura.",
    shortDescription:
      "Crea tutoriales atractivos mostrando código escribiéndose en tiempo real, perfecto para redes sociales.",
    demoLink: "https://xeland314.github.io/code-to-video/",
    tags: ["TypeScript", "Canvas", "Video", "Developer Tools"],
    image: undefined,
  },
  {
    title: "Generador de Imágenes de Código para Redes",
    slug: "code-to-img",
    description:
      "Convierte tus fragmentos de código en imágenes elegantes con fondos personalizados para compartir en plataformas sociales. Soporta resaltado de sintaxis para múltiples lenguajes.",
    shortDescription:
      "Convierte tus snippets en imágenes profesionales con un clic, listo para compartir en Twitter, LinkedIn o Dev.to.",
    demoLink: "https://xeland314.github.io/code-to-img/",
    tags: ["TypeScript", "Canvas", "Developer Tools", "Social Media"],
    image: undefined,
  },
  {
    title: "Verificador de Compatibilidad GPU y WebGPU",
    slug: "can-i-use-gpu",
    description:
      "Verifica si tu navegador y hardware son compatibles con la aceleración por GPU para aplicaciones Flutter y WebGPU. Proporciona detalles técnicos sobre el renderizador y las capacidades de cómputo disponibles.",
    shortDescription:
      "Confirma al instante si tu navegador y hardware soportan aceleración por GPU para apps modernas.",
    demoLink: "https://xeland314.github.io/can-i-use-gpu",
    tags: ["WebGPU", "Hardware", "Flutter", "Developer Tools"],
    image: undefined,
    isVisible: false,
  },
  {
    title: "Catsplash - Portal Cautivo Wi-Fi para Linux",
    slug: "catsplash",
    description:
      "Portal cautivo ligero escrito en Go para gestionar el acceso a Internet en redes Wi-Fi temporales sobre Linux. Bloquea el tráfico con iptables hasta aceptar los términos, gestiona sesiones y clientes en SQLite con expiración por tiempo e inactividad, e incluye un laboratorio de pruebas con network namespaces de 100 clientes concurrentes, CI/CD con gosec y validación documentada de la LOPDP (consentimiento explícito, derechos ARCO+ y DPIA).",
    shortDescription:
      "Portal cautivo en Go para Linux: firewall dinámico con iptables, sesiones en SQLite, testing con namespaces y cumplimiento LOPDP.",
    githubLink: "https://github.com/xeland314/catsplash",
    demoLink: "https://xeland314.github.io/catsplash-docs/",
    tags: ["Go", "SQLite", "iptables", "Linux", "Networking", "LOPDP", "Testing"],
    image: "/images/optimized/projects/catsplash/card.avif",
  },
  {
    title: "Git Evolution - Evolución de Código por Lenguaje",
    slug: "git-evolution",
    description:
      "CLI en Python que analiza la historia de cualquier repositorio Git y genera un reporte HTML interactivo con Plotly: áreas apiladas de líneas de código acumuladas por extensión a lo largo del tiempo. Usa un pipeline con patrón Chain of Responsibility, escaneo estricto sin regex, rango del eje X calculado explícitamente para repos pequeños y empaquetado standalone con PyInstaller. El entorno se resuelve solo con uv gracias a metadatos inline (PEP 723). El demo enlazado fue generado con la propia historia de este portafolio.",
    shortDescription:
      "Convierte el historial de Git en una gráfica interactiva de evolución por lenguaje con un solo comando uv.",
    githubLink: "https://github.com/xeland314/git-evolution",
    demoLink: "https://xeland314.github.io/git-evolution.html",
    tags: ["Python", "uv", "Plotly", "PyInstaller", "Chain of Responsibility", "CLI"],
    image: undefined,
  },
  {
    title: "Mouse Visual - Pixel Art Animado en C con Raylib",
    slug: "mouse-visual",
    description:
      "Dibujo animado estilo pixel art de un mouse escrito en C puro con Raylib. Incluye Makefile para Linux y compilación cruzada a Windows con MinGW, script de descarga y compilación automática de raylib, y constantes definidas con #define en orden alfabético como ejercicio de disciplina de código.",
    shortDescription:
      "Pixel art animado en C con Raylib: mismo Makefile para Linux y Windows vía MinGW.",
    githubLink: "https://github.com/xeland314/mouse_visual",
    tags: ["C", "Raylib", "Makefile", "MinGW", "Pixel Art", "Low-Level"],
    image: undefined,
    isVisible: true,
  },
  {
    title: "Terminal WASM: Calculadora en el Navegador",
    slug: "web-terminal",
    description:
      "Terminal interactiva en el navegador hecha con xterm.js que ejecuta, compilada a WebAssembly, la calculadora del analizador léxico (Flex, Bison y Zig). Incluye historial, edición de línea al estilo de Bash y zigfetch, un fastfetch escrito en Zig.",
    shortDescription:
      "La calculadora del analizador léxico, compilada a WebAssembly y ejecutándose en una terminal dentro del navegador.",
    githubLink: "https://github.com/xeland314/xeland314.github.io/tree/main/src/scripts/terminal.js",
    demoLink: "https://xeland314.github.io/terminal/",
    tags: ["WebAssembly", "Zig", "Flex", "Bison", "xterm.js", "JavaScript"],
    image: "/images/optimized/projects/web-terminal/card.avif",
  },
  {
    title: "Herramientas PDF Offline: Recortar, Comprimir y Marca de Agua",
    slug: "pdf-tools",
    description:
      "Tres herramientas para PDF que funcionan por completo en el navegador, sin subir archivos: recortar páginas (con recorte automático y corrección de perspectiva para fotos de documentos), comprimir en cuatro niveles y añadir una marca de agua. Aceptan PDFs sueltos o ZIPs con varios PDFs.",
    shortDescription:
      "Recorta, comprime y pon marca de agua a PDFs sin subirlos a ningún servidor.",
    githubLink: "https://github.com/xeland314/xeland314.github.io/tree/main/src/components/tools/pdf-crop",
    demoLink: "https://xeland314.github.io/recortar-pdf/",
    tags: ["TypeScript", "React", "pdf.js", "pdf-lib", "Canvas", "Offline"],
    image: "/images/optimized/projects/pdf-tools/card.avif",
  },
  {
    title: "Remover Fondo: Blanco y Cuadriculado a PNG Transparente",
    slug: "bg-remover",
    description:
      "Herramienta que quita fondos blancos o cuadriculados (la “falsa transparencia” de muchas imágenes descargadas) y devuelve un PNG transparente a la resolución original. Trabaja píxel a píxel en el navegador, con borde suavizado, recorte automático y procesamiento por lotes en ZIP.",
    shortDescription:
      "Quita fondos blancos o cuadriculados y obtén un PNG transparente sin perder resolución.",
    githubLink: "https://github.com/xeland314/xeland314.github.io/tree/main/src/components/tools/bg-remover",
    demoLink: "https://xeland314.github.io/remover-fondo/",
    tags: ["TypeScript", "React", "Canvas", "Procesamiento de imágenes", "Offline"],
    image: "/images/optimized/projects/bg-remover/card.avif",
  },
  {
    title: "Dominós: Series de Fichas Resueltas Paso a Paso",
    slug: "dominos",
    description:
      "App para Android y Linux que resuelve, explica y genera ejercicios de dominós de los exámenes de admisión: filas, matrices, círculos, cascadas y cruces. Muestra la regla de cada mitad y la cuenta módulo 7.",
    shortDescription:
      "Escribe las fichas del examen y mira qué regla siguen.",
    tags: ["Flutter", "Dart", "Dominó", "Razonamiento abstracto", "Educación"],
    image: "/images/optimized/projects/dominos/card.avif",
  },
  {
    title: "Series: Números y Letras con su Regla Explicada",
    slug: "series",
    description:
      "App para Android y Linux que encuentra el término que falta en series de números y letras, separa cada parte, explica los saltos y avisa si la respuesta depende de la Ñ.",
    shortDescription:
      "Encuentra el número o la letra que falta y entiende por qué.",
    tags: ["Flutter", "Dart", "Series numéricas", "Razonamiento abstracto", "Educación"],
    image: "/images/optimized/projects/series/card.avif",
  },
  {
    title: "Certezas: Días, Parentesco y Orden Paso a Paso",
    slug: "certezas",
    description:
      "App para Android y Linux para los problemas de certezas, días, parentesco y ordenamiento de los exámenes de admisión. Si los datos admiten varias respuestas, las muestra todas.",
    shortDescription:
      "Problemas de certezas, días, parentesco y orden explicados paso a paso.",
    tags: ["Flutter", "Dart", "Lógica", "Razonamiento abstracto", "Educación"],
    image: "/images/optimized/projects/certezas/card.avif",
  },
  {
    title: "Cubos y Vistas: Plantillas que se Pliegan en 3D",
    slug: "cubos",
    description:
      "App para Android y Linux que resuelve plantillas de cubos, posiciones y vistas. La plantilla se pliega con una barra y el cubo se gira con el dedo.",
    shortDescription:
      "Pliega la plantilla del examen y gira el cubo con el dedo.",
    tags: ["Flutter", "Dart", "3D", "Razonamiento abstracto", "Educación"],
    image: "/images/optimized/projects/cubos/card.avif",
  },
  {
    title: "Figuras: Series, Analogías y Matrices",
    slug: "figuras",
    description:
      "App para Android y Linux que resuelve series de figuras, analogías, matrices y figura excluida. Sigue por separado la forma, el relleno, el giro y el lugar, y dibuja el recuadro que falta.",
    shortDescription:
      "Descubre qué cambia de un recuadro al siguiente.",
    tags: ["Flutter", "Dart", "Patrones", "Razonamiento abstracto", "Educación"],
    image: "/images/optimized/projects/figuras/card.avif",
  },
  {
    title: "Rotador de Imágenes: Rotaciones Animadas con Trazado",
    slug: "image-rotator",
    description:
      "Herramienta para encadenar rotaciones sobre una imagen (en grados, horario o antihorario), ver la animación paso a paso con el trazado de cada giro y la fórmula resultante, y exportarla como video WebM. Útil para explicar rotaciones en clase o en ejercicios de razonamiento espacial.",
    shortDescription:
      "Encadena rotaciones, mira la animación con su trazado y expórtala como video.",
    githubLink: "https://github.com/xeland314/xeland314.github.io/tree/main/src/components/tools/rotador-imagenes",
    demoLink: "https://xeland314.github.io/rotador-imagenes/",
    tags: ["TypeScript", "Canvas", "MediaRecorder", "Animación", "Educación"],
    image: "/images/optimized/projects/image-rotator/card.avif",
  },
  {
    title: "Mapa Personalizado: Puntos Ilimitados con Leaflet",
    slug: "custom-map",
    description:
      "Creador de mapas con Leaflet y OpenStreetMap para marcar cientos de ubicaciones con íconos y colores distintos, buscarlas por dirección, arrastrarlas y rotar el mapa. Exporta a GeoJSON, CSV, imagen o PDF y comparte el mapa con un enlace y un código QR.",
    shortDescription:
      "Marca cientos de puntos en un mapa con íconos propios y compártelo con un enlace o QR.",
    githubLink: "https://github.com/xeland314/xeland314.github.io/tree/main/src/components/tools/map-maker",
    demoLink: "https://xeland314.github.io/mapa-personalizado/",
    tags: ["React", "Leaflet", "OpenStreetMap", "TypeScript", "GeoJSON", "QR"],
    image: "/images/optimized/projects/custom-map/card.avif",
  },
  {
    title: "Cover Creator: Portadas y Carruseles para Posts",
    slug: "cover-creator",
    description:
      "Editor de portadas y carruseles para publicaciones técnicas: cada slide se escribe en Markdown, con bloques de código resaltados, imágenes y cinco temas de color. Guarda los proyectos en el navegador y exporta las slides en JPEG o PNG, sueltas o en un ZIP.",
    shortDescription:
      "Diseña portadas y carruseles en Markdown y expórtalos como imágenes para redes.",
    githubLink: "https://github.com/xeland314/xeland314.github.io/tree/main/src/components/tools/covers",
    demoLink: "https://xeland314.github.io/cover-creator/",
    tags: ["React", "TypeScript", "Markdown", "html-to-image", "IndexedDB"],
    image: "/images/optimized/projects/cover-creator/card.avif",
  },
];

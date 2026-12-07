export const projectDataEN = [
  {
    title: "pixel-desk: 2.5D Pixel-Art Desktop for Linux",
    slug: "pixel-desk",
    description:
      "A Linux (X11) desktop shaped like a 2.5D pixel-art room, built with Go, WebKitGTK and three.js, without Electron. Every object opens an app or a tool, and Tab switches between five rooms: a kanban board, a system monitor, a calendar with ICS subscriptions and a rack that watches servers. It ships with a matching theme for LXQt, xfwm4, rofi and icons.",
    shortDescription:
      "My Linux desktop turned into a pixel-art room: every object opens something and everything works from the keyboard.",
    githubLink: "https://github.com/xeland314/pixel-desk",
    tags: ["Go", "three.js", "WebKitGTK", "Linux", "X11", "LXQt", "Pixel-art"],
    image: "/images/optimized/projects/pixel-desk/card.avif",
    isFeatured: true,
    lang: "en",
  },
  {
    title: "IT Inventory with QR and Barcode Scanner",
    slug: "inventario",
    description:
      "Multi-site IT inventory system built with Go, Astro and SQLite. It reads QR codes and barcodes with a dedicated USB scanner (detected through evdev and streamed in real time over WebSocket), with phone-camera fallback. It prints QR labels, stores photo evidence encrypted with AES-256-GCM and counts parts from a picture with local AI.",
    shortDescription:
      "Equipment and parts inventory that reads QR codes and barcodes with a dedicated USB scanner, in a single Go binary.",
    githubLink: "https://github.com/xeland314/inventario",
    tags: ["Go", "Astro", "React", "SQLite", "QR", "Barcode", "WebSocket"],
    image: "/images/optimized/projects/inventario/card.avif",
    isFeatured: true,

    lang: "en",
  },
  {
    title: "WindowsDiagnosis: Diagnostics and Auditing with PowerShell",
    slug: "windows-diagnosis",
    description:
      "A set of dependency-free PowerShell scripts that generate portable HTML reports: machine health, persistence and threat hunting, security evidence for Ecuador's LOPDP, and Windows 11 compatibility. Launch it from a menu: irm xeland314.github.io/win | iex. Works on PowerShell 5.1 and 7.",
    shortDescription:
      "HTML diagnostic, security and compliance reports for Windows using PowerShell scripts, with nothing to install.",
    githubLink: "https://github.com/xeland314/WindowsDiagnosis",
    tags: ["PowerShell", "Windows", "Security", "Auditing", "LOPDP"],
    image: "/images/optimized/projects/windows-diagnosis/card.avif",
    isFeatured: true,

    lang: "en",
  },
  {
    title: "Interactive Digital Advent Calendar",
    slug: "interactive-advent-calendar",
    description:
      "Create a digital advent calendar in React with animations and festive design. It allows opening boxes according to the corresponding day, revealing messages or virtual gifts.",
    shortDescription:
      "Open virtual gifts daily with festive animations, perfect for holiday marketing campaigns.",
    githubLink: "https://github.com/xeland314/advent-calendar",
    demoLink: "https://xeland314.github.io/advent-calendar/",
    tags: ["React", "Frontend", "PixelArt", "TailwindCSS"],
    image: "/images/optimized/projects/advent_calendar/card.avif",
    isFeatured: false,
    lang: "en",
  },
  {
    title: "Classic Tetris Game in Java",
    slug: "tetris",
    description:
      "A classic Tetris game developed in Java using Swing. This project includes features such as difficulty levels, scores, and an intuitive graphical interface.",
    shortDescription:
      "Challenge your reflexes with progressive difficulty levels and real-time scoring.",
    githubLink: "https://github.com/xeland314/PoliTetris",
    demoLink: "https://github.com/xeland314/PoliTetris/releases",
    tags: ["Java", "Swing"],
    image: "/images/optimized/projects/tetris/card.avif",
    lang: "en",
    isVisible: false,
  },
  {
    title: "WhatsApp Chat Analyzer",
    slug: "chat-analyzer",
    description:
      "A WhatsApp chat analysis tool developed in Dart/Flutter and Rust. Avaible on Windows, Linux and Android. It provides a simple UI to understand a group interaction in a WhatsApp chat, statistics per user and sentiment analysis. Everything is calculated on your own device without an internet conection. You can analyze 100000 messages in just 10 seconds.",
    shortDescription:
      "Analyze up to 100,000 messages in under 10 seconds, 100% local with no cloud data sharing.",
    githubLink: "https://github.com/xeland314/chat-analyzer",
    demoLink: "https://xeland314.github.io/chat_analyzer_ui/",
    tags: ["Dart", "WhatsApp", "Flutter", "Rust", "Multiplatform"],
    image: "/images/optimized/projects/chat-analyzer/card.avif",
    lang: "en",
    isFeatured: true,
  },
  {
    title: "GymApp 1.0 - Gym Management System [LEGACY]",
    slug: "gymapp-v1",
    description:
      "Monolithic desktop application in Python and PyQt5 for gym management. 2021 university project that digitized membership management and user registration.",
    shortDescription:
      "Legacy system for gym management with membership control and basic billing.",
    githubLink: null,
    demoLink: null,
    tags: ["Python", "PyQt5", "SQLite", "Legacy", "Desktop App"],
    image: "/images/optimized/projects/gymapp1/imagen1.avif",
    isFeatured: false,
    lang: "en",
  },
  {
    title: "Interactive Card Memory Game",
    slug: "memory-game",
    description:
      "An interactive memory game created with HTML, CSS, and JavaScript. It challenges players to find pairs of cards in the shortest time possible.",
    shortDescription:
      "Train your memory and concentration by finding pairs in the shortest time possible.",
    githubLink: "https://github.com/xeland314/memory-game",
    demoLink: "https://xeland314.github.io/memory-game/",
    tags: ["Html", "Css", "JavaScript"],
    image: "/images/optimized/projects/memorygame/card.avif",
    lang: "en",
    isVisible: false,
  },
  {
    title: "Secure Text Encryptor",
    slug: "text-encryptor",
    description:
      "Project developed as part of the Alura Latam challenge. This text encryptor allows encrypting and decrypting messages using basic cryptography techniques.",
    shortDescription:
      "Protect sensitive messages by encrypting and decrypting them instantly, directly in your browser.",
    githubLink: "https://github.com/xeland314/encriptador-de-texto",
    demoLink: "https://xeland314.github.io/encriptador-de-texto/",
    tags: ["Html", "Css", "JavaScript"],
    image: "/images/optimized/projects/encriptador/card.avif",
    lang: "en",
    isVisible: false,
  },
  {
    title: "Lexical Analyzer for Compilers",
    slug: "lexical-analyzer",
    description:
      "A lexical analyzer that recognizes and recovers errors in the different compilation stages. This project stands out for its use of regular expressions to recognize numerical systems, arithmetic operators, and mathematical functions.",
    shortDescription:
      "Detect and recover syntax errors automatically using regular expressions in C and Go.",
    githubLink: "https://github.com/xeland314/Analizador-lexico",
    tags: ["C", "Compilers", "Regular Expressions", "Golang"],
    image: "/images/optimized/projects/analizador-lexico/card.avif",
    lang: "en",
  },
  {
    title: "Multi-Platform Unit Converter",
    slug: "unit-converter",
    description:
      "A unit converter developed for Oracle Next Education Challenge #2. It allows converting between different units of length, time, temperature, and currencies with a simple graphical interface.",
    shortDescription:
      "Convert between length, time, temperature, and currency units instantly with an intuitive interface.",
    githubLink: "https://github.com/xeland314/conversor-de-unidades",
    tags: ["Java", "Swing", "Unit Conversion"],
    image: "/images/optimized/projects/conversor-de-unidades/card.avif",
    isFeatured: false,
    lang: "en",
    isVisible: false,
  },
  {
    title: "Linear Programming Solver with GUI",
    slug: "simplex",
    description:
      "Comprehensive tool for Linear Programming with multiple interfaces: DSLs (String-based and Pythonic), Command-Line, and an advanced GUI with PySide6 that includes graphical visualization.",
    shortDescription:
      "Solve optimization problems with flexible DSLs and visualize results graphically in real-time.",
    githubLink: "https://github.com/xeland314/simplex",
    demoLink: "https://github.com/xeland314/simplex/releases",
    tags: ["Python", "Optimization", "Simplex", "DSLs", "PySide6", "GUI"],
    image: "/images/optimized/projects/simplex/card.avif",
    isFeatured: false,
    lang: "en",
  },
  {
    title: "Ecuador Location Finder with Smart Autocomplete",
    slug: "autocompleter",
    description:
      "A location finder for Ecuador with advanced autocompletion. It uses a local Nominatim server, caching with Redis, and a 'reinforcement' system to learn from user selections and improve result relevance.",
    shortDescription:
      "Find addresses in Ecuador faster with intelligent autocomplete that learns from your searches.",
    githubLink: "https://github.com/xeland314/autocompleter",
    tags: ["FastAPI", "Python", "Nominatim", "Redis", "Reinforcement Learning"],
    image: "/images/optimized/projects/autocompleter/card.avif",
    isFeatured: false,
    lang: "en",
    isVisible: false,
  },
  {
    title: "URL Shortener with Access Management",
    slug: "urlshortener",
    description:
      "A complete and efficient URL shortener service, built with Django, Django REST Framework, and HTMX. It allows creating public, private (with token), and password-protected URLs, with user management and asynchronous tasks with Celery.",
    shortDescription:
      "Create public, private, or password-protected short links in seconds, with built-in management dashboard.",
    githubLink: "https://github.com/xeland314/urlshortener",
    tags: ["Django", "DRF", "Python", "Celery", "HTMX", "Redis"],
    image: "/images/optimized/projects/shortener/card.avif",
    isFeatured: false,
    lang: "en",
  },
  {
    title: "AI-Powered Software Project Estimator",
    slug: "codecraft-estimator",
    description:
      "AI-powered software project estimator. The tool calculates project time and cost, manages risks, and allows for task augmentation, based on a three-point estimation formula.",
    shortDescription:
      "Calculate time, cost, and risks for your project with AI in minutes, ideal for business proposals.",
    githubLink: "https://github.com/xeland314/codecraft-estimator",
    demoLink: "https://codecraft-estimator.vercel.app/",
    tags: ["AI", "Gemini", "TypeScript", "Next.js"],
    image: "/images/optimized/projects/codecraft-estimator/card.avif",
    isFeatured: false,
    lang: "en",
  },
  {
    title: "Geocoding API with Intelligent Caching",
    slug: "geocoding-api",
    description:
      "A geocoding API wrapper that integrates multiple services (Nominatim, Here, Geoapify) under a dual-cache architecture. It uses Redis for recent queries (short-term cache) and SQLite for long-term storage, optimizing performance and reducing external requests.",
    shortDescription:
      "Get coordinates and addresses faster with dual caching and fallback to multiple providers.",
    githubLink: "https://github.com/xeland314/geocoding-api",
    tags: [
      "FastAPI",
      "Python",
      "Geocoding",
      "Nominatim",
      "Here API",
      "Geoapify",
      "Redis",
      "SQLite",
    ],
    image: "/images/optimized/projects/geocoding-api/card.avif",
    isFeatured: true,
    lang: "en",
  },
  {
    title: "Social Media Metrics Dashboard",
    slug: "post-metrics",
    description:
      "Comprehensive analytics platform for personal brands, designed to track, visualize, and optimize performance across multiple social networks. Combines a robust Go backend, a modern React frontend with Cyberpunk aesthetics, and strategic intelligence powered by Google Gemini.",
    shortDescription:
      "Track and optimize your social media performance with AI-powered strategic insights, all in one unified dashboard.",
    githubLink: "https://github.com/xeland314/post_metrics",
    tags: ["Go", "React", "SQLite", "AI", "Gemini", "TailwindCSS", "Cyberpunk"],
    image: "/images/optimized/projects/post-metrics/card.avif",
    isFeatured: false,
    lang: "en",
  },
  {
    title: "Minimalist Markdown Slideshow Presenter in C",
    slug: "slides-c",
    description:
      "A minimalist, high-performance slideshow presenter written in C using X11, Cairo, and Pango. Designed to render Markdown files directly on screen with a modern, professional aesthetic. Supports multiple languages through functional ports.",
    shortDescription:
      "Display Markdown presentations with maximum performance and professional aesthetics, no heavy dependencies required.",
    githubLink: "https://github.com/xeland314/slides.c",
    tags: ["C", "X11", "Cairo", "Pango", "Markdown", "High-Performance"],
    image: "/images/optimized/projects/slides-c/card.avif",
    lang: "en",
  },
  {
    title: "Visual Statistical Distributions Explorer",
    slug: "statlens",
    description:
      "Modern statistical distributions explorer with 13 probability models (Binomial, Normal, Poisson, Gamma, F, etc.). Includes dynamic graphs with Matplotlib, LaTeX formula rendering, interval calculator, and Excel export. Built with Python 3.12 and PySide6.",
    shortDescription:
      "Visualize 13 probability models with dynamic graphs and LaTeX formulas, perfect for students and researchers.",
    githubLink: "https://github.com/xeland314/statlens",
    tags: ["Python", "PySide6", "Matplotlib", "LaTeX", "Statistics"],
    image: "/images/optimized/projects/statlens/card.avif",
    lang: "en",
  },
  {
    title: "System Info Viewer in WebAssembly",
    slug: "zigfetch",
    description:
      "A neofetch-style system information visualizer compiled to WebAssembly (WASI). The same binary runs natively on Linux and inside a browser terminal, reading OS, GPU, RAM, and resolution data in both environments.",
    shortDescription:
      "Display your system specs in the browser or Linux with the same binary—no installation or configuration needed.",
    githubLink: "https://github.com/xeland314/zigfetch",
    tags: ["Zig", "WASM", "WASI", "WebAssembly", "Low-Level"],
    image: "/images/optimized/projects/zigfetch/card.avif",
    lang: "en",
    isVisible: false,
  },
  {
    title: "Animated Code Video Generator",
    slug: "code-to-video",
    description:
      "Generate animated videos of code being typed directly in your browser. Ideal for tutorials and social media. Allows customization of language, theme, and typing speed.",
    shortDescription:
      "Create engaging tutorials by showing code typing in real-time, perfect for social media content.",
    demoLink: "https://xeland314.github.io/code-to-video/",
    tags: ["TypeScript", "Canvas", "Video", "Developer Tools"],
    image: undefined,
    lang: "en",
  },
  {
    title: "Code Snippet Image Generator for Social Media",
    slug: "code-to-img",
    description:
      "Convert your code snippets into elegant images with custom backgrounds for sharing on social platforms. Supports syntax highlighting for multiple languages.",
    shortDescription:
      "Turn your code snippets into professional images with one click, ready to share on Twitter, LinkedIn, or Dev.to.",
    demoLink: "https://xeland314.github.io/code-to-img/",
    tags: ["TypeScript", "Canvas", "Developer Tools", "Social Media"],
    image: undefined,
    lang: "en",
  },
  {
    title: "GPU and WebGPU Compatibility Checker",
    slug: "can-i-use-gpu",
    description:
      "Verify if your browser and hardware support GPU acceleration for Flutter and WebGPU applications. Provides technical details about the renderer and available compute capabilities.",
    shortDescription:
      "Instantly confirm if your browser and hardware support GPU acceleration for modern web apps.",
    demoLink: "https://xeland314.github.io/can-i-use-gpu",
    tags: ["WebGPU", "Hardware", "Flutter", "Developer Tools"],
    image: undefined,
    lang: "en",
    isVisible: false,
  },
  {
    title: "Catsplash - Wi-Fi Captive Portal for Linux",
    slug: "catsplash",
    description:
      "Lightweight captive portal written in Go to manage Internet access on temporary Linux Wi-Fi networks. It blocks traffic with iptables until terms are accepted, manages clients and sessions in SQLite with time and inactivity expiration, and ships a network-namespaces testing lab with 100 concurrent clients, gosec-enabled CI/CD, and documented Ecuadorian LOPDP data-protection compliance (explicit consent, ARCO+ rights and DPIA).",
    shortDescription:
      "Go captive portal for Linux: dynamic iptables firewall, SQLite sessions, namespace-based testing and data-protection compliance.",
    githubLink: "https://github.com/xeland314/catsplash",
    demoLink: "https://xeland314.github.io/catsplash-docs/en/",
    tags: ["Go", "SQLite", "iptables", "Linux", "Networking", "Data Protection", "Testing"],
    image: "/images/optimized/projects/catsplash/card.avif",
    isFeatured: true,
    lang: "en",
  },
  {
    title: "Git Evolution - Code Evolution by Language",
    slug: "git-evolution",
    description:
      "Python CLI that analyzes any Git repository's history and generates an interactive Plotly HTML report: stacked areas of cumulative lines of code per file extension over time. Built as a Chain of Responsibility pipeline with strict non-regex scanning, an explicitly computed X axis range that keeps tiny repos readable, and standalone packaging via PyInstaller. Environments resolve themselves with uv inline script metadata (PEP 723). The linked demo was generated from this very portfolio's history.",
    shortDescription:
      "Turn Git history into an interactive per-language evolution chart with a single uv command.",
    githubLink: "https://github.com/xeland314/git-evolution",
    demoLink: "https://xeland314.github.io/git-evolution.html",
    tags: ["Python", "uv", "Plotly", "PyInstaller", "Chain of Responsibility", "CLI"],
    image: undefined,
    isFeatured: true,
    lang: "en",
  },
  {
    title: "Mouse Visual - Animated Pixel Art in C with Raylib",
    slug: "mouse-visual",
    description:
      "Animated pixel-art mouse drawing written in pure C with Raylib. Ships a Makefile for Linux and cross-compilation to Windows with MinGW, a script that downloads and builds raylib automatically, and constants defined with #define in alphabetical order as a code-discipline exercise.",
    shortDescription:
      "Animated pixel art in C with Raylib: one Makefile builds for both Linux and Windows via MinGW.",
    githubLink: "https://github.com/xeland314/mouse_visual",
    tags: ["C", "Raylib", "Makefile", "MinGW", "Pixel Art", "Low-Level"],
    image: undefined,
    isVisible: true,
    lang: "en",
  },
  {
    title: "WASM Terminal: A Calculator in the Browser",
    slug: "web-terminal",
    description:
      "Interactive browser terminal built with xterm.js that runs the lexical analyzer's calculator (Flex, Bison and Zig) compiled to WebAssembly. It includes history, Bash-style line editing and zigfetch, a fastfetch written in Zig.",
    shortDescription:
      "The lexical analyzer's calculator, compiled to WebAssembly and running in a terminal inside the browser.",
    githubLink: "https://github.com/xeland314/xeland314.github.io/tree/main/src/scripts/terminal.js",
    demoLink: "https://xeland314.github.io/terminal/",
    tags: ["WebAssembly", "Zig", "Flex", "Bison", "xterm.js", "JavaScript"],
    image: "/images/optimized/projects/web-terminal/card.avif",
    lang: "en",
  },
  {
    title: "Offline PDF Tools: Crop, Compress and Watermark",
    slug: "pdf-tools",
    description:
      "Three PDF tools that run entirely in the browser without uploading files: crop pages (with auto-crop and perspective correction for phone photos of documents), compress in four levels, and add a watermark. They accept single PDFs or ZIPs with several PDFs.",
    shortDescription:
      "Crop, compress and watermark PDFs without uploading them to any server.",
    githubLink: "https://github.com/xeland314/xeland314.github.io/tree/main/src/components/tools/pdf-crop",
    demoLink: "https://xeland314.github.io/recortar-pdf/",
    tags: ["TypeScript", "React", "pdf.js", "pdf-lib", "Canvas", "Offline"],
    image: "/images/optimized/projects/pdf-tools/card.avif",
    lang: "en",
  },
  {
    title: "Background Remover: White and Checkerboard to Transparent PNG",
    slug: "bg-remover",
    description:
      "Tool that removes white or checkerboard backgrounds (the “fake transparency” in many downloaded images) and returns a transparent PNG at the original resolution. It works pixel by pixel in the browser, with feathered edges, auto-trim and batch processing in a ZIP.",
    shortDescription:
      "Remove white or checkerboard backgrounds and get a transparent PNG without losing resolution.",
    githubLink: "https://github.com/xeland314/xeland314.github.io/tree/main/src/components/tools/bg-remover",
    demoLink: "https://xeland314.github.io/remover-fondo/",
    tags: ["TypeScript", "React", "Canvas", "Image processing", "Offline"],
    image: "/images/optimized/projects/bg-remover/card.avif",
    lang: "en",
  },
  {
    title: "Image Rotator: Animated Rotations with Tracing",
    slug: "image-rotator",
    description:
      "Tool to chain rotations on an image (in degrees, clockwise or counterclockwise), watch the step-by-step animation with a trace of each turn and the resulting formula, and export it as a WebM video. Useful to explain rotations in class or in spatial reasoning exercises.",
    shortDescription:
      "Chain rotations, watch the animation with its trace, and export it as a video.",
    githubLink: "https://github.com/xeland314/xeland314.github.io/tree/main/src/components/tools/rotador-imagenes",
    demoLink: "https://xeland314.github.io/rotador-imagenes/",
    tags: ["TypeScript", "Canvas", "MediaRecorder", "Animation", "Education"],
    image: "/images/optimized/projects/image-rotator/card.avif",
    lang: "en",
  },
  {
    title: "Custom Map: Unlimited Markers with Leaflet",
    slug: "custom-map",
    description:
      "Map maker built with Leaflet and OpenStreetMap to mark hundreds of locations with different icons and colors, search them by address, drag them and rotate the map. Exports to GeoJSON, CSV, image or PDF and shares the map with a link and a QR code.",
    shortDescription:
      "Mark hundreds of places on a map with your own icons and share it with a link or QR code.",
    githubLink: "https://github.com/xeland314/xeland314.github.io/tree/main/src/components/tools/map-maker",
    demoLink: "https://xeland314.github.io/mapa-personalizado/",
    tags: ["React", "Leaflet", "OpenStreetMap", "TypeScript", "GeoJSON", "QR"],
    image: "/images/optimized/projects/custom-map/card.avif",
    lang: "en",
  },
  {
    title: "Cover Creator: Covers and Carousels for Posts",
    slug: "cover-creator",
    description:
      "Cover and carousel editor for technical posts: each slide is written in Markdown, with highlighted code blocks, images and five color themes. It stores projects in the browser and exports slides as JPEG or PNG, one by one or in a ZIP.",
    shortDescription:
      "Design covers and carousels in Markdown and export them as images for social media.",
    githubLink: "https://github.com/xeland314/xeland314.github.io/tree/main/src/components/tools/covers",
    demoLink: "https://xeland314.github.io/cover-creator/",
    tags: ["React", "TypeScript", "Markdown", "html-to-image", "IndexedDB"],
    image: "/images/optimized/projects/cover-creator/card.avif",
    lang: "en",
  },
];

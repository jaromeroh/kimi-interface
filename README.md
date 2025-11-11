# Kimi K2 Thinking - Research Assistant

Una aplicación de investigación inteligente que utiliza el modelo **Kimi K2** de Moonshot AI con capacidades de razonamiento extendido y uso de herramientas.

## ✨ Características

- 🧠 **Razonamiento Extendido**: Visualiza el proceso de pensamiento del modelo en tiempo real
- 🔧 **Uso de Herramientas**:
  - `web_search` - Búsqueda web mediante Tavily API
  - `analyze_data` - Análisis de datos y visualizaciones con Python/matplotlib
  - `create_pdf_report` - Generación de informes PDF profesionales
- 📊 **Métricas en Tiempo Real**: Monitoreo de tokens (entrada/salida/pensamiento)
- 🎨 **Interfaz Moderna**: Diseño de 3 columnas con Tailwind CSS
- 📥 **Descarga Automática**: PDFs generados se descargan automáticamente

## 🛠️ Stack Tecnológico

### Frontend
- **Next.js 15** (App Router)
- **React 18**
- **TypeScript**
- **Tailwind CSS**
- **Lucide React** (iconos)

### Backend
- **Moonshot AI API** (Kimi K2 modelo)
- **Tavily API** (búsqueda web)
- **FastAPI** (servicio Python)
- **ReportLab** (generación de PDFs)
- **Matplotlib** (visualizaciones)

## 📋 Requisitos Previos

- **Node.js** 18+
- **Python** 3.9+
- Cuentas y API keys de:
  - [Moonshot AI](https://platform.moonshot.cn)
  - [Tavily](https://tavily.com)

## 🚀 Instalación

### 1. Clonar el repositorio

\`\`\`bash
git clone https://github.com/tu-usuario/kimi.git
cd kimi
\`\`\`

### 2. Configurar variables de entorno

\`\`\`bash
cp .env.example .env.local
\`\`\`

Edita \`.env.local\` y agrega tus API keys:

\`\`\`env
MOONSHOT_API_KEY=tu_api_key_de_moonshot
TAVILY_API_KEY=tu_api_key_de_tavily
PYTHON_SERVICE_URL=http://localhost:8000
NEXT_PUBLIC_APP_URL=http://localhost:3000
\`\`\`

### 3. Instalar dependencias del frontend

\`\`\`bash
npm install
\`\`\`

### 4. Configurar el servicio Python

\`\`\`bash
cd python-service
python3 -m venv venv
source venv/bin/activate  # En Windows: venv\Scripts\activate
pip install -r requirements.txt
\`\`\`

## 🎯 Uso

### Iniciar el servicio Python

En una terminal:

\`\`\`bash
cd python-service
source venv/bin/activate
uvicorn main:app --reload --port 8000
\`\`\`

### Iniciar Next.js

En otra terminal:

\`\`\`bash
npm run dev
\`\`\`

Abre [http://localhost:3000](http://localhost:3000) en tu navegador.

## 📁 Estructura del Proyecto

\`\`\`
kimi/
├── app/
│   ├── api/
│   │   └── research/
│   │       └── route.ts          # API endpoint principal
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx                  # Página principal (3 columnas)
├── components/
│   ├── ThinkingPanel.tsx         # Panel de pensamiento
│   ├── ToolsPanel.tsx            # Panel de herramientas
│   ├── ResultsPanel.tsx          # Panel de resultados
│   ├── MetricsPanel.tsx          # Métricas de tokens
│   └── ThemeToggle.tsx           # Modo oscuro/claro
├── lib/
│   ├── moonshot-client.ts        # Cliente Moonshot AI
│   ├── tavily-client.ts          # Cliente Tavily
│   └── tools.ts                  # Definición de herramientas
├── types/
│   └── index.ts                  # Tipos TypeScript
├── python-service/
│   ├── main.py                   # Servicio FastAPI
│   └── requirements.txt          # Dependencias Python
└── .env.local                    # Variables de entorno (NO COMMITEAR)
\`\`\`

## 🎨 Características Destacadas

### Razonamiento Extendido

El modelo Kimi K2 puede realizar hasta **15 iteraciones** de razonamiento y uso de herramientas antes de proporcionar una respuesta final. Cada iteración se visualiza en tiempo real.

### Streaming en Tiempo Real

- **Pensamiento**: Se muestra el proceso de razonamiento del modelo
- **Herramientas**: Visualización de llamadas a herramientas con argumentos y resultados
- **Tokens**: Métricas actualizadas progresivamente

### Generación de PDFs

Los PDFs generados incluyen:
- Título y contenido en formato Markdown
- Visualizaciones e imágenes
- Diseño profesional con ReportLab

## 🔧 Configuración Avanzada

### Ajustar límite de iteraciones

En \`app/api/research/route.ts\`, línea 83:

\`\`\`typescript
let maxIterations = 15; // Cambia este valor
\`\`\`

### Personalizar system prompt

En \`app/api/research/route.ts\`, línea 39-60.

## 🤝 Contribuir

Las contribuciones son bienvenidas! Por favor:

1. Fork el proyecto
2. Crea una rama para tu feature (\`git checkout -b feature/AmazingFeature\`)
3. Commit tus cambios (\`git commit -m 'Add some AmazingFeature'\`)
4. Push a la rama (\`git push origin feature/AmazingFeature\`)
5. Abre un Pull Request

## 📝 Licencia

Este proyecto está bajo la licencia MIT.

## 🙏 Agradecimientos

- **Alex Finn** - Por la inspiración para crear esta aplicación
- [Moonshot AI](https://www.moonshot.cn/) - Por el modelo Kimi K2
- [Tavily](https://tavily.com/) - Por la API de búsqueda web
- [Anthropic](https://www.anthropic.com/) - Por Claude Code que ayudó en el desarrollo

# WebNovel Translation App

A React application for translating webnovels with AI-powered term extraction and consistent translation using glossaries.

## Features

- **Multiple AI Providers**: Support for both Google Gemini and OpenRouter APIs
- **Term Extraction**: Automatically extracts proper nouns and recurring terminology
- **Glossary Management**: Maintains consistent translations across chapters
- **Context-Aware Translation**: Uses glossary to ensure term consistency
- **Chapter Management**: Organize and translate novel chapters
## Run Locally

**Prerequisites:** Node.js

1. Install dependencies:
   ```bash
   npm install
   ```

2. Configure API settings:
   - **Google Gemini**: Get your API key from [Google AI Studio](https://makersuite.google.com/app/apikey)
   - **OpenRouter**: Get your API key from [OpenRouter](https://openrouter.ai/keys)
   
   The app includes an API settings interface where you can configure your preferred provider and API keys.

3. Run the app:
   ```bash
   npm run dev
   ```

## API Setup

### Google Gemini (Free Tier Available)
1. Visit [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Create a new API key
3. In the app, select "Google Gemini" as the provider and enter your API key

### OpenRouter (Multiple Models)
1. Visit [OpenRouter](https://openrouter.ai/keys)
2. Create an account and generate an API key
3. In the app, select "OpenRouter" as the provider and enter your API key
4. Choose your preferred model (Claude 3, GPT-4, Llama, etc.)

## Usage

1. **Import Novels**: Add text files containing novel chapters
2. **Extract Terms**: Use AI to identify key terms that need consistent translation
3. **Build Glossary**: Review and edit extracted terms with their translations
4. **Translate Chapters**: Apply glossary-aware translation to maintain consistency
5. **Read & Export**: View translated content and export as needed

## Development

The project uses:
- React with TypeScript
- Vite for development
- Dexie for local storage
- Tailwind CSS for styling

# Novel Translation App

An intelligent web application for translating novels with AI-powered glossary management and side-by-side reading experience.

## ✨ Features

### 🧠 AI-Powered Translation
- **Multiple AI Providers**: Google Gemini and OpenRouter support
- **Smart Term Extraction**: Automatically identifies key terms and proper nouns
- **Glossary-Aware Translation**: Maintains consistency across all chapters
- **Custom Model Support**: Use any OpenRouter model

### 📚 Reading Experience
- **Side-by-Side View**: Original text (left) and Arabic translation (right)
- **RTL Support**: Proper right-to-left rendering for Arabic text
- **Immersive Reading**: Hide-on-scroll menu for distraction-free reading
- **Smart Navigation**: Arrow keys and chapter list for easy navigation

### 🎛️ Advanced Controls
- **Hamburger Menu**: Slide-in panel with all reading controls
- **Typography Controls**: Adjustable font size and styling
- **Dark/Light Mode**: Comfortable reading in any lighting
- **Comparison Mode**: Toggle between original and translated text

### 📝 Glossary Management
- **Automatic Term Extraction**: AI identifies characters, places, and special terms
- **Manual Term Addition**: Add custom terms while reading
- **Translation Memory**: Reuse translations across all chapters
- **Lock System**: Protect manual translations from AI changes

### 🛠️ Novel Management
- **Bulk Chapter Upload**: Import multiple .txt files at once
- **Deep Scan**: Extract terms from all chapters automatically
- **Export Functionality**: Download translated novels
- **Title Editing**: Double-click to edit novel titles

## 🚀 Quick Start

### Prerequisites
- Node.js 16+ 
- Modern web browser

### Installation

1. **Clone the repository**
```bash
git clone https://github.com/YOUR_USERNAME/novel-translation-app.git
cd novel-translation-app
```

2. **Install dependencies**
```bash
npm install
```

3. **Start development server**
```bash
npm run dev
```

4. **Open your browser**
Navigate to `http://localhost:3000`

## 🔧 Configuration

### Google Gemini (Free Tier)
1. Visit [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Generate an API key
3. In the app, select "Google Gemini" and enter your API key

### OpenRouter (Multiple Models)
1. Visit [OpenRouter](https://openrouter.ai/keys)
2. Create an account and generate an API key
3. In the app, select "OpenRouter" as the provider and enter your API key
4. Choose your preferred model (Claude 3, GPT-4, Llama, etc.)

## 📖 Usage Guide

### 1. Import Novels
- Click "Upload Chapters" to add .txt files
- Each file becomes a chapter in your novel

### 2. Extract Terms
- Use "Deep Scan" to automatically identify key terms
- AI extracts character names, places, and special terminology

### 3. Build Glossary
- Review extracted terms in the glossary manager
- Add manual translations or let AI translate them
- Lock important translations to prevent changes

### 4. Translate Chapters
- Use "Translate All" for batch translation
- Or translate individual chapters as needed
- AI uses your glossary for consistent translations

### 5. Read & Export
- Open any chapter to start reading
- Use the hamburger menu for reading controls
- Toggle between original and translated text
- Export completed translations as text files

## 🎮 Keyboard Shortcuts

- **←** Previous chapter
- **→** Next chapter
- **Double-click title** Edit novel name
- **Scroll up** Show reading controls
- **Scroll down** Hide reading controls

## 🛠️ Technology Stack

- **Frontend**: React 19.2.4 with TypeScript
- **Build Tool**: Vite
- **Database**: Dexie (IndexedDB wrapper)
- **Styling**: Tailwind CSS
- **Icons**: Lucide React
- **AI Integration**: Google Gemini & OpenRouter APIs

## 📁 Project Structure

```
novel-translation-main/
├── components/          # React components
│   ├── ApiSettings.tsx     # AI provider configuration
│   ├── GlossaryManager.tsx # Term management interface
│   ├── Library.tsx         # Novel library view
│   ├── NovelDashboard.tsx  # Novel management dashboard
│   └── Reader.tsx          # Reading interface with controls
├── services/           # API and database services
│   ├── apiService.ts       # Unified AI service interface
│   ├── db.ts               # IndexedDB database schema
│   ├── geminiService.ts    # Google Gemini integration
│   └── openrouterService.ts # OpenRouter integration
├── types.ts            # TypeScript type definitions
├── App.tsx             # Main application component
└── index.html          # HTML template
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is open source and available under the [MIT License](LICENSE).

## 🙏 Acknowledgments

- Google Gemini API for AI translation
- OpenRouter for multiple model access
- Dexie for seamless local storage
- Tailwind CSS for beautiful styling
- Lucide for modern icons

---

**Transform your reading experience with AI-powered novel translation! 🚀📚**

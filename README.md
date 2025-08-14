# GMForge - World of Warcraft Server Management Dashboard

GMForge is a web-based management dashboard for World of Warcraft private servers running MaNGOS. It provides AI-powered content generation, database management, and server administration tools.

For Educational purposes 

## Features

- **AI Content Generation**: Create items, NPCs, and quests using AI
- **Database Management**: Browse and manage game content
- **Server Health Monitoring**: Real-time server statistics
- **Advanced Search**: AI-powered search with smart suggestions
- **Content Editing**: Edit generated content before database insertion
- **Quest Chain Management**: Handle complex quest relationships
- **n8n Integration** (Planned): Advanced workflow automation for AI control and database management

## Prerequisites

### Core Requirements

#### 1. Node.js & Next.js
- **Node.js 18+** - [Download](https://nodejs.org/)
- **npm/yarn/pnpm** - Package manager (comes with Node.js)

#### 2. Ollama (AI Engine)
- **Ollama** - [Download](https://ollama.ai/)
- **Required Models**:
  ```bash
  ollama pull gemma2:2b
  ollama pull gemma2:9b
  ollama pull llama3.1:8b
  ```
- **Default API**: `http://localhost:11434`

#### 3. World of Warcraft Server Stack

##### MaNGOS Server
- **MaNGOS Core** - [MaNGOS Project](https://getmangos.eu/)
- **Supported Versions**: Classic (1.12.1)
- **Required Databases**:
  - `mangos0` - World database
  - `character0` - Character database  
  - `realmd` - Authentication database

##### World of Warcraft Client
- **WoW Client 1.12.1** - Classic/Vanilla client
- **Client Data**: DBC files for item/spell references

#### 4. Database & Tools

##### MySQL Database
- **MySQL 8.0+** or **MariaDB 10.5+**
- **Required Databases**: `mangos0`, `character0`, `realmd`

##### Database Management Tool (Recommended)
- **DataGrip** - [JetBrains DataGrip](https://www.jetbrains.com/datagrip/)
- **Alternatives**: 
  - HeidiSQL (Windows)
  - MySQL Workbench
  - phpMyAdmin
  - Sequel Pro (macOS)

#### 5. n8n Workflow Automation (Optional/Planned)
- **n8n** - [Download](https://n8n.io/)
- **Purpose**: Advanced AI workflow control and database automation
- **Integration**: Smart content generation pipelines and batch operations

## Installation

### 1. Clone Repository
```bash
git clone <repository-url>
cd gmforge
```

### 2. Install Dependencies
```bash
npm install
# or
yarn install
# or
pnpm install
```

### 3. Environment Configuration
Create `.env.local` file in project root:

```env
# Database Configuration
DB_HOST=localhost
DB_PORT=3306
DB_USER=your_mysql_user
DB_PASSWORD=your_mysql_password

# Database Names
MANGOS_DB=mangos0
CHARACTER_DB=character0
REALMD_DB=realmd

# Ollama Configuration
OLLAMA_HOST=http://localhost:11434
```

### 4. Database Setup
Ensure your MaNGOS databases are properly set up and accessible:

```sql
-- Test database connectivity
USE mangos0;
SELECT COUNT(*) FROM item_template;
SELECT COUNT(*) FROM quest_template;
SELECT COUNT(*) FROM creature_template;
```

### 5. Ollama Setup
Install and start Ollama, then pull required models:

```bash
# Install Ollama (if not already installed)
# Visit: https://ollama.ai/

# Pull AI models
ollama pull gemma2:2b     # Fast, lightweight model
ollama pull gemma2:9b     # Balanced model  
ollama pull llama3.1:8b   # High-quality model

# Verify models are available
ollama list
```

### 6. Start Development Server
```bash
npm run dev
# or
yarn dev
# or
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) to access GMForge.

## Database Schema

GMForge works with standard MaNGOS database schema:

### Key Tables
- **`item_template`** - Item definitions and stats
- **`quest_template`** - Quest data and chains  
- **`creature_template`** - NPC/creature definitions
- **Character tables** - Player data and statistics

### Database Permissions
Ensure your database user has appropriate permissions:

```sql
GRANT SELECT, INSERT, UPDATE, DELETE ON mangos0.* TO 'your_user'@'localhost';
GRANT SELECT ON character0.* TO 'your_user'@'localhost';
GRANT SELECT ON realmd.* TO 'your_user'@'localhost';
FLUSH PRIVILEGES;
```

## AI Configuration

### Model Selection
GMForge supports multiple AI models with different performance characteristics:

- **gemma2:2b** - Fastest, lowest resource usage
- **gemma2:9b** - Balanced performance and quality
- **llama3.1:8b** - Highest quality, slower generation

### AI Features
- **Content Generation**: Items, NPCs, quests with comprehensive attributes
- **Smart Search**: Context-aware search suggestions
- **Dynamic Pricing**: Level and quality-appropriate item pricing
- **Stat Allocation**: Realistic stat distributions for generated content

## n8n Integration (Planned)

### Planned Features
- **Automated Content Pipelines**: Set up workflows to generate content in batches
- **Smart Database Management**: Automated backup, validation, and cleanup operations
- **AI Workflow Orchestration**: Chain multiple AI models for complex content generation
- **Conditional Logic**: Generate content based on server population, events, or schedules
- **Data Validation**: Automated quality checks before database insertion
- **Notification Systems**: Alerts for generation completion, errors, or system status

### Use Cases
- **Bulk Content Generation**: Generate entire item sets, quest chains, or NPC families
- **Server Event Automation**: Create seasonal content automatically
- **Database Maintenance**: Scheduled cleanup and optimization tasks
- **Quality Assurance**: Multi-step validation workflows for AI-generated content
- **Integration Testing**: Automated testing of new content before deployment

### Setup (When Available)
```bash
# Install n8n
npm install -g n8n

# Start n8n server
n8n start

# Access n8n interface
# http://localhost:5678
```

## Usage

### Dashboard
- **Server Health**: Monitor database connections and statistics
- **Quick Actions**: Jump to content generation or browsing

### AI Creator
- **Generate Content**: Create items, NPCs, and quests using natural language
- **Edit Before Insert**: Review and modify generated content
- **Dynamic IDs**: Automatic ID assignment to prevent conflicts

### Browse Content  
- **Search & Filter**: Find existing content with category filters
- **Detailed Views**: View complete item/NPC/quest information
- **Pagination**: Handle large datasets efficiently

### Database Management
- **Safe Inserts**: Confirmation dialogs before database modifications
- **SQL Export**: Generate SQL statements for manual review
- **Backup Recommendations**: Always backup before bulk operations

## Configuration


## Troubleshooting

### Common Issues

#### Database Connection Failed
- Verify MySQL service is running
- Check database credentials in `.env.local`
- Ensure databases exist and user has permissions

#### Ollama Not Responding
- Confirm Ollama service is running: `ollama list`
- Check if models are downloaded: `ollama pull <model-name>`
- Verify API endpoint: `curl http://localhost:11434/api/version`

#### AI Generation Errors
- Check Ollama logs for model loading issues
- Ensure sufficient system memory for chosen model
- Try switching to a smaller model (gemma2:2b)

#### Build Errors
- Clear Next.js cache: `rm -rf .next`
- Reinstall dependencies: `rm -rf node_modules && npm install`
- Check Node.js version: `node --version` (should be 18+)


## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly with your MaNGOS setup
5. Submit a pull request


## Acknowledgments

- **MaNGOS Project** - Open-source WoW server emulation
- **Ollama Team** - Local AI model hosting
- **Next.js Team** - React framework
- **Epoch-WoW** - Delayed release has empowered me to explore this educational project.

## Support

For issues and questions:
1. Check the troubleshooting section above
2. Review MaNGOS documentation for database schema
3. Consult Ollama documentation for AI model issues
4. Open an issue on the project repository

---

**Happy Server Management!**
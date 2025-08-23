# Overview

This is a web-based Integrated Development Environment (IDE) with AI assistance powered by Claude. The application provides a comprehensive coding environment with file management, code editing, terminal emulation, and AI-powered development assistance. Built as a Flask web application, it offers developers a browser-based IDE experience with intelligent code review, debugging help, and chat functionality.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Client-side Framework**: Vanilla JavaScript with modular class-based architecture
- **UI Components**: Bootstrap 5 for responsive design and component styling
- **Code Editor**: Monaco Editor integration for syntax highlighting and code editing features
- **Module Structure**: Separate JavaScript modules for IDE core (`ide.js`), editor management (`editor.js`), AI chat (`ai-chat.js`), and terminal emulation (`terminal.js`)
- **Styling**: Custom CSS with CSS variables for theming, dark mode optimized for developer experience

## Backend Architecture
- **Web Framework**: Flask with SQLAlchemy ORM for database operations
- **Application Structure**: Modular design with separate service layers for file operations and AI integration
- **Database Models**: SQLAlchemy models for projects, chat history, and file history tracking
- **API Design**: RESTful endpoints for file operations, AI chat, and system status

## Data Storage Solutions
- **Primary Database**: SQLite for development with configurable PostgreSQL support for production
- **File System**: Workspace-based file management with security path validation
- **Session Management**: Flask session handling with configurable secret keys
- **History Tracking**: Database persistence for chat conversations and file modification history

## Authentication and Authorization
- **Security Model**: Path traversal protection for file system access
- **Workspace Isolation**: All file operations confined to designated workspace directory
- **Environment Configuration**: Environment variable based configuration for API keys and database URLs

## External Dependencies
- **AI Integration**: Anthropic Claude API for code assistance, review, and chat functionality
- **Frontend Libraries**: 
  - Monaco Editor for code editing capabilities
  - Bootstrap 5 for UI components and responsive design
  - Feather Icons for consistent iconography
- **Backend Dependencies**:
  - Flask web framework with SQLAlchemy ORM
  - Anthropic Python SDK for AI service integration
  - Werkzeug ProxyFix for deployment compatibility

## AI Service Integration
- **Model Selection**: Claude Sonnet 4 (claude-sonnet-4-20250514) as the default AI model
- **Service Architecture**: Dedicated `ClaudeService` class for AI operations with fallback handling
- **Chat Features**: Context-aware conversations, code review, and debugging assistance
- **Error Handling**: Graceful degradation when AI services are unavailable

## File System Management
- **Service Layer**: `FileService` class providing secure file operations
- **Path Security**: Comprehensive path validation preventing directory traversal attacks
- **File Operations**: Support for reading, writing, directory creation, and file listing
- **Workspace Management**: Isolated workspace environment for user projects
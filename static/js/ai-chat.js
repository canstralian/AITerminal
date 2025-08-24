// AI Chat Integration
class AIChat {
    constructor() {
        this.chatHistory = [];
        this.isProcessing = false;
        
        this.initializeEventListeners();
        this.loadChatHistory();
    }

    static init() {
        window.aiChatInstance = new AIChat();
        return window.aiChatInstance;
    }

    initializeEventListeners() {
        const sendBtn = document.getElementById('send-ai-message');
        const input = document.getElementById('ai-input');
        const reviewBtn = document.getElementById('code-review-btn');
        const debugBtn = document.getElementById('debug-help-btn');

        sendBtn.addEventListener('click', () => this.sendMessage());
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendMessage();
            }
        });

        reviewBtn.addEventListener('click', () => this.reviewCurrentCode());
        debugBtn.addEventListener('click', () => this.requestDebugHelp());

        // Auto-resize textarea
        input.addEventListener('input', () => this.autoResizeTextarea(input));
    }

    autoResizeTextarea(textarea) {
        textarea.style.height = 'auto';
        textarea.style.height = Math.min(textarea.scrollHeight, 120) + 'px';
    }

    async loadChatHistory() {
        try {
            const response = await fetch('/api/chat-history?limit=10');
            const data = await response.json();
            
            if (data.error) {
                console.error('Failed to load chat history:', data.error);
                return;
            }

            // Clear existing messages except welcome
            const messagesContainer = document.getElementById('ai-messages');
            const welcomeMessage = messagesContainer.querySelector('.ai-message-assistant');
            messagesContainer.innerHTML = '';
            messagesContainer.appendChild(welcomeMessage);

            // Add history messages
            data.history.forEach(item => {
                this.addMessage(item.message, 'user', false);
                this.addMessage(item.response, 'assistant', false);
            });

            this.scrollToBottom();
            
        } catch (error) {
            console.error('Failed to load chat history:', error);
        }
    }

    async sendMessage() {
        const input = document.getElementById('ai-input');
        const message = input.value.trim();
        
        if (!message || this.isProcessing) {
            return;
        }

        // Add user message to UI
        this.addMessage(message, 'user');
        input.value = '';
        input.style.height = 'auto';

        // Send to API
        await this.processMessage(message);
    }

    async processMessage(message, context = '') {
        this.isProcessing = true;
        this.showTypingIndicator();

        try {
            const response = await fetch('/api/ai/chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    message: message,
                    context: context
                })
            });

            const data = await response.json();
            
            this.hideTypingIndicator();
            
            if (data.error) {
                this.addMessage(`Error: ${data.error}`, 'error');
            } else {
                this.addMessage(data.response, 'assistant');
            }
            
        } catch (error) {
            this.hideTypingIndicator();
            this.addMessage(`Connection error: ${error.message}`, 'error');
        } finally {
            this.isProcessing = false;
        }
    }

    async requestCodeAssistance(code, question, language = 'python') {
        if (!window.ideInstance) {
            this.addMessage('IDE not available', 'error');
            return;
        }

        // Show AI chat if not visible
        if (!window.ideInstance.aiChatVisible) {
            window.ideInstance.toggleAIChat();
        }

        this.isProcessing = true;
        this.showTypingIndicator();

        try {
            const response = await fetch('/api/ai/code-assist', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    code: code,
                    question: question,
                    language: language
                })
            });

            const data = await response.json();
            
            this.hideTypingIndicator();
            
            // Add the question as user message
            this.addMessage(`Code assistance: ${question}`, 'user');
            
            if (data.error) {
                this.addMessage(`Error: ${data.error}`, 'error');
            } else {
                this.addMessage(data.response, 'assistant');
            }
            
        } catch (error) {
            this.hideTypingIndicator();
            this.addMessage(`Connection error: ${error.message}`, 'error');
        } finally {
            this.isProcessing = false;
        }
    }

    async requestCodeReview(code = null, language = 'python') {
        // Get current code if not provided
        if (!code && window.editorInstance) {
            code = window.editorInstance.getContent();
            language = window.editorInstance.getCurrentLanguage();
        }

        if (!code) {
            this.addMessage('No code to review. Please open a file or provide code.', 'error');
            return;
        }

        // Show AI chat if not visible
        if (window.ideInstance && !window.ideInstance.aiChatVisible) {
            window.ideInstance.toggleAIChat();
        }

        this.isProcessing = true;
        this.showTypingIndicator();

        try {
            const response = await fetch('/api/ai/review', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    code: code,
                    language: language
                })
            });

            const data = await response.json();
            
            this.hideTypingIndicator();
            
            // Add the request as user message
            this.addMessage('Code review requested', 'user');
            
            if (data.error) {
                this.addMessage(`Error: ${data.error}`, 'error');
            } else {
                this.addMessage(data.response, 'assistant');
            }
            
        } catch (error) {
            this.hideTypingIndicator();
            this.addMessage(`Connection error: ${error.message}`, 'error');
        } finally {
            this.isProcessing = false;
        }
    }

    async reviewCurrentCode() {
        if (!window.editorInstance) {
            this.addMessage('Editor not available', 'error');
            return;
        }

        const code = window.editorInstance.getContent();
        if (!code.trim()) {
            this.addMessage('No code to review. Please write some code first.', 'error');
            return;
        }

        const language = window.editorInstance.getCurrentLanguage();
        await this.requestCodeReview(code, language);
    }

    async requestDebugHelp() {
        if (!window.editorInstance) {
            this.addMessage('Editor not available', 'error');
            return;
        }

        const code = window.editorInstance.getContent();
        if (!code.trim()) {
            this.addMessage('No code to debug. Please write some code first.', 'error');
            return;
        }

        const errorMessage = prompt('Describe the error or issue you\'re experiencing:');
        if (!errorMessage) {
            return;
        }

        this.isProcessing = true;
        this.showTypingIndicator();

        try {
            const response = await fetch('/api/ai/debug', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    code: code,
                    error: errorMessage,
                    language: window.editorInstance.getCurrentLanguage()
                })
            });

            const data = await response.json();
            
            this.hideTypingIndicator();
            
            // Add the request as user message
            this.addMessage(`Debug help: ${errorMessage}`, 'user');
            
            if (data.error) {
                this.addMessage(`Error: ${data.error}`, 'error');
            } else {
                this.addMessage(data.response, 'assistant');
            }
            
        } catch (error) {
            this.hideTypingIndicator();
            this.addMessage(`Connection error: ${error.message}`, 'error');
        } finally {
            this.isProcessing = false;
        }
    }

    addMessage(content, type = 'user', shouldScroll = true) {
        const messagesContainer = document.getElementById('ai-messages');
        const messageDiv = document.createElement('div');
        
        let className = 'ai-message';
        if (type === 'user') {
            className += ' ai-message-user';
        } else if (type === 'assistant') {
            className += ' ai-message-assistant';
        } else if (type === 'error') {
            className += ' ai-message-error';
        }
        
        messageDiv.className = className;
        
        const contentDiv = document.createElement('div');
        contentDiv.className = 'message-content';
        
        // Format content safely using DOM elements instead of innerHTML
        const formattedContent = this.formatMessageContent(content);
        contentDiv.appendChild(formattedContent);
        
        messageDiv.appendChild(contentDiv);
        messagesContainer.appendChild(messageDiv);
        
        if (shouldScroll) {
            this.scrollToBottom();
        }
        
        // Add to local history
        this.chatHistory.push({ content, type, timestamp: new Date() });
        
        // Limit history size
        if (this.chatHistory.length > 100) {
            this.chatHistory.shift();
        }
    }

    formatMessageContent(content) {
        // Safe formatting without innerHTML - create DOM elements instead
        const container = document.createElement('div');
        const parts = this.parseMessageParts(content);
        
        parts.forEach(part => {
            container.appendChild(part);
        });
        
        return container;
    }

    parseMessageParts(content) {
        const parts = [];
        let currentIndex = 0;
        
        // Process content character by character to safely handle formatting
        const lines = content.split('\n');
        
        lines.forEach((line, lineIndex) => {
            if (lineIndex > 0) {
                parts.push(document.createElement('br'));
            }
            
            // Handle code blocks
            if (line.startsWith('```')) {
                const codeElement = document.createElement('pre');
                const codeInner = document.createElement('code');
                codeInner.textContent = line.substring(3); // Remove ```
                codeElement.appendChild(codeInner);
                parts.push(codeElement);
                return;
            }
            
            // Parse inline formatting safely
            let remainingText = line;
            let currentPos = 0;
            
            while (currentPos < remainingText.length) {
                // Check for inline code `text`
                const codeMatch = remainingText.substring(currentPos).match(/^`([^`]+)`/);
                if (codeMatch) {
                    const codeElement = document.createElement('code');
                    codeElement.textContent = codeMatch[1];
                    parts.push(codeElement);
                    currentPos += codeMatch[0].length;
                    continue;
                }
                
                // Check for bold **text**
                const boldMatch = remainingText.substring(currentPos).match(/^\*\*(.*?)\*\*/);
                if (boldMatch) {
                    const boldElement = document.createElement('strong');
                    boldElement.textContent = boldMatch[1];
                    parts.push(boldElement);
                    currentPos += boldMatch[0].length;
                    continue;
                }
                
                // Check for italic *text*
                const italicMatch = remainingText.substring(currentPos).match(/^\*(.*?)\*/);
                if (italicMatch) {
                    const italicElement = document.createElement('em');
                    italicElement.textContent = italicMatch[1];
                    parts.push(italicElement);
                    currentPos += italicMatch[0].length;
                    continue;
                }
                
                // Regular text - find next formatting or end
                let nextFormatPos = remainingText.length;
                const formatRegex = /[`*]/g;
                formatRegex.lastIndex = currentPos;
                const formatMatch = formatRegex.exec(remainingText);
                if (formatMatch) {
                    nextFormatPos = formatMatch.index;
                }
                
                if (nextFormatPos > currentPos) {
                    const textNode = document.createTextNode(remainingText.substring(currentPos, nextFormatPos));
                    parts.push(textNode);
                    currentPos = nextFormatPos;
                } else {
                    currentPos++;
                }
            }
        });
        
        return parts;
    }

    showTypingIndicator() {
        const messagesContainer = document.getElementById('ai-messages');
        const typingDiv = document.createElement('div');
        typingDiv.className = 'ai-message ai-message-assistant typing-indicator';
        typingDiv.innerHTML = `
            <div class="message-content">
                <div class="typing-dots">
                    <span></span>
                    <span></span>
                    <span></span>
                </div>
                Claude is thinking...
            </div>
        `;
        
        messagesContainer.appendChild(typingDiv);
        this.scrollToBottom();
    }

    hideTypingIndicator() {
        const typingIndicator = document.querySelector('.typing-indicator');
        if (typingIndicator) {
            typingIndicator.remove();
        }
    }

    scrollToBottom() {
        const messagesContainer = document.getElementById('ai-messages');
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }

    clearChat() {
        const messagesContainer = document.getElementById('ai-messages');
        messagesContainer.innerHTML = `
            <div class="ai-message ai-message-assistant">
                <div class="message-content">
                    Hello! I'm Claude, your AI coding assistant. I can help you with:
                    <ul>
                        <li>Code review and suggestions</li>
                        <li>Debugging and error resolution</li>
                        <li>Best practices and optimization</li>
                        <li>General programming questions</li>
                    </ul>
                    How can I assist you today?
                </div>
            </div>
        `;
        this.chatHistory = [];
    }

    exportChatHistory() {
        const history = this.chatHistory.map(item => ({
            content: item.content,
            type: item.type,
            timestamp: item.timestamp.toISOString()
        }));
        
        const blob = new Blob([JSON.stringify(history, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `chat-history-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        
        URL.revokeObjectURL(url);
    }

    // Utility methods for external use
    isAvailable() {
        return !this.isProcessing;
    }

    getLastResponse() {
        const assistantMessages = this.chatHistory.filter(msg => msg.type === 'assistant');
        return assistantMessages.length > 0 ? assistantMessages[assistantMessages.length - 1].content : null;
    }

    getChatLength() {
        return this.chatHistory.length;
    }
}

// Add CSS for typing indicator
const style = document.createElement('style');
style.textContent = `
.typing-indicator {
    opacity: 0.7;
}

.typing-dots {
    display: inline-flex;
    align-items: center;
    margin-right: 8px;
}

.typing-dots span {
    width: 4px;
    height: 4px;
    border-radius: 50%;
    background-color: currentColor;
    margin: 0 1px;
    animation: typing 1.4s infinite ease-in-out;
}

.typing-dots span:nth-child(1) { animation-delay: -0.32s; }
.typing-dots span:nth-child(2) { animation-delay: -0.16s; }

@keyframes typing {
    0%, 80%, 100% { 
        transform: scale(0.8);
        opacity: 0.5;
    }
    40% { 
        transform: scale(1);
        opacity: 1;
    }
}
`;
document.head.appendChild(style);

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', function() {
    AIChat.init();
});

// Global AI chat instance will be created by the init function
window.AIChat = AIChat;

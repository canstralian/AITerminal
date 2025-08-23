// Terminal Emulator
class Terminal {
    constructor() {
        this.history = [];
        this.historyIndex = -1;
        this.commands = new Map();
        this.currentDirectory = '~';
        
        this.setupCommands();
        this.initializeEventListeners();
        this.addWelcomeMessage();
    }

    static init() {
        window.terminalInstance = new Terminal();
        return window.terminalInstance;
    }

    initializeEventListeners() {
        const input = document.getElementById('terminal-input');
        const clearBtn = document.getElementById('clear-terminal');

        input.addEventListener('keydown', (e) => this.handleKeyDown(e));
        clearBtn.addEventListener('click', () => this.clear());

        // Focus input when terminal is clicked
        document.getElementById('terminal-content').addEventListener('click', () => {
            input.focus();
        });
    }

    setupCommands() {
        this.commands.set('help', {
            description: 'Show available commands',
            execute: () => this.showHelp()
        });

        this.commands.set('clear', {
            description: 'Clear terminal',
            execute: () => this.clear()
        });

        this.commands.set('ls', {
            description: 'List files and directories',
            execute: (args) => this.listFiles(args)
        });

        this.commands.set('pwd', {
            description: 'Print working directory',
            execute: () => this.printWorkingDirectory()
        });

        this.commands.set('echo', {
            description: 'Print text to terminal',
            execute: (args) => this.echo(args)
        });

        this.commands.set('date', {
            description: 'Show current date and time',
            execute: () => this.showDate()
        });

        this.commands.set('whoami', {
            description: 'Show current user',
            execute: () => this.whoami()
        });

        this.commands.set('cat', {
            description: 'Display file contents',
            execute: (args) => this.catFile(args)
        });

        this.commands.set('touch', {
            description: 'Create empty file',
            execute: (args) => this.touchFile(args)
        });

        this.commands.set('mkdir', {
            description: 'Create directory',
            execute: (args) => this.makeDirectory(args)
        });

        this.commands.set('rm', {
            description: 'Remove files or directories',
            execute: (args) => this.removeFile(args)
        });

        this.commands.set('ai', {
            description: 'Interact with Claude AI',
            execute: (args) => this.aiCommand(args)
        });

        this.commands.set('code', {
            description: 'Open file in editor',
            execute: (args) => this.openInEditor(args)
        });

        this.commands.set('status', {
            description: 'Show IDE status',
            execute: () => this.showStatus()
        });
    }

    handleKeyDown(e) {
        const input = e.target;

        switch (e.key) {
            case 'Enter':
                e.preventDefault();
                this.executeCommand(input.value.trim());
                input.value = '';
                this.historyIndex = -1;
                break;

            case 'ArrowUp':
                e.preventDefault();
                this.navigateHistory(-1);
                break;

            case 'ArrowDown':
                e.preventDefault();
                this.navigateHistory(1);
                break;

            case 'Tab':
                e.preventDefault();
                this.autoComplete(input);
                break;

            case 'l':
                if (e.ctrlKey) {
                    e.preventDefault();
                    this.clear();
                }
                break;
        }
    }

    navigateHistory(direction) {
        const input = document.getElementById('terminal-input');
        
        if (direction === -1 && this.historyIndex < this.history.length - 1) {
            this.historyIndex++;
            input.value = this.history[this.history.length - 1 - this.historyIndex];
        } else if (direction === 1 && this.historyIndex > 0) {
            this.historyIndex--;
            input.value = this.history[this.history.length - 1 - this.historyIndex];
        } else if (direction === 1 && this.historyIndex === 0) {
            this.historyIndex = -1;
            input.value = '';
        }
    }

    autoComplete(input) {
        const value = input.value.trim();
        const commands = Array.from(this.commands.keys());
        const matches = commands.filter(cmd => cmd.startsWith(value));
        
        if (matches.length === 1) {
            input.value = matches[0] + ' ';
        } else if (matches.length > 1) {
            this.addOutput(`Possible commands: ${matches.join(', ')}`, 'terminal-text');
        }
    }

    executeCommand(commandLine) {
        if (!commandLine) return;

        // Add to history
        this.history.push(commandLine);
        if (this.history.length > 100) {
            this.history.shift();
        }

        // Show command in terminal
        this.addOutput(`${this.getPrompt()} ${commandLine}`, 'terminal-prompt');

        // Parse command
        const parts = commandLine.split(' ');
        const command = parts[0].toLowerCase();
        const args = parts.slice(1);

        // Execute command
        if (this.commands.has(command)) {
            try {
                this.commands.get(command).execute(args);
            } catch (error) {
                this.addOutput(`Error executing command: ${error.message}`, 'terminal-error');
            }
        } else {
            this.addOutput(`Command not found: ${command}. Type 'help' for available commands.`, 'terminal-error');
        }

        // Scroll to bottom
        this.scrollToBottom();
    }

    addOutput(text, className = 'terminal-text') {
        const content = document.getElementById('terminal-content');
        const line = document.createElement('div');
        line.className = 'terminal-line';
        
        if (className === 'terminal-prompt') {
            line.innerHTML = `<span class="terminal-text">${text}</span>`;
        } else {
            line.innerHTML = `<span class="${className}">${text}</span>`;
        }
        
        content.appendChild(line);
    }

    addWelcomeMessage() {
        this.addOutput('Claude AI IDE Terminal v1.0');
        this.addOutput('Type "help" for available commands');
        this.addOutput('Use Ctrl+L to clear terminal');
        this.addOutput('');
    }

    getPrompt() {
        return `claude-ide:${this.currentDirectory}$`;
    }

    scrollToBottom() {
        const content = document.getElementById('terminal-content');
        content.scrollTop = content.scrollHeight;
    }

    clear() {
        document.getElementById('terminal-content').innerHTML = '';
        this.addWelcomeMessage();
    }

    // Command implementations
    showHelp() {
        this.addOutput('Available commands:');
        this.addOutput('');
        
        for (const [command, info] of this.commands) {
            this.addOutput(`  ${command.padEnd(12)} - ${info.description}`);
        }
        
        this.addOutput('');
        this.addOutput('Keyboard shortcuts:');
        this.addOutput('  Up/Down     - Navigate command history');
        this.addOutput('  Tab         - Auto-complete commands');
        this.addOutput('  Ctrl+L      - Clear terminal');
    }

    echo(args) {
        this.addOutput(args.join(' '));
    }

    showDate() {
        this.addOutput(new Date().toString());
    }

    whoami() {
        this.addOutput('claude-ide-user');
    }

    printWorkingDirectory() {
        this.addOutput(this.currentDirectory);
    }

    async listFiles(args) {
        try {
            const response = await fetch('/api/files');
            const data = await response.json();
            
            if (data.error) {
                this.addOutput(`Error: ${data.error}`, 'terminal-error');
                return;
            }

            if (data.files.length === 0) {
                this.addOutput('No files found');
                return;
            }

            for (const file of data.files) {
                const type = file.type === 'directory' ? 'd' : '-';
                const size = file.size ? file.size.toString().padStart(8) : '       -';
                const name = file.type === 'directory' ? `${file.name}/` : file.name;
                
                this.addOutput(`${type} ${size} ${name}`);
            }
        } catch (error) {
            this.addOutput(`Error listing files: ${error.message}`, 'terminal-error');
        }
    }

    async catFile(args) {
        if (args.length === 0) {
            this.addOutput('Usage: cat <filename>', 'terminal-error');
            return;
        }

        const filename = args[0];
        
        try {
            const response = await fetch(`/api/files/read?path=${encodeURIComponent(filename)}`);
            const data = await response.json();
            
            if (data.error) {
                this.addOutput(`Error: ${data.error}`, 'terminal-error');
                return;
            }

            // Split content into lines and output each
            const lines = data.content.split('\n');
            lines.forEach(line => this.addOutput(line));
            
        } catch (error) {
            this.addOutput(`Error reading file: ${error.message}`, 'terminal-error');
        }
    }

    async touchFile(args) {
        if (args.length === 0) {
            this.addOutput('Usage: touch <filename>', 'terminal-error');
            return;
        }

        const filename = args[0];
        
        try {
            const response = await fetch('/api/files/write', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    path: filename,
                    content: ''
                })
            });

            const data = await response.json();
            
            if (data.error) {
                this.addOutput(`Error: ${data.error}`, 'terminal-error');
                return;
            }

            this.addOutput(`Created file: ${filename}`, 'terminal-success');
            
            // Refresh file tree if IDE is available
            if (window.ideInstance) {
                window.ideInstance.loadFileTree();
            }
            
        } catch (error) {
            this.addOutput(`Error creating file: ${error.message}`, 'terminal-error');
        }
    }

    async makeDirectory(args) {
        if (args.length === 0) {
            this.addOutput('Usage: mkdir <dirname>', 'terminal-error');
            return;
        }

        const dirname = args[0];
        
        try {
            const response = await fetch('/api/files/create-dir', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    path: dirname
                })
            });

            const data = await response.json();
            
            if (data.error) {
                this.addOutput(`Error: ${data.error}`, 'terminal-error');
                return;
            }

            this.addOutput(`Created directory: ${dirname}`, 'terminal-success');
            
            // Refresh file tree if IDE is available
            if (window.ideInstance) {
                window.ideInstance.loadFileTree();
            }
            
        } catch (error) {
            this.addOutput(`Error creating directory: ${error.message}`, 'terminal-error');
        }
    }

    async removeFile(args) {
        if (args.length === 0) {
            this.addOutput('Usage: rm <filename>', 'terminal-error');
            return;
        }

        const filename = args[0];
        
        try {
            const response = await fetch('/api/files/delete', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    path: filename
                })
            });

            const data = await response.json();
            
            if (data.error) {
                this.addOutput(`Error: ${data.error}`, 'terminal-error');
                return;
            }

            this.addOutput(`Removed: ${filename}`, 'terminal-success');
            
            // Refresh file tree if IDE is available
            if (window.ideInstance) {
                window.ideInstance.loadFileTree();
            }
            
        } catch (error) {
            this.addOutput(`Error removing file: ${error.message}`, 'terminal-error');
        }
    }

    async aiCommand(args) {
        if (args.length === 0) {
            this.addOutput('Usage: ai <question>', 'terminal-error');
            this.addOutput('Example: ai "How do I create a Python function?"');
            return;
        }

        const question = args.join(' ');
        this.addOutput(`Asking Claude: ${question}`);
        this.addOutput('Processing...', 'terminal-text');

        try {
            const response = await fetch('/api/ai/chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    message: question,
                    context: 'Terminal command request'
                })
            });

            const data = await response.json();
            
            if (data.error) {
                this.addOutput(`Claude Error: ${data.error}`, 'terminal-error');
                return;
            }

            // Split response into lines for better terminal display
            const lines = data.response.split('\n');
            lines.forEach(line => this.addOutput(line, 'terminal-success'));
            
        } catch (error) {
            this.addOutput(`Error communicating with Claude: ${error.message}`, 'terminal-error');
        }
    }

    openInEditor(args) {
        if (args.length === 0) {
            this.addOutput('Usage: code <filename>', 'terminal-error');
            return;
        }

        const filename = args[0];
        
        if (window.ideInstance) {
            window.ideInstance.openFile(filename);
            this.addOutput(`Opened ${filename} in editor`, 'terminal-success');
        } else {
            this.addOutput('IDE not available', 'terminal-error');
        }
    }

    async showStatus() {
        try {
            const response = await fetch('/api/status');
            const status = await response.json();
            
            this.addOutput('IDE Status:');
            this.addOutput(`  Claude AI: ${status.claude_available ? 'Available' : 'Unavailable'}`);
            this.addOutput(`  Model: ${status.model || 'N/A'}`);
            this.addOutput(`  Workspace: ${status.workspace_root || 'N/A'}`);
            
            if (window.ideInstance) {
                this.addOutput(`  Open Files: ${window.ideInstance.openFiles.size}`);
                this.addOutput(`  Current File: ${window.ideInstance.currentFile || 'None'}`);
            }
            
        } catch (error) {
            this.addOutput(`Error getting status: ${error.message}`, 'terminal-error');
        }
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', function() {
    Terminal.init();
});

// Global terminal instance will be created by the init function
window.Terminal = Terminal;

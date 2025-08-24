// Main IDE Application
class IDE {
    constructor() {
        this.currentFile = null;
        this.openFiles = new Map();
        this.terminalVisible = false;
        this.aiChatVisible = false;
        this.fileSystemRoot = '/';

        this.initializeEventListeners();
        this.checkAPIStatus();
        this.loadFileTree();
    }

    static init() {
        window.ideInstance = new IDE();
        return window.ideInstance;
    }

    initializeEventListeners() {
        // File explorer events
        document.getElementById('new-file-btn').addEventListener('click', () => this.createNewFile());
        document.getElementById('new-folder-btn').addEventListener('click', () => this.createNewFolder());
        document.getElementById('refresh-files-btn').addEventListener('click', () => this.loadFileTree());

        // Terminal toggle
        document.getElementById('toggle-terminal').addEventListener('click', () => this.toggleTerminal());

        // AI chat events
        document.getElementById('open-ai-chat').addEventListener('click', () => this.toggleAIChat());
        document.getElementById('close-ai-chat').addEventListener('click', () => this.toggleAIChat());

        // Welcome screen actions
        document.getElementById('create-sample-file').addEventListener('click', () => this.createSampleFile());

        // Tab events
        document.getElementById('editor-tabs').addEventListener('click', (e) => this.handleTabClick(e));

        // Window resize
        window.addEventListener('resize', () => this.handleResize());

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => this.handleKeyboardShortcuts(e));
    }

    async checkAPIStatus() {
        try {
            const response = await fetch('/api/status');
            const status = await response.json();

            const statusElement = document.getElementById('ai-status');
            const statusText = document.getElementById('ai-status-text');

            if (status.claude_available) {
                statusElement.className = 'badge bg-success me-3 available';
                statusText.textContent = 'Available';
            } else {
                statusElement.className = 'badge bg-danger me-3 unavailable';
                statusText.textContent = 'Unavailable';
            }
        } catch (error) {
            console.error('Failed to check API status:', error);
            const statusElement = document.getElementById('ai-status');
            const statusText = document.getElementById('ai-status-text');
            statusElement.className = 'badge bg-danger me-3 unavailable';
            statusText.textContent = 'Error';
        }
    }

    async loadFileTree(directory = '') {
        const fileTree = document.getElementById('file-tree');

        try {
            const response = await fetch(`/api/files?dir=${encodeURIComponent(directory)}`);
            const data = await response.json();

            if (data.error) {
                this.showError('Failed to load files: ' + data.error);
                return;
            }

            this.renderFileTree(data.files, directory);
        } catch (error) {
            console.error('Failed to load file tree:', error);
            this.showError('Failed to load file tree');
        }
    }

    renderFileTree(files, currentDir = '') {
        const fileTree = document.getElementById('file-tree');

        if (!files || files.length === 0) {
            fileTree.innerHTML = `
                <div class="text-center p-3 text-muted">
                    <i data-feather="folder-x" class="mb-2"></i>
                    <p>No files found</p>
                    <button class="btn btn-sm btn-outline-primary" onclick="ideInstance.createNewFile()">
                        Create First File
                    </button>
                </div>
            `;
            feather.replace();
            return;
        }

        const fileHTML = files.map(file => {
            const icon = file.type === 'directory' ? 'folder' : this.getFileIcon(file.name);
            const sizeText = file.type === 'file' && file.size ? ` (${this.formatFileSize(file.size)})` : '';

            return `
                <div class="file-item ${file.type}" data-path="${file.path}" data-type="${file.type}">
                    <i data-feather="${icon}" class="file-icon"></i>
                    <span class="file-name" title="${file.name}${sizeText}">${file.name}</span>
                    <div class="file-actions">
                        <button class="btn btn-sm btn-outline-light" onclick="ideInstance.deleteFile('${file.path}')" title="Delete">
                            <i data-feather="trash-2" style="width: 12px; height: 12px;"></i>
                        </button>
                    </div>
                </div>
            `;
        }).join('');

        fileTree.innerHTML = fileHTML;
        feather.replace();

        // Add click handlers
        fileTree.querySelectorAll('.file-item').forEach(item => {
            item.addEventListener('click', (e) => {
                if (e.target.closest('.file-actions')) return;

                const path = item.dataset.path;
                const type = item.dataset.type;

                if (type === 'directory') {
                    this.loadFileTree(path);
                } else {
                    this.openFile(path);
                }
            });
        });
    }

    getFileIcon(filename) {
        const extension = filename.split('.').pop().toLowerCase();
        const iconMap = {
            'js': 'code',
            'ts': 'code',
            'py': 'code',
            'html': 'code',
            'css': 'code',
            'json': 'file-text',
            'md': 'file-text',
            'txt': 'file-text',
            'jpg': 'image',
            'jpeg': 'image',
            'png': 'image',
            'gif': 'image',
            'svg': 'image',
            'pdf': 'file',
            'zip': 'archive'
        };
        return iconMap[extension] || 'file';
    }

    formatFileSize(bytes) {
        if (bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
    }

    async openFile(filePath) {
        try {
            // Check if file is already open
            if (this.openFiles.has(filePath)) {
                this.switchToFile(filePath);
                return;
            }

            const response = await fetch(`/api/files/read?path=${encodeURIComponent(filePath)}`);
            const data = await response.json();

            if (data.error) {
                this.showError('Failed to open file: ' + data.error);
                return;
            }

            // Add to open files
            this.openFiles.set(filePath, {
                content: data.content,
                original: data.content,
                modified: false
            });

            // Create tab
            this.createTab(filePath);

            // Switch to file
            this.switchToFile(filePath);

            // Hide welcome screen
            this.hideWelcomeScreen();

        } catch (error) {
            console.error('Failed to open file:', error);
            this.showError('Failed to open file');
        }
    }

    createTab(filePath) {
        const tabsContainer = document.getElementById('editor-tabs');
        const fileName = filePath.split('/').pop();

        const tabHTML = `
            <div class="tab-item" data-file="${filePath}">
                <span class="tab-name" title="${filePath}">${fileName}</span>
                <button class="tab-close" title="Close">×</button>
            </div>
        `;

        tabsContainer.insertAdjacentHTML('beforeend', tabHTML);
    }

    switchToFile(filePath) {
        // Update active tab
        document.querySelectorAll('.tab-item').forEach(tab => {
            tab.classList.remove('active');
            if (tab.dataset.file === filePath) {
                tab.classList.add('active');
            }
        });

        // Update current file
        this.currentFile = filePath;

        // Update editor content
        if (window.editorInstance) {
            const fileData = this.openFiles.get(filePath);
            window.editorInstance.setContent(fileData.content, this.getLanguageFromPath(filePath));
        }
    }

    handleTabClick(e) {
        const tabItem = e.target.closest('.tab-item');
        if (!tabItem) return;

        const filePath = tabItem.dataset.file;

        if (e.target.classList.contains('tab-close')) {
            e.stopPropagation();
            this.closeFile(filePath);
        } else if (filePath === 'welcome') {
            this.showWelcomeScreen();
        } else {
            this.switchToFile(filePath);
        }
    }

    closeFile(filePath) {
        if (filePath === 'welcome') return;

        const fileData = this.openFiles.get(filePath);
        if (fileData && fileData.modified) {
            if (!confirm('File has unsaved changes. Close anyway?')) {
                return;
            }
        }

        // Remove from open files
        this.openFiles.delete(filePath);

        // Remove tab
        const tab = document.querySelector(`[data-file="${filePath}"]`);
        if (tab) {
            tab.remove();
        }

        // Switch to another file or welcome
        if (this.currentFile === filePath) {
            const remainingTabs = document.querySelectorAll('.tab-item');
            if (remainingTabs.length > 0) {
                const nextTab = remainingTabs[remainingTabs.length - 1];
                const nextFile = nextTab.dataset.file;
                if (nextFile === 'welcome') {
                    this.showWelcomeScreen();
                } else {
                    this.switchToFile(nextFile);
                }
            } else {
                this.showWelcomeScreen();
            }
        }
    }

    showWelcomeScreen() {
        document.getElementById('welcome-screen').style.display = 'flex';
        document.getElementById('monaco-editor').style.display = 'none';
        document.querySelectorAll('.tab-item').forEach(tab => {
            tab.classList.remove('active');
            if (tab.dataset.file === 'welcome') {
                tab.classList.add('active');
            }
        });
        this.currentFile = null;
    }

    hideWelcomeScreen() {
        document.getElementById('welcome-screen').style.display = 'none';
        document.getElementById('monaco-editor').style.display = 'block';
    }

    getLanguageFromPath(filePath) {
        const extension = filePath.split('.').pop().toLowerCase();
        const languageMap = {
            'js': 'javascript',
            'ts': 'typescript',
            'py': 'python',
            'html': 'html',
            'css': 'css',
            'json': 'json',
            'md': 'markdown',
            'txt': 'plaintext',
            'yml': 'yaml',
            'yaml': 'yaml',
            'xml': 'xml',
            'sql': 'sql',
            'sh': 'shell',
            'php': 'php',
            'java': 'java',
            'cpp': 'cpp',
            'c': 'c'
        };
        return languageMap[extension] || 'plaintext';
    }

    async saveCurrentFile() {
        if (!this.currentFile || !window.editorInstance) {
            return;
        }

        const content = window.editorInstance.getContent();

        try {
            const response = await fetch('/api/files/write', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    path: this.currentFile,
                    content: content
                })
            });

            const data = await response.json();

            if (data.error) {
                this.showError('Failed to save file: ' + data.error);
                return;
            }

            // Update file data
            const fileData = this.openFiles.get(this.currentFile);
            fileData.content = content;
            fileData.original = content;
            fileData.modified = false;

            // Update tab
            const tab = document.querySelector(`[data-file="${this.currentFile}"]`);
            if (tab) {
                tab.classList.remove('modified');
            }

            this.showSuccess('File saved successfully');

        } catch (error) {
            console.error('Failed to save file:', error);
            this.showError('Failed to save file');
        }
    }

    async createNewFile() {
        const fileName = prompt('Enter file name:');
        if (!fileName) return;

        const content = '';

        try {
            const response = await fetch('/api/files/write', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    path: fileName,
                    content: content
                })
            });

            const data = await response.json();

            if (data.error) {
                this.showError('Failed to create file: ' + data.error);
                return;
            }

            this.loadFileTree();
            this.openFile(fileName);

        } catch (error) {
            console.error('Failed to create file:', error);
            this.showError('Failed to create file');
        }
    }

    async createNewFolder() {
        const folderName = prompt('Enter folder name:');
        if (!folderName) return;

        try {
            const response = await fetch('/api/files/create-dir', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    path: folderName
                })
            });

            const data = await response.json();

            if (data.error) {
                this.showError('Failed to create folder: ' + data.error);
                return;
            }

            this.loadFileTree();

        } catch (error) {
            console.error('Failed to create folder:', error);
            this.showError('Failed to create folder');
        }
    }

    async deleteFile(filePath) {
        if (!confirm(`Are you sure you want to delete "${filePath}"?`)) {
            return;
        }

        try {
            const response = await fetch('/api/files/delete', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    path: filePath
                })
            });

            const data = await response.json();

            if (data.error) {
                this.showError('Failed to delete: ' + data.error);
                return;
            }

            // Close file if it's open
            if (this.openFiles.has(filePath)) {
                this.closeFile(filePath);
            }

            this.loadFileTree();
            this.showSuccess('Deleted successfully');

        } catch (error) {
            console.error('Failed to delete:', error);
            this.showError('Failed to delete');
        }
    }

    async createSampleFile() {
        const sampleContent = `# Welcome to Claude AI IDE

This is a sample Python file to get you started!

def hello_world():
    """A simple hello world function"""
    print("Hello from Claude AI IDE!")
    return "Welcome to AI-powered development!"

def fibonacci(n):
    """Generate fibonacci sequence up to n"""
    if n <= 0:
        return []
    elif n == 1:
        return [0]
    elif n == 2:
        return [0, 1]

    fib = [0, 1]
    for i in range(2, n):
        fib.append(fib[i-1] + fib[i-2])
    return fib

if __name__ == "__main__":
    hello_world()
    print("Fibonacci sequence (10 numbers):")
    print(fibonacci(10))
`;

        try {
            const response = await fetch('/api/files/write', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    path: 'sample.py',
                    content: sampleContent
                })
            });

            const data = await response.json();

            if (data.error) {
                this.showError('Failed to create sample file: ' + data.error);
                return;
            }

            this.loadFileTree();
            this.openFile('sample.py');

        } catch (error) {
            console.error('Failed to create sample file:', error);
            this.showError('Failed to create sample file');
        }
    }

    toggleTerminal() {
        const terminal = document.getElementById('terminal-panel');
        this.terminalVisible = !this.terminalVisible;

        if (this.terminalVisible) {
            terminal.classList.add('show');
        } else {
            terminal.classList.remove('show');
        }

        this.handleResize();
    }

    toggleAIChat() {
        const aiSidebar = document.getElementById('ai-sidebar');
        this.aiChatVisible = !this.aiChatVisible;

        if (this.aiChatVisible) {
            aiSidebar.classList.add('show');
        } else {
            aiSidebar.classList.remove('show');
        }

        this.handleResize();
    }

    handleResize() {
        if (window.editorInstance) {
            window.editorInstance.resize();
        }
    }

    handleKeyboardShortcuts(e) {
        // Ctrl+S or Cmd+S - Save
        if ((e.ctrlKey || e.metaKey) && e.key === 's') {
            e.preventDefault();
            this.saveCurrentFile();
        }

        // Ctrl+` or Cmd+` - Toggle Terminal
        if ((e.ctrlKey || e.metaKey) && e.key === '`') {
            e.preventDefault();
            this.toggleTerminal();
        }

        // Ctrl+Shift+C or Cmd+Shift+C - Toggle AI Chat
        if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'C') {
            e.preventDefault();
            this.toggleAIChat();
        }
    }

    markFileAsModified(filePath) {
        if (this.openFiles.has(filePath)) {
            const fileData = this.openFiles.get(filePath);
            fileData.modified = true;

            const tab = document.querySelector(`[data-file="${filePath}"]`);
            if (tab) {
                tab.classList.add('modified');
            }
        }
    }

    showError(message) {
        console.error(message);
        // You could implement a toast notification system here
        alert('Error: ' + message);
    }

    showSuccess(message) {
        console.log(message);
        // You could implement a toast notification system here
        // For now, we'll just log it
    }

    showLoading(title = 'Processing...', subtitle = 'Please wait') {
        document.getElementById('loading-text').textContent = title;
        document.getElementById('loading-subtitle').textContent = subtitle;
        const modal = new bootstrap.Modal(document.getElementById('loadingModal'));
        modal.show();
    }

    hideLoading() {
        const modal = bootstrap.Modal.getInstance(document.getElementById('loadingModal'));
        if (modal) {
            modal.hide();
        }
    }

    // Added method for setting up mobile navigation
    setupMobileNavigation() {
        const toggleSidebar = document.getElementById('toggle-sidebar');
        const toggleAISidebar = document.getElementById('toggle-ai-sidebar');
        const mobileOverlay = document.getElementById('mobile-overlay');
        const sidebar = document.getElementById('file-explorer');
        const aiSidebar = document.querySelector('.ai-sidebar');

        if (toggleSidebar) {
            toggleSidebar.addEventListener('click', () => {
                this.toggleMobileSidebar('file-explorer');
            });
        }

        if (toggleAISidebar) {
            toggleAISidebar.addEventListener('click', () => {
                this.toggleMobileSidebar('ai-sidebar');
            });
        }

        if (mobileOverlay) {
            mobileOverlay.addEventListener('click', () => {
                this.closeMobileSidebars();
            });
        }

        // Close sidebars on window resize to desktop
        window.addEventListener('resize', () => {
            if (window.innerWidth >= 768) {
                this.closeMobileSidebars();
            }
        });
    }

    // Added method to toggle mobile sidebars
    toggleMobileSidebar(sidebarType) {
        const overlay = document.getElementById('mobile-overlay');
        const sidebar = document.getElementById('file-explorer');
        const aiSidebar = document.querySelector('.ai-sidebar');

        // Close other sidebar first
        if (sidebarType === 'file-explorer') {
            if (aiSidebar) aiSidebar.classList.remove('open');
            if (sidebar) {
                sidebar.classList.toggle('open');
            }
        } else {
            if (sidebar) sidebar.classList.remove('open');
            if (aiSidebar) {
                aiSidebar.classList.toggle('open');
            }
        }

        // Toggle overlay
        const isAnySidebarOpen = (sidebar && sidebar.classList.contains('open')) || 
                                (aiSidebar && aiSidebar.classList.contains('open'));

        if (overlay) {
            overlay.classList.toggle('show', isAnySidebarOpen);
        }
    }

    // Added method to close all mobile sidebars
    closeMobileSidebars() {
        const overlay = document.getElementById('mobile-overlay');
        const sidebar = document.getElementById('file-explorer');
        const aiSidebar = document.querySelector('.ai-sidebar');

        if (sidebar) sidebar.classList.remove('open');
        if (aiSidebar) aiSidebar.classList.remove('open');
        if (overlay) overlay.classList.remove('show');
    }
}

// Global IDE instance will be created by the init function
window.IDE = IDE;
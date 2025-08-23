// Monaco Editor Integration
class EditorManager {
    constructor() {
        this.editor = null;
        this.currentLanguage = 'javascript';
        this.initializeEditor();
    }

    static init() {
        window.editorInstance = new EditorManager();
        return window.editorInstance;
    }

    initializeEditor() {
        require.config({ 
            paths: { 
                'vs': 'https://unpkg.com/monaco-editor@0.44.0/min/vs' 
            } 
        });

        require(['vs/editor/editor.main'], () => {
            // Configure Monaco theme
            monaco.editor.defineTheme('claude-dark', {
                base: 'vs-dark',
                inherit: true,
                rules: [
                    { token: 'comment', foreground: '6A9955' },
                    { token: 'keyword', foreground: '569CD6' },
                    { token: 'string', foreground: 'CE9178' },
                    { token: 'number', foreground: 'B5CEA8' },
                    { token: 'regexp', foreground: 'D16969' },
                    { token: 'operator', foreground: 'D4D4D4' },
                    { token: 'namespace', foreground: '4EC9B0' },
                    { token: 'type', foreground: '4EC9B0' },
                    { token: 'struct', foreground: '4EC9B0' },
                    { token: 'class', foreground: '4EC9B0' },
                    { token: 'interface', foreground: '4EC9B0' },
                    { token: 'parameter', foreground: '9CDCFE' },
                    { token: 'variable', foreground: '9CDCFE' },
                    { token: 'function', foreground: 'DCDCAA' },
                    { token: 'method', foreground: 'DCDCAA' }
                ],
                colors: {
                    'editor.background': '#1E1E1E',
                    'editor.foreground': '#E5E7EB',
                    'editorCursor.foreground': '#F97316',
                    'editor.lineHighlightBackground': '#2A2A2A',
                    'editorLineNumber.foreground': '#858585',
                    'editorLineNumber.activeForeground': '#F97316',
                    'editor.selectionBackground': '#264F78',
                    'editor.inactiveSelectionBackground': '#3A3D41',
                    'editorIndentGuide.background': '#404040',
                    'editorIndentGuide.activeBackground': '#707070',
                    'editorWhitespace.foreground': '#404040'
                }
            });

            this.editor = monaco.editor.create(document.getElementById('monaco-editor'), {
                value: '',
                language: 'javascript',
                theme: 'claude-dark',
                automaticLayout: true,
                fontSize: 14,
                fontFamily: 'JetBrains Mono, Fira Code, Monaco, Cascadia Code, Consolas, monospace',
                lineNumbers: 'on',
                renderWhitespace: 'selection',
                selectOnLineNumbers: true,
                minimap: {
                    enabled: true
                },
                scrollBeyondLastLine: false,
                wordWrap: 'on',
                tabSize: 4,
                insertSpaces: true,
                detectIndentation: true,
                folding: true,
                bracketMatching: 'always',
                autoClosingBrackets: 'always',
                autoClosingQuotes: 'always',
                formatOnPaste: true,
                formatOnType: true,
                suggestOnTriggerCharacters: true,
                acceptSuggestionOnEnter: 'on',
                quickSuggestions: true,
                snippetSuggestions: 'top'
            });

            // Set up event listeners
            this.setupEventListeners();
            
            console.log('Monaco Editor initialized successfully');
        });
    }

    setupEventListeners() {
        if (!this.editor) return;

        // Content change listener
        this.editor.onDidChangeModelContent((e) => {
            if (window.ideInstance && window.ideInstance.currentFile) {
                window.ideInstance.markFileAsModified(window.ideInstance.currentFile);
            }
        });

        // Key bindings
        this.editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
            if (window.ideInstance) {
                window.ideInstance.saveCurrentFile();
            }
        });

        this.editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.US_BACKTICK, () => {
            if (window.ideInstance) {
                window.ideInstance.toggleTerminal();
            }
        });

        // AI assistance commands
        this.editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.KeyA, () => {
            this.requestAIAssistance();
        });

        this.editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.KeyR, () => {
            this.requestCodeReview();
        });

        // Context menu
        this.editor.addAction({
            id: 'ai-assistance',
            label: 'Ask Claude AI',
            contextMenuGroupId: 'navigation',
            contextMenuOrder: 1.5,
            run: (editor) => {
                this.requestAIAssistance();
            }
        });

        this.editor.addAction({
            id: 'code-review',
            label: 'Review with Claude',
            contextMenuGroupId: 'navigation',
            contextMenuOrder: 1.6,
            run: (editor) => {
                this.requestCodeReview();
            }
        });

        this.editor.addAction({
            id: 'format-code',
            label: 'Format Code',
            contextMenuGroupId: 'navigation',
            contextMenuOrder: 1.7,
            run: (editor) => {
                this.formatCode();
            }
        });
    }

    setContent(content, language = 'javascript') {
        if (!this.editor) return;

        this.currentLanguage = language;
        monaco.editor.setModelLanguage(this.editor.getModel(), language);
        this.editor.setValue(content);
        this.editor.focus();
    }

    getContent() {
        if (!this.editor) return '';
        return this.editor.getValue();
    }

    getSelectedText() {
        if (!this.editor) return '';
        const selection = this.editor.getSelection();
        return this.editor.getModel().getValueInRange(selection);
    }

    insertText(text) {
        if (!this.editor) return;
        
        const selection = this.editor.getSelection();
        const range = new monaco.Range(
            selection.startLineNumber,
            selection.startColumn,
            selection.endLineNumber,
            selection.endColumn
        );
        
        this.editor.executeEdits('insert-text', [{
            range: range,
            text: text
        }]);
    }

    formatCode() {
        if (!this.editor) return;
        
        this.editor.getAction('editor.action.formatDocument').run();
    }

    resize() {
        if (this.editor) {
            this.editor.layout();
        }
    }

    async requestAIAssistance() {
        const selectedText = this.getSelectedText();
        const fullCode = this.getContent();
        
        if (!selectedText && !fullCode) {
            alert('No code to analyze');
            return;
        }

        const question = prompt('What would you like to ask Claude about this code?');
        if (!question) return;

        const codeToAnalyze = selectedText || fullCode;
        
        if (window.aiChatInstance) {
            window.aiChatInstance.requestCodeAssistance(codeToAnalyze, question, this.currentLanguage);
        }
    }

    async requestCodeReview() {
        const selectedText = this.getSelectedText();
        const fullCode = this.getContent();
        
        if (!selectedText && !fullCode) {
            alert('No code to review');
            return;
        }

        const codeToReview = selectedText || fullCode;
        
        if (window.aiChatInstance) {
            window.aiChatInstance.requestCodeReview(codeToReview, this.currentLanguage);
        }
    }

    getCurrentLanguage() {
        return this.currentLanguage;
    }

    getCurrentCursorPosition() {
        if (!this.editor) return null;
        return this.editor.getPosition();
    }

    jumpToLine(lineNumber) {
        if (!this.editor) return;
        
        this.editor.setPosition({ lineNumber, column: 1 });
        this.editor.revealLineInCenter(lineNumber);
        this.editor.focus();
    }

    highlightRange(startLine, startColumn, endLine, endColumn) {
        if (!this.editor) return;
        
        const range = new monaco.Range(startLine, startColumn, endLine, endColumn);
        this.editor.setSelection(range);
        this.editor.revealRangeInCenter(range);
    }

    addErrorMarker(lineNumber, message) {
        if (!this.editor) return;
        
        const model = this.editor.getModel();
        monaco.editor.setModelMarkers(model, 'error', [{
            startLineNumber: lineNumber,
            startColumn: 1,
            endLineNumber: lineNumber,
            endColumn: model.getLineMaxColumn(lineNumber),
            message: message,
            severity: monaco.MarkerSeverity.Error
        }]);
    }

    clearErrorMarkers() {
        if (!this.editor) return;
        
        const model = this.editor.getModel();
        monaco.editor.setModelMarkers(model, 'error', []);
    }

    // Language-specific helpers
    getSupportedLanguages() {
        return [
            'javascript', 'typescript', 'python', 'html', 'css', 'json',
            'markdown', 'yaml', 'xml', 'sql', 'shell', 'php', 'java',
            'cpp', 'c', 'csharp', 'go', 'rust', 'ruby', 'swift'
        ];
    }

    getLanguageFeatures(language) {
        const features = {
            javascript: { 
                hasSnippets: true, 
                hasFormatting: true, 
                hasIntelliSense: true,
                commonExtensions: ['.js', '.mjs']
            },
            typescript: { 
                hasSnippets: true, 
                hasFormatting: true, 
                hasIntelliSense: true,
                commonExtensions: ['.ts', '.tsx']
            },
            python: { 
                hasSnippets: true, 
                hasFormatting: true, 
                hasIntelliSense: true,
                commonExtensions: ['.py', '.pyw']
            },
            html: { 
                hasSnippets: true, 
                hasFormatting: true, 
                hasIntelliSense: true,
                commonExtensions: ['.html', '.htm']
            },
            css: { 
                hasSnippets: true, 
                hasFormatting: true, 
                hasIntelliSense: true,
                commonExtensions: ['.css', '.scss', '.sass']
            }
        };
        
        return features[language] || { 
            hasSnippets: false, 
            hasFormatting: false, 
            hasIntelliSense: false,
            commonExtensions: []
        };
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', function() {
    // Small delay to ensure Monaco loader is ready
    setTimeout(() => {
        EditorManager.init();
    }, 100);
});

// Global editor instance will be created by the init function
window.EditorManager = EditorManager;

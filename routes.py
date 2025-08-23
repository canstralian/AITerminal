from flask import render_template, request, jsonify
from app import app
from claude_service import claude_service
from file_service import file_service
from models import ChatHistory, FileHistory, Project
from app import db

@app.route('/')
def index():
    """Main IDE interface"""
    return render_template('index.html')

@app.route('/api/files')
def list_files():
    """List files in workspace"""
    directory = request.args.get('dir', '')
    return jsonify(file_service.list_files(directory))

@app.route('/api/files/read')
def read_file():
    """Read file content"""
    file_path = request.args.get('path', '')
    if not file_path:
        return jsonify({"error": "File path required"}), 400
    
    return jsonify(file_service.read_file(file_path))

@app.route('/api/files/write', methods=['POST'])
def write_file():
    """Write file content"""
    data = request.get_json()
    if not data or 'path' not in data or 'content' not in data:
        return jsonify({"error": "Path and content required"}), 400
    
    result = file_service.write_file(data['path'], data['content'])
    
    # Save to history
    try:
        history = FileHistory(
            file_path=data['path'],
            content=data['content']
        )
        db.session.add(history)
        db.session.commit()
    except Exception as e:
        app.logger.warning(f"Failed to save file history: {e}")
    
    return jsonify(result)

@app.route('/api/files/create-dir', methods=['POST'])
def create_directory():
    """Create directory"""
    data = request.get_json()
    if not data or 'path' not in data:
        return jsonify({"error": "Directory path required"}), 400
    
    return jsonify(file_service.create_directory(data['path']))

@app.route('/api/files/delete', methods=['POST'])
def delete_file():
    """Delete file or directory"""
    data = request.get_json()
    if not data or 'path' not in data:
        return jsonify({"error": "File path required"}), 400
    
    return jsonify(file_service.delete_file(data['path']))

@app.route('/api/ai/chat', methods=['POST'])
def ai_chat():
    """Chat with Claude AI"""
    data = request.get_json()
    if not data or 'message' not in data:
        return jsonify({"error": "Message required"}), 400
    
    message = data['message']
    context = data.get('context', '')
    
    result = claude_service.chat(message, context)
    
    # Save to history if successful
    if 'response' in result:
        try:
            history = ChatHistory(
                message=message,
                response=result['response']
            )
            db.session.add(history)
            db.session.commit()
        except Exception as e:
            app.logger.warning(f"Failed to save chat history: {e}")
    
    return jsonify(result)

@app.route('/api/ai/code-assist', methods=['POST'])
def code_assistance():
    """Get coding assistance from Claude"""
    data = request.get_json()
    if not data or 'code' not in data or 'question' not in data:
        return jsonify({"error": "Code and question required"}), 400
    
    code = data['code']
    question = data['question']
    language = data.get('language', 'python')
    
    return jsonify(claude_service.get_code_assistance(code, question, language))

@app.route('/api/ai/review', methods=['POST'])
def code_review():
    """Get code review from Claude"""
    data = request.get_json()
    if not data or 'code' not in data:
        return jsonify({"error": "Code required"}), 400
    
    code = data['code']
    language = data.get('language', 'python')
    
    return jsonify(claude_service.review_code(code, language))

@app.route('/api/ai/debug', methods=['POST'])
def debug_code():
    """Get debugging help from Claude"""
    data = request.get_json()
    if not data or 'code' not in data or 'error' not in data:
        return jsonify({"error": "Code and error message required"}), 400
    
    code = data['code']
    error_message = data['error']
    language = data.get('language', 'python')
    
    return jsonify(claude_service.debug_code(code, error_message, language))

@app.route('/api/chat-history')
def get_chat_history():
    """Get recent chat history"""
    limit = request.args.get('limit', 10, type=int)
    
    try:
        history = ChatHistory.query.order_by(ChatHistory.timestamp.desc()).limit(limit).all()
        return jsonify({
            "history": [
                {
                    "id": h.id,
                    "message": h.message,
                    "response": h.response,
                    "timestamp": h.timestamp.isoformat()
                }
                for h in reversed(history)
            ]
        })
    except Exception as e:
        return jsonify({"error": f"Failed to get chat history: {str(e)}"}), 500

@app.route('/api/status')
def api_status():
    """Get API status"""
    return jsonify({
        "claude_available": claude_service.is_available(),
        "model": claude_service.model,
        "workspace_root": file_service.workspace_root
    })

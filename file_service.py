import os
import json
from pathlib import Path

class FileService:
    def __init__(self, workspace_root="workspace"):
        self.workspace_root = workspace_root
        # Ensure workspace directory exists
        os.makedirs(self.workspace_root, exist_ok=True)
    
    def get_safe_path(self, file_path):
        """Get a safe path within the workspace"""
        # Remove any leading slashes and resolve path
        clean_path = file_path.lstrip('/')
        full_path = os.path.join(self.workspace_root, clean_path)
        
        # Ensure the path is within workspace (security check)
        try:
            real_path = os.path.realpath(full_path)
            real_workspace = os.path.realpath(self.workspace_root)
            if not real_path.startswith(real_workspace):
                raise ValueError("Path outside workspace not allowed")
            return full_path
        except:
            raise ValueError("Invalid file path")
    
    def list_files(self, directory=""):
        """List files and directories in workspace"""
        try:
            if directory:
                target_dir = self.get_safe_path(directory)
            else:
                target_dir = self.workspace_root
            
            if not os.path.exists(target_dir):
                return {"error": "Directory not found"}
            
            items = []
            for item in os.listdir(target_dir):
                item_path = os.path.join(target_dir, item)
                relative_path = os.path.relpath(item_path, self.workspace_root)
                
                items.append({
                    "name": item,
                    "path": relative_path,
                    "type": "directory" if os.path.isdir(item_path) else "file",
                    "size": os.path.getsize(item_path) if os.path.isfile(item_path) else None
                })
            
            # Sort: directories first, then files, both alphabetically
            items.sort(key=lambda x: (x["type"] == "file", x["name"].lower()))
            
            return {"files": items}
            
        except Exception as e:
            return {"error": f"Failed to list files: {str(e)}"}
    
    def read_file(self, file_path):
        """Read file content"""
        try:
            full_path = self.get_safe_path(file_path)
            
            if not os.path.exists(full_path):
                return {"error": "File not found"}
            
            if os.path.isdir(full_path):
                return {"error": "Path is a directory, not a file"}
            
            # Try to read as text, fallback to binary indication
            try:
                with open(full_path, 'r', encoding='utf-8') as f:
                    content = f.read()
                return {"content": content}
            except UnicodeDecodeError:
                return {"error": "File appears to be binary and cannot be displayed as text"}
                
        except Exception as e:
            return {"error": f"Failed to read file: {str(e)}"}
    
    def write_file(self, file_path, content):
        """Write content to file"""
        try:
            full_path = self.get_safe_path(file_path)
            
            # Create directory if it doesn't exist
            os.makedirs(os.path.dirname(full_path), exist_ok=True)
            
            with open(full_path, 'w', encoding='utf-8') as f:
                f.write(content)
            
            return {"success": True, "message": "File saved successfully"}
            
        except Exception as e:
            return {"error": f"Failed to write file: {str(e)}"}
    
    def create_directory(self, dir_path):
        """Create a directory"""
        try:
            full_path = self.get_safe_path(dir_path)
            os.makedirs(full_path, exist_ok=True)
            return {"success": True, "message": "Directory created successfully"}
            
        except Exception as e:
            return {"error": f"Failed to create directory: {str(e)}"}
    
    def delete_file(self, file_path):
        """Delete a file or directory"""
        try:
            full_path = self.get_safe_path(file_path)
            
            if not os.path.exists(full_path):
                return {"error": "File or directory not found"}
            
            if os.path.isdir(full_path):
                # Remove directory and all contents
                import shutil
                shutil.rmtree(full_path)
                return {"success": True, "message": "Directory deleted successfully"}
            else:
                os.remove(full_path)
                return {"success": True, "message": "File deleted successfully"}
                
        except Exception as e:
            return {"error": f"Failed to delete: {str(e)}"}

# Global service instance
file_service = FileService()

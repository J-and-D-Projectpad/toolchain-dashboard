# =============================================================================
# ToolChain Dashboard Setup Script
# Automatische Erstellung der kompletten Projektstruktur (Frontend + Backend)
# =============================================================================

param(
    [string]$ProjectPath = ".",
    [switch]$Force
)

Write-Host ""
Write-Host "🌐 ToolChain Dashboard - Projekt Setup" -ForegroundColor Cyan
Write-Host "=============================================" -ForegroundColor Cyan
Write-Host ""

$ErrorActionPreference = "Stop"

# Basis-Verzeichnis bestimmen
$baseDir = Resolve-Path $ProjectPath
Write-Host "Basis-Verzeichnis: $baseDir" -ForegroundColor Yellow

# Prüfen ob Node.js installiert ist
try {
    $nodeVersion = node --version
    Write-Host "[OK] Node.js gefunden: $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "[FEHLER] Node.js nicht gefunden! Bitte installieren Sie Node.js: https://nodejs.org" -ForegroundColor Red
    exit 1
}

# Prüfen ob npm installiert ist
try {
    $npmVersion = npm --version
    Write-Host "[OK] npm gefunden: v$npmVersion" -ForegroundColor Green
} catch {
    Write-Host "[FEHLER] npm nicht gefunden!" -ForegroundColor Red
    exit 1
}

Write-Host ""

# =============================================================================
# Helper Function: Write file without BOM
# =============================================================================
function Write-FileWithoutBOM {
    param(
        [string]$Content,
        [string]$Path
    )

    # Erstelle Verzeichnis falls es nicht existiert
    $directory = [System.IO.Path]::GetDirectoryName($Path)
    if (-not (Test-Path $directory)) {
        New-Item -ItemType Directory -Path $directory -Force | Out-Null
    }

    # Verwende .NET FileStream für präzise Kontrolle über Encoding
    $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
    [System.IO.File]::WriteAllText($Path, $Content, $utf8NoBom)
}

# =============================================================================
# Verzeichnisstruktur erstellen
# =============================================================================

Write-Host "Erstelle Verzeichnisstruktur..." -ForegroundColor Magenta

$directories = @(
    # Frontend Struktur
    "frontend",
    "frontend\public",
    "frontend\src",
    "frontend\src\components",
    "frontend\src\components\dashboard",
    "frontend\src\components\toolchain",
    "frontend\src\components\ui",
    "frontend\src\views",
    "frontend\src\stores",
    "frontend\src\utils",
    "frontend\src\assets",
    "frontend\src\assets\styles",
    "frontend\src\assets\images",
    
    # Backend Struktur
    "backend",
    "backend\src",
    "backend\src\api",
    "backend\src\services",
    "backend\src\models",
    "backend\src\utils",
    "backend\tests",
    
    # Gemeinsame Daten
    "data",
    "data\exports",
    "data\imports",
    "data\templates",
    "data\toolchains",
    
    # Dokumentation
    "docs",
    "docs\api",
    "docs\setup"
)

foreach ($dir in $directories) {
    $fullPath = Join-Path $baseDir $dir
    if (-not (Test-Path $fullPath)) {
        New-Item -ItemType Directory -Path $fullPath -Force | Out-Null
        Write-Host "  [OK] $dir" -ForegroundColor Green
    } else {
        Write-Host "  [EXISTS] $dir" -ForegroundColor Yellow
    }
}

Write-Host ""

# =============================================================================
# Frontend package.json erstellen
# =============================================================================

Write-Host "Erstelle Frontend package.json..." -ForegroundColor Magenta

$frontendPackageJson = @'
{
  "name": "toolchain-dashboard-frontend",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "description": "ToolChain Dashboard Frontend - Vue.js Application",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "lint": "eslint . --ext .vue,.js,.jsx,.cjs,.mjs --fix --ignore-path .gitignore"
  },
  "dependencies": {
    "vue": "^3.4.21",
    "vue-router": "^4.3.0",
    "pinia": "^2.1.7",
    "@headlessui/vue": "^1.7.19",
    "@heroicons/vue": "^2.1.1",
    "chart.js": "^4.4.0",
    "vue-chartjs": "^5.3.0",
    "jspdf": "^2.5.1",
    "xlsx": "^0.18.5",
    "vue-draggable-plus": "^0.2.5",
    "axios": "^1.6.7"
  },
  "devDependencies": {
    "@vitejs/plugin-vue": "^5.0.4",
    "vite": "^5.2.0",
    "tailwindcss": "^3.4.1",
    "autoprefixer": "^10.4.18",
    "postcss": "^8.4.35",
    "eslint": "^8.57.0",
    "eslint-plugin-vue": "^9.23.0"
  }
}
'@

$frontendPackageJsonPath = Join-Path $baseDir "frontend\package.json"
Write-FileWithoutBOM -Content $frontendPackageJson -Path $frontendPackageJsonPath
Write-Host "  [OK] Frontend package.json erstellt" -ForegroundColor Green

# =============================================================================
# Backend package.json erstellen
# =============================================================================

Write-Host "Erstelle Backend package.json..." -ForegroundColor Magenta

$backendPackageJson = @'
{
  "name": "toolchain-dashboard-backend",
  "version": "1.0.0",
  "description": "ToolChain Dashboard Backend - Python FastAPI",
  "main": "src/main.py",
  "scripts": {
    "start": "python src/main.py",
    "dev": "uvicorn src.main:app --reload --host 0.0.0.0 --port 8000",
    "test": "pytest tests/",
    "install": "pip install -r requirements.txt"
  },
  "keywords": ["dashboard", "toolchain", "management", "api"],
  "author": "Business School Tool Development Team",
  "license": "MIT"
}
'@

$backendPackageJsonPath = Join-Path $baseDir "backend\package.json"
Write-FileWithoutBOM -Content $backendPackageJson -Path $backendPackageJsonPath
Write-Host "  [OK] Backend package.json erstellt" -ForegroundColor Green

# =============================================================================
# Python requirements.txt erstellen
# =============================================================================

Write-Host "Erstelle requirements.txt..." -ForegroundColor Magenta

$requirementsTxt = @'
# FastAPI Framework
fastapi==0.109.0
uvicorn==0.27.0

# Database
sqlalchemy==2.0.25
alembic==1.13.1

# Data Processing
pandas==2.2.0
openpyxl==3.1.2
xlsxwriter==3.1.9

# File Handling
python-multipart==0.0.6
aiofiles==23.2.0

# CORS
fastapi-cors==0.0.6

# Validation
pydantic==2.5.3
pydantic-settings==2.1.0

# Testing
pytest==8.0.0
pytest-asyncio==0.23.5

# Development
python-dotenv==1.0.1
'@

$requirementsPath = Join-Path $baseDir "backend\requirements.txt"
Write-FileWithoutBOM -Content $requirementsTxt -Path $requirementsPath
Write-Host "  [OK] requirements.txt erstellt" -ForegroundColor Green

# =============================================================================
# Frontend Vite Konfiguration
# =============================================================================

Write-Host "Erstelle Frontend vite.config.js..." -ForegroundColor Magenta

$viteConfig = @'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  server: {
    port: 5173,
    open: true,
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
        secure: false
      }
    }
  },
  build: {
    outDir: '../dist',
    assetsDir: 'assets'
  }
})
'@

$toolchainStorePath = Join-Path $baseDir "frontend\src\stores\toolchain.js"
Write-FileWithoutBOM -Content $toolchainStore -Path $toolchainStorePath
Write-Host "  [OK] toolchain.js Store erstellt" -ForegroundColor Green

# =============================================================================
# Backend Python Dateien erstellen
# =============================================================================

Write-Host "Erstelle Backend Python Dateien..." -ForegroundColor Magenta

# main.py
$mainPy = @'
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import uvicorn
import os

# Import API routes
from api.tools import router as tools_router
from api.toolchains import router as toolchains_router
from api.documents import router as documents_router

app = FastAPI(
    title="ToolChain Dashboard API",
    description="Backend API für das ToolChain Dashboard",
    version="1.0.0"
)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],  # Frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# API Routes
app.include_router(tools_router, prefix="/api/tools", tags=["tools"])
app.include_router(toolchains_router, prefix="/api/toolchains", tags=["toolchains"])
app.include_router(documents_router, prefix="/api/documents", tags=["documents"])

# Serve static files (Frontend build)
if os.path.exists("../dist"):
    app.mount("/", StaticFiles(directory="../dist", html=True), name="static")

@app.get("/api/health")
async def health_check():
    return {"status": "healthy", "message": "ToolChain Dashboard API is running"}

if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True
    )
'@

$mainPyPath = Join-Path $baseDir "backend\src\main.py"
Write-FileWithoutBOM -Content $mainPy -Path $mainPyPath
Write-Host "  [OK] main.py erstellt" -ForegroundColor Green

# API Router für Tools
$toolsApi = @'
from fastapi import APIRouter, HTTPException
from typing import List
from models.tool import Tool, ToolCreate
from services.tool_service import ToolService

router = APIRouter()
tool_service = ToolService()

@router.get("/", response_model=List[Tool])
async def get_tools():
    """Alle verfügbaren Tools abrufen"""
    return await tool_service.get_all_tools()

@router.post("/", response_model=Tool)
async def create_tool(tool: ToolCreate):
    """Neues Tool erstellen"""
    return await tool_service.create_tool(tool)

@router.get("/{tool_id}", response_model=Tool)
async def get_tool(tool_id: str):
    """Einzelnes Tool abrufen"""
    tool = await tool_service.get_tool_by_id(tool_id)
    if not tool:
        raise HTTPException(status_code=404, detail="Tool nicht gefunden")
    return tool

@router.put("/{tool_id}", response_model=Tool)
async def update_tool(tool_id: str, tool: ToolCreate):
    """Tool aktualisieren"""
    updated_tool = await tool_service.update_tool(tool_id, tool)
    if not updated_tool:
        raise HTTPException(status_code=404, detail="Tool nicht gefunden")
    return updated_tool

@router.delete("/{tool_id}")
async def delete_tool(tool_id: str):
    """Tool löschen"""
    success = await tool_service.delete_tool(tool_id)
    if not success:
        raise HTTPException(status_code=404, detail="Tool nicht gefunden")
    return {"message": "Tool erfolgreich gelöscht"}
'@

$toolsApiPath = Join-Path $baseDir "backend\src\api\tools.py"
Write-FileWithoutBOM -Content $toolsApi -Path $toolsApiPath
Write-Host "  [OK] tools.py API erstellt" -ForegroundColor Green

# API Router für ToolChains
$toolchainsApi = @'
from fastapi import APIRouter, HTTPException
from typing import List
from models.toolchain import ToolChain, ToolChainCreate
from services.toolchain_service import ToolChainService

router = APIRouter()
toolchain_service = ToolChainService()

@router.get("/", response_model=List[ToolChain])
async def get_toolchains():
    """Alle ToolChains abrufen"""
    return await toolchain_service.get_all_toolchains()

@router.post("/", response_model=ToolChain)
async def create_toolchain(toolchain: ToolChainCreate):
    """Neue ToolChain erstellen"""
    return await toolchain_service.create_toolchain(toolchain)

@router.get("/{toolchain_id}", response_model=ToolChain)
async def get_toolchain(toolchain_id: str):
    """Einzelne ToolChain abrufen"""
    toolchain = await toolchain_service.get_toolchain_by_id(toolchain_id)
    if not toolchain:
        raise HTTPException(status_code=404, detail="ToolChain nicht gefunden")
    return toolchain

@router.put("/{toolchain_id}", response_model=ToolChain)
async def update_toolchain(toolchain_id: str, toolchain: ToolChainCreate):
    """ToolChain aktualisieren"""
    updated_toolchain = await toolchain_service.update_toolchain(toolchain_id, toolchain)
    if not updated_toolchain:
        raise HTTPException(status_code=404, detail="ToolChain nicht gefunden")
    return updated_toolchain

@router.delete("/{toolchain_id}")
async def delete_toolchain(toolchain_id: str):
    """ToolChain löschen"""
    success = await toolchain_service.delete_toolchain(toolchain_id)
    if not success:
        raise HTTPException(status_code=404, detail="ToolChain nicht gefunden")
    return {"message": "ToolChain erfolgreich gelöscht"}
'@

$toolchainsApiPath = Join-Path $baseDir "backend\src\api\toolchains.py"
Write-FileWithoutBOM -Content $toolchainsApi -Path $toolchainsApiPath
Write-Host "  [OK] toolchains.py API erstellt" -ForegroundColor Green

# API Router für Documents
$documentsApi = @'
from fastapi import APIRouter, HTTPException, UploadFile, File
from typing import List
import json
import os

router = APIRouter()

@router.post("/upload")
async def upload_document(file: UploadFile = File(...)):
    """Dokument hochladen"""
    try:
        # Dateipfad erstellen
        upload_dir = "../../data/imports"
        os.makedirs(upload_dir, exist_ok=True)
        file_path = os.path.join(upload_dir, file.filename)
        
        # Datei speichern
        with open(file_path, "wb") as buffer:
            content = await file.read()
            buffer.write(content)
        
        return {
            "filename": file.filename,
            "size": len(content),
            "path": file_path,
            "message": "Datei erfolgreich hochgeladen"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Fehler beim Hochladen: {str(e)}")

@router.get("/")
async def list_documents():
    """Alle Dokumente auflisten"""
    try:
        import_dir = "../../data/imports"
        export_dir = "../../data/exports"
        
        documents = []
        
        # Import Dateien
        if os.path.exists(import_dir):
            for filename in os.listdir(import_dir):
                file_path = os.path.join(import_dir, filename)
                if os.path.isfile(file_path):
                    documents.append({
                        "filename": filename,
                        "type": "import",
                        "path": file_path,
                        "size": os.path.getsize(file_path)
                    })
        
        # Export Dateien
        if os.path.exists(export_dir):
            for filename in os.listdir(export_dir):
                file_path = os.path.join(export_dir, filename)
                if os.path.isfile(file_path):
                    documents.append({
                        "filename": filename,
                        "type": "export",
                        "path": file_path,
                        "size": os.path.getsize(file_path)
                    })
        
        return documents
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Fehler beim Laden der Dokumente: {str(e)}")

@router.get("/export/{format}")
async def export_data(format: str):
    """Daten exportieren (json/excel)"""
    if format not in ["json", "excel"]:
        raise HTTPException(status_code=400, detail="Ungültiges Format. Nur 'json' oder 'excel' erlaubt.")
    
    # TODO: Implement export logic
    return {"message": f"Export als {format} wird implementiert"}
'@

$documentsApiPath = Join-Path $baseDir "backend\src\api\documents.py"
Write-FileWithoutBOM -Content $documentsApi -Path $documentsApiPath
Write-Host "  [OK] documents.py API erstellt" -ForegroundColor Green

# =============================================================================
# Backend Models erstellen
# =============================================================================

Write-Host "Erstelle Backend Models..." -ForegroundColor Magenta

# Tool Model
$toolModel = @'
from pydantic import BaseModel
from typing import List, Optional, Dict
from datetime import datetime

class ToolBase(BaseModel):
    name: str
    description: str
    category: str  # "normative", "strategic", "operative"
    input_formats: List[str]  # ["json", "excel", "csv"]
    output_formats: List[str]
    learning_week: Optional[int] = None
    available: bool = True

class ToolCreate(ToolBase):
    pass

class Tool(ToolBase):
    id: str
    created_at: datetime
    updated_at: Optional[datetime] = None
    usage_count: int = 0
    
    class Config:
        from_attributes = True
'@

$toolModelPath = Join-Path $baseDir "backend\src\models\tool.py"
Write-FileWithoutBOM -Content $toolModel -Path $toolModelPath
Write-Host "  [OK] tool.py Model erstellt" -ForegroundColor Green

# ToolChain Model
$toolchainModel = @'
from pydantic import BaseModel
from typing import List, Optional, Dict
from datetime import datetime

class ToolChainNode(BaseModel):
    tool_id: str
    position: Dict[str, float]  # {"x": 100, "y": 200}
    config: Dict = {}

class ToolChainConnection(BaseModel):
    source_tool_id: str
    target_tool_id: str
    output_input_mapping: Dict[str, str] = {}

class ToolChainBase(BaseModel):
    name: str
    description: str
    nodes: List[ToolChainNode]
    connections: List[ToolChainConnection]
    tags: List[str] = []

class ToolChainCreate(ToolChainBase):
    pass

class ToolChain(ToolChainBase):
    id: str
    created_at: datetime
    updated_at: Optional[datetime] = None
    last_used: Optional[datetime] = None
    usage_count: int = 0
    
    class Config:
        from_attributes = True
'@

$toolchainModelPath = Join-Path $baseDir "backend\src\models\toolchain.py"
Write-FileWithoutBOM -Content $toolchainModel -Path $toolchainModelPath
Write-Host "  [OK] toolchain.py Model erstellt" -ForegroundColor Green

# =============================================================================
# Backend Services erstellen
# =============================================================================

Write-Host "Erstelle Backend Services..." -ForegroundColor Magenta

# Tool Service
$toolService = @'
from typing import List, Optional
from models.tool import Tool, ToolCreate
import json
import os
from datetime import datetime

class ToolService:
    def __init__(self):
        self.data_file = "../../data/tools.json"
        self.tools = self._load_tools()
    
    def _load_tools(self) -> List[Tool]:
        """Tools aus JSON-Datei laden"""
        if os.path.exists(self.data_file):
            try:
                with open(self.data_file, 'r', encoding='utf-8') as f:
                    data = json.load(f)
                    return [Tool(**tool) for tool in data]
            except Exception as e:
                print(f"Fehler beim Laden der Tools: {e}")
                return self._get_default_tools()
        else:
            return self._get_default_tools()
    
    def _save_tools(self):
        """Tools in JSON-Datei speichern"""
        os.makedirs(os.path.dirname(self.data_file), exist_ok=True)
        with open(self.data_file, 'w', encoding='utf-8') as f:
            json.dump([tool.dict() for tool in self.tools], f, indent=2, ensure_ascii=False)
    
    def _get_default_tools(self) -> List[Tool]:
        """Standard-Tools erstellen"""
        default_tools = [
            {
                "id": "beachhead-selector",
                "name": "Beachhead Market Selector",
                "description": "Identifizierung des optimalen Einstiegsmarkts",
                "category": "strategic",
                "input_formats": ["json"],
                "output_formats": ["json", "excel", "pdf"],
                "learning_week": 3,
                "available": True,
                "created_at": datetime.now(),
                "usage_count": 0
            },
            {
                "id": "swot-analysis",
                "name": "SWOT Analysis",
                "description": "Stärken-Schwächen-Chancen-Risiken Analyse",
                "category": "strategic",
                "input_formats": ["json"],
                "output_formats": ["json", "excel"],
                "learning_week": 2,
                "available": True,
                "created_at": datetime.now(),
                "usage_count": 0
            }
        ]
        return [Tool(**tool) for tool in default_tools]
    
    async def get_all_tools(self) -> List[Tool]:
        """Alle Tools abrufen"""
        return self.tools
    
    async def get_tool_by_id(self, tool_id: str) -> Optional[Tool]:
        """Tool nach ID suchen"""
        return next((tool for tool in self.tools if tool.id == tool_id), None)
    
    async def create_tool(self, tool_data: ToolCreate) -> Tool:
        """Neues Tool erstellen"""
        new_tool = Tool(
            id=f"tool-{len(self.tools) + 1}",
            created_at=datetime.now(),
            **tool_data.dict()
        )
        self.tools.append(new_tool)
        self._save_tools()
        return new_tool
    
    async def update_tool(self, tool_id: str, tool_data: ToolCreate) -> Optional[Tool]:
        """Tool aktualisieren"""
        tool = await self.get_tool_by_id(tool_id)
        if tool:
            for key, value in tool_data.dict().items():
                setattr(tool, key, value)
            tool.updated_at = datetime.now()
            self._save_tools()
            return tool
        return None
    
    async def delete_tool(self, tool_id: str) -> bool:
        """Tool löschen"""
        tool = await self.get_tool_by_id(tool_id)
        if tool:
            self.tools.remove(tool)
            self._save_tools()
            return True
        return False
'@

$toolServicePath = Join-Path $baseDir "backend\src\services\tool_service.py"
Write-FileWithoutBOM -Content $toolService -Path $toolServicePath
Write-Host "  [OK] tool_service.py erstellt" -ForegroundColor Green

# ToolChain Service
$toolchainService = @'
from typing import List, Optional
from models.toolchain import ToolChain, ToolChainCreate
import json
import os
from datetime import datetime

class ToolChainService:
    def __init__(self):
        self.data_file = "../../data/toolchains.json"
        self.toolchains = self._load_toolchains()
    
    def _load_toolchains(self) -> List[ToolChain]:
        """ToolChains aus JSON-Datei laden"""
        if os.path.exists(self.data_file):
            try:
                with open(self.data_file, 'r', encoding='utf-8') as f:
                    data = json.load(f)
                    return [ToolChain(**tc) for tc in data]
            except Exception as e:
                print(f"Fehler beim Laden der ToolChains: {e}")
                return []
        else:
            return []
    
    def _save_toolchains(self):
        """ToolChains in JSON-Datei speichern"""
        os.makedirs(os.path.dirname(self.data_file), exist_ok=True)
        with open(self.data_file, 'w', encoding='utf-8') as f:
            json.dump([tc.dict() for tc in self.toolchains], f, indent=2, ensure_ascii=False)
    
    async def get_all_toolchains(self) -> List[ToolChain]:
        """Alle ToolChains abrufen"""
        return self.toolchains
    
    async def get_toolchain_by_id(self, toolchain_id: str) -> Optional[ToolChain]:
        """ToolChain nach ID suchen"""
        return next((tc for tc in self.toolchains if tc.id == toolchain_id), None)
    
    async def create_toolchain(self, toolchain_data: ToolChainCreate) -> ToolChain:
        """Neue ToolChain erstellen"""
        new_toolchain = ToolChain(
            id=f"toolchain-{len(self.toolchains) + 1}",
            created_at=datetime.now(),
            **toolchain_data.dict()
        )
        self.toolchains.append(new_toolchain)
        self._save_toolchains()
        return new_toolchain
    
    async def update_toolchain(self, toolchain_id: str, toolchain_data: ToolChainCreate) -> Optional[ToolChain]:
        """ToolChain aktualisieren"""
        toolchain = await self.get_toolchain_by_id(toolchain_id)
        if toolchain:
            for key, value in toolchain_data.dict().items():
                setattr(toolchain, key, value)
            toolchain.updated_at = datetime.now()
            self._save_toolchains()
            return toolchain
        return None
    
    async def delete_toolchain(self, toolchain_id: str) -> bool:
        """ToolChain löschen"""
        toolchain = await self.get_toolchain_by_id(toolchain_id)
        if toolchain:
            self.toolchains.remove(toolchain)
            self._save_toolchains()
            return True
        return False
'@

$toolchainServicePath = Join-Path $baseDir "backend\src\services\toolchain_service.py"
Write-FileWithoutBOM -Content $toolchainService -Path $toolchainServicePath
Write-Host "  [OK] toolchain_service.py erstellt" -ForegroundColor Green

# =============================================================================
# Konfigurationsdateien erstellen
# =============================================================================

Write-Host "Erstelle Konfigurationsdateien..." -ForegroundColor Magenta

# .env Beispiel
$envExample = @'
# Development Configuration
DEBUG=true
API_HOST=localhost
API_PORT=8000

# Database (falls später benötigt)
DATABASE_URL=sqlite:///toolchain.db

# CORS Settings
CORS_ORIGINS=["http://localhost:5173", "http://127.0.0.1:5173"]

# File Upload Settings
MAX_FILE_SIZE=10485760  # 10MB
UPLOAD_DIR=../data/imports
EXPORT_DIR=../data/exports
'@

$envExamplePath = Join-Path $baseDir "backend\.env.example"
Write-FileWithoutBOM -Content $envExample -Path $envExamplePath
Write-Host "  [OK] .env.example erstellt" -ForegroundColor Green

# .gitignore
$gitignore = @'
# Dependencies
node_modules/
__pycache__/
*.pyc
*.pyo
*.pyd
.Python
env/
venv/
.venv/

# IDE
.vscode/
.idea/
*.swp
*.swo

# Build outputs
dist/
build/
*.egg-info/

# Environment files
.env
.env.local
.env.development.local
.env.test.local
.env.production.local

# Data files
/data/*.json
/data/imports/*
/data/exports/*
!/data/.gitkeep

# Logs
logs/
*.log
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# OS generated files
.DS_Store
.DS_Store?
._*
.Spotlight-V100
.Trashes
ehthumbs.db
Thumbs.db
'@

$gitignorePath = Join-Path $baseDir ".gitignore"
Write-FileWithoutBOM -Content $gitignore -Path $gitignorePath
Write-Host "  [OK] .gitignore erstellt" -ForegroundColor Green

# README.md
$readme = @'
# 🌐 ToolChain Dashboard

Ein zentrales Dashboard zur Verwaltung und Verknüpfung von digitalen Management-Tools für Business Schools.

## 📋 Features

- **Tool Library**: Übersicht über verfügbare Management-Tools
- **ToolChain Builder**: Drag & Drop Interface zum Erstellen von Workflows
- **Document Viewer**: Import/Export von JSON, Excel und PDF Dateien
- **Portfolio**: Dokumentation des Lernfortschritts

## 🚀 Quick Start

### Frontend (Vue.js)
```bash
cd frontend
npm install
npm run dev
```

### Backend (Python FastAPI)
```bash
cd backend
pip install -r requirements.txt
python src/main.py
```

## 📁 Projektstruktur

```
📦 ToolChain-Dashboard/
├── 📁 frontend/          # Vue.js Frontend
├── 📁 backend/           # Python FastAPI Backend
├── 📁 data/              # JSON Dateien & Uploads
└── 📁 docs/              # Dokumentation
```

## 🛠 Technologien

- **Frontend**: Vue.js 3, Vite, TailwindCSS, Pinia
- **Backend**: Python FastAPI, Uvicorn
- **Data**: JSON, Excel, PDF

## 📖 Entwicklung

1. Repository klonen
2. Setup-Skript ausführen: `.\Setup-ToolChain-Dashboard.ps1`
3. Frontend und Backend separat starten (siehe Quick Start)

## 📄 Lizenz

MIT License
'@

$readmePath = Join-Path $baseDir "README.md"
Write-FileWithoutBOM -Content $readme -Path $readmePath
Write-Host "  [OK] README.md erstellt" -ForegroundColor Green

# =============================================================================
# Leere Dateien für .gitkeep erstellen
# =============================================================================

$gitkeepDirs = @(
    "data\imports",
    "data\exports",
    "data\templates",
    "data\toolchains"
)

foreach ($dir in $gitkeepDirs) {
    $gitkeepPath = Join-Path $baseDir "$dir\.gitkeep"
    Write-FileWithoutBOM -Content "" -Path $gitkeepPath
}

Write-Host "  [OK] .gitkeep Dateien erstellt" -ForegroundColor Green

# =============================================================================
# Setup abgeschlossen
# =============================================================================

Write-Host ""
Write-Host "🎉 SETUP ABGESCHLOSSEN!" -ForegroundColor Green
Write-Host "=========================" -ForegroundColor Green
Write-Host ""
Write-Host "Nächste Schritte:" -ForegroundColor Yellow
Write-Host "1. Frontend: cd frontend && npm install && npm run dev" -ForegroundColor Cyan
Write-Host "2. Backend:  cd backend && pip install -r requirements.txt && python src/main.py" -ForegroundColor Cyan
Write-Host ""
Write-Host "URLs:" -ForegroundColor Yellow
Write-Host "- Frontend: http://localhost:5173" -ForegroundColor Cyan
Write-Host "- Backend:  http://localhost:8000" -ForegroundColor Cyan
Write-Host "- API Docs: http://localhost:8000/docs" -ForegroundColor Cyan
Write-Host ""

$viteConfigPath = Join-Path $baseDir "frontend\vite.config.js"
Write-FileWithoutBOM -Content $viteConfig -Path $viteConfigPath
Write-Host "  [OK] vite.config.js erstellt" -ForegroundColor Green

# =============================================================================
# Tailwind CSS Konfiguration
# =============================================================================

Write-Host "Erstelle tailwind.config.js..." -ForegroundColor Magenta

$tailwindConfig = @'
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#eff6ff',
          100: '#dbeafe',
          200: '#bfdbfe',
          300: '#93c5fd',
          400: '#60a5fa',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
          800: '#1e40af',
          900: '#1e3a8a'
        },
        dashboard: {
          50: '#f8fafc',
          100: '#f1f5f9',
          200: '#e2e8f0',
          300: '#cbd5e1',
          400: '#94a3b8',
          500: '#64748b',
          600: '#475569',
          700: '#334155',
          800: '#1e293b',
          900: '#0f172a'
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif']
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-out',
        'slide-up': 'slideUp 0.3s ease-out'
      }
    },
  },
  plugins: [],
}
'@

$tailwindConfigPath = Join-Path $baseDir "frontend\tailwind.config.js"
Write-FileWithoutBOM -Content $tailwindConfig -Path $tailwindConfigPath
Write-Host "  [OK] tailwind.config.js erstellt" -ForegroundColor Green

# =============================================================================
# PostCSS Konfiguration
# =============================================================================

$postcssConfig = @'
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
}
'@

$postcssConfigPath = Join-Path $baseDir "frontend\postcss.config.js"
Write-FileWithoutBOM -Content $postcssConfig -Path $postcssConfigPath
Write-Host "  [OK] postcss.config.js erstellt" -ForegroundColor Green

# =============================================================================
# Frontend HTML Template
# =============================================================================

Write-Host "Erstelle index.html..." -ForegroundColor Magenta

$indexHtml = @'
<!DOCTYPE html>
<html lang="de">
  <head>
    <meta charset="UTF-8">
    <link rel="icon" href="/favicon.ico">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>🌐 ToolChain Dashboard</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet">
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.js"></script>
  </body>
</html>
'@

$indexHtmlPath = Join-Path $baseDir "frontend\index.html"
Write-FileWithoutBOM -Content $indexHtml -Path $indexHtmlPath
Write-Host "  [OK] index.html erstellt" -ForegroundColor Green

# =============================================================================
# Frontend Main CSS
# =============================================================================

Write-Host "Erstelle main.css..." -ForegroundColor Magenta

$mainCss = @'
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  * {
    border-color: theme('colors.gray.200');
  }
  body {
    @apply bg-gray-50 text-gray-900 font-sans;
  }
}

@layer components {
  .btn-primary {
    @apply bg-primary-600 hover:bg-primary-700 text-white font-medium py-2.5 px-4 rounded-lg transition-all duration-200 shadow-sm hover:shadow-md;
  }

  .btn-secondary {
    @apply bg-white hover:bg-gray-50 text-gray-700 font-medium py-2.5 px-4 rounded-lg border border-gray-300 transition-all duration-200 shadow-sm hover:shadow-md;
  }

  .btn-outline {
    @apply border-2 border-primary-600 text-primary-600 hover:bg-primary-50 font-medium py-2.5 px-4 rounded-lg transition-all duration-200;
  }

  .card {
    @apply bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow duration-200;
  }

  .tool-node {
    @apply bg-white border-2 border-gray-200 rounded-lg p-4 shadow-sm hover:shadow-md transition-all cursor-move;
  }

  .tool-node.active {
    @apply border-primary-500 bg-primary-50;
  }

  .canvas-area {
    @apply min-h-96 bg-gray-100 border-2 border-dashed border-gray-300 rounded-lg;
  }

  .drop-zone {
    @apply border-primary-400 bg-primary-50;
  }
}

/* Drag & Drop Styles */
.dragging {
  @apply opacity-50 transform rotate-2;
}

.drop-target {
  @apply ring-2 ring-primary-400 ring-opacity-50;
}

/* ToolChain Connector Lines */
.connector-line {
  stroke: theme('colors.gray.400');
  stroke-width: 2;
  fill: none;
  marker-end: url(#arrowhead);
}

/* Animations */
@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes slideUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.fade-in {
  animation: fadeIn 0.3s ease-out;
}

.slide-up {
  animation: slideUp 0.3s ease-out;
}
'@

$mainCssPath = Join-Path $baseDir "frontend\src\assets\styles\main.css"
Write-FileWithoutBOM -Content $mainCss -Path $mainCssPath
Write-Host "  [OK] main.css erstellt" -ForegroundColor Green

# =============================================================================
# Frontend Vue.js Dateien erstellen
# =============================================================================

Write-Host "Erstelle Frontend Vue.js Dateien..." -ForegroundColor Magenta

# main.js
$mainJs = @'
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import router from './router.js'
import App from './App.vue'
import './assets/styles/main.css'

const app = createApp(App)

app.use(createPinia())
app.use(router)

app.mount('#app')
'@

$mainJsPath = Join-Path $baseDir "frontend\src\main.js"
Write-FileWithoutBOM -Content $mainJs -Path $mainJsPath
Write-Host "  [OK] main.js erstellt" -ForegroundColor Green

# App.vue
$appVue = @'
<template>
  <div id="app" class="min-h-screen bg-gray-50">
    <AppLayout>
      <router-view />
    </AppLayout>
  </div>
</template>

<script setup>
import AppLayout from './components/AppLayout.vue'
</script>
'@

$appVuePath = Join-Path $baseDir "frontend\src\App.vue"
Write-FileWithoutBOM -Content $appVue -Path $appVuePath
Write-Host "  [OK] App.vue erstellt" -ForegroundColor Green

# router.js
$routerJs = @'
import { createRouter, createWebHistory } from 'vue-router'
import DashboardView from './views/DashboardView.vue'
import ToolLibraryView from './views/ToolLibraryView.vue'
import ToolChainBuilderView from './views/ToolChainBuilderView.vue'
import DocumentViewerView from './views/DocumentViewerView.vue'
import PortfolioView from './views/PortfolioView.vue'

const routes = [
  {
    path: '/',
    name: 'dashboard',
    component: DashboardView
  },
  {
    path: '/tools',
    name: 'tools',
    component: ToolLibraryView
  },
  {
    path: '/builder',
    name: 'builder',
    component: ToolChainBuilderView
  },
  {
    path: '/documents',
    name: 'documents',
    component: DocumentViewerView
  },
  {
    path: '/portfolio',
    name: 'portfolio',
    component: PortfolioView
  }
]

export default createRouter({
  history: createWebHistory(),
  routes
})
'@

$routerJsPath = Join-Path $baseDir "frontend\src\router.js"
Write-FileWithoutBOM -Content $routerJs -Path $routerJsPath
Write-Host "  [OK] router.js erstellt" -ForegroundColor Green

# =============================================================================
# Frontend Components erstellen
# =============================================================================

Write-Host "Erstelle Frontend Components..." -ForegroundColor Magenta

# AppLayout.vue
$appLayoutVue = @'
<template>
  <div class="min-h-screen bg-gray-50">
    <header class="bg-white shadow-sm border-b border-gray-200">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex justify-between h-16 items-center">
          <div class="flex items-center">
            <h1 class="text-xl font-semibold text-gray-900">
              🌐 ToolChain Dashboard
            </h1>
          </div>
          <nav class="flex space-x-6">
            <router-link
              to="/"
              class="nav-link"
              :class="{ 'active': $route.name === 'dashboard' }"
            >
              Dashboard
            </router-link>
            <router-link
              to="/tools"
              class="nav-link"
              :class="{ 'active': $route.name === 'tools' }"
            >
              Tool Library
            </router-link>
            <router-link
              to="/builder"
              class="nav-link"
              :class="{ 'active': $route.name === 'builder' }"
            >
              ToolChain Builder
            </router-link>
            <router-link
              to="/documents"
              class="nav-link"
              :class="{ 'active': $route.name === 'documents' }"
            >
              Documents
            </router-link>
            <router-link
              to="/portfolio"
              class="nav-link"
              :class="{ 'active': $route.name === 'portfolio' }"
            >
              Portfolio
            </router-link>
          </nav>
        </div>
      </div>
    </header>

    <main class="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
      <slot />
    </main>
  </div>
</template>

<script setup>
import { useRoute } from 'vue-router'
const route = useRoute()
</script>

<style scoped>
.nav-link {
  @apply text-gray-600 hover:text-gray-900 px-3 py-2 rounded-md text-sm font-medium transition-colors;
}

.nav-link.active {
  @apply text-primary-600 bg-primary-50;
}
</style>
'@

$appLayoutPath = Join-Path $baseDir "frontend\src\components\AppLayout.vue"
Write-FileWithoutBOM -Content $appLayoutVue -Path $appLayoutPath
Write-Host "  [OK] AppLayout.vue erstellt" -ForegroundColor Green

# =============================================================================
# Frontend Views erstellen
# =============================================================================

Write-Host "Erstelle Frontend Views..." -ForegroundColor Magenta

# DashboardView.vue
$dashboardViewVue = @'
<template>
  <div class="space-y-8">
    <!-- Hero Section -->
    <div class="text-center">
      <h2 class="text-4xl font-bold text-gray-900 mb-4">🌐 ToolChain Dashboard</h2>
      <p class="text-xl text-gray-600 max-w-3xl mx-auto">
        Verwalten Sie Ihre Management-Tools, erstellen Sie individuelle Workflows und dokumentieren Sie Ihren Lernfortschritt
      </p>
    </div>

    <!-- Quick Actions -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      <div class="card text-center">
        <div class="text-3xl mb-4">📚</div>
        <h3 class="text-lg font-semibold mb-2">Tool Library</h3>
        <p class="text-gray-600 text-sm mb-4">Verfügbare Management-Tools durchsuchen</p>
        <router-link to="/tools" class="btn-primary">Erkunden</router-link>
      </div>

      <div class="card text-center">
        <div class="text-3xl mb-4">🔧</div>
        <h3 class="text-lg font-semibold mb-2">ToolChain Builder</h3>
        <p class="text-gray-600 text-sm mb-4">Individuelle Workflows erstellen</p>
        <router-link to="/builder" class="btn-primary">Erstellen</router-link>
      </div>

      <div class="card text-center">
        <div class="text-3xl mb-4">📄</div>
        <h3 class="text-lg font-semibold mb-2">Dokumente</h3>
        <p class="text-gray-600 text-sm mb-4">Input/Output Dateien verwalten</p>
        <router-link to="/documents" class="btn-secondary">Verwalten</router-link>
      </div>

      <div class="card text-center">
        <div class="text-3xl mb-4">📊</div>
        <h3 class="text-lg font-semibold mb-2">Portfolio</h3>
        <p class="text-gray-600 text-sm mb-4">Lernfortschritt dokumentieren</p>
        <router-link to="/portfolio" class="btn-secondary">Anzeigen</router-link>
      </div>
    </div>

    <!-- Recent Activity -->
    <div class="card">
      <h3 class="text-lg font-semibold mb-4">Letzte Aktivitäten</h3>
      <div class="space-y-3">
        <div class="flex items-center justify-between py-2 border-b border-gray-100">
          <span class="text-sm text-gray-600">Noch keine Aktivitäten</span>
          <span class="text-xs text-gray-400">--</span>
        </div>
      </div>
    </div>

    <!-- Getting Started -->
    <div class="bg-primary-50 border border-primary-200 rounded-lg p-6">
      <h3 class="text-lg font-semibold text-primary-900 mb-3">Erste Schritte</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
        <div>
          <strong class="text-primary-900">1. Tools erkunden:</strong>
          <p class="text-primary-700">Schauen Sie sich die verfügbaren Management-Tools an</p>
        </div>
        <div>
          <strong class="text-primary-900">2. Workflow erstellen:</strong>
          <p class="text-primary-700">Verbinden Sie Tools zu einem sinnvollen Ablauf</p>
        </div>
        <div>
          <strong class="text-primary-900">3. Daten verwalten:</strong>
          <p class="text-primary-700">Importieren und exportieren Sie JSON/Excel Dateien</p>
        </div>
        <div>
          <strong class="text-primary-900">4. Portfolio pflegen:</strong>
          <p class="text-primary-700">Dokumentieren Sie Ihren Lernfortschritt</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
// Dashboard logic here
</script>
'@

$dashboardViewPath = Join-Path $baseDir "frontend\src\views\DashboardView.vue"
Write-FileWithoutBOM -Content $dashboardViewVue -Path $dashboardViewPath
Write-Host "  [OK] DashboardView.vue erstellt" -ForegroundColor Green

# Placeholder Views erstellen
$placeholderViews = @{
    "ToolLibraryView" = "Tool Library - Verfügbare Management-Tools"
    "ToolChainBuilderView" = "ToolChain Builder - Workflows erstellen"
    "DocumentViewerView" = "Document Viewer - Dateien verwalten"
    "PortfolioView" = "Portfolio - Lernfortschritt dokumentieren"
}

foreach ($viewName in $placeholderViews.Keys) {
    $viewContent = @"
<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between">
      <h2 class="text-2xl font-bold text-gray-900">$($placeholderViews[$viewName])</h2>
    </div>

    <div class="card">
      <div class="text-center py-12">
        <div class="text-6xl mb-4">🚧</div>
        <h3 class="text-xl font-semibold mb-2">In Entwicklung</h3>
        <p class="text-gray-600">Diese Seite wird noch implementiert.</p>
        <p class="text-sm text-gray-500 mt-2">Komponente: $viewName</p>
      </div>
    </div>
  </div>
</template>

<script setup>
// $viewName logic here
</script>
"@

    $viewPath = Join-Path $baseDir "frontend\src\views\$viewName.vue"
    Write-FileWithoutBOM -Content $viewContent -Path $viewPath
    Write-Host "  [OK] $viewName.vue erstellt" -ForegroundColor Green
}

# =============================================================================
# Frontend Pinia Store erstellen
# =============================================================================

Write-Host "Erstelle Frontend Stores..." -ForegroundColor Magenta

$toolchainStore = @'
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useToolChainStore = defineStore('toolchain', () => {
  // State
  const tools = ref([])
  const toolchains = ref([])
  const documents = ref([])
  const portfolioEntries = ref([])

  // Computed
  const availableTools = computed(() => {
    return tools.value.filter(tool => tool.available)
  })

  const recentToolchains = computed(() => {
    return [...toolchains.value]
      .sort((a, b) => new Date(b.lastModified) - new Date(a.lastModified))
      .slice(0, 5)
  })

  // Actions
  const addTool = (tool) => {
    const newTool = {
      id: Date.now().toString(),
      ...tool,
      createdAt: new Date().toISOString()
    }
    tools.value.push(newTool)
    return newTool
  }

  const addToolchain = (toolchain) => {
    const newToolchain = {
      id: Date.now().toString(),
      ...toolchain,
      createdAt: new Date().toISOString(),
      lastModified: new Date().toISOString()
    }
    toolchains.value.push(newToolchain)
    return newToolchain
  }

  const updateToolchain = (id, updates) => {
    const index = toolchains.value.findIndex(tc => tc.id === id)
    if (index !== -1) {
      toolchains.value[index] = {
        ...toolchains.value[index],
        ...updates,
        lastModified: new Date().toISOString()
      }
    }
  }

  const exportToJSON = () => {
    return {
      tools: tools.value,
      toolchains: toolchains.value,
      documents: documents.value,
      portfolioEntries: portfolioEntries.value,
      exportDate: new Date().toISOString()
    }
  }

  const importFromJSON = (data) => {
    if (data.tools) tools.value = data.tools
    if (data.toolchains) toolchains.value = data.toolchains
    if (data.documents) documents.value = data.documents
    if (data.portfolioEntries) portfolioEntries.value = data.portfolioEntries
  }

  return {
    // State
    tools,
    toolchains,
    documents,
    portfolioEntries,
    // Computed
    availableTools,
    recentToolchains,
    // Actions
    addTool,
    addToolchain,
    updateToolchain,
    exportToJSON,
    importFromJSON
  }
})
'@

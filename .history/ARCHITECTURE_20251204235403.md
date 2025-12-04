# Architecture Overview

## System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Billion Desktop App                        │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌────────────────┐                  ┌────────────────┐     │
│  │   Renderer     │    IPC Bridge    │  Main Process  │     │
│  │   (UI Layer)   │ ←──────────────→ │  (Node.js)     │     │
│  │                │                  │                 │     │
│  │  - HTML/CSS    │                  │  - ModuleMgr   │     │
│  │  - JavaScript  │                  │  - Services    │     │
│  │  - Event       │                  │  - IPC Handler │     │
│  │    Handlers    │                  │                 │     │
│  └────────────────┘                  └────────────────┘     │
│                                              │               │
│                                              ↓               │
│                          ┌──────────────────────────────┐   │
│                          │     Data Layer               │   │
│                          ├──────────────────────────────┤   │
│                          │  • modules.json              │   │
│                          │  • {id}.json (offline data)  │   │
│                          │  • {id}.xlsx (Excel files)   │   │
│                          │  • sync-configs.json         │   │
│                          └──────────────────────────────┘   │
│                                                               │
└─────────────────────────────────────────────────────────────┘
                                    │
                    ┌───────────────┴───────────────┐
                    │                               │
                    ↓                               ↓
           ┌─────────────────┐           ┌─────────────────┐
           │   REST APIs     │           │  Local Storage  │
           │  (Online Mode)  │           │ (Offline Mode)  │
           └─────────────────┘           └─────────────────┘
```

## Component Details

### Main Process (src/main/)

**main.js** - Entry point and IPC handlers

- Creates application window
- Initializes all services
- Handles IPC communication from renderer
- Routes requests to appropriate services

**preload.js** - Security bridge

- Exposes safe IPC methods to renderer
- Context isolation for security
- Type-safe API for renderer

**modules/ModuleManager.js** - Module lifecycle

- CRUD operations for modules
- Configuration management
- File system operations
- Module validation

**services/OnlineService.js** - REST API integration

- Axios-based HTTP client
- Metadata extraction from API responses
- CRUD operations via REST
- Header and authentication management
- Error handling

**services/OfflineService.js** - Local storage

- JSON file operations
- Excel file read/write (using xlsx library)
- Bidirectional JSON ↔ Excel sync
- Schema management
- Custom field addition

**services/SyncService.js** - Data synchronization

- Field mapping detection (Levenshtein algorithm)
- Bidirectional sync execution
- Delta sync (timestamp-based)
- Conflict resolution
- Sync history tracking

### Renderer Process (src/renderer/)

**index.html** - UI structure

- Modular layout (header, sidebar, content)
- Modal dialogs for forms
- Responsive design
- Semantic HTML

**styles.css** - Styling

- Modern gradient design
- Responsive layout
- Modal animations
- Table styling
- Form controls

**app.js** - UI logic

- Event handling
- State management
- API calls via IPC
- DOM manipulation
- Form validation

## Data Flow

### Creating a Module

```
User Input → Renderer
    ↓
  IPC Call (create-module)
    ↓
Main Process → ModuleManager
    ↓
File System (modules.json)
    ↓
Response → Renderer
    ↓
UI Update
```

### CRUD Operation (Online)

```
User Action → Renderer
    ↓
  IPC Call (online-create-record)
    ↓
Main Process → OnlineService
    ↓
REST API (POST /items)
    ↓
Response → OnlineService
    ↓
Main Process → Renderer
    ↓
Table Refresh
```

### CRUD Operation (Offline)

```
User Action → Renderer
    ↓
  IPC Call (offline-create-record)
    ↓
Main Process → OfflineService
    ↓
┌──────────────────┐
│ Update JSON file │
│ Update Excel file │
└──────────────────┘
    ↓
Response → Renderer
    ↓
Table Refresh
```

### Sync Operation

```
User Triggers Sync → Renderer
    ↓
  IPC Call (execute-sync)
    ↓
Main Process → SyncService
    ↓
┌────────────────────────────┐
│ 1. Fetch source data       │
│ 2. Fetch target data       │
│ 3. Compare & map records   │
│ 4. Apply changes           │
│ 5. Handle bidirectional    │
└────────────────────────────┘
    ↓
Response → Renderer
    ↓
Show Sync Results
```

## Key Algorithms

### Field Mapping Detection

Uses Levenshtein distance to calculate similarity between field names:

1. Normalize field names (lowercase, remove special chars)
2. Calculate edit distance
3. Convert to similarity score (0-1)
4. Auto-map if similarity > 0.9
5. Suggest if similarity > 0.7

### Delta Sync

1. Compare `updatedAt` timestamps
2. Source newer than target? → Update
3. Target record missing? → Create
4. For bidirectional: Repeat in reverse
5. Use "last write wins" for conflicts

### Metadata Extraction

1. Fetch sample data from API
2. Get first record (or single object)
3. Iterate through keys
4. Detect type from value
5. Generate label from field name
6. Store as module metadata

## Security Considerations

- **Context Isolation**: Renderer has no direct access to Node.js
- **Preload Script**: Only exposes whitelisted APIs
- **No eval()**: No dynamic code execution
- **Input Validation**: All user inputs validated
- **API Headers**: Stored locally, not transmitted except to configured APIs

## Performance Optimizations

- **Lazy Loading**: Modules load data only when selected
- **Caching**: OnlineService caches API responses
- **Batch Operations**: Excel operations batched
- **Async/Await**: Non-blocking I/O operations
- **Delta Sync**: Only syncs changed records

## Extension Points

Want to extend the app? Here are the key areas:

1. **Add new field types**: Modify OfflineService.getDefaultValue()
2. **Custom sync logic**: Extend SyncService.needsUpdate()
3. **New storage formats**: Add service similar to OfflineService
4. **Advanced mapping**: Enhance SyncService.calculateSimilarity()
5. **Export formats**: Add methods to OfflineService

## File System Structure

```
%APPDATA%/priyank-shelf/data/
├── modules.json              # Module definitions
├── sync-configs.json         # Sync configurations
├── {module-id-1}.json        # Offline module data
├── {module-id-1}.xlsx        # Offline module Excel
├── {module-id-2}.json
├── {module-id-2}.xlsx
└── ...
```

## Technology Stack

- **Electron**: v28.x - Desktop application framework
- **Node.js**: v16+ - JavaScript runtime
- **Axios**: v1.6.x - HTTP client
- **XLSX**: v0.18.x - Excel file processing
- **UUID**: v9.x - Unique ID generation
- **Pure JavaScript**: No framework overhead for renderer

## Build & Distribution

The app can be packaged using electron-builder:

```powershell
npm run build
```

Outputs to `dist/` folder with platform-specific installers.

---

This architecture provides flexibility, security, and extensibility while maintaining simplicity.

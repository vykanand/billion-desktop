# Billion Desktop - Universal CRUD Desktop Application

A powerful Electron-based desktop application that provides flexible CRUD (Create, Read, Update, Delete) operations with support for both online REST APIs and offline local storage using Excel files.

## 🌟 Features

### Dual Mode Operation

- **Online Mode**: Connect to REST APIs and perform CRUD operations
- **Offline Mode**: Work with local Excel files and JSON database
- Seamless switching between modes per module

### Online Mode Capabilities

- Configure custom REST API endpoints (GET, POST, PUT, DELETE)
- Automatic metadata detection from API responses
- Dynamic table generation based on API schema
- Custom headers support (authentication, content-type, etc.)
- Configurable ID field mapping

### Offline Mode Capabilities

- Local JSON database for fast access
- Excel file integration for easy data management
- Bidirectional sync between JSON and Excel
- Works completely offline without internet

### Advanced Features

- **Multiple Modules**: Create unlimited modules, each with its own configuration
- **Dynamic Field Extension**: Add custom fields to any module on-the-fly
- **Mapping & Sync**: Automatically detect and map fields between online and offline modules
- **Bidirectional Sync**: Sync data between online APIs and local Excel files
- **Delta Sync**: Only sync changed records based on timestamps
- **Custom Field Mapping**: Manual adjustment of auto-detected field mappings
- **🌐 Web Server**: Access the app from mobile devices on the same network with QR code support!

## 📦 Installation

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn

### Setup

1. Clone or extract the project to your desired location

2. Install dependencies:

```powershell
cd c:\dev\priyank-shelf
npm install
```

3. Run the application:

```powershell
npm start
```

For development with DevTools:

```powershell
npm run dev
```

## 🚀 Quick Start Guide

### Creating an Online Module

1. Click "**+ New Module**" button
2. Enter a module name (e.g., "Products")
3. Select "**Online (REST API)**" mode
4. Configure API endpoints:
   - List API: `https://api.example.com/products`
   - Create API: `https://api.example.com/products`
   - Update API: `https://api.example.com/products/{id}`
   - Delete API: `https://api.example.com/products/{id}`
5. Add headers if needed (JSON format):
   ```json
   {
     "Authorization": "Bearer your-token-here",
     "Content-Type": "application/json"
   }
   ```
6. Click "**Fetch Metadata**" to automatically detect fields
7. Save the module

### Creating an Offline Module

1. Click "**+ New Module**" button
2. Enter a module name (e.g., "Customers")
3. Select "**Offline (Local Excel/JSON)**" mode
4. Save the module
5. JSON and Excel files are created automatically

### Adding Records

1. Select a module from the sidebar
2. Click "**+ Add Record**"
3. Fill in the form fields
4. Click "**Save Record**"

### Adding Custom Fields (Offline Modules)

1. Select an offline module
2. Click "**+ Add Field**"
3. Enter field name and select type
4. The field is added to all records and the Excel sheet

### Setting Up Sync

1. Click "**🔄 Sync Manager**"
2. Switch to "**Create New Sync**" tab
3. Select source and target modules
4. Click "**Detect Field Mappings**"
5. Review and adjust field mappings
6. Check "**Bidirectional Sync**" if needed
7. Save the sync configuration
8. Execute sync anytime from the sync list

### Using Web Server (Mobile Access)

1. Click "**🌐 Start Server**" button in the top-right
2. A modal will appear with:
   - Server URL (e.g., `http://192.168.1.100:3456`)
   - QR Code for easy mobile access
3. On your mobile device (same WiFi):
   - Scan the QR code with your camera, OR
   - Open a browser and type the URL
4. Access the full app interface on your mobile device!
5. Click "Stop Server" when done

📱 **See [WEB_SERVER_GUIDE.md](WEB_SERVER_GUIDE.md) for detailed instructions**

## 📁 Project Structure

```
priyank-shelf/
├── src/
│   ├── main/                    # Main process (Node.js/Electron)
│   │   ├── main.js             # Entry point, IPC handlers
│   │   ├── preload.js          # Secure IPC bridge
│   │   ├── modules/
│   │   │   └── ModuleManager.js # Module CRUD operations
│   │   └── services/
│   │       ├── OnlineService.js # REST API integration
│   │       ├── OfflineService.js # Local storage & Excel
│   │       └── SyncService.js   # Sync & mapping logic
│   └── renderer/                # Renderer process (UI)
│       ├── index.html          # Main UI
│       ├── styles.css          # Styling
│       └── app.js              # UI logic & event handlers
├── package.json
└── README.md
```

## 🔧 Configuration

### Data Storage Location

Data is stored in your user's application data directory:

- **Windows**: `%APPDATA%\priyank-shelf\data\`
- **macOS**: `~/Library/Application Support/priyank-shelf/data/`
- **Linux**: `~/.config/priyank-shelf/data/`

### Files Created

For each module:

- **modules.json**: Module configurations
- **{module-id}.json**: Local data storage (offline modules)
- **{module-id}.xlsx**: Excel file (offline modules)
- **sync-configs.json**: Sync configurations

## 💡 Use Cases

### Example 1: Online Inventory Management

- Connect to your company's REST API
- View, add, update, delete inventory items
- Real-time sync with backend database

### Example 2: Offline Customer Database

- Maintain customer records in Excel
- Full CRUD operations without internet
- Export/import via Excel files

### Example 3: Hybrid Sync Workflow

1. Create online module for API data
2. Create offline module for local backups
3. Set up bidirectional sync
4. Work offline, sync when online
5. Automatic conflict resolution via timestamps

### Example 4: Data Migration

- Map fields between different systems
- Sync data from old API to new format
- Transform data structure during sync

## 🔐 API Configuration Examples

### RESTful API with Bearer Token

```json
{
  "apiEndpoints": {
    "list": "https://api.example.com/v1/users",
    "create": "https://api.example.com/v1/users",
    "update": "https://api.example.com/v1/users/{id}",
    "delete": "https://api.example.com/v1/users/{id}"
  },
  "headers": {
    "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "Content-Type": "application/json"
  },
  "idField": "id"
}
```

### Basic Authentication

```json
{
  "headers": {
    "Authorization": "Basic dXNlcm5hbWU6cGFzc3dvcmQ=",
    "Content-Type": "application/json"
  }
}
```

### Custom API Key

```json
{
  "headers": {
    "X-API-Key": "your-api-key-here",
    "Content-Type": "application/json"
  }
}
```

## 🛠 Technical Details

### Technologies Used

- **Electron**: Desktop application framework
- **Node.js**: Backend runtime
- **Axios**: HTTP client for API calls
- **XLSX**: Excel file processing
- **UUID**: Unique ID generation

### Sync Algorithm

1. Fetch data from source and target
2. Create lookup maps using ID or first mapped field
3. For each source record:
   - Check if exists in target
   - Compare timestamps (delta sync)
   - Update if newer, create if missing
4. For bidirectional sync, repeat from target to source
5. Handle conflicts using "last write wins" strategy

### Field Mapping

- Uses Levenshtein distance algorithm
- Calculates similarity score (0-1)
- Auto-maps fields with >0.9 similarity
- Suggests fields with >0.7 similarity
- Manual adjustment available

## 🐛 Troubleshooting

### Module not loading data

- Check API endpoints are correct
- Verify authentication headers
- Check network connectivity
- Open DevTools (npm run dev) to see errors

### Excel file not updating

- Ensure no other program has the file open
- Check file permissions
- Verify data directory exists

### Sync not working

- Verify both modules have data
- Check field mappings are correct
- Ensure ID fields are properly mapped
- Check sync configuration timestamps

## 🔄 Building for Distribution

To build the application for distribution:

```powershell
npm run build
```

This creates an installer in the `dist/` directory.

## 📝 License

MIT License - Feel free to use and modify as needed.

## 🤝 Contributing

This is a custom project. Feel free to fork and adapt for your needs.

## 📮 Support

For issues or questions, please check the code comments or modify as needed for your use case.

---

**Built with ❤️ using Electron**

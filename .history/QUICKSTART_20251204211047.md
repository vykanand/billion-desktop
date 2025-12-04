# Quick Start Guide

## Running the Application

### Start in Normal Mode

```powershell
npm start
```

### Start in Development Mode (with DevTools)

```powershell
npm run dev
```

## First Steps

### 1. Create Your First Module

**Option A: Online Module (REST API)**

1. Click "**+ New Module**"
2. Name it (e.g., "Products")
3. Select "Online (REST API)"
4. Enter your API endpoints:
   - List: GET endpoint to fetch all records
   - Create: POST endpoint to create new record
   - Update: PUT endpoint with {id} placeholder
   - Delete: DELETE endpoint with {id} placeholder
5. Add authentication headers if needed
6. Click "**Fetch Metadata**" to auto-detect fields
7. Save

**Option B: Offline Module (Excel/JSON)**

1. Click "**+ New Module**"
2. Name it (e.g., "Customers")
3. Select "Offline (Local Excel/JSON)"
4. Save - files are created automatically

### 2. Add Some Records

1. Select your module from the sidebar
2. Click "**+ Add Record**"
3. Fill in the form
4. Save
5. Repeat to add more records

### 3. Test CRUD Operations

- **Create**: Use the "+ Add Record" button
- **Read**: Data displays automatically in the table
- **Update**: Click "Edit" on any row
- **Delete**: Click "Delete" on any row

### 4. Add Custom Fields (Offline Only)

1. Select an offline module
2. Click "**+ Add Field**"
3. Enter field name and type
4. The field is added to all existing records and Excel

### 5. Set Up Sync Between Modules

1. Create two modules (one online, one offline)
2. Add some data to one of them
3. Click "**🔄 Sync Manager**"
4. Go to "Create New Sync" tab
5. Select source and target modules
6. Click "**Detect Field Mappings**"
7. Review the auto-detected mappings
8. Check "Bidirectional" if you want two-way sync
9. Save the sync configuration
10. Go to "Sync Configurations" tab
11. Click "**Sync Now**" to execute

## Testing with Free APIs

Want to test immediately? Use these free test APIs:

### JSONPlaceholder Posts

```
List: https://jsonplaceholder.typicode.com/posts
Create: https://jsonplaceholder.typicode.com/posts
Update: https://jsonplaceholder.typicode.com/posts/{id}
Delete: https://jsonplaceholder.typicode.com/posts/{id}
Headers: {}
```

### ReqRes Users

```
List: https://reqres.in/api/users
Create: https://reqres.in/api/users
Update: https://reqres.in/api/users/{id}
Delete: https://reqres.in/api/users/{id}
Headers: {}
```

## Common Workflows

### Workflow 1: API Data Explorer

1. Create online module with your API
2. Fetch metadata
3. Browse and edit data through the UI
4. All changes go directly to your API

### Workflow 2: Offline Data Management

1. Create offline module
2. Add records through the UI
3. Open the Excel file to bulk edit
4. Refresh in the app to see changes

### Workflow 3: API Backup to Excel

1. Create online module (source)
2. Create offline module (target)
3. Set up sync from online to offline
4. Run sync regularly to backup API data

### Workflow 4: Work Offline, Sync Online

1. Create offline module for local work
2. Create online module for API
3. Set up bidirectional sync
4. Work offline, sync when online

### Workflow 5: Mobile Access (NEW! 🌐)

1. Click "**🌐 Start Server**" button in desktop app
2. A modal appears with QR code and URL
3. On your phone (same WiFi):
   - Scan QR code with camera, OR
   - Type URL in browser
4. Access full app from your mobile device!
5. Create, edit, delete records on mobile
6. All changes sync to desktop instantly

**See WEB_SERVER_GUIDE.md for detailed instructions**

## Tips

- **Excel Files**: Located in `%APPDATA%\priyank-shelf\data\`
- **DevTools**: Press F12 or run `npm run dev` to see console logs
- **Sync Timing**: Delta sync uses updatedAt timestamps
- **Field Names**: Use consistent naming for better auto-mapping
- **Bidirectional**: Be careful with bidirectional sync to avoid conflicts

## Troubleshooting

**Module not loading?**

- Check console for errors (F12)
- Verify API endpoints are correct
- Check authentication headers

**Sync not working?**

- Ensure both modules have data
- Check field mappings are correct
- Verify ID fields are mapped

**Excel file locked?**

- Close Excel if you have the file open
- The app needs exclusive access to write

## Next Steps

1. Create multiple modules for different data sources
2. Set up sync configurations for data flow
3. Add custom fields as your needs grow
4. Use Excel for bulk operations
5. Build your own workflows!

---

Need more help? Check README.md and EXAMPLES.md

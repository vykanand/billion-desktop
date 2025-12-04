# Web Server Flow Diagram

## Complete Request Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                    DESKTOP APPLICATION                          │
│                                                                 │
│  ┌──────────────┐         ┌──────────────┐                    │
│  │   Renderer   │   IPC   │     Main     │                    │
│  │   Process    │◄───────►│   Process    │                    │
│  │              │         │              │                    │
│  │ • UI/HTML    │         │ • Services   │                    │
│  │ • app.js     │         │ • IPC        │                    │
│  │ • Styles     │         │ • File I/O   │                    │
│  └──────┬───────┘         └──────┬───────┘                    │
│         │                        │                             │
│         │ Click "Start Server"   │                             │
│         │───────────────────────►│                             │
│         │                        │                             │
│         │                 ┌──────▼────────┐                   │
│         │                 │ WebServerSvc  │                   │
│         │                 │               │                   │
│         │                 │ • Express     │                   │
│         │                 │ • IP Detect   │                   │
│         │                 │ • QR Generate │                   │
│         │                 │ • REST API    │                   │
│         │                 └──────┬────────┘                   │
│         │                        │                             │
│         │  {url, qrCode, ip}     │                             │
│         │◄───────────────────────┤                             │
│         │                        │                             │
│         │  Show Modal            │   Server Running            │
│         │  with QR Code          │   on Port 3456              │
│         │                        │                             │
└─────────┴────────────────────────┴─────────────────────────────┘
                                   │
                        HTTP :3456 │
                                   │
         ┌─────────────────────────┼─────────────────────────┐
         │                         │                         │
         │                         │                         │
    ┌────▼─────┐            ┌─────▼──────┐          ┌──────▼────┐
    │  Phone   │            │   Tablet   │          │  Laptop   │
    │          │            │            │          │           │
    │ Camera   │            │  Browser   │          │  Browser  │
    │ Scan QR  │            │  Type URL  │          │  Type URL │
    └────┬─────┘            └─────┬──────┘          └──────┬────┘
         │                        │                         │
         │  Open Browser          │                         │
         └────────────────────────┼─────────────────────────┘
                                  │
                      GET http://192.168.1.100:3456
                                  │
                     ┌────────────▼────────────┐
                     │   Express Web Server    │
                     │                         │
                     │   Serves:               │
                     │   • index.html          │
                     │   • styles.css          │
                     │   • app.js              │
                     │   • api-wrapper.js      │
                     └────────────┬────────────┘
                                  │
                      Browser Renders App
                                  │
                     ┌────────────▼────────────┐
                     │   User Interacts        │
                     │   • Click "Get Modules" │
                     └────────────┬────────────┘
                                  │
                        POST /api/modules
                                  │
                     ┌────────────▼────────────┐
                     │   API Wrapper           │
                     │                         │
                     │   if (isElectron)       │
                     │     → IPC               │
                     │   else                  │
                     │     → Fetch API         │
                     └────────────┬────────────┘
                                  │
                            Fetch to /api
                                  │
                     ┌────────────▼────────────┐
                     │   Express Routes        │
                     │                         │
                     │   app.get('/api/...')   │
                     │   app.post('/api/...')  │
                     └────────────┬────────────┘
                                  │
                          Call Service
                                  │
         ┌────────────────────────┼────────────────────────┐
         │                        │                        │
    ┌────▼─────┐          ┌──────▼──────┐         ┌──────▼──────┐
    │ Online   │          │  Offline    │         │   Sync      │
    │ Service  │          │  Service    │         │  Service    │
    │          │          │             │         │             │
    │ • API    │          │ • JSON      │         │ • Mapping   │
    │   Calls  │          │ • Excel     │         │ • Execute   │
    └────┬─────┘          └──────┬──────┘         └──────┬──────┘
         │                       │                        │
         │  REST API             │  File I/O              │  Both
         │                       │                        │
    ┌────▼─────┐          ┌──────▼──────┐         ┌──────▼──────┐
    │ External │          │   Local     │         │  Combined   │
    │   APIs   │          │   Files     │         │  Operations │
    └──────────┘          └─────────────┘         └─────────────┘
```

## Mobile Access Flow

```
STEP 1: Desktop App
  └─► Click "Start Server"
      └─► WebServerService.startServer()
          └─► Express listens on port 3456
          └─► Get local IP (e.g., 192.168.1.100)
          └─► Generate QR code for URL
          └─► Return {url, qrCode, ip, port}
          └─► Show modal with QR code

STEP 2: Mobile Device
  └─► Scan QR code with camera
      └─► Camera app detects URL
          └─► Open browser with URL
              └─► GET http://192.168.1.100:3456
                  └─► Express serves index.html
                      └─► Browser loads app
                          └─► Loads api-wrapper.js
                          └─► Loads app.js
                          └─► Loads styles.css

STEP 3: API Wrapper Detection
  └─► const isElectron = window.electronAPI !== undefined
      └─► Result: false (browser, not Electron)
          └─► Use Fetch API for all requests

STEP 4: User Action (e.g., View Modules)
  └─► Click on "Modules"
      └─► Call API.getModules()
          └─► API Wrapper detects: !isElectron
              └─► Use: fetch('/api/modules')
                  └─► HTTP GET to http://192.168.1.100:3456/api/modules
                      └─► Express route: app.get('/api/modules', ...)
                          └─► Call: moduleManager.getAllModules()
                              └─► Read from modules.json
                                  └─► Return JSON: {success: true, modules: [...]}
                                      └─► Response to mobile browser
                                          └─► Update UI with modules

STEP 5: CRUD Operation (e.g., Create Record)
  └─► Fill form and click "Save"
      └─► Call API.offlineCreateRecord(moduleId, data)
          └─► API Wrapper: fetch('/api/offline/:moduleId/data', {method: 'POST'})
              └─► Express route: app.post('/api/offline/:moduleId/data', ...)
                  └─► Get module from ModuleManager
                      └─► Call: offlineService.createRecord(module, data)
                          └─► Add to JSON file
                          └─► Update Excel file
                              └─► Return: {success: true, data: newRecord}
                                  └─► Update UI table
```

## Data Flow Comparison

```
┌─────────────────────────────────────────────────────────────┐
│                    ELECTRON (Desktop)                        │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  Renderer Process                Main Process               │
│  ┌──────────────┐               ┌──────────────┐           │
│  │ UI Action    │───IPC────────►│ Service Call │           │
│  │ (app.js)     │               │ (main.js)    │           │
│  └──────────────┘               └──────┬───────┘           │
│         ▲                              │                    │
│         │                              ▼                    │
│         │                       ┌──────────────┐           │
│         └───────IPC─────────────│ Return Data  │           │
│                                 └──────────────┘           │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│                    WEB BROWSER (Mobile)                      │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  Browser                         Server                     │
│  ┌──────────────┐               ┌──────────────┐           │
│  │ UI Action    │───HTTP────────►│ API Endpoint │           │
│  │ (app.js)     │   Fetch       │ (Express)    │           │
│  └──────────────┘               └──────┬───────┘           │
│         ▲                              │                    │
│         │                              ▼                    │
│         │                       ┌──────────────┐           │
│         └────JSON Response──────│ Service Call │           │
│                                 └──────────────┘           │
└─────────────────────────────────────────────────────────────┘
```

## API Wrapper Logic

```javascript
// API Wrapper Decision Tree

User calls: API.getModules()
    │
    ▼
  Check: window.electronAPI exists?
    │
    ├─► YES (Electron)
    │   └─► return await window.electronAPI.getModules()
    │       └─► IPC to main process
    │           └─► Direct service call
    │               └─► Return data
    │
    └─► NO (Browser)
        └─► return await fetch('/api/modules')
            └─► HTTP request to Express
                └─► Express route handler
                    └─► Service call
                        └─► Return JSON
```

## Network Topology

```
         Home WiFi Network (192.168.1.0/24)
         
    ┌─────────────────────────────────────────┐
    │           WiFi Router                   │
    │       (192.168.1.1)                     │
    └────┬────────────────┬───────────────┬───┘
         │                │               │
         │                │               │
    ┌────▼────┐      ┌────▼────┐    ┌────▼────┐
    │ Desktop │      │  Phone  │    │ Tablet  │
    │ Electron│      │ Browser │    │ Browser │
    │ Server  │      │         │    │         │
    │ .100    │      │  .105   │    │  .108   │
    └─────────┘      └─────────┘    └─────────┘
    Port: 3456
    
    All devices can access: http://192.168.1.100:3456
```

---

This diagram shows the complete architecture and data flow!

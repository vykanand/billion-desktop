# Web Server Feature Guide

## Overview

The Billion Desktop app now includes a built-in web server that allows you to access the application from any device on the same local network (WiFi/LAN). This means you can use the app on your mobile phone, tablet, or any other computer without installing anything!

## Features

✅ **One-Click Server Start** - Start the web server with a single button click
✅ **Automatic IP Detection** - Automatically detects your local network IP address
✅ **QR Code Generation** - Scan with your phone to instantly access the app
✅ **Same Interface** - Identical UI and features on desktop and mobile
✅ **Real-time Sync** - All devices access the same data
✅ **Zero Configuration** - Works out of the box

## How to Use

### Starting the Server

1. Open the Billion Desktop desktop application
2. Click the **"🌐 Start Server"** button in the top-right corner
3. Wait a few seconds for the server to start
4. A modal will appear with:
   - Server URL (e.g., `http://192.168.1.100:3456`)
   - QR Code for easy mobile access
   - IP Address and Port information

### Accessing from Mobile/Tablet

**Method 1: QR Code (Easiest)**

1. Open your phone's camera app
2. Point it at the QR code displayed on screen
3. Tap the notification that appears
4. The app will open in your mobile browser

**Method 2: Manual URL Entry**

1. Make sure your phone is connected to the same WiFi network
2. Open a web browser on your phone (Chrome, Safari, etc.)
3. Type in the URL shown (e.g., `http://192.168.1.100:3456`)
4. Press Enter/Go

### Stopping the Server

1. Click the **"Stop Server"** button in the server modal
2. Or simply close the desktop application (server stops automatically)

## Technical Details

### Port

- Default port: `3456`
- If port is in use, automatically tries the next available port
- Port number is displayed in the server modal

### Network Requirements

- Desktop and mobile devices must be on the same WiFi network
- Or connected via LAN (ethernet)
- Firewall may need to allow connections on the port
- Router must not block local network communication

### Security Considerations

- Server only accessible on local network (not internet)
- No authentication required (local network trust model)
- Data stored locally on desktop machine
- Mobile devices access data via API endpoints

### Supported Browsers

- ✅ Chrome/Edge (Android, iOS, Desktop)
- ✅ Safari (iOS, macOS)
- ✅ Firefox (Android, Desktop)
- ✅ Samsung Internet (Android)
- ✅ Any modern mobile browser

## Use Cases

### 1. Mobile Data Entry

- Enter records on-the-go using your phone
- Great for field work or inventory management
- Bigger keyboard on mobile device

### 2. Tablet Interface

- Larger screen for better data visualization
- Touch-friendly interface
- Perfect for presentations

### 3. Multi-User Access

- Multiple team members can access simultaneously
- Each person uses their own device
- All changes sync in real-time

### 4. Quick Checks

- Check data from anywhere in your home/office
- No need to go to the desktop
- Instant access via mobile

## Troubleshooting

### "Can't connect" from mobile

**Check 1: Same Network**

- Ensure both devices are on the same WiFi
- Check WiFi name on both devices
- Some routers have separate 2.4GHz and 5GHz networks

**Check 2: Firewall**

- Windows Firewall may block the connection
- Allow Node.js/Electron through firewall
- Or temporarily disable firewall to test

**Check 3: Router Settings**

- Some routers have "AP Isolation" enabled
- This prevents devices from talking to each other
- Check router settings and disable AP Isolation

**Check 4: IP Address**

- Try using the IP address shown in the modal
- Don't use 'localhost' or '127.0.0.1' from mobile
- IP should start with 192.168.x.x or 10.x.x.x

### QR Code not scanning

- Ensure good lighting
- Hold phone steady
- Try different camera angles
- Some phones need a QR scanner app
- Alternatively, type URL manually

### Server won't start

**Port in Use**

- Another program might be using the port
- Close other applications
- App will automatically try next port

**Permission Denied**

- Run the app as administrator (Windows)
- Or use a port number above 1024

### Connection drops frequently

- Check WiFi signal strength
- Move closer to WiFi router
- Reduce interference (microwaves, etc.)
- Try ethernet connection for desktop

## API Endpoints

The web server exposes REST API endpoints:

### Modules

- `GET /api/modules` - Get all modules
- `POST /api/modules` - Create module
- `GET /api/modules/:id` - Get specific module
- `PUT /api/modules/:id` - Update module
- `DELETE /api/modules/:id` - Delete module

### Online Operations

- `GET /api/online/:moduleId/data` - Fetch data
- `POST /api/online/:moduleId/data` - Create record
- `PUT /api/online/:moduleId/data/:recordId` - Update record
- `DELETE /api/online/:moduleId/data/:recordId` - Delete record

### Offline Operations

- `GET /api/offline/:moduleId/data` - Fetch data
- `POST /api/offline/:moduleId/data` - Create record
- `PUT /api/offline/:moduleId/data/:recordId` - Update record
- `DELETE /api/offline/:moduleId/data/:recordId` - Delete record
- `POST /api/offline/:moduleId/field` - Add custom field

### Sync Operations

- `GET /api/sync/mappings/:sourceId/:targetId` - Get field mappings
- `POST /api/sync/config` - Save sync configuration
- `GET /api/sync/configs` - Get all sync configs
- `POST /api/sync/execute/:configId` - Execute sync
- `GET /api/sync/status/:configId` - Get sync status

## Performance Tips

1. **Keep Desktop Running** - Desktop app must stay open for server to work
2. **WiFi Speed** - 5GHz WiFi provides better performance than 2.4GHz
3. **Close Unused Apps** - Free up resources on desktop
4. **Local Network Only** - Don't expose server to internet (security risk)

## Development & Testing

### Testing Locally

1. Start server in desktop app
2. Open browser on same computer
3. Visit `http://localhost:3456`
4. Should see same interface

### Network Testing Tools

- Use `ipconfig` (Windows) or `ifconfig` (Mac/Linux) to verify IP
- Ping desktop IP from mobile to test connectivity
- Use network scanner apps to verify devices can see each other

## Advanced Configuration

### Custom Port

Currently uses port 3456 by default. To change:

1. Open `src/main/services/WebServerService.js`
2. Modify `this.port = 3456;` to your preferred port
3. Restart application

### HTTPS (Secure Connection)

For HTTPS, you would need to:

1. Generate SSL certificates
2. Configure Express to use HTTPS
3. Trust certificates on mobile devices

Note: For local network use, HTTP is usually sufficient.

## Limitations

- Server stops when desktop app closes
- Only accessible on local network (not internet)
- No built-in authentication (trust local network)
- File upload/download limited by network speed
- Maximum concurrent users depends on desktop resources

## Future Enhancements

Potential future features:

- [ ] Custom port selection in UI
- [ ] Password protection option
- [ ] Session management
- [ ] Mobile-optimized layouts
- [ ] Push notifications
- [ ] Offline mode for mobile
- [ ] Progressive Web App (PWA) support

---

**Enjoy accessing your data from anywhere in your home or office! 📱💻**

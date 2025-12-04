# Example API Configurations

This file contains example configurations for common API patterns.

## JSONPlaceholder (Free Test API)

A free REST API for testing and prototyping.

**Module Configuration:**

```
Name: Posts
Mode: Online
List API: https://jsonplaceholder.typicode.com/posts
Create API: https://jsonplaceholder.typicode.com/posts
Update API: https://jsonplaceholder.typicode.com/posts/{id}
Delete API: https://jsonplaceholder.typicode.com/posts/{id}
Headers: {}
ID Field: id
```

**Expected Fields:**

- userId (number)
- id (number)
- title (string)
- body (string)

## ReqRes (Test API with Authentication Simulation)

**Module Configuration:**

```
Name: Users
Mode: Online
List API: https://reqres.in/api/users
Create API: https://reqres.in/api/users
Update API: https://reqres.in/api/users/{id}
Delete API: https://reqres.in/api/users/{id}
Headers: {}
ID Field: id
```

**Expected Fields:**

- id (number)
- email (string)
- first_name (string)
- last_name (string)
- avatar (string)

## Local Mock Server Example

If you want to test with your own API:

1. Create a simple Express server:

```javascript
const express = require("express");
const app = express();
app.use(express.json());

let data = [];
let idCounter = 1;

// List
app.get("/api/items", (req, res) => {
  res.json(data);
});

// Create
app.post("/api/items", (req, res) => {
  const item = { id: idCounter++, ...req.body };
  data.push(item);
  res.json(item);
});

// Update
app.put("/api/items/:id", (req, res) => {
  const id = parseInt(req.params.id);
  const index = data.findIndex((item) => item.id === id);
  if (index >= 0) {
    data[index] = { ...data[index], ...req.body };
    res.json(data[index]);
  } else {
    res.status(404).json({ error: "Not found" });
  }
});

// Delete
app.delete("/api/items/:id", (req, res) => {
  const id = parseInt(req.params.id);
  data = data.filter((item) => item.id !== id);
  res.json({ success: true });
});

app.listen(3000, () => console.log("Server running on port 3000"));
```

2. Configure module:

```
List API: http://localhost:3000/api/items
Create API: http://localhost:3000/api/items
Update API: http://localhost:3000/api/items/{id}
Delete API: http://localhost:3000/api/items/{id}
```

## Sync Configuration Examples

### Example 1: Online to Offline Backup

- **Source**: Online module (API)
- **Target**: Offline module (Excel)
- **Direction**: Unidirectional
- **Use Case**: Regular backups of API data to local Excel

### Example 2: Offline First with Cloud Sync

- **Source**: Offline module (Excel)
- **Target**: Online module (API)
- **Direction**: Bidirectional
- **Use Case**: Work offline, sync to cloud when connected

### Example 3: Data Migration

- **Source**: Old API module
- **Target**: New API module
- **Direction**: Unidirectional
- **Use Case**: Migrate data between different API versions

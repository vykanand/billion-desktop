const fs = require('fs').promises;
const fsSync = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

class ModuleManager {
  constructor(dataDir) {
    this.dataDir = dataDir;
    this.modulesFile = path.join(dataDir, 'modules.json');
    this.initializeModulesFile();
  }

  initializeModulesFile() {
    if (!fsSync.existsSync(this.modulesFile)) {
      fsSync.writeFileSync(this.modulesFile, JSON.stringify({ modules: [] }, null, 2));
    }
  }

  async getAllModules() {
    const data = await fs.readFile(this.modulesFile, 'utf-8');
    return JSON.parse(data).modules;
  }

  async getModule(moduleId) {
    const modules = await this.getAllModules();
    return modules.find(m => m.id === moduleId);
  }

  async createModule(moduleData) {
    const modules = await this.getAllModules();
    
    const newModule = {
      id: uuidv4(),
      name: moduleData.name,
      mode: moduleData.mode, // 'online' or 'offline'
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ...moduleData
    };

    // Initialize mode-specific config
    if (newModule.mode === 'online') {
      newModule.config = {
        apiEndpoints: moduleData.config?.apiEndpoints || {
          list: '',
          create: '',
          read: '',
          update: '',
          delete: ''
        },
        headers: moduleData.config?.headers || {},
        idField: moduleData.config?.idField || 'id',
        metadata: moduleData.config?.metadata || null
      };
    } else {
      newModule.config = {
        jsonFile: path.join(this.dataDir, `${newModule.id}.json`),
        excelFile: path.join(this.dataDir, `${newModule.id}.xlsx`),
        fields: moduleData.config?.fields || []
      };

      // Initialize JSON file
      if (!fsSync.existsSync(newModule.config.jsonFile)) {
        fsSync.writeFileSync(newModule.config.jsonFile, JSON.stringify({ records: [] }, null, 2));
      }
    }

    modules.push(newModule);
    await fs.writeFile(this.modulesFile, JSON.stringify({ modules }, null, 2));
    
    return newModule;
  }

  async updateModule(moduleId, moduleData) {
    const modules = await this.getAllModules();
    const index = modules.findIndex(m => m.id === moduleId);
    
    if (index === -1) {
      throw new Error('Module not found');
    }

    modules[index] = {
      ...modules[index],
      ...moduleData,
      id: moduleId, // Preserve ID
      updatedAt: new Date().toISOString()
    };

    await fs.writeFile(this.modulesFile, JSON.stringify({ modules }, null, 2));
    return modules[index];
  }

  async deleteModule(moduleId) {
    const modules = await this.getAllModules();
    const module = modules.find(m => m.id === moduleId);
    
    if (!module) {
      throw new Error('Module not found');
    }

    // Delete associated files for offline modules
    if (module.mode === 'offline') {
      try {
        if (fsSync.existsSync(module.config.jsonFile)) {
          await fs.unlink(module.config.jsonFile);
        }
        if (fsSync.existsSync(module.config.excelFile)) {
          await fs.unlink(module.config.excelFile);
        }
      } catch (error) {
        console.error('Error deleting module files:', error);
      }
    }

    const filteredModules = modules.filter(m => m.id !== moduleId);
    await fs.writeFile(this.modulesFile, JSON.stringify({ modules: filteredModules }, null, 2));
    
    return { success: true };
  }
}

module.exports = ModuleManager;

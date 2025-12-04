const fs = require('fs').promises;
const fsSync = require('fs');
const path = require('path');
const XLSX = require('xlsx');
const { v4: uuidv4 } = require('uuid');

class OfflineService {
  constructor(dataDir) {
    this.dataDir = dataDir;
  }

  async fetchData(module) {
    try {
      // Try Excel first, fallback to JSON
      if (fsSync.existsSync(module.config.excelFile)) {
        return await this.readFromExcel(module);
      } else {
        return await this.readFromJson(module);
      }
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  async readFromJson(module) {
    // Ensure JSON file exists
    const dir = path.dirname(module.config.jsonFile);
    if (!fsSync.existsSync(dir)) {
      fsSync.mkdirSync(dir, { recursive: true });
    }

    if (!fsSync.existsSync(module.config.jsonFile)) {
      await fs.writeFile(module.config.jsonFile, JSON.stringify({ records: [] }, null, 2));
      return { success: true, data: [] };
    }

    const data = await fs.readFile(module.config.jsonFile, 'utf-8');
    const json = JSON.parse(data || '{}');

    return {
      success: true,
      data: json.records || []
    };
  }

  // Paginated read: return slice and total count
  async fetchRecords(module, offset = 0, limit = 100) {
    const res = await this.readFromJson(module);
    if (!res || !res.success) {
      return res;
    }
    const all = res.data || [];
    const total = all.length;
    const page = all.slice(offset, offset + limit);
    return { success: true, data: page, total };
  }

  async readFromExcel(module) {
    const workbook = XLSX.readFile(module.config.excelFile);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(worksheet);

    // Also sync to JSON
    await this.writeToJson(module, data);

    return {
      success: true,
      data
    };
  }

  async writeToJson(module, records) {
    const dir = path.dirname(module.config.jsonFile);
    if (!fsSync.existsSync(dir)) {
      fsSync.mkdirSync(dir, { recursive: true });
    }

    await fs.writeFile(
      module.config.jsonFile,
      JSON.stringify({ records }, null, 2)
    );
  }

  async writeToExcel(module, records) {
    const worksheet = XLSX.utils.json_to_sheet(records);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Data');
    XLSX.writeFile(workbook, module.config.excelFile);
  }

  async createRecord(module, data) {
    try {
      const result = await this.readFromJson(module);
      const records = result.data;

      const newRecord = {
        id: uuidv4(),
        ...data,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      records.push(newRecord);

      await this.writeToJson(module, records);
      await this.writeToExcel(module, records);

      return {
        success: true,
        data: newRecord
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  async updateRecord(module, recordId, data) {
    try {
      const result = await this.readFromJson(module);
      const records = result.data;

      const index = records.findIndex(r => r.id === recordId);
      if (index === -1) {
        throw new Error('Record not found');
      }

      records[index] = {
        ...records[index],
        ...data,
        id: recordId, // Preserve ID
        updatedAt: new Date().toISOString()
      };

      await this.writeToJson(module, records);
      await this.writeToExcel(module, records);

      return {
        success: true,
        data: records[index]
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  async deleteRecord(module, recordId) {
    try {
      const result = await this.readFromJson(module);
      const records = result.data;

      const filteredRecords = records.filter(r => r.id !== recordId);

      await this.writeToJson(module, filteredRecords);
      await this.writeToExcel(module, filteredRecords);

      return {
        success: true
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  async addField(module, fieldName, fieldType = 'string') {
    try {
      const result = await this.readFromJson(module);
      const records = result.data;

      // Add field to all records with default value
      const defaultValue = this.getDefaultValue(fieldType);
      const updatedRecords = records.map(record => ({
        ...record,
        [fieldName]: record[fieldName] !== undefined ? record[fieldName] : defaultValue
      }));

      // Update module config
      if (!module.config.fields) {
        module.config.fields = [];
      }
      
      if (!module.config.fields.find(f => f.name === fieldName)) {
        module.config.fields.push({
          name: fieldName,
          type: fieldType,
          label: this.formatLabel(fieldName)
        });
      }

      await this.writeToJson(module, updatedRecords);
      await this.writeToExcel(module, updatedRecords);

      return {
        success: true,
        field: { name: fieldName, type: fieldType }
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  getDefaultValue(fieldType) {
    switch (fieldType) {
      case 'number':
        return 0;
      case 'boolean':
        return false;
      case 'date':
        return new Date().toISOString();
      default:
        return '';
    }
  }

  formatLabel(fieldName) {
    return fieldName
      .replace(/([A-Z])/g, ' $1')
      .replace(/_/g, ' ')
      .replace(/^\w/, c => c.toUpperCase())
      .trim();
  }
}

module.exports = OfflineService;

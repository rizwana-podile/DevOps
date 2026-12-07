const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const DATA_FILE = path.join(__dirname, '../data/devopshub_store.json');

class DataStore {
  constructor() {
    this.data = {};
    this.load();
  }

  load() {
    try {
      if (fs.existsSync(DATA_FILE)) {
        const raw = fs.readFileSync(DATA_FILE, 'utf8');
        this.data = JSON.parse(raw);
      }
    } catch (e) {
      this.data = {};
    }
  }

  save() {
    try {
      const dir = path.dirname(DATA_FILE);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(DATA_FILE, JSON.stringify(this.data, null, 2), 'utf8');
    } catch (e) {
      console.error('Failed to save store:', e);
    }
  }

  getCollection(name) {
    if (!this.data[name]) this.data[name] = [];
    return this.data[name];
  }

  create(name, doc) {
    const col = this.getCollection(name);
    const newDoc = {
      _id: doc._id ? String(doc._id) : uuidv4(),
      createdAt: new Date(),
      updatedAt: new Date(),
      ...doc
    };
    col.push(newDoc);
    this.save();
    return JSON.parse(JSON.stringify(newDoc));
  }

  matchesFilter(item, filter = {}) {
    for (const [key, val] of Object.entries(filter)) {
      if (key === '$or' && Array.isArray(val)) {
        if (!val.some((subFilter) => this.matchesFilter(item, subFilter))) return false;
        continue;
      }
      if (key === '$and' && Array.isArray(val)) {
        if (!val.every((subFilter) => this.matchesFilter(item, subFilter))) return false;
        continue;
      }
      if (val && typeof val === 'object' && !Array.isArray(val)) {
        if (val.$ne !== undefined && item[key] === val.$ne) return false;
        if (Array.isArray(val.$in) && !val.$in.includes(item[key])) return false;
        if (Array.isArray(val.$nin) && val.$nin.includes(item[key])) return false;
        if (val.$gt !== undefined && !(item[key] > val.$gt)) return false;
        if (val.$gte !== undefined && !(item[key] >= val.$gte)) return false;
        if (val.$lt !== undefined && !(item[key] < val.$lt)) return false;
        if (val.$lte !== undefined && !(item[key] <= val.$lte)) return false;
        if (val.$regex) {
          try {
            const rx = new RegExp(String(val.$regex), val.$options || '');
            if (!rx.test(String(item[key] || ''))) return false;
          } catch (_) {
            const escaped = String(val.$regex).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            if (!new RegExp(escaped, val.$options || '').test(String(item[key] || ''))) return false;
          }
        }
      } else if (val !== undefined && item[key] !== val) {
        return false;
      }
    }
    return true;
  }

  find(name, filter = {}) {
    const col = this.getCollection(name);
    const results = col.filter((item) => this.matchesFilter(item, filter));
    return JSON.parse(JSON.stringify(results));
  }

  findOne(name, filter = {}) {
    const res = this.find(name, filter);
    return res.length > 0 ? res[0] : null;
  }

  findById(name, id) {
    return this.findOne(name, { _id: String(id) });
  }

  findByIdAndUpdate(name, id, update, options = { new: true }) {
    const col = this.getCollection(name);
    const index = col.findIndex(item => item._id === String(id));
    if (index === -1) return null;
    const current = col[index];
    const updated = {
      ...current,
      ...(update.$set ? update.$set : update),
      updatedAt: new Date()
    };
    col[index] = updated;
    this.save();
    return JSON.parse(JSON.stringify(updated));
  }

  findByIdAndDelete(name, id) {
    const col = this.getCollection(name);
    const index = col.findIndex(item => item._id === String(id));
    if (index === -1) return null;
    const deleted = col.splice(index, 1)[0];
    this.save();
    return deleted;
  }

  count(name, filter = {}) {
    return this.find(name, filter).length;
  }

  clear(name) {
    this.data[name] = [];
    this.save();
  }
}

const store = new DataStore();
module.exports = store;

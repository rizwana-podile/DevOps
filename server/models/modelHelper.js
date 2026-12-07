const mongoose = require('mongoose');
const store = require('../config/store');

function createModel(modelName, schemaDef, indexes = []) {
  const schema = new mongoose.Schema(schemaDef, { timestamps: true });
  indexes.forEach(idx => schema.index(idx));
  let MongooseModel;
  try {
    MongooseModel = mongoose.model(modelName, schema);
  } catch (e) {
    MongooseModel = mongoose.model(modelName);
  }

  // Universal wrapper
  class UniversalModel {
    static get isEmbedded() {
      return !!global.__DEVOPSHUB_USE_EMBEDDED_STORE__;
    }

    static async create(data) {
      if (!UniversalModel.isEmbedded) {
        return await MongooseModel.create(data);
      }
      return store.create(modelName, data);
    }

    static find(filter = {}) {
      if (!UniversalModel.isEmbedded) {
        return MongooseModel.find(filter);
      }
      const docs = store.find(modelName, filter);
      const query = {
        _docs: docs,
        _sortObj: null,
        _skipCount: 0,
        _limitCount: 0,
        _selectFields: null,
        sort(sortObj) {
          this._sortObj = sortObj || null;
          return this;
        },
        limit(num) {
          const parsed = Number(num);
          if (Number.isFinite(parsed) && parsed > 0) this._limitCount = Math.floor(parsed);
          return this;
        },
        skip(num) {
          const parsed = Number(num);
          if (Number.isFinite(parsed) && parsed > 0) this._skipCount = Math.floor(parsed);
          return this;
        },
        populate() { return this; },
        select(fields) {
          this._selectFields = fields || null;
          return this;
        },
        lean() { return this; },
        _execute() {
          let result = [...this._docs];
          if (this._sortObj && Object.keys(this._sortObj).length > 0) {
            const entries = Object.entries(this._sortObj);
            result.sort((a, b) => {
              for (const [k, dirRaw] of entries) {
                const dir = dirRaw === -1 || dirRaw === 'desc' ? -1 : 1;
                const av = a[k];
                const bv = b[k];
                if (av === bv) continue;
                if (av === undefined || av === null) return 1;
                if (bv === undefined || bv === null) return -1;
                return av > bv ? dir : -dir;
              }
              return 0;
            });
          }
          if (this._skipCount > 0) {
            result = result.slice(this._skipCount);
          }
          if (this._limitCount > 0) {
            result = result.slice(0, this._limitCount);
          }
          if (typeof this._selectFields === 'string' && this._selectFields.trim()) {
            const tokens = this._selectFields.trim().split(/\s+/);
            const exclusions = tokens.filter((t) => t.startsWith('-')).map((t) => t.slice(1));
            const inclusions = tokens.filter((t) => !t.startsWith('-'));
            result = result.map((doc) => {
              if (inclusions.length > 0) {
                const projected = { _id: doc._id };
                inclusions.forEach((f) => {
                  if (Object.prototype.hasOwnProperty.call(doc, f)) projected[f] = doc[f];
                });
                return projected;
              }
              const copy = { ...doc };
              exclusions.forEach((f) => delete copy[f]);
              return copy;
            });
          }
          return result;
        },
        then(resolve, reject) {
          return Promise.resolve(this._execute()).then(resolve, reject);
        }
      };
      return query;
    }

    static async findOne(filter = {}) {
      if (!UniversalModel.isEmbedded) {
        return await MongooseModel.findOne(filter);
      }
      return store.findOne(modelName, filter);
    }

    static async findById(id) {
      if (!UniversalModel.isEmbedded) {
        return await MongooseModel.findById(id);
      }
      return store.findById(modelName, id);
    }

    static async findByIdAndUpdate(id, update, options) {
      if (!UniversalModel.isEmbedded) {
        return await MongooseModel.findByIdAndUpdate(id, update, options);
      }
      return store.findByIdAndUpdate(modelName, id, update, options);
    }

    static async updateOne(filter, update) {
      if (!UniversalModel.isEmbedded) {
        return await MongooseModel.updateOne(filter, update);
      }
      const item = store.findOne(modelName, filter);
      if (item) {
        return store.findByIdAndUpdate(modelName, item._id, update);
      }
      return null;
    }

    static async findByIdAndDelete(id) {
      if (!UniversalModel.isEmbedded) {
        return await MongooseModel.findByIdAndDelete(id);
      }
      return store.findByIdAndDelete(modelName, id);
    }

    static async deleteMany(filter = {}) {
      if (!UniversalModel.isEmbedded) {
        return await MongooseModel.deleteMany(filter);
      }
      const items = store.find(modelName, filter);
      items.forEach(i => store.findByIdAndDelete(modelName, i._id));
      return { deletedCount: items.length };
    }

    static async countDocuments(filter = {}) {
      if (!UniversalModel.isEmbedded) {
        return await MongooseModel.countDocuments(filter);
      }
      return store.count(modelName, filter);
    }
  }

  UniversalModel.mongooseModel = MongooseModel;
  UniversalModel.schema = schema;
  return UniversalModel;
}

module.exports = createModel;

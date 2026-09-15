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
        sort(sortObj) {
          const keys = Object.keys(sortObj || {});
          if (keys.length > 0) {
            const k = keys[0];
            const dir = sortObj[k] === -1 ? -1 : 1;
            this._docs.sort((a, b) => (a[k] > b[k] ? dir : a[k] < b[k] ? -dir : 0));
          }
          return this;
        },
        limit(num) {
          if (num > 0) this._docs = this._docs.slice(0, num);
          return this;
        },
        skip(num) {
          if (num > 0) this._docs = this._docs.slice(num);
          return this;
        },
        populate() { return this; },
        select() { return this; },
        lean() { return this; },
        then(resolve, reject) {
          return Promise.resolve(this._docs).then(resolve, reject);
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

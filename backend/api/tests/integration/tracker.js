const mongoose = require('mongoose');

class TestTracker {
  constructor() {
    this.createdIds = {
      User: new Set(),
      Course: new Set(),
      Subject: new Set(),
      Activity: new Set(),
      Message: new Set(),
      NotificationToken: new Set(),
      StudyPlan: new Set()
    };
  }

  /**
   * Tracks one or more documents or their IDs.
   * @param {string} modelName - The mongoose model name.
   * @param {Object|Object[]|string|string[]} docOrDocs - The document(s) or ID(s) to track.
   * @returns {Object|Object[]} The passed document(s) for chaining.
   */
  track(modelName, docOrDocs) {
    if (!docOrDocs) return docOrDocs;
    const docs = Array.isArray(docOrDocs) ? docOrDocs : [docOrDocs];
    
    if (!this.createdIds[modelName]) {
      this.createdIds[modelName] = new Set();
    }

    for (const doc of docs) {
      if (doc) {
        let id;
        if (doc._id) {
          id = doc._id;
        } else if (doc.id) {
          id = doc.id;
        } else if (typeof doc === 'string' || doc instanceof mongoose.Types.ObjectId) {
          id = doc;
        }
        if (id) {
          this.createdIds[modelName].add(id.toString());
        }
      }
    }
    return docOrDocs;
  }

  /**
   * Deletes only the tracked documents from the database.
   */
  async cleanup() {
    for (const modelName of Object.keys(this.createdIds)) {
      const ids = Array.from(this.createdIds[modelName]);
      if (ids.length > 0) {
        try {
          const Model = mongoose.model(modelName);
          await Model.deleteMany({ _id: { $in: ids } });
        } catch (err) {
          console.error(`Failed to clean up model ${modelName}:`, err.message);
        }
        this.createdIds[modelName].clear();
      }
    }
  }
}

module.exports = TestTracker;

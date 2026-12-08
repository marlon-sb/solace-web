'use strict';

// Offline Audio Storage powered by IndexedDB
// Uses two stores (audioMeta + audioBlobs) so listing offline status never loads gigabytes of blobs.
window.SerenoDB = (function () {
  const DB_NAME = 'SerenoOfflineDB';
  const DB_VERSION = 1;
  const META_STORE = 'audioMeta';
  const BLOB_STORE = 'audioBlobs';

  let dbPromise = null;

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(META_STORE)) {
          const meta = db.createObjectStore(META_STORE, { keyPath: 'id' });
          meta.createIndex('courseId', 'courseId', { unique: false });
        }
        if (!db.objectStoreNames.contains(BLOB_STORE)) {
          db.createObjectStore(BLOB_STORE, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => {
        dbPromise = null;
        reject(req.error);
      };
    });
    return dbPromise;
  }

  async function saveTrack({ id, courseId, variantId, title, size, mimeType, blob }) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction([META_STORE, BLOB_STORE], 'readwrite');
      tx.objectStore(META_STORE).put({
        id,
        courseId,
        variantId,
        title,
        size: size || blob.size,
        mimeType: mimeType || blob.type || 'audio/mpeg',
        downloadedAt: Date.now(),
      });
      tx.objectStore(BLOB_STORE).put({
        id,
        blob,
        mimeType: mimeType || blob.type || 'audio/mpeg',
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error('Falha ao salvar áudio offline'));
    });
  }

  async function getTrackBlob(id) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(BLOB_STORE, 'readonly');
      const req = tx.objectStore(BLOB_STORE).get(id);
      req.onsuccess = () => resolve(req.result ? req.result.blob : null);
      req.onerror = () => reject(req.error);
    });
  }

  async function listOfflineMeta() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(META_STORE, 'readonly');
      const req = tx.objectStore(META_STORE).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  async function deleteTrack(id) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction([META_STORE, BLOB_STORE], 'readwrite');
      tx.objectStore(META_STORE).delete(id);
      tx.objectStore(BLOB_STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function deleteCourse(courseId) {
    const allMeta = await listOfflineMeta();
    const ids = allMeta.filter((m) => m.courseId === courseId).map((m) => m.id);
    if (ids.length === 0) return 0;

    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction([META_STORE, BLOB_STORE], 'readwrite');
      const metaStore = tx.objectStore(META_STORE);
      const blobStore = tx.objectStore(BLOB_STORE);
      for (const id of ids) {
        metaStore.delete(id);
        blobStore.delete(id);
      }
      tx.oncomplete = () => resolve(ids.length);
      tx.onerror = () => reject(tx.error);
    });
  }

  async function clearAllAudio() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction([META_STORE, BLOB_STORE], 'readwrite');
      tx.objectStore(META_STORE).clear();
      tx.objectStore(BLOB_STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function getStorageInfo() {
    let usage = null;
    let quota = null;
    let persisted = false;
    try {
      if (navigator.storage && navigator.storage.estimate) {
        const est = await navigator.storage.estimate();
        usage = est.usage ?? null;
        quota = est.quota ?? null;
      }
      if (navigator.storage && navigator.storage.persisted) {
        persisted = await navigator.storage.persisted();
      }
    } catch {
      // Non-secure contexts may not expose navigator.storage
    }
    return { usage, quota, persisted };
  }

  async function requestPersistence() {
    try {
      if (navigator.storage && navigator.storage.persist) {
        return await navigator.storage.persist();
      }
    } catch {
      // Ignore
    }
    return false;
  }

  return {
    openDB,
    saveTrack,
    getTrackBlob,
    listOfflineMeta,
    deleteTrack,
    deleteCourse,
    clearAllAudio,
    getStorageInfo,
    requestPersistence,
  };
})();

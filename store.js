/* שמירת הקלטות: במכשיר (IndexedDB). שיתוף עם חבר בקישור נמצא ב-share.js.
   מצב "ציבורי לכולם" כבוי; הוא דורש PUBLIC_RECORDINGS וכללים משלו */
window.Store = (function () {
  'use strict';
  var cfg = window.PUBLIC_RECORDINGS ? window.FIREBASE_CONFIG : null, cloud = null, dbp = null;

  function idb() {
    return dbp || (dbp = new Promise(function (ok, no) {
      var r = indexedDB.open('meditation', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('rec', { keyPath: 'id' }); };
      r.onsuccess = function () { ok(r.result); };
      r.onerror = function () { no(r.error); };
    }));
  }
  function tx(mode, fn) {
    return idb().then(function (db) {
      return new Promise(function (ok, no) {
        var t = db.transaction('rec', mode), q = fn(t.objectStore('rec'));
        t.oncomplete = function () { ok(q && q.result); };
        t.onerror = t.onabort = function () { no(t.error); };
      });
    });
  }
  function script(src) {
    return new Promise(function (ok, no) {
      var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s);
    });
  }
  function connect() {
    if (!cfg) return Promise.reject(new Error('no-cloud'));
    if (cloud) return cloud;
    var base = 'https://www.gstatic.com/firebasejs/10.14.1/firebase-';
    cloud = script(base + 'app-compat.js')
      .then(function () { return Promise.all([script(base + 'auth-compat.js'), script(base + 'firestore-compat.js')]); })
      .then(function () {
        firebase.initializeApp(cfg);
        return new Promise(function (ok, no) {
          var off = firebase.auth().onAuthStateChanged(function (u) {
            if (u) { off(); ok({ db: firebase.firestore(), uid: u.uid }); }
            else firebase.auth().signInAnonymously().catch(no);
          });
        });
      });
    cloud.catch(function () { cloud = null; });
    return cloud;
  }

  function list(medId) {
    var local = tx('readonly', function (s) { return s.getAll(); }).then(function (all) {
      return (all || []).filter(function (r) { return r.medId === medId; })
        .map(function (r) { return { id: r.id, reader: r.reader, durations: r.durations, created: r.created, mine: true, where: 'device', from: r.from, share: r.share }; });
    }).catch(function () { return []; });
    var remote = !cfg ? Promise.resolve([]) : connect().then(function (c) {
      return c.db.collection('recordings').where('medId', '==', medId).get().then(function (q) {
        return q.docs.map(function (d) {
          var r = d.data();
          return { id: d.id, reader: r.reader, durations: r.durations, created: r.created, mine: r.uid === c.uid, where: 'cloud', ready: r.ready };
        }).filter(function (r) { return r.ready; });
      });
    }).catch(function () { return []; });
    return Promise.all([local, remote]).then(function (x) {
      return x[1].concat(x[0]).sort(function (a, b) { return b.created - a.created; });
    });
  }

  function load(rec) {
    if (rec.where === 'device')
      return tx('readonly', function (s) { return s.get(rec.id); }).then(function (r) { return r.parts.map(function (p) { return new Blob([p.data], { type: p.type }); }); });
    return connect().then(function (c) {
      var col = c.db.collection('recordings').doc(rec.id).collection('parts');
      return Promise.all(rec.durations.map(function (_, i) {
        return col.doc(String(i)).get().then(function (d) { return new Blob([d.data().data.toUint8Array()], { type: d.data().type }); });
      }));
    });
  }

  /* meta: {medId, reader, lines, durations}. blobs: הקלטה לכל שורה */
  function save(meta, blobs) {
    return Promise.all(blobs.map(function (b) { return b.arrayBuffer(); })).then(function (bufs) {
      var created = Date.now();
      if (!cfg) {
        var rec = Object.assign({ id: 'l' + created, created: created, parts: bufs.map(function (d, i) { return { data: d, type: blobs[i].type }; }) }, meta);
        return tx('readwrite', function (s) { return s.put(rec); }).then(function () { return 'device'; });
      }
      return connect().then(function (c) {
        var ref = c.db.collection('recordings').doc();
        return ref.set(Object.assign({ uid: c.uid, created: created, ready: false }, meta))
          .then(function () {
            return bufs.reduce(function (p, d, i) {
              return p.then(function () {
                return ref.collection('parts').doc(String(i)).set({ type: blobs[i].type, data: firebase.firestore.Blob.fromUint8Array(new Uint8Array(d)) });
              });
            }, Promise.resolve());
          })
          .then(function () { return ref.update({ ready: true }); })
          .then(function () { return 'cloud'; });
      });
    });
  }

  /* הקלטה שהגיעה מחבר נשמרת במכשיר הזה, ונשארת גם אם הקישור מתבטל */
  function receive(x, blobs) {
    return Promise.all(blobs.map(function (b) { return b.arrayBuffer(); })).then(function (bufs) {
      var rec = { id: 's' + x.id, created: Date.now(), medId: x.medId, reader: x.reader, lines: x.lines, durations: x.durations, from: x.id, parts: bufs.map(function (d, i) { return { data: d, type: blobs[i].type }; }) };
      return tx('readwrite', function (s) { return s.put(rec); });
    });
  }
  function received(id) { return tx('readonly', function (s) { return s.get('s' + id); }); }
  function setShare(rec, id) {
    return tx('readonly', function (s) { return s.get(rec.id); }).then(function (r) {
      if (!r) return;
      if (id) r.share = id; else delete r.share;
      return tx('readwrite', function (s) { return s.put(r); });
    }).then(function () { rec.share = id || undefined; });
  }

  function remove(rec) {
    if (rec.where === 'device') return tx('readwrite', function (s) { return s.delete(rec.id); });
    return connect().then(function (c) {
      var ref = c.db.collection('recordings').doc(rec.id);
      return Promise.all(rec.durations.map(function (_, i) { return ref.collection('parts').doc(String(i)).delete(); }))
        .then(function () { return ref.delete(); });
    });
  }

  return { shared: !!cfg, list: list, load: load, save: save, remove: remove, receive: receive, received: received, setShare: setShare };
})();

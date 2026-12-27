/* 국토선점 경매레이더 v2 — PRO 잠금 게이트 (SHA-256 해시 대조 + AES-256-GCM 암호문 해제)
 * - 공개 파일에는 코드 원문이 없다. 해시(SHA-256(pepper + 정규화 코드))로 검증만 하고,
 *   잠긴 상세는 코드에서 파생한 PBKDF2 키로만 풀리는 암호문(blob)으로 들어 있다.
 * - 해제 상태는 이 기기 localStorage 에 '파생 키'만 저장한다(코드 원문은 저장하지 않음).
 */
(function () {
  'use strict';
  var LS_KEY = 'landRadarV2Pro';
  var LS_OWNER = 'landRadarV2Owner';
  var enc = new TextEncoder();
  var dec = new TextDecoder();
  var curRole = null;
  /* 🔑 앱부티크 대표자 마스터 1회 인증 공유 키 — 검증된 SHA-256 해시와 파생 AES 키(평문 코드 없음) */
  var MASTER_KEY = 'psj_owner_master_v1';

  function notify() {
    try { document.dispatchEvent(new CustomEvent('psj-gate-change', { detail: { app: 'land', role: curRole } })); } catch (e) {}
  }

  function gate() {
    return (window.LAND_RADAR && window.LAND_RADAR.gate) || null;
  }
  function subtleOK() {
    return !!(window.crypto && window.crypto.subtle && window.isSecureContext !== false);
  }
  function norm(code) {
    return String(code || '').trim().toUpperCase().replace(/\s+/g, '');
  }
  function b64ToBytes(b64) {
    var bin = atob(b64);
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function bytesToB64(bytes) {
    var s = '';
    for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s);
  }
  function toHex(buf) {
    var b = new Uint8Array(buf), out = '';
    for (var i = 0; i < b.length; i++) out += ('0' + b[i].toString(16)).slice(-2);
    return out;
  }
  function sha256hex(str) {
    return crypto.subtle.digest('SHA-256', enc.encode(str)).then(toHex);
  }
  function deriveKey(code, saltB64, iters, extractable) {
    var salt = b64ToBytes(saltB64);
    return crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveKey'])
      .then(function (base) {
        return crypto.subtle.deriveKey(
          { name: 'PBKDF2', salt: salt, iterations: iters, hash: 'SHA-256' },
          base,
          { name: 'AES-GCM', length: 256 },
          !!extractable,
          ['decrypt']
        );
      });
  }
  function decryptBlob(key, blobB64) {
    var raw = b64ToBytes(blobB64);
    var iv = raw.slice(0, 12);
    var ct = raw.slice(12);
    return crypto.subtle.decrypt({ name: 'AES-GCM', iv: iv }, key, ct).then(function (pt) {
      return JSON.parse(dec.decode(pt));
    });
  }

  /* 코드 검증 → 복호화 → 저장 */
  function unlock(code) {
    if (!subtleOK()) return Promise.reject(new Error('insecure'));
    var g = gate();
    if (!g) return Promise.reject(new Error('nogate'));
    var c = norm(code);
    if (!c) return Promise.reject(new Error('empty'));
    return sha256hex(g.pepper + c).then(function (h) {
      var entry = null;
      for (var i = 0; i < g.entries.length; i++) {
        if (g.entries[i].hash === h) { entry = g.entries[i]; break; }
      }
      if (!entry) throw new Error('invalid');
      return deriveKey(c, g.salt_b64, g.iters, true).then(function (key) {
        return decryptBlob(key, entry.blob).then(function (details) {
          return crypto.subtle.exportKey('raw', key).then(function (rawKey) {
            try {
              localStorage.setItem(LS_KEY, JSON.stringify({ role: entry.role, key: bytesToB64(new Uint8Array(rawKey)) }));
            } catch (e) {}
            curRole = entry.role; notify();
            return { role: entry.role, details: details };
          });
        });
      });
    });
  }

  /* 🔑 앱부티크 대표자 마스터 1회 인증 공유 키로 복원 — 저장된 파생 AES 키로 owner 암호문을 풀어 본다 */
  function ownerEntryOf(g) {
    for (var i = 0; i < g.entries.length; i++) if (g.entries[i].role === 'owner') return g.entries[i];
    return null;
  }
  function masterRawKey(g) {
    try {
      var raw = localStorage.getItem(MASTER_KEY);
      if (!raw) return null;
      var o = JSON.parse(raw);
      if (!o || o.verified !== true) return null;
      var oe = ownerEntryOf(g);
      if (!oe) return null;
      var ok = (o.hashes && o.hashes.land === oe.hash) || (!o.hashes && o.hash === oe.hash);
      if (!ok) return null;
      return (o.keys && o.keys.land) || null;
    } catch (e) { return null; }
  }
  function restoreFromMaster(g) {
    var k64 = masterRawKey(g);
    if (!k64) return Promise.resolve(null);
    var oe = ownerEntryOf(g);
    return crypto.subtle.importKey('raw', b64ToBytes(k64), { name: 'AES-GCM', length: 256 }, false, ['decrypt'])
      .then(function (key) { return decryptBlob(key, oe.blob); })
      .then(function (pl) { curRole = 'owner'; notify(); return { role: 'owner', details: pl, master: true }; })
      .catch(function () { return null; });
  }

  /* 이 기기에 저장된 해제 상태 복원 */
  function restore() {
    if (!subtleOK()) return Promise.resolve(null);
    var g = gate();
    if (!g) return Promise.resolve(null);
    var raw;
    try { raw = localStorage.getItem(LS_KEY); } catch (e) { raw = null; }
    if (!raw) return restoreFromMaster(g);
    try {
      var o = JSON.parse(raw);
      var entry = null;
      for (var i = 0; i < g.entries.length; i++) {
        if (g.entries[i].role === o.role) { entry = g.entries[i]; break; }
      }
      if (!entry || !o.key) return restoreFromMaster(g);
      return crypto.subtle.importKey('raw', b64ToBytes(o.key), { name: 'AES-GCM', length: 256 }, false, ['decrypt'])
        .then(function (key) { return decryptBlob(key, entry.blob); })
        .then(function (details) { curRole = o.role; notify(); return { role: o.role, details: details }; })
        .catch(function () { clear(); return restoreFromMaster(g); });
    } catch (e) {
      clear();
      return restoreFromMaster(g);
    }
  }

  function clear() {
    try { localStorage.removeItem(LS_KEY); } catch (e) {}
    try { localStorage.removeItem(MASTER_KEY); } catch (e) {}
    curRole = null; notify();
  }

  window.LandRadarGate = {
    norm: norm,
    unlock: unlock,
    restore: restore,
    clear: clear,
    subtleOK: subtleOK,
    role: function () { return curRole; },
    isUnlocked: function () { return !!curRole; }
  };
})();

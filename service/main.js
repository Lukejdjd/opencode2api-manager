import { createRequire } from "node:module";
var __create = Object.create;
var __getProtoOf = Object.getPrototypeOf;
var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
function __accessProp(key) {
  return this[key];
}
var __toESMCache_node;
var __toESMCache_esm;
var __toESM = (mod, isNodeMode, target) => {
  var canCache = mod != null && typeof mod === "object";
  if (canCache) {
    var cache = isNodeMode ? __toESMCache_node ??= new WeakMap : __toESMCache_esm ??= new WeakMap;
    var cached = cache.get(mod);
    if (cached)
      return cached;
  }
  target = mod != null ? __create(__getProtoOf(mod)) : {};
  const to = isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target;
  for (let key of __getOwnPropNames(mod))
    if (!__hasOwnProp.call(to, key))
      __defProp(to, key, {
        get: __accessProp.bind(mod, key),
        enumerable: true
      });
  if (canCache)
    cache.set(mod, to);
  return to;
};
var __commonJS = (cb, mod) => () => (mod || cb((mod = { exports: {} }).exports, mod), mod.exports);
var __returnValue = (v) => v;
function __exportSetter(name, newValue) {
  this[name] = __returnValue.bind(null, newValue);
}
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, {
      get: all[name],
      enumerable: true,
      configurable: true,
      set: __exportSetter.bind(all, name)
    });
};
var __esm = (fn, res) => () => (fn && (res = fn(fn = 0)), res);
var __require = /* @__PURE__ */ createRequire(import.meta.url);

// node_modules/graceful-fs/polyfills.js
var require_polyfills = __commonJS((exports, module) => {
  var constants = __require("constants");
  var origCwd = process.cwd;
  var cwd = null;
  var platform = process.env.GRACEFUL_FS_PLATFORM || process.platform;
  process.cwd = function() {
    if (!cwd)
      cwd = origCwd.call(process);
    return cwd;
  };
  try {
    process.cwd();
  } catch (er) {}
  if (typeof process.chdir === "function") {
    chdir = process.chdir;
    process.chdir = function(d) {
      cwd = null;
      chdir.call(process, d);
    };
    if (Object.setPrototypeOf)
      Object.setPrototypeOf(process.chdir, chdir);
  }
  var chdir;
  module.exports = patch;
  function patch(fs) {
    if (constants.hasOwnProperty("O_SYMLINK") && process.version.match(/^v0\.6\.[0-2]|^v0\.5\./)) {
      patchLchmod(fs);
    }
    if (!fs.lutimes) {
      patchLutimes(fs);
    }
    fs.chown = chownFix(fs.chown);
    fs.fchown = chownFix(fs.fchown);
    fs.lchown = chownFix(fs.lchown);
    fs.chmod = chmodFix(fs.chmod);
    fs.fchmod = chmodFix(fs.fchmod);
    fs.lchmod = chmodFix(fs.lchmod);
    fs.chownSync = chownFixSync(fs.chownSync);
    fs.fchownSync = chownFixSync(fs.fchownSync);
    fs.lchownSync = chownFixSync(fs.lchownSync);
    fs.chmodSync = chmodFixSync(fs.chmodSync);
    fs.fchmodSync = chmodFixSync(fs.fchmodSync);
    fs.lchmodSync = chmodFixSync(fs.lchmodSync);
    fs.stat = statFix(fs.stat);
    fs.fstat = statFix(fs.fstat);
    fs.lstat = statFix(fs.lstat);
    fs.statSync = statFixSync(fs.statSync);
    fs.fstatSync = statFixSync(fs.fstatSync);
    fs.lstatSync = statFixSync(fs.lstatSync);
    if (fs.chmod && !fs.lchmod) {
      fs.lchmod = function(path, mode, cb) {
        if (cb)
          process.nextTick(cb);
      };
      fs.lchmodSync = function() {};
    }
    if (fs.chown && !fs.lchown) {
      fs.lchown = function(path, uid, gid, cb) {
        if (cb)
          process.nextTick(cb);
      };
      fs.lchownSync = function() {};
    }
    if (platform === "win32") {
      fs.rename = typeof fs.rename !== "function" ? fs.rename : function(fs$rename) {
        function rename(from, to, cb) {
          var start = Date.now();
          var backoff = 0;
          fs$rename(from, to, function CB(er) {
            if (er && (er.code === "EACCES" || er.code === "EPERM" || er.code === "EBUSY") && Date.now() - start < 60000) {
              setTimeout(function() {
                fs.stat(to, function(stater, st) {
                  if (stater && stater.code === "ENOENT")
                    fs$rename(from, to, CB);
                  else
                    cb(er);
                });
              }, backoff);
              if (backoff < 100)
                backoff += 10;
              return;
            }
            if (cb)
              cb(er);
          });
        }
        if (Object.setPrototypeOf)
          Object.setPrototypeOf(rename, fs$rename);
        return rename;
      }(fs.rename);
    }
    fs.read = typeof fs.read !== "function" ? fs.read : function(fs$read) {
      function read(fd, buffer, offset, length, position, callback_) {
        var callback;
        if (callback_ && typeof callback_ === "function") {
          var eagCounter = 0;
          callback = function(er, _, __) {
            if (er && er.code === "EAGAIN" && eagCounter < 10) {
              eagCounter++;
              return fs$read.call(fs, fd, buffer, offset, length, position, callback);
            }
            callback_.apply(this, arguments);
          };
        }
        return fs$read.call(fs, fd, buffer, offset, length, position, callback);
      }
      if (Object.setPrototypeOf)
        Object.setPrototypeOf(read, fs$read);
      return read;
    }(fs.read);
    fs.readSync = typeof fs.readSync !== "function" ? fs.readSync : function(fs$readSync) {
      return function(fd, buffer, offset, length, position) {
        var eagCounter = 0;
        while (true) {
          try {
            return fs$readSync.call(fs, fd, buffer, offset, length, position);
          } catch (er) {
            if (er.code === "EAGAIN" && eagCounter < 10) {
              eagCounter++;
              continue;
            }
            throw er;
          }
        }
      };
    }(fs.readSync);
    function patchLchmod(fs2) {
      fs2.lchmod = function(path, mode, callback) {
        fs2.open(path, constants.O_WRONLY | constants.O_SYMLINK, mode, function(err, fd) {
          if (err) {
            if (callback)
              callback(err);
            return;
          }
          fs2.fchmod(fd, mode, function(err2) {
            fs2.close(fd, function(err22) {
              if (callback)
                callback(err2 || err22);
            });
          });
        });
      };
      fs2.lchmodSync = function(path, mode) {
        var fd = fs2.openSync(path, constants.O_WRONLY | constants.O_SYMLINK, mode);
        var threw = true;
        var ret;
        try {
          ret = fs2.fchmodSync(fd, mode);
          threw = false;
        } finally {
          if (threw) {
            try {
              fs2.closeSync(fd);
            } catch (er) {}
          } else {
            fs2.closeSync(fd);
          }
        }
        return ret;
      };
    }
    function patchLutimes(fs2) {
      if (constants.hasOwnProperty("O_SYMLINK") && fs2.futimes) {
        fs2.lutimes = function(path, at, mt, cb) {
          fs2.open(path, constants.O_SYMLINK, function(er, fd) {
            if (er) {
              if (cb)
                cb(er);
              return;
            }
            fs2.futimes(fd, at, mt, function(er2) {
              fs2.close(fd, function(er22) {
                if (cb)
                  cb(er2 || er22);
              });
            });
          });
        };
        fs2.lutimesSync = function(path, at, mt) {
          var fd = fs2.openSync(path, constants.O_SYMLINK);
          var ret;
          var threw = true;
          try {
            ret = fs2.futimesSync(fd, at, mt);
            threw = false;
          } finally {
            if (threw) {
              try {
                fs2.closeSync(fd);
              } catch (er) {}
            } else {
              fs2.closeSync(fd);
            }
          }
          return ret;
        };
      } else if (fs2.futimes) {
        fs2.lutimes = function(_a, _b, _c, cb) {
          if (cb)
            process.nextTick(cb);
        };
        fs2.lutimesSync = function() {};
      }
    }
    function chmodFix(orig) {
      if (!orig)
        return orig;
      return function(target, mode, cb) {
        return orig.call(fs, target, mode, function(er) {
          if (chownErOk(er))
            er = null;
          if (cb)
            cb.apply(this, arguments);
        });
      };
    }
    function chmodFixSync(orig) {
      if (!orig)
        return orig;
      return function(target, mode) {
        try {
          return orig.call(fs, target, mode);
        } catch (er) {
          if (!chownErOk(er))
            throw er;
        }
      };
    }
    function chownFix(orig) {
      if (!orig)
        return orig;
      return function(target, uid, gid, cb) {
        return orig.call(fs, target, uid, gid, function(er) {
          if (chownErOk(er))
            er = null;
          if (cb)
            cb.apply(this, arguments);
        });
      };
    }
    function chownFixSync(orig) {
      if (!orig)
        return orig;
      return function(target, uid, gid) {
        try {
          return orig.call(fs, target, uid, gid);
        } catch (er) {
          if (!chownErOk(er))
            throw er;
        }
      };
    }
    function statFix(orig) {
      if (!orig)
        return orig;
      return function(target, options, cb) {
        if (typeof options === "function") {
          cb = options;
          options = null;
        }
        function callback(er, stats) {
          if (stats) {
            if (stats.uid < 0)
              stats.uid += 4294967296;
            if (stats.gid < 0)
              stats.gid += 4294967296;
          }
          if (cb)
            cb.apply(this, arguments);
        }
        return options ? orig.call(fs, target, options, callback) : orig.call(fs, target, callback);
      };
    }
    function statFixSync(orig) {
      if (!orig)
        return orig;
      return function(target, options) {
        var stats = options ? orig.call(fs, target, options) : orig.call(fs, target);
        if (stats) {
          if (stats.uid < 0)
            stats.uid += 4294967296;
          if (stats.gid < 0)
            stats.gid += 4294967296;
        }
        return stats;
      };
    }
    function chownErOk(er) {
      if (!er)
        return true;
      if (er.code === "ENOSYS")
        return true;
      var nonroot = !process.getuid || process.getuid() !== 0;
      if (nonroot) {
        if (er.code === "EINVAL" || er.code === "EPERM")
          return true;
      }
      return false;
    }
  }
});

// node_modules/graceful-fs/legacy-streams.js
var require_legacy_streams = __commonJS((exports, module) => {
  var Stream = __require("stream").Stream;
  module.exports = legacy;
  function legacy(fs) {
    return {
      ReadStream,
      WriteStream
    };
    function ReadStream(path, options) {
      if (!(this instanceof ReadStream))
        return new ReadStream(path, options);
      Stream.call(this);
      var self = this;
      this.path = path;
      this.fd = null;
      this.readable = true;
      this.paused = false;
      this.flags = "r";
      this.mode = 438;
      this.bufferSize = 64 * 1024;
      options = options || {};
      var keys = Object.keys(options);
      for (var index = 0, length = keys.length;index < length; index++) {
        var key = keys[index];
        this[key] = options[key];
      }
      if (this.encoding)
        this.setEncoding(this.encoding);
      if (this.start !== undefined) {
        if (typeof this.start !== "number") {
          throw TypeError("start must be a Number");
        }
        if (this.end === undefined) {
          this.end = Infinity;
        } else if (typeof this.end !== "number") {
          throw TypeError("end must be a Number");
        }
        if (this.start > this.end) {
          throw new Error("start must be <= end");
        }
        this.pos = this.start;
      }
      if (this.fd !== null) {
        process.nextTick(function() {
          self._read();
        });
        return;
      }
      fs.open(this.path, this.flags, this.mode, function(err, fd) {
        if (err) {
          self.emit("error", err);
          self.readable = false;
          return;
        }
        self.fd = fd;
        self.emit("open", fd);
        self._read();
      });
    }
    function WriteStream(path, options) {
      if (!(this instanceof WriteStream))
        return new WriteStream(path, options);
      Stream.call(this);
      this.path = path;
      this.fd = null;
      this.writable = true;
      this.flags = "w";
      this.encoding = "binary";
      this.mode = 438;
      this.bytesWritten = 0;
      options = options || {};
      var keys = Object.keys(options);
      for (var index = 0, length = keys.length;index < length; index++) {
        var key = keys[index];
        this[key] = options[key];
      }
      if (this.start !== undefined) {
        if (typeof this.start !== "number") {
          throw TypeError("start must be a Number");
        }
        if (this.start < 0) {
          throw new Error("start must be >= zero");
        }
        this.pos = this.start;
      }
      this.busy = false;
      this._queue = [];
      if (this.fd === null) {
        this._open = fs.open;
        this._queue.push([this._open, this.path, this.flags, this.mode, undefined]);
        this.flush();
      }
    }
  }
});

// node_modules/graceful-fs/clone.js
var require_clone = __commonJS((exports, module) => {
  module.exports = clone;
  var getPrototypeOf = Object.getPrototypeOf || function(obj) {
    return obj.__proto__;
  };
  function clone(obj) {
    if (obj === null || typeof obj !== "object")
      return obj;
    if (obj instanceof Object)
      var copy = { __proto__: getPrototypeOf(obj) };
    else
      var copy = Object.create(null);
    Object.getOwnPropertyNames(obj).forEach(function(key) {
      Object.defineProperty(copy, key, Object.getOwnPropertyDescriptor(obj, key));
    });
    return copy;
  }
});

// node_modules/graceful-fs/graceful-fs.js
var require_graceful_fs = __commonJS((exports, module) => {
  var fs = __require("fs");
  var polyfills = require_polyfills();
  var legacy = require_legacy_streams();
  var clone = require_clone();
  var util = __require("util");
  var gracefulQueue;
  var previousSymbol;
  if (typeof Symbol === "function" && typeof Symbol.for === "function") {
    gracefulQueue = Symbol.for("graceful-fs.queue");
    previousSymbol = Symbol.for("graceful-fs.previous");
  } else {
    gracefulQueue = "___graceful-fs.queue";
    previousSymbol = "___graceful-fs.previous";
  }
  function noop() {}
  function publishQueue(context, queue2) {
    Object.defineProperty(context, gracefulQueue, {
      get: function() {
        return queue2;
      }
    });
  }
  var debug = noop;
  if (util.debuglog)
    debug = util.debuglog("gfs4");
  else if (/\bgfs4\b/i.test(process.env.NODE_DEBUG || ""))
    debug = function() {
      var m = util.format.apply(util, arguments);
      m = "GFS4: " + m.split(/\n/).join(`
GFS4: `);
      console.error(m);
    };
  if (!fs[gracefulQueue]) {
    queue = global[gracefulQueue] || [];
    publishQueue(fs, queue);
    fs.close = function(fs$close) {
      function close(fd, cb) {
        return fs$close.call(fs, fd, function(err) {
          if (!err) {
            resetQueue();
          }
          if (typeof cb === "function")
            cb.apply(this, arguments);
        });
      }
      Object.defineProperty(close, previousSymbol, {
        value: fs$close
      });
      return close;
    }(fs.close);
    fs.closeSync = function(fs$closeSync) {
      function closeSync(fd) {
        fs$closeSync.apply(fs, arguments);
        resetQueue();
      }
      Object.defineProperty(closeSync, previousSymbol, {
        value: fs$closeSync
      });
      return closeSync;
    }(fs.closeSync);
    if (/\bgfs4\b/i.test(process.env.NODE_DEBUG || "")) {
      process.on("exit", function() {
        debug(fs[gracefulQueue]);
        __require("assert").equal(fs[gracefulQueue].length, 0);
      });
    }
  }
  var queue;
  if (!global[gracefulQueue]) {
    publishQueue(global, fs[gracefulQueue]);
  }
  module.exports = patch(clone(fs));
  if (process.env.TEST_GRACEFUL_FS_GLOBAL_PATCH && !fs.__patched) {
    module.exports = patch(fs);
    fs.__patched = true;
  }
  function patch(fs2) {
    polyfills(fs2);
    fs2.gracefulify = patch;
    fs2.createReadStream = createReadStream;
    fs2.createWriteStream = createWriteStream;
    var fs$readFile = fs2.readFile;
    fs2.readFile = readFile;
    function readFile(path, options, cb) {
      if (typeof options === "function")
        cb = options, options = null;
      return go$readFile(path, options, cb);
      function go$readFile(path2, options2, cb2, startTime) {
        return fs$readFile(path2, options2, function(err) {
          if (err && (err.code === "EMFILE" || err.code === "ENFILE"))
            enqueue([go$readFile, [path2, options2, cb2], err, startTime || Date.now(), Date.now()]);
          else {
            if (typeof cb2 === "function")
              cb2.apply(this, arguments);
          }
        });
      }
    }
    var fs$writeFile = fs2.writeFile;
    fs2.writeFile = writeFile;
    function writeFile(path, data, options, cb) {
      if (typeof options === "function")
        cb = options, options = null;
      return go$writeFile(path, data, options, cb);
      function go$writeFile(path2, data2, options2, cb2, startTime) {
        return fs$writeFile(path2, data2, options2, function(err) {
          if (err && (err.code === "EMFILE" || err.code === "ENFILE"))
            enqueue([go$writeFile, [path2, data2, options2, cb2], err, startTime || Date.now(), Date.now()]);
          else {
            if (typeof cb2 === "function")
              cb2.apply(this, arguments);
          }
        });
      }
    }
    var fs$appendFile = fs2.appendFile;
    if (fs$appendFile)
      fs2.appendFile = appendFile;
    function appendFile(path, data, options, cb) {
      if (typeof options === "function")
        cb = options, options = null;
      return go$appendFile(path, data, options, cb);
      function go$appendFile(path2, data2, options2, cb2, startTime) {
        return fs$appendFile(path2, data2, options2, function(err) {
          if (err && (err.code === "EMFILE" || err.code === "ENFILE"))
            enqueue([go$appendFile, [path2, data2, options2, cb2], err, startTime || Date.now(), Date.now()]);
          else {
            if (typeof cb2 === "function")
              cb2.apply(this, arguments);
          }
        });
      }
    }
    var fs$copyFile = fs2.copyFile;
    if (fs$copyFile)
      fs2.copyFile = copyFile;
    function copyFile(src, dest, flags, cb) {
      if (typeof flags === "function") {
        cb = flags;
        flags = 0;
      }
      return go$copyFile(src, dest, flags, cb);
      function go$copyFile(src2, dest2, flags2, cb2, startTime) {
        return fs$copyFile(src2, dest2, flags2, function(err) {
          if (err && (err.code === "EMFILE" || err.code === "ENFILE"))
            enqueue([go$copyFile, [src2, dest2, flags2, cb2], err, startTime || Date.now(), Date.now()]);
          else {
            if (typeof cb2 === "function")
              cb2.apply(this, arguments);
          }
        });
      }
    }
    var fs$readdir = fs2.readdir;
    fs2.readdir = readdir;
    var noReaddirOptionVersions = /^v[0-5]\./;
    function readdir(path, options, cb) {
      if (typeof options === "function")
        cb = options, options = null;
      var go$readdir = noReaddirOptionVersions.test(process.version) ? function go$readdir2(path2, options2, cb2, startTime) {
        return fs$readdir(path2, fs$readdirCallback(path2, options2, cb2, startTime));
      } : function go$readdir2(path2, options2, cb2, startTime) {
        return fs$readdir(path2, options2, fs$readdirCallback(path2, options2, cb2, startTime));
      };
      return go$readdir(path, options, cb);
      function fs$readdirCallback(path2, options2, cb2, startTime) {
        return function(err, files) {
          if (err && (err.code === "EMFILE" || err.code === "ENFILE"))
            enqueue([
              go$readdir,
              [path2, options2, cb2],
              err,
              startTime || Date.now(),
              Date.now()
            ]);
          else {
            if (files && files.sort)
              files.sort();
            if (typeof cb2 === "function")
              cb2.call(this, err, files);
          }
        };
      }
    }
    if (process.version.substr(0, 4) === "v0.8") {
      var legStreams = legacy(fs2);
      ReadStream = legStreams.ReadStream;
      WriteStream = legStreams.WriteStream;
    }
    var fs$ReadStream = fs2.ReadStream;
    if (fs$ReadStream) {
      ReadStream.prototype = Object.create(fs$ReadStream.prototype);
      ReadStream.prototype.open = ReadStream$open;
    }
    var fs$WriteStream = fs2.WriteStream;
    if (fs$WriteStream) {
      WriteStream.prototype = Object.create(fs$WriteStream.prototype);
      WriteStream.prototype.open = WriteStream$open;
    }
    Object.defineProperty(fs2, "ReadStream", {
      get: function() {
        return ReadStream;
      },
      set: function(val) {
        ReadStream = val;
      },
      enumerable: true,
      configurable: true
    });
    Object.defineProperty(fs2, "WriteStream", {
      get: function() {
        return WriteStream;
      },
      set: function(val) {
        WriteStream = val;
      },
      enumerable: true,
      configurable: true
    });
    var FileReadStream = ReadStream;
    Object.defineProperty(fs2, "FileReadStream", {
      get: function() {
        return FileReadStream;
      },
      set: function(val) {
        FileReadStream = val;
      },
      enumerable: true,
      configurable: true
    });
    var FileWriteStream = WriteStream;
    Object.defineProperty(fs2, "FileWriteStream", {
      get: function() {
        return FileWriteStream;
      },
      set: function(val) {
        FileWriteStream = val;
      },
      enumerable: true,
      configurable: true
    });
    function ReadStream(path, options) {
      if (this instanceof ReadStream)
        return fs$ReadStream.apply(this, arguments), this;
      else
        return ReadStream.apply(Object.create(ReadStream.prototype), arguments);
    }
    function ReadStream$open() {
      var that = this;
      open(that.path, that.flags, that.mode, function(err, fd) {
        if (err) {
          if (that.autoClose)
            that.destroy();
          that.emit("error", err);
        } else {
          that.fd = fd;
          that.emit("open", fd);
          that.read();
        }
      });
    }
    function WriteStream(path, options) {
      if (this instanceof WriteStream)
        return fs$WriteStream.apply(this, arguments), this;
      else
        return WriteStream.apply(Object.create(WriteStream.prototype), arguments);
    }
    function WriteStream$open() {
      var that = this;
      open(that.path, that.flags, that.mode, function(err, fd) {
        if (err) {
          that.destroy();
          that.emit("error", err);
        } else {
          that.fd = fd;
          that.emit("open", fd);
        }
      });
    }
    function createReadStream(path, options) {
      return new fs2.ReadStream(path, options);
    }
    function createWriteStream(path, options) {
      return new fs2.WriteStream(path, options);
    }
    var fs$open = fs2.open;
    fs2.open = open;
    function open(path, flags, mode, cb) {
      if (typeof mode === "function")
        cb = mode, mode = null;
      return go$open(path, flags, mode, cb);
      function go$open(path2, flags2, mode2, cb2, startTime) {
        return fs$open(path2, flags2, mode2, function(err, fd) {
          if (err && (err.code === "EMFILE" || err.code === "ENFILE"))
            enqueue([go$open, [path2, flags2, mode2, cb2], err, startTime || Date.now(), Date.now()]);
          else {
            if (typeof cb2 === "function")
              cb2.apply(this, arguments);
          }
        });
      }
    }
    return fs2;
  }
  function enqueue(elem) {
    debug("ENQUEUE", elem[0].name, elem[1]);
    fs[gracefulQueue].push(elem);
    retry();
  }
  var retryTimer;
  function resetQueue() {
    var now = Date.now();
    for (var i = 0;i < fs[gracefulQueue].length; ++i) {
      if (fs[gracefulQueue][i].length > 2) {
        fs[gracefulQueue][i][3] = now;
        fs[gracefulQueue][i][4] = now;
      }
    }
    retry();
  }
  function retry() {
    clearTimeout(retryTimer);
    retryTimer = undefined;
    if (fs[gracefulQueue].length === 0)
      return;
    var elem = fs[gracefulQueue].shift();
    var fn = elem[0];
    var args = elem[1];
    var err = elem[2];
    var startTime = elem[3];
    var lastTime = elem[4];
    if (startTime === undefined) {
      debug("RETRY", fn.name, args);
      fn.apply(null, args);
    } else if (Date.now() - startTime >= 60000) {
      debug("TIMEOUT", fn.name, args);
      var cb = args.pop();
      if (typeof cb === "function")
        cb.call(null, err);
    } else {
      var sinceAttempt = Date.now() - lastTime;
      var sinceStart = Math.max(lastTime - startTime, 1);
      var desiredDelay = Math.min(sinceStart * 1.2, 100);
      if (sinceAttempt >= desiredDelay) {
        debug("RETRY", fn.name, args);
        fn.apply(null, args.concat([startTime]));
      } else {
        fs[gracefulQueue].push(elem);
      }
    }
    if (retryTimer === undefined) {
      retryTimer = setTimeout(retry, 0);
    }
  }
});

// node_modules/retry/lib/retry_operation.js
var require_retry_operation = __commonJS((exports, module) => {
  function RetryOperation(timeouts, options) {
    if (typeof options === "boolean") {
      options = { forever: options };
    }
    this._originalTimeouts = JSON.parse(JSON.stringify(timeouts));
    this._timeouts = timeouts;
    this._options = options || {};
    this._maxRetryTime = options && options.maxRetryTime || Infinity;
    this._fn = null;
    this._errors = [];
    this._attempts = 1;
    this._operationTimeout = null;
    this._operationTimeoutCb = null;
    this._timeout = null;
    this._operationStart = null;
    if (this._options.forever) {
      this._cachedTimeouts = this._timeouts.slice(0);
    }
  }
  module.exports = RetryOperation;
  RetryOperation.prototype.reset = function() {
    this._attempts = 1;
    this._timeouts = this._originalTimeouts;
  };
  RetryOperation.prototype.stop = function() {
    if (this._timeout) {
      clearTimeout(this._timeout);
    }
    this._timeouts = [];
    this._cachedTimeouts = null;
  };
  RetryOperation.prototype.retry = function(err) {
    if (this._timeout) {
      clearTimeout(this._timeout);
    }
    if (!err) {
      return false;
    }
    var currentTime = new Date().getTime();
    if (err && currentTime - this._operationStart >= this._maxRetryTime) {
      this._errors.unshift(new Error("RetryOperation timeout occurred"));
      return false;
    }
    this._errors.push(err);
    var timeout = this._timeouts.shift();
    if (timeout === undefined) {
      if (this._cachedTimeouts) {
        this._errors.splice(this._errors.length - 1, this._errors.length);
        this._timeouts = this._cachedTimeouts.slice(0);
        timeout = this._timeouts.shift();
      } else {
        return false;
      }
    }
    var self = this;
    var timer = setTimeout(function() {
      self._attempts++;
      if (self._operationTimeoutCb) {
        self._timeout = setTimeout(function() {
          self._operationTimeoutCb(self._attempts);
        }, self._operationTimeout);
        if (self._options.unref) {
          self._timeout.unref();
        }
      }
      self._fn(self._attempts);
    }, timeout);
    if (this._options.unref) {
      timer.unref();
    }
    return true;
  };
  RetryOperation.prototype.attempt = function(fn, timeoutOps) {
    this._fn = fn;
    if (timeoutOps) {
      if (timeoutOps.timeout) {
        this._operationTimeout = timeoutOps.timeout;
      }
      if (timeoutOps.cb) {
        this._operationTimeoutCb = timeoutOps.cb;
      }
    }
    var self = this;
    if (this._operationTimeoutCb) {
      this._timeout = setTimeout(function() {
        self._operationTimeoutCb();
      }, self._operationTimeout);
    }
    this._operationStart = new Date().getTime();
    this._fn(this._attempts);
  };
  RetryOperation.prototype.try = function(fn) {
    console.log("Using RetryOperation.try() is deprecated");
    this.attempt(fn);
  };
  RetryOperation.prototype.start = function(fn) {
    console.log("Using RetryOperation.start() is deprecated");
    this.attempt(fn);
  };
  RetryOperation.prototype.start = RetryOperation.prototype.try;
  RetryOperation.prototype.errors = function() {
    return this._errors;
  };
  RetryOperation.prototype.attempts = function() {
    return this._attempts;
  };
  RetryOperation.prototype.mainError = function() {
    if (this._errors.length === 0) {
      return null;
    }
    var counts = {};
    var mainError = null;
    var mainErrorCount = 0;
    for (var i = 0;i < this._errors.length; i++) {
      var error = this._errors[i];
      var message = error.message;
      var count = (counts[message] || 0) + 1;
      counts[message] = count;
      if (count >= mainErrorCount) {
        mainError = error;
        mainErrorCount = count;
      }
    }
    return mainError;
  };
});

// node_modules/retry/lib/retry.js
var require_retry = __commonJS((exports) => {
  var RetryOperation = require_retry_operation();
  exports.operation = function(options) {
    var timeouts = exports.timeouts(options);
    return new RetryOperation(timeouts, {
      forever: options && options.forever,
      unref: options && options.unref,
      maxRetryTime: options && options.maxRetryTime
    });
  };
  exports.timeouts = function(options) {
    if (options instanceof Array) {
      return [].concat(options);
    }
    var opts = {
      retries: 10,
      factor: 2,
      minTimeout: 1 * 1000,
      maxTimeout: Infinity,
      randomize: false
    };
    for (var key in options) {
      opts[key] = options[key];
    }
    if (opts.minTimeout > opts.maxTimeout) {
      throw new Error("minTimeout is greater than maxTimeout");
    }
    var timeouts = [];
    for (var i = 0;i < opts.retries; i++) {
      timeouts.push(this.createTimeout(i, opts));
    }
    if (options && options.forever && !timeouts.length) {
      timeouts.push(this.createTimeout(i, opts));
    }
    timeouts.sort(function(a, b) {
      return a - b;
    });
    return timeouts;
  };
  exports.createTimeout = function(attempt, opts) {
    var random = opts.randomize ? Math.random() + 1 : 1;
    var timeout = Math.round(random * opts.minTimeout * Math.pow(opts.factor, attempt));
    timeout = Math.min(timeout, opts.maxTimeout);
    return timeout;
  };
  exports.wrap = function(obj, options, methods) {
    if (options instanceof Array) {
      methods = options;
      options = null;
    }
    if (!methods) {
      methods = [];
      for (var key in obj) {
        if (typeof obj[key] === "function") {
          methods.push(key);
        }
      }
    }
    for (var i = 0;i < methods.length; i++) {
      var method = methods[i];
      var original = obj[method];
      obj[method] = function retryWrapper(original2) {
        var op = exports.operation(options);
        var args = Array.prototype.slice.call(arguments, 1);
        var callback = args.pop();
        args.push(function(err) {
          if (op.retry(err)) {
            return;
          }
          if (err) {
            arguments[0] = op.mainError();
          }
          callback.apply(this, arguments);
        });
        op.attempt(function() {
          original2.apply(obj, args);
        });
      }.bind(obj, original);
      obj[method].options = options;
    }
  };
});

// node_modules/signal-exit/signals.js
var require_signals = __commonJS((exports, module) => {
  module.exports = [
    "SIGABRT",
    "SIGALRM",
    "SIGHUP",
    "SIGINT",
    "SIGTERM"
  ];
  if (process.platform !== "win32") {
    module.exports.push("SIGVTALRM", "SIGXCPU", "SIGXFSZ", "SIGUSR2", "SIGTRAP", "SIGSYS", "SIGQUIT", "SIGIOT");
  }
  if (process.platform === "linux") {
    module.exports.push("SIGIO", "SIGPOLL", "SIGPWR", "SIGSTKFLT", "SIGUNUSED");
  }
});

// node_modules/signal-exit/index.js
var require_signal_exit = __commonJS((exports, module) => {
  var process2 = global.process;
  var processOk = function(process3) {
    return process3 && typeof process3 === "object" && typeof process3.removeListener === "function" && typeof process3.emit === "function" && typeof process3.reallyExit === "function" && typeof process3.listeners === "function" && typeof process3.kill === "function" && typeof process3.pid === "number" && typeof process3.on === "function";
  };
  if (!processOk(process2)) {
    module.exports = function() {
      return function() {};
    };
  } else {
    assert = __require("assert");
    signals = require_signals();
    isWin = /^win/i.test(process2.platform);
    EE = __require("events");
    if (typeof EE !== "function") {
      EE = EE.EventEmitter;
    }
    if (process2.__signal_exit_emitter__) {
      emitter = process2.__signal_exit_emitter__;
    } else {
      emitter = process2.__signal_exit_emitter__ = new EE;
      emitter.count = 0;
      emitter.emitted = {};
    }
    if (!emitter.infinite) {
      emitter.setMaxListeners(Infinity);
      emitter.infinite = true;
    }
    module.exports = function(cb, opts) {
      if (!processOk(global.process)) {
        return function() {};
      }
      assert.equal(typeof cb, "function", "a callback must be provided for exit handler");
      if (loaded === false) {
        load();
      }
      var ev = "exit";
      if (opts && opts.alwaysLast) {
        ev = "afterexit";
      }
      var remove = function() {
        emitter.removeListener(ev, cb);
        if (emitter.listeners("exit").length === 0 && emitter.listeners("afterexit").length === 0) {
          unload();
        }
      };
      emitter.on(ev, cb);
      return remove;
    };
    unload = function unload2() {
      if (!loaded || !processOk(global.process)) {
        return;
      }
      loaded = false;
      signals.forEach(function(sig) {
        try {
          process2.removeListener(sig, sigListeners[sig]);
        } catch (er) {}
      });
      process2.emit = originalProcessEmit;
      process2.reallyExit = originalProcessReallyExit;
      emitter.count -= 1;
    };
    module.exports.unload = unload;
    emit = function emit2(event, code, signal) {
      if (emitter.emitted[event]) {
        return;
      }
      emitter.emitted[event] = true;
      emitter.emit(event, code, signal);
    };
    sigListeners = {};
    signals.forEach(function(sig) {
      sigListeners[sig] = function listener() {
        if (!processOk(global.process)) {
          return;
        }
        var listeners = process2.listeners(sig);
        if (listeners.length === emitter.count) {
          unload();
          emit("exit", null, sig);
          emit("afterexit", null, sig);
          if (isWin && sig === "SIGHUP") {
            sig = "SIGINT";
          }
          process2.kill(process2.pid, sig);
        }
      };
    });
    module.exports.signals = function() {
      return signals;
    };
    loaded = false;
    load = function load2() {
      if (loaded || !processOk(global.process)) {
        return;
      }
      loaded = true;
      emitter.count += 1;
      signals = signals.filter(function(sig) {
        try {
          process2.on(sig, sigListeners[sig]);
          return true;
        } catch (er) {
          return false;
        }
      });
      process2.emit = processEmit;
      process2.reallyExit = processReallyExit;
    };
    module.exports.load = load;
    originalProcessReallyExit = process2.reallyExit;
    processReallyExit = function processReallyExit2(code) {
      if (!processOk(global.process)) {
        return;
      }
      process2.exitCode = code || 0;
      emit("exit", process2.exitCode, null);
      emit("afterexit", process2.exitCode, null);
      originalProcessReallyExit.call(process2, process2.exitCode);
    };
    originalProcessEmit = process2.emit;
    processEmit = function processEmit2(ev, arg) {
      if (ev === "exit" && processOk(global.process)) {
        if (arg !== undefined) {
          process2.exitCode = arg;
        }
        var ret = originalProcessEmit.apply(this, arguments);
        emit("exit", process2.exitCode, null);
        emit("afterexit", process2.exitCode, null);
        return ret;
      } else {
        return originalProcessEmit.apply(this, arguments);
      }
    };
  }
  var assert;
  var signals;
  var isWin;
  var EE;
  var emitter;
  var unload;
  var emit;
  var sigListeners;
  var loaded;
  var load;
  var originalProcessReallyExit;
  var processReallyExit;
  var originalProcessEmit;
  var processEmit;
});

// node_modules/proper-lockfile/lib/mtime-precision.js
var require_mtime_precision = __commonJS((exports, module) => {
  var cacheSymbol = Symbol();
  function probe(file, fs, callback) {
    const cachedPrecision = fs[cacheSymbol];
    if (cachedPrecision) {
      return fs.stat(file, (err, stat) => {
        if (err) {
          return callback(err);
        }
        callback(null, stat.mtime, cachedPrecision);
      });
    }
    const mtime = new Date(Math.ceil(Date.now() / 1000) * 1000 + 5);
    fs.utimes(file, mtime, mtime, (err) => {
      if (err) {
        return callback(err);
      }
      fs.stat(file, (err2, stat) => {
        if (err2) {
          return callback(err2);
        }
        const precision = stat.mtime.getTime() % 1000 === 0 ? "s" : "ms";
        Object.defineProperty(fs, cacheSymbol, { value: precision });
        callback(null, stat.mtime, precision);
      });
    });
  }
  function getMtime(precision) {
    let now = Date.now();
    if (precision === "s") {
      now = Math.ceil(now / 1000) * 1000;
    }
    return new Date(now);
  }
  exports.probe = probe;
  exports.getMtime = getMtime;
});

// node_modules/proper-lockfile/lib/lockfile.js
var require_lockfile = __commonJS((exports, module) => {
  var path = __require("path");
  var fs = require_graceful_fs();
  var retry = require_retry();
  var onExit = require_signal_exit();
  var mtimePrecision = require_mtime_precision();
  var locks = {};
  function getLockFile(file, options) {
    return options.lockfilePath || `${file}.lock`;
  }
  function resolveCanonicalPath(file, options, callback) {
    if (!options.realpath) {
      return callback(null, path.resolve(file));
    }
    options.fs.realpath(file, callback);
  }
  function acquireLock(file, options, callback) {
    const lockfilePath = getLockFile(file, options);
    options.fs.mkdir(lockfilePath, (err) => {
      if (!err) {
        return mtimePrecision.probe(lockfilePath, options.fs, (err2, mtime, mtimePrecision2) => {
          if (err2) {
            options.fs.rmdir(lockfilePath, () => {});
            return callback(err2);
          }
          callback(null, mtime, mtimePrecision2);
        });
      }
      if (err.code !== "EEXIST") {
        return callback(err);
      }
      if (options.stale <= 0) {
        return callback(Object.assign(new Error("Lock file is already being held"), { code: "ELOCKED", file }));
      }
      options.fs.stat(lockfilePath, (err2, stat) => {
        if (err2) {
          if (err2.code === "ENOENT") {
            return acquireLock(file, { ...options, stale: 0 }, callback);
          }
          return callback(err2);
        }
        if (!isLockStale(stat, options)) {
          return callback(Object.assign(new Error("Lock file is already being held"), { code: "ELOCKED", file }));
        }
        removeLock(file, options, (err3) => {
          if (err3) {
            return callback(err3);
          }
          acquireLock(file, { ...options, stale: 0 }, callback);
        });
      });
    });
  }
  function isLockStale(stat, options) {
    return stat.mtime.getTime() < Date.now() - options.stale;
  }
  function removeLock(file, options, callback) {
    options.fs.rmdir(getLockFile(file, options), (err) => {
      if (err && err.code !== "ENOENT") {
        return callback(err);
      }
      callback();
    });
  }
  function updateLock(file, options) {
    const lock2 = locks[file];
    if (lock2.updateTimeout) {
      return;
    }
    lock2.updateDelay = lock2.updateDelay || options.update;
    lock2.updateTimeout = setTimeout(() => {
      lock2.updateTimeout = null;
      options.fs.stat(lock2.lockfilePath, (err, stat) => {
        const isOverThreshold = lock2.lastUpdate + options.stale < Date.now();
        if (err) {
          if (err.code === "ENOENT" || isOverThreshold) {
            return setLockAsCompromised(file, lock2, Object.assign(err, { code: "ECOMPROMISED" }));
          }
          lock2.updateDelay = 1000;
          return updateLock(file, options);
        }
        const isMtimeOurs = lock2.mtime.getTime() === stat.mtime.getTime();
        if (!isMtimeOurs) {
          return setLockAsCompromised(file, lock2, Object.assign(new Error("Unable to update lock within the stale threshold"), { code: "ECOMPROMISED" }));
        }
        const mtime = mtimePrecision.getMtime(lock2.mtimePrecision);
        options.fs.utimes(lock2.lockfilePath, mtime, mtime, (err2) => {
          const isOverThreshold2 = lock2.lastUpdate + options.stale < Date.now();
          if (lock2.released) {
            return;
          }
          if (err2) {
            if (err2.code === "ENOENT" || isOverThreshold2) {
              return setLockAsCompromised(file, lock2, Object.assign(err2, { code: "ECOMPROMISED" }));
            }
            lock2.updateDelay = 1000;
            return updateLock(file, options);
          }
          lock2.mtime = mtime;
          lock2.lastUpdate = Date.now();
          lock2.updateDelay = null;
          updateLock(file, options);
        });
      });
    }, lock2.updateDelay);
    if (lock2.updateTimeout.unref) {
      lock2.updateTimeout.unref();
    }
  }
  function setLockAsCompromised(file, lock2, err) {
    lock2.released = true;
    if (lock2.updateTimeout) {
      clearTimeout(lock2.updateTimeout);
    }
    if (locks[file] === lock2) {
      delete locks[file];
    }
    lock2.options.onCompromised(err);
  }
  function lock(file, options, callback) {
    options = {
      stale: 1e4,
      update: null,
      realpath: true,
      retries: 0,
      fs,
      onCompromised: (err) => {
        throw err;
      },
      ...options
    };
    options.retries = options.retries || 0;
    options.retries = typeof options.retries === "number" ? { retries: options.retries } : options.retries;
    options.stale = Math.max(options.stale || 0, 2000);
    options.update = options.update == null ? options.stale / 2 : options.update || 0;
    options.update = Math.max(Math.min(options.update, options.stale / 2), 1000);
    resolveCanonicalPath(file, options, (err, file2) => {
      if (err) {
        return callback(err);
      }
      const operation = retry.operation(options.retries);
      operation.attempt(() => {
        acquireLock(file2, options, (err2, mtime, mtimePrecision2) => {
          if (operation.retry(err2)) {
            return;
          }
          if (err2) {
            return callback(operation.mainError());
          }
          const lock2 = locks[file2] = {
            lockfilePath: getLockFile(file2, options),
            mtime,
            mtimePrecision: mtimePrecision2,
            options,
            lastUpdate: Date.now()
          };
          updateLock(file2, options);
          callback(null, (releasedCallback) => {
            if (lock2.released) {
              return releasedCallback && releasedCallback(Object.assign(new Error("Lock is already released"), { code: "ERELEASED" }));
            }
            unlock(file2, { ...options, realpath: false }, releasedCallback);
          });
        });
      });
    });
  }
  function unlock(file, options, callback) {
    options = {
      fs,
      realpath: true,
      ...options
    };
    resolveCanonicalPath(file, options, (err, file2) => {
      if (err) {
        return callback(err);
      }
      const lock2 = locks[file2];
      if (!lock2) {
        return callback(Object.assign(new Error("Lock is not acquired/owned by you"), { code: "ENOTACQUIRED" }));
      }
      lock2.updateTimeout && clearTimeout(lock2.updateTimeout);
      lock2.released = true;
      delete locks[file2];
      removeLock(file2, options, callback);
    });
  }
  function check(file, options, callback) {
    options = {
      stale: 1e4,
      realpath: true,
      fs,
      ...options
    };
    options.stale = Math.max(options.stale || 0, 2000);
    resolveCanonicalPath(file, options, (err, file2) => {
      if (err) {
        return callback(err);
      }
      options.fs.stat(getLockFile(file2, options), (err2, stat) => {
        if (err2) {
          return err2.code === "ENOENT" ? callback(null, false) : callback(err2);
        }
        return callback(null, !isLockStale(stat, options));
      });
    });
  }
  function getLocks() {
    return locks;
  }
  onExit(() => {
    for (const file in locks) {
      const options = locks[file].options;
      try {
        options.fs.rmdirSync(getLockFile(file, options));
      } catch (e) {}
    }
  });
  exports.lock = lock;
  exports.unlock = unlock;
  exports.check = check;
  exports.getLocks = getLocks;
});

// node_modules/proper-lockfile/lib/adapter.js
var require_adapter = __commonJS((exports, module) => {
  var fs = require_graceful_fs();
  function createSyncFs(fs2) {
    const methods = ["mkdir", "realpath", "stat", "rmdir", "utimes"];
    const newFs = { ...fs2 };
    methods.forEach((method) => {
      newFs[method] = (...args) => {
        const callback = args.pop();
        let ret;
        try {
          ret = fs2[`${method}Sync`](...args);
        } catch (err) {
          return callback(err);
        }
        callback(null, ret);
      };
    });
    return newFs;
  }
  function toPromise(method) {
    return (...args) => new Promise((resolve, reject) => {
      args.push((err, result) => {
        if (err) {
          reject(err);
        } else {
          resolve(result);
        }
      });
      method(...args);
    });
  }
  function toSync(method) {
    return (...args) => {
      let err;
      let result;
      args.push((_err, _result) => {
        err = _err;
        result = _result;
      });
      method(...args);
      if (err) {
        throw err;
      }
      return result;
    };
  }
  function toSyncOptions(options) {
    options = { ...options };
    options.fs = createSyncFs(options.fs || fs);
    if (typeof options.retries === "number" && options.retries > 0 || options.retries && typeof options.retries.retries === "number" && options.retries.retries > 0) {
      throw Object.assign(new Error("Cannot use retries with the sync api"), { code: "ESYNC" });
    }
    return options;
  }
  module.exports = {
    toPromise,
    toSync,
    toSyncOptions
  };
});

// node_modules/proper-lockfile/index.js
var require_proper_lockfile = __commonJS((exports, module) => {
  var lockfile = require_lockfile();
  var { toPromise, toSync, toSyncOptions } = require_adapter();
  async function lock(file, options) {
    const release = await toPromise(lockfile.lock)(file, options);
    return toPromise(release);
  }
  function lockSync(file, options) {
    const release = toSync(lockfile.lock)(file, toSyncOptions(options));
    return toSync(release);
  }
  function unlock(file, options) {
    return toPromise(lockfile.unlock)(file, options);
  }
  function unlockSync(file, options) {
    return toSync(lockfile.unlock)(file, toSyncOptions(options));
  }
  function check(file, options) {
    return toPromise(lockfile.check)(file, options);
  }
  function checkSync(file, options) {
    return toSync(lockfile.check)(file, toSyncOptions(options));
  }
  module.exports = lock;
  module.exports.lock = lock;
  module.exports.unlock = unlock;
  module.exports.lockSync = lockSync;
  module.exports.unlockSync = unlockSync;
  module.exports.check = check;
  module.exports.checkSync = checkSync;
});

// node_modules/jsonc-parser/lib/esm/impl/scanner.js
function createScanner(text, ignoreTrivia = false) {
  const len = text.length;
  let pos = 0, value = "", tokenOffset = 0, token = 16, lineNumber = 0, lineStartOffset = 0, tokenLineStartOffset = 0, prevTokenLineStartOffset = 0, scanError = 0;
  function scanHexDigits(count, exact) {
    let digits = 0;
    let value2 = 0;
    while (digits < count || !exact) {
      let ch = text.charCodeAt(pos);
      if (ch >= 48 && ch <= 57) {
        value2 = value2 * 16 + ch - 48;
      } else if (ch >= 65 && ch <= 70) {
        value2 = value2 * 16 + ch - 65 + 10;
      } else if (ch >= 97 && ch <= 102) {
        value2 = value2 * 16 + ch - 97 + 10;
      } else {
        break;
      }
      pos++;
      digits++;
    }
    if (digits < count) {
      value2 = -1;
    }
    return value2;
  }
  function setPosition(newPosition) {
    pos = newPosition;
    value = "";
    tokenOffset = 0;
    token = 16;
    scanError = 0;
  }
  function scanNumber() {
    let start = pos;
    if (text.charCodeAt(pos) === 48) {
      pos++;
    } else {
      pos++;
      while (pos < text.length && isDigit(text.charCodeAt(pos))) {
        pos++;
      }
    }
    if (pos < text.length && text.charCodeAt(pos) === 46) {
      pos++;
      if (pos < text.length && isDigit(text.charCodeAt(pos))) {
        pos++;
        while (pos < text.length && isDigit(text.charCodeAt(pos))) {
          pos++;
        }
      } else {
        scanError = 3;
        return text.substring(start, pos);
      }
    }
    let end = pos;
    if (pos < text.length && (text.charCodeAt(pos) === 69 || text.charCodeAt(pos) === 101)) {
      pos++;
      if (pos < text.length && text.charCodeAt(pos) === 43 || text.charCodeAt(pos) === 45) {
        pos++;
      }
      if (pos < text.length && isDigit(text.charCodeAt(pos))) {
        pos++;
        while (pos < text.length && isDigit(text.charCodeAt(pos))) {
          pos++;
        }
        end = pos;
      } else {
        scanError = 3;
      }
    }
    return text.substring(start, end);
  }
  function scanString() {
    let result = "", start = pos;
    while (true) {
      if (pos >= len) {
        result += text.substring(start, pos);
        scanError = 2;
        break;
      }
      const ch = text.charCodeAt(pos);
      if (ch === 34) {
        result += text.substring(start, pos);
        pos++;
        break;
      }
      if (ch === 92) {
        result += text.substring(start, pos);
        pos++;
        if (pos >= len) {
          scanError = 2;
          break;
        }
        const ch2 = text.charCodeAt(pos++);
        switch (ch2) {
          case 34:
            result += '"';
            break;
          case 92:
            result += "\\";
            break;
          case 47:
            result += "/";
            break;
          case 98:
            result += "\b";
            break;
          case 102:
            result += "\f";
            break;
          case 110:
            result += `
`;
            break;
          case 114:
            result += "\r";
            break;
          case 116:
            result += "\t";
            break;
          case 117:
            const ch3 = scanHexDigits(4, true);
            if (ch3 >= 0) {
              result += String.fromCharCode(ch3);
            } else {
              scanError = 4;
            }
            break;
          default:
            scanError = 5;
        }
        start = pos;
        continue;
      }
      if (ch >= 0 && ch <= 31) {
        if (isLineBreak(ch)) {
          result += text.substring(start, pos);
          scanError = 2;
          break;
        } else {
          scanError = 6;
        }
      }
      pos++;
    }
    return result;
  }
  function scanNext() {
    value = "";
    scanError = 0;
    tokenOffset = pos;
    lineStartOffset = lineNumber;
    prevTokenLineStartOffset = tokenLineStartOffset;
    if (pos >= len) {
      tokenOffset = len;
      return token = 17;
    }
    let code = text.charCodeAt(pos);
    if (isWhiteSpace(code)) {
      do {
        pos++;
        value += String.fromCharCode(code);
        code = text.charCodeAt(pos);
      } while (isWhiteSpace(code));
      return token = 15;
    }
    if (isLineBreak(code)) {
      pos++;
      value += String.fromCharCode(code);
      if (code === 13 && text.charCodeAt(pos) === 10) {
        pos++;
        value += `
`;
      }
      lineNumber++;
      tokenLineStartOffset = pos;
      return token = 14;
    }
    switch (code) {
      case 123:
        pos++;
        return token = 1;
      case 125:
        pos++;
        return token = 2;
      case 91:
        pos++;
        return token = 3;
      case 93:
        pos++;
        return token = 4;
      case 58:
        pos++;
        return token = 6;
      case 44:
        pos++;
        return token = 5;
      case 34:
        pos++;
        value = scanString();
        return token = 10;
      case 47:
        const start = pos - 1;
        if (text.charCodeAt(pos + 1) === 47) {
          pos += 2;
          while (pos < len) {
            if (isLineBreak(text.charCodeAt(pos))) {
              break;
            }
            pos++;
          }
          value = text.substring(start, pos);
          return token = 12;
        }
        if (text.charCodeAt(pos + 1) === 42) {
          pos += 2;
          const safeLength = len - 1;
          let commentClosed = false;
          while (pos < safeLength) {
            const ch = text.charCodeAt(pos);
            if (ch === 42 && text.charCodeAt(pos + 1) === 47) {
              pos += 2;
              commentClosed = true;
              break;
            }
            pos++;
            if (isLineBreak(ch)) {
              if (ch === 13 && text.charCodeAt(pos) === 10) {
                pos++;
              }
              lineNumber++;
              tokenLineStartOffset = pos;
            }
          }
          if (!commentClosed) {
            pos++;
            scanError = 1;
          }
          value = text.substring(start, pos);
          return token = 13;
        }
        value += String.fromCharCode(code);
        pos++;
        return token = 16;
      case 45:
        value += String.fromCharCode(code);
        pos++;
        if (pos === len || !isDigit(text.charCodeAt(pos))) {
          return token = 16;
        }
      case 48:
      case 49:
      case 50:
      case 51:
      case 52:
      case 53:
      case 54:
      case 55:
      case 56:
      case 57:
        value += scanNumber();
        return token = 11;
      default:
        while (pos < len && isUnknownContentCharacter(code)) {
          pos++;
          code = text.charCodeAt(pos);
        }
        if (tokenOffset !== pos) {
          value = text.substring(tokenOffset, pos);
          switch (value) {
            case "true":
              return token = 8;
            case "false":
              return token = 9;
            case "null":
              return token = 7;
          }
          return token = 16;
        }
        value += String.fromCharCode(code);
        pos++;
        return token = 16;
    }
  }
  function isUnknownContentCharacter(code) {
    if (isWhiteSpace(code) || isLineBreak(code)) {
      return false;
    }
    switch (code) {
      case 125:
      case 93:
      case 123:
      case 91:
      case 34:
      case 58:
      case 44:
      case 47:
        return false;
    }
    return true;
  }
  function scanNextNonTrivia() {
    let result;
    do {
      result = scanNext();
    } while (result >= 12 && result <= 15);
    return result;
  }
  return {
    setPosition,
    getPosition: () => pos,
    scan: ignoreTrivia ? scanNextNonTrivia : scanNext,
    getToken: () => token,
    getTokenValue: () => value,
    getTokenOffset: () => tokenOffset,
    getTokenLength: () => pos - tokenOffset,
    getTokenStartLine: () => lineStartOffset,
    getTokenStartCharacter: () => tokenOffset - prevTokenLineStartOffset,
    getTokenError: () => scanError
  };
}
function isWhiteSpace(ch) {
  return ch === 32 || ch === 9;
}
function isLineBreak(ch) {
  return ch === 10 || ch === 13;
}
function isDigit(ch) {
  return ch >= 48 && ch <= 57;
}
var CharacterCodes;
var init_scanner = __esm(() => {
  (function(CharacterCodes2) {
    CharacterCodes2[CharacterCodes2["lineFeed"] = 10] = "lineFeed";
    CharacterCodes2[CharacterCodes2["carriageReturn"] = 13] = "carriageReturn";
    CharacterCodes2[CharacterCodes2["space"] = 32] = "space";
    CharacterCodes2[CharacterCodes2["_0"] = 48] = "_0";
    CharacterCodes2[CharacterCodes2["_1"] = 49] = "_1";
    CharacterCodes2[CharacterCodes2["_2"] = 50] = "_2";
    CharacterCodes2[CharacterCodes2["_3"] = 51] = "_3";
    CharacterCodes2[CharacterCodes2["_4"] = 52] = "_4";
    CharacterCodes2[CharacterCodes2["_5"] = 53] = "_5";
    CharacterCodes2[CharacterCodes2["_6"] = 54] = "_6";
    CharacterCodes2[CharacterCodes2["_7"] = 55] = "_7";
    CharacterCodes2[CharacterCodes2["_8"] = 56] = "_8";
    CharacterCodes2[CharacterCodes2["_9"] = 57] = "_9";
    CharacterCodes2[CharacterCodes2["a"] = 97] = "a";
    CharacterCodes2[CharacterCodes2["b"] = 98] = "b";
    CharacterCodes2[CharacterCodes2["c"] = 99] = "c";
    CharacterCodes2[CharacterCodes2["d"] = 100] = "d";
    CharacterCodes2[CharacterCodes2["e"] = 101] = "e";
    CharacterCodes2[CharacterCodes2["f"] = 102] = "f";
    CharacterCodes2[CharacterCodes2["g"] = 103] = "g";
    CharacterCodes2[CharacterCodes2["h"] = 104] = "h";
    CharacterCodes2[CharacterCodes2["i"] = 105] = "i";
    CharacterCodes2[CharacterCodes2["j"] = 106] = "j";
    CharacterCodes2[CharacterCodes2["k"] = 107] = "k";
    CharacterCodes2[CharacterCodes2["l"] = 108] = "l";
    CharacterCodes2[CharacterCodes2["m"] = 109] = "m";
    CharacterCodes2[CharacterCodes2["n"] = 110] = "n";
    CharacterCodes2[CharacterCodes2["o"] = 111] = "o";
    CharacterCodes2[CharacterCodes2["p"] = 112] = "p";
    CharacterCodes2[CharacterCodes2["q"] = 113] = "q";
    CharacterCodes2[CharacterCodes2["r"] = 114] = "r";
    CharacterCodes2[CharacterCodes2["s"] = 115] = "s";
    CharacterCodes2[CharacterCodes2["t"] = 116] = "t";
    CharacterCodes2[CharacterCodes2["u"] = 117] = "u";
    CharacterCodes2[CharacterCodes2["v"] = 118] = "v";
    CharacterCodes2[CharacterCodes2["w"] = 119] = "w";
    CharacterCodes2[CharacterCodes2["x"] = 120] = "x";
    CharacterCodes2[CharacterCodes2["y"] = 121] = "y";
    CharacterCodes2[CharacterCodes2["z"] = 122] = "z";
    CharacterCodes2[CharacterCodes2["A"] = 65] = "A";
    CharacterCodes2[CharacterCodes2["B"] = 66] = "B";
    CharacterCodes2[CharacterCodes2["C"] = 67] = "C";
    CharacterCodes2[CharacterCodes2["D"] = 68] = "D";
    CharacterCodes2[CharacterCodes2["E"] = 69] = "E";
    CharacterCodes2[CharacterCodes2["F"] = 70] = "F";
    CharacterCodes2[CharacterCodes2["G"] = 71] = "G";
    CharacterCodes2[CharacterCodes2["H"] = 72] = "H";
    CharacterCodes2[CharacterCodes2["I"] = 73] = "I";
    CharacterCodes2[CharacterCodes2["J"] = 74] = "J";
    CharacterCodes2[CharacterCodes2["K"] = 75] = "K";
    CharacterCodes2[CharacterCodes2["L"] = 76] = "L";
    CharacterCodes2[CharacterCodes2["M"] = 77] = "M";
    CharacterCodes2[CharacterCodes2["N"] = 78] = "N";
    CharacterCodes2[CharacterCodes2["O"] = 79] = "O";
    CharacterCodes2[CharacterCodes2["P"] = 80] = "P";
    CharacterCodes2[CharacterCodes2["Q"] = 81] = "Q";
    CharacterCodes2[CharacterCodes2["R"] = 82] = "R";
    CharacterCodes2[CharacterCodes2["S"] = 83] = "S";
    CharacterCodes2[CharacterCodes2["T"] = 84] = "T";
    CharacterCodes2[CharacterCodes2["U"] = 85] = "U";
    CharacterCodes2[CharacterCodes2["V"] = 86] = "V";
    CharacterCodes2[CharacterCodes2["W"] = 87] = "W";
    CharacterCodes2[CharacterCodes2["X"] = 88] = "X";
    CharacterCodes2[CharacterCodes2["Y"] = 89] = "Y";
    CharacterCodes2[CharacterCodes2["Z"] = 90] = "Z";
    CharacterCodes2[CharacterCodes2["asterisk"] = 42] = "asterisk";
    CharacterCodes2[CharacterCodes2["backslash"] = 92] = "backslash";
    CharacterCodes2[CharacterCodes2["closeBrace"] = 125] = "closeBrace";
    CharacterCodes2[CharacterCodes2["closeBracket"] = 93] = "closeBracket";
    CharacterCodes2[CharacterCodes2["colon"] = 58] = "colon";
    CharacterCodes2[CharacterCodes2["comma"] = 44] = "comma";
    CharacterCodes2[CharacterCodes2["dot"] = 46] = "dot";
    CharacterCodes2[CharacterCodes2["doubleQuote"] = 34] = "doubleQuote";
    CharacterCodes2[CharacterCodes2["minus"] = 45] = "minus";
    CharacterCodes2[CharacterCodes2["openBrace"] = 123] = "openBrace";
    CharacterCodes2[CharacterCodes2["openBracket"] = 91] = "openBracket";
    CharacterCodes2[CharacterCodes2["plus"] = 43] = "plus";
    CharacterCodes2[CharacterCodes2["slash"] = 47] = "slash";
    CharacterCodes2[CharacterCodes2["formFeed"] = 12] = "formFeed";
    CharacterCodes2[CharacterCodes2["tab"] = 9] = "tab";
  })(CharacterCodes || (CharacterCodes = {}));
});

// node_modules/jsonc-parser/lib/esm/impl/string-intern.js
var cachedSpaces, maxCachedValues = 200, cachedBreakLinesWithSpaces, supportedEols;
var init_string_intern = __esm(() => {
  cachedSpaces = new Array(20).fill(0).map((_, index) => {
    return " ".repeat(index);
  });
  cachedBreakLinesWithSpaces = {
    " ": {
      "\n": new Array(maxCachedValues).fill(0).map((_, index) => {
        return `
` + " ".repeat(index);
      }),
      "\r": new Array(maxCachedValues).fill(0).map((_, index) => {
        return "\r" + " ".repeat(index);
      }),
      "\r\n": new Array(maxCachedValues).fill(0).map((_, index) => {
        return `\r
` + " ".repeat(index);
      })
    },
    "\t": {
      "\n": new Array(maxCachedValues).fill(0).map((_, index) => {
        return `
` + "\t".repeat(index);
      }),
      "\r": new Array(maxCachedValues).fill(0).map((_, index) => {
        return "\r" + "\t".repeat(index);
      }),
      "\r\n": new Array(maxCachedValues).fill(0).map((_, index) => {
        return `\r
` + "\t".repeat(index);
      })
    }
  };
  supportedEols = [`
`, "\r", `\r
`];
});

// node_modules/jsonc-parser/lib/esm/impl/format.js
function format(documentText, range, options) {
  let initialIndentLevel;
  let formatText;
  let formatTextStart;
  let rangeStart;
  let rangeEnd;
  if (range) {
    rangeStart = range.offset;
    rangeEnd = rangeStart + range.length;
    formatTextStart = rangeStart;
    while (formatTextStart > 0 && !isEOL(documentText, formatTextStart - 1)) {
      formatTextStart--;
    }
    let endOffset = rangeEnd;
    while (endOffset < documentText.length && !isEOL(documentText, endOffset)) {
      endOffset++;
    }
    formatText = documentText.substring(formatTextStart, endOffset);
    initialIndentLevel = computeIndentLevel(formatText, options);
  } else {
    formatText = documentText;
    initialIndentLevel = 0;
    formatTextStart = 0;
    rangeStart = 0;
    rangeEnd = documentText.length;
  }
  const eol = getEOL(options, documentText);
  const eolFastPathSupported = supportedEols.includes(eol);
  let numberLineBreaks = 0;
  let indentLevel = 0;
  let indentValue;
  if (options.insertSpaces) {
    indentValue = cachedSpaces[options.tabSize || 4] ?? repeat(cachedSpaces[1], options.tabSize || 4);
  } else {
    indentValue = "\t";
  }
  const indentType = indentValue === "\t" ? "\t" : " ";
  let scanner = createScanner(formatText, false);
  let hasError = false;
  function newLinesAndIndent() {
    if (numberLineBreaks > 1) {
      return repeat(eol, numberLineBreaks) + repeat(indentValue, initialIndentLevel + indentLevel);
    }
    const amountOfSpaces = indentValue.length * (initialIndentLevel + indentLevel);
    if (!eolFastPathSupported || amountOfSpaces > cachedBreakLinesWithSpaces[indentType][eol].length) {
      return eol + repeat(indentValue, initialIndentLevel + indentLevel);
    }
    if (amountOfSpaces <= 0) {
      return eol;
    }
    return cachedBreakLinesWithSpaces[indentType][eol][amountOfSpaces];
  }
  function scanNext() {
    let token = scanner.scan();
    numberLineBreaks = 0;
    while (token === 15 || token === 14) {
      if (token === 14 && options.keepLines) {
        numberLineBreaks += 1;
      } else if (token === 14) {
        numberLineBreaks = 1;
      }
      token = scanner.scan();
    }
    hasError = token === 16 || scanner.getTokenError() !== 0;
    return token;
  }
  const editOperations = [];
  function addEdit(text, startOffset, endOffset) {
    if (!hasError && (!range || startOffset < rangeEnd && endOffset > rangeStart) && documentText.substring(startOffset, endOffset) !== text) {
      editOperations.push({ offset: startOffset, length: endOffset - startOffset, content: text });
    }
  }
  let firstToken = scanNext();
  if (options.keepLines && numberLineBreaks > 0) {
    addEdit(repeat(eol, numberLineBreaks), 0, 0);
  }
  if (firstToken !== 17) {
    let firstTokenStart = scanner.getTokenOffset() + formatTextStart;
    let initialIndent = indentValue.length * initialIndentLevel < 20 && options.insertSpaces ? cachedSpaces[indentValue.length * initialIndentLevel] : repeat(indentValue, initialIndentLevel);
    addEdit(initialIndent, formatTextStart, firstTokenStart);
  }
  while (firstToken !== 17) {
    let firstTokenEnd = scanner.getTokenOffset() + scanner.getTokenLength() + formatTextStart;
    let secondToken = scanNext();
    let replaceContent = "";
    let needsLineBreak = false;
    while (numberLineBreaks === 0 && (secondToken === 12 || secondToken === 13)) {
      let commentTokenStart = scanner.getTokenOffset() + formatTextStart;
      addEdit(cachedSpaces[1], firstTokenEnd, commentTokenStart);
      firstTokenEnd = scanner.getTokenOffset() + scanner.getTokenLength() + formatTextStart;
      needsLineBreak = secondToken === 12;
      replaceContent = needsLineBreak ? newLinesAndIndent() : "";
      secondToken = scanNext();
    }
    if (secondToken === 2) {
      if (firstToken !== 1) {
        indentLevel--;
      }
      if (options.keepLines && numberLineBreaks > 0 || !options.keepLines && firstToken !== 1) {
        replaceContent = newLinesAndIndent();
      } else if (options.keepLines) {
        replaceContent = cachedSpaces[1];
      }
    } else if (secondToken === 4) {
      if (firstToken !== 3) {
        indentLevel--;
      }
      if (options.keepLines && numberLineBreaks > 0 || !options.keepLines && firstToken !== 3) {
        replaceContent = newLinesAndIndent();
      } else if (options.keepLines) {
        replaceContent = cachedSpaces[1];
      }
    } else {
      switch (firstToken) {
        case 3:
        case 1:
          indentLevel++;
          if (options.keepLines && numberLineBreaks > 0 || !options.keepLines) {
            replaceContent = newLinesAndIndent();
          } else {
            replaceContent = cachedSpaces[1];
          }
          break;
        case 5:
          if (options.keepLines && numberLineBreaks > 0 || !options.keepLines) {
            replaceContent = newLinesAndIndent();
          } else {
            replaceContent = cachedSpaces[1];
          }
          break;
        case 12:
          replaceContent = newLinesAndIndent();
          break;
        case 13:
          if (numberLineBreaks > 0) {
            replaceContent = newLinesAndIndent();
          } else if (!needsLineBreak) {
            replaceContent = cachedSpaces[1];
          }
          break;
        case 6:
          if (options.keepLines && numberLineBreaks > 0) {
            replaceContent = newLinesAndIndent();
          } else if (!needsLineBreak) {
            replaceContent = cachedSpaces[1];
          }
          break;
        case 10:
          if (options.keepLines && numberLineBreaks > 0) {
            replaceContent = newLinesAndIndent();
          } else if (secondToken === 6 && !needsLineBreak) {
            replaceContent = "";
          }
          break;
        case 7:
        case 8:
        case 9:
        case 11:
        case 2:
        case 4:
          if (options.keepLines && numberLineBreaks > 0) {
            replaceContent = newLinesAndIndent();
          } else {
            if ((secondToken === 12 || secondToken === 13) && !needsLineBreak) {
              replaceContent = cachedSpaces[1];
            } else if (secondToken !== 5 && secondToken !== 17) {
              hasError = true;
            }
          }
          break;
        case 16:
          hasError = true;
          break;
      }
      if (numberLineBreaks > 0 && (secondToken === 12 || secondToken === 13)) {
        replaceContent = newLinesAndIndent();
      }
    }
    if (secondToken === 17) {
      if (options.keepLines && numberLineBreaks > 0) {
        replaceContent = newLinesAndIndent();
      } else {
        replaceContent = options.insertFinalNewline ? eol : "";
      }
    }
    const secondTokenStart = scanner.getTokenOffset() + formatTextStart;
    addEdit(replaceContent, firstTokenEnd, secondTokenStart);
    firstToken = secondToken;
  }
  return editOperations;
}
function repeat(s, count) {
  let result = "";
  for (let i = 0;i < count; i++) {
    result += s;
  }
  return result;
}
function computeIndentLevel(content, options) {
  let i = 0;
  let nChars = 0;
  const tabSize = options.tabSize || 4;
  while (i < content.length) {
    let ch = content.charAt(i);
    if (ch === cachedSpaces[1]) {
      nChars++;
    } else if (ch === "\t") {
      nChars += tabSize;
    } else {
      break;
    }
    i++;
  }
  return Math.floor(nChars / tabSize);
}
function getEOL(options, text) {
  for (let i = 0;i < text.length; i++) {
    const ch = text.charAt(i);
    if (ch === "\r") {
      if (i + 1 < text.length && text.charAt(i + 1) === `
`) {
        return `\r
`;
      }
      return "\r";
    } else if (ch === `
`) {
      return `
`;
    }
  }
  return options && options.eol || `
`;
}
function isEOL(text, offset) {
  return `\r
`.indexOf(text.charAt(offset)) !== -1;
}
var init_format = __esm(() => {
  init_scanner();
  init_string_intern();
});

// node_modules/jsonc-parser/lib/esm/impl/parser.js
function parse(text, errors = [], options = ParseOptions.DEFAULT) {
  let currentProperty = null;
  let currentParent = [];
  const previousParents = [];
  function onValue(value) {
    if (Array.isArray(currentParent)) {
      currentParent.push(value);
    } else if (currentProperty !== null) {
      currentParent[currentProperty] = value;
    }
  }
  const visitor = {
    onObjectBegin: () => {
      const object = {};
      onValue(object);
      previousParents.push(currentParent);
      currentParent = object;
      currentProperty = null;
    },
    onObjectProperty: (name) => {
      currentProperty = name;
    },
    onObjectEnd: () => {
      currentParent = previousParents.pop();
    },
    onArrayBegin: () => {
      const array = [];
      onValue(array);
      previousParents.push(currentParent);
      currentParent = array;
      currentProperty = null;
    },
    onArrayEnd: () => {
      currentParent = previousParents.pop();
    },
    onLiteralValue: onValue,
    onError: (error, offset, length) => {
      errors.push({ error, offset, length });
    }
  };
  visit(text, visitor, options);
  return currentParent[0];
}
function parseTree(text, errors = [], options = ParseOptions.DEFAULT) {
  let currentParent = { type: "array", offset: -1, length: -1, children: [], parent: undefined };
  function ensurePropertyComplete(endOffset) {
    if (currentParent.type === "property") {
      currentParent.length = endOffset - currentParent.offset;
      currentParent = currentParent.parent;
    }
  }
  function onValue(valueNode) {
    currentParent.children.push(valueNode);
    return valueNode;
  }
  const visitor = {
    onObjectBegin: (offset) => {
      currentParent = onValue({ type: "object", offset, length: -1, parent: currentParent, children: [] });
    },
    onObjectProperty: (name, offset, length) => {
      currentParent = onValue({ type: "property", offset, length: -1, parent: currentParent, children: [] });
      currentParent.children.push({ type: "string", value: name, offset, length, parent: currentParent });
    },
    onObjectEnd: (offset, length) => {
      ensurePropertyComplete(offset + length);
      currentParent.length = offset + length - currentParent.offset;
      currentParent = currentParent.parent;
      ensurePropertyComplete(offset + length);
    },
    onArrayBegin: (offset, length) => {
      currentParent = onValue({ type: "array", offset, length: -1, parent: currentParent, children: [] });
    },
    onArrayEnd: (offset, length) => {
      currentParent.length = offset + length - currentParent.offset;
      currentParent = currentParent.parent;
      ensurePropertyComplete(offset + length);
    },
    onLiteralValue: (value, offset, length) => {
      onValue({ type: getNodeType(value), offset, length, parent: currentParent, value });
      ensurePropertyComplete(offset + length);
    },
    onSeparator: (sep, offset, length) => {
      if (currentParent.type === "property") {
        if (sep === ":") {
          currentParent.colonOffset = offset;
        } else if (sep === ",") {
          ensurePropertyComplete(offset);
        }
      }
    },
    onError: (error, offset, length) => {
      errors.push({ error, offset, length });
    }
  };
  visit(text, visitor, options);
  const result = currentParent.children[0];
  if (result) {
    delete result.parent;
  }
  return result;
}
function findNodeAtLocation(root, path2) {
  if (!root) {
    return;
  }
  let node = root;
  for (let segment of path2) {
    if (typeof segment === "string") {
      if (node.type !== "object" || !Array.isArray(node.children)) {
        return;
      }
      let found = false;
      for (const propertyNode of node.children) {
        if (Array.isArray(propertyNode.children) && propertyNode.children[0].value === segment && propertyNode.children.length === 2) {
          node = propertyNode.children[1];
          found = true;
          break;
        }
      }
      if (!found) {
        return;
      }
    } else {
      const index = segment;
      if (node.type !== "array" || index < 0 || !Array.isArray(node.children) || index >= node.children.length) {
        return;
      }
      node = node.children[index];
    }
  }
  return node;
}
function visit(text, visitor, options = ParseOptions.DEFAULT) {
  const _scanner = createScanner(text, false);
  const _jsonPath = [];
  let suppressedCallbacks = 0;
  function toNoArgVisit(visitFunction) {
    return visitFunction ? () => suppressedCallbacks === 0 && visitFunction(_scanner.getTokenOffset(), _scanner.getTokenLength(), _scanner.getTokenStartLine(), _scanner.getTokenStartCharacter()) : () => true;
  }
  function toOneArgVisit(visitFunction) {
    return visitFunction ? (arg) => suppressedCallbacks === 0 && visitFunction(arg, _scanner.getTokenOffset(), _scanner.getTokenLength(), _scanner.getTokenStartLine(), _scanner.getTokenStartCharacter()) : () => true;
  }
  function toOneArgVisitWithPath(visitFunction) {
    return visitFunction ? (arg) => suppressedCallbacks === 0 && visitFunction(arg, _scanner.getTokenOffset(), _scanner.getTokenLength(), _scanner.getTokenStartLine(), _scanner.getTokenStartCharacter(), () => _jsonPath.slice()) : () => true;
  }
  function toBeginVisit(visitFunction) {
    return visitFunction ? () => {
      if (suppressedCallbacks > 0) {
        suppressedCallbacks++;
      } else {
        let cbReturn = visitFunction(_scanner.getTokenOffset(), _scanner.getTokenLength(), _scanner.getTokenStartLine(), _scanner.getTokenStartCharacter(), () => _jsonPath.slice());
        if (cbReturn === false) {
          suppressedCallbacks = 1;
        }
      }
    } : () => true;
  }
  function toEndVisit(visitFunction) {
    return visitFunction ? () => {
      if (suppressedCallbacks > 0) {
        suppressedCallbacks--;
      }
      if (suppressedCallbacks === 0) {
        visitFunction(_scanner.getTokenOffset(), _scanner.getTokenLength(), _scanner.getTokenStartLine(), _scanner.getTokenStartCharacter());
      }
    } : () => true;
  }
  const onObjectBegin = toBeginVisit(visitor.onObjectBegin), onObjectProperty = toOneArgVisitWithPath(visitor.onObjectProperty), onObjectEnd = toEndVisit(visitor.onObjectEnd), onArrayBegin = toBeginVisit(visitor.onArrayBegin), onArrayEnd = toEndVisit(visitor.onArrayEnd), onLiteralValue = toOneArgVisitWithPath(visitor.onLiteralValue), onSeparator = toOneArgVisit(visitor.onSeparator), onComment = toNoArgVisit(visitor.onComment), onError = toOneArgVisit(visitor.onError);
  const disallowComments = options && options.disallowComments;
  const allowTrailingComma = options && options.allowTrailingComma;
  function scanNext() {
    while (true) {
      const token = _scanner.scan();
      switch (_scanner.getTokenError()) {
        case 4:
          handleError(14);
          break;
        case 5:
          handleError(15);
          break;
        case 3:
          handleError(13);
          break;
        case 1:
          if (!disallowComments) {
            handleError(11);
          }
          break;
        case 2:
          handleError(12);
          break;
        case 6:
          handleError(16);
          break;
      }
      switch (token) {
        case 12:
        case 13:
          if (disallowComments) {
            handleError(10);
          } else {
            onComment();
          }
          break;
        case 16:
          handleError(1);
          break;
        case 15:
        case 14:
          break;
        default:
          return token;
      }
    }
  }
  function handleError(error, skipUntilAfter = [], skipUntil = []) {
    onError(error);
    if (skipUntilAfter.length + skipUntil.length > 0) {
      let token = _scanner.getToken();
      while (token !== 17) {
        if (skipUntilAfter.indexOf(token) !== -1) {
          scanNext();
          break;
        } else if (skipUntil.indexOf(token) !== -1) {
          break;
        }
        token = scanNext();
      }
    }
  }
  function parseString(isValue) {
    const value = _scanner.getTokenValue();
    if (isValue) {
      onLiteralValue(value);
    } else {
      onObjectProperty(value);
      _jsonPath.push(value);
    }
    scanNext();
    return true;
  }
  function parseLiteral() {
    switch (_scanner.getToken()) {
      case 11:
        const tokenValue = _scanner.getTokenValue();
        let value = Number(tokenValue);
        if (isNaN(value)) {
          handleError(2);
          value = 0;
        }
        onLiteralValue(value);
        break;
      case 7:
        onLiteralValue(null);
        break;
      case 8:
        onLiteralValue(true);
        break;
      case 9:
        onLiteralValue(false);
        break;
      default:
        return false;
    }
    scanNext();
    return true;
  }
  function parseProperty() {
    if (_scanner.getToken() !== 10) {
      handleError(3, [], [2, 5]);
      return false;
    }
    parseString(false);
    if (_scanner.getToken() === 6) {
      onSeparator(":");
      scanNext();
      if (!parseValue()) {
        handleError(4, [], [2, 5]);
      }
    } else {
      handleError(5, [], [2, 5]);
    }
    _jsonPath.pop();
    return true;
  }
  function parseObject() {
    onObjectBegin();
    scanNext();
    let needsComma = false;
    while (_scanner.getToken() !== 2 && _scanner.getToken() !== 17) {
      if (_scanner.getToken() === 5) {
        if (!needsComma) {
          handleError(4, [], []);
        }
        onSeparator(",");
        scanNext();
        if (_scanner.getToken() === 2 && allowTrailingComma) {
          break;
        }
      } else if (needsComma) {
        handleError(6, [], []);
      }
      if (!parseProperty()) {
        handleError(4, [], [2, 5]);
      }
      needsComma = true;
    }
    onObjectEnd();
    if (_scanner.getToken() !== 2) {
      handleError(7, [2], []);
    } else {
      scanNext();
    }
    return true;
  }
  function parseArray() {
    onArrayBegin();
    scanNext();
    let isFirstElement = true;
    let needsComma = false;
    while (_scanner.getToken() !== 4 && _scanner.getToken() !== 17) {
      if (_scanner.getToken() === 5) {
        if (!needsComma) {
          handleError(4, [], []);
        }
        onSeparator(",");
        scanNext();
        if (_scanner.getToken() === 4 && allowTrailingComma) {
          break;
        }
      } else if (needsComma) {
        handleError(6, [], []);
      }
      if (isFirstElement) {
        _jsonPath.push(0);
        isFirstElement = false;
      } else {
        _jsonPath[_jsonPath.length - 1]++;
      }
      if (!parseValue()) {
        handleError(4, [], [4, 5]);
      }
      needsComma = true;
    }
    onArrayEnd();
    if (!isFirstElement) {
      _jsonPath.pop();
    }
    if (_scanner.getToken() !== 4) {
      handleError(8, [4], []);
    } else {
      scanNext();
    }
    return true;
  }
  function parseValue() {
    switch (_scanner.getToken()) {
      case 3:
        return parseArray();
      case 1:
        return parseObject();
      case 10:
        return parseString(true);
      default:
        return parseLiteral();
    }
  }
  scanNext();
  if (_scanner.getToken() === 17) {
    if (options.allowEmptyContent) {
      return true;
    }
    handleError(4, [], []);
    return false;
  }
  if (!parseValue()) {
    handleError(4, [], []);
    return false;
  }
  if (_scanner.getToken() !== 17) {
    handleError(9, [], []);
  }
  return true;
}
function getNodeType(value) {
  switch (typeof value) {
    case "boolean":
      return "boolean";
    case "number":
      return "number";
    case "string":
      return "string";
    case "object": {
      if (!value) {
        return "null";
      } else if (Array.isArray(value)) {
        return "array";
      }
      return "object";
    }
    default:
      return "null";
  }
}
var ParseOptions;
var init_parser = __esm(() => {
  init_scanner();
  (function(ParseOptions2) {
    ParseOptions2.DEFAULT = {
      allowTrailingComma: false
    };
  })(ParseOptions || (ParseOptions = {}));
});

// node_modules/jsonc-parser/lib/esm/impl/edit.js
function setProperty(text, originalPath, value, options) {
  const path2 = originalPath.slice();
  const errors = [];
  const root = parseTree(text, errors);
  let parent = undefined;
  let lastSegment = undefined;
  while (path2.length > 0) {
    lastSegment = path2.pop();
    parent = findNodeAtLocation(root, path2);
    if (parent === undefined && value !== undefined) {
      if (typeof lastSegment === "string") {
        value = { [lastSegment]: value };
      } else {
        value = [value];
      }
    } else {
      break;
    }
  }
  if (!parent) {
    if (value === undefined) {
      throw new Error("Can not delete in empty document");
    }
    return withFormatting(text, { offset: root ? root.offset : 0, length: root ? root.length : 0, content: JSON.stringify(value) }, options);
  } else if (parent.type === "object" && typeof lastSegment === "string" && Array.isArray(parent.children)) {
    const existing = findNodeAtLocation(parent, [lastSegment]);
    if (existing !== undefined) {
      if (value === undefined) {
        if (!existing.parent) {
          throw new Error("Malformed AST");
        }
        const propertyIndex = parent.children.indexOf(existing.parent);
        let removeBegin;
        let removeEnd = existing.parent.offset + existing.parent.length;
        if (propertyIndex > 0) {
          let previous = parent.children[propertyIndex - 1];
          removeBegin = previous.offset + previous.length;
        } else {
          removeBegin = parent.offset + 1;
          if (parent.children.length > 1) {
            let next = parent.children[1];
            removeEnd = next.offset;
          }
        }
        return withFormatting(text, { offset: removeBegin, length: removeEnd - removeBegin, content: "" }, options);
      } else {
        return withFormatting(text, { offset: existing.offset, length: existing.length, content: JSON.stringify(value) }, options);
      }
    } else {
      if (value === undefined) {
        return [];
      }
      const newProperty = `${JSON.stringify(lastSegment)}: ${JSON.stringify(value)}`;
      const index = options.getInsertionIndex ? options.getInsertionIndex(parent.children.map((p) => p.children[0].value)) : parent.children.length;
      let edit;
      if (index > 0) {
        let previous = parent.children[index - 1];
        edit = { offset: previous.offset + previous.length, length: 0, content: "," + newProperty };
      } else if (parent.children.length === 0) {
        edit = { offset: parent.offset + 1, length: 0, content: newProperty };
      } else {
        edit = { offset: parent.offset + 1, length: 0, content: newProperty + "," };
      }
      return withFormatting(text, edit, options);
    }
  } else if (parent.type === "array" && typeof lastSegment === "number" && Array.isArray(parent.children)) {
    const insertIndex = lastSegment;
    if (insertIndex === -1) {
      const newProperty = `${JSON.stringify(value)}`;
      let edit;
      if (parent.children.length === 0) {
        edit = { offset: parent.offset + 1, length: 0, content: newProperty };
      } else {
        const previous = parent.children[parent.children.length - 1];
        edit = { offset: previous.offset + previous.length, length: 0, content: "," + newProperty };
      }
      return withFormatting(text, edit, options);
    } else if (value === undefined && parent.children.length >= 0) {
      const removalIndex = lastSegment;
      const toRemove = parent.children[removalIndex];
      let edit;
      if (parent.children.length === 1) {
        edit = { offset: parent.offset + 1, length: parent.length - 2, content: "" };
      } else if (parent.children.length - 1 === removalIndex) {
        let previous = parent.children[removalIndex - 1];
        let offset = previous.offset + previous.length;
        let parentEndOffset = parent.offset + parent.length;
        edit = { offset, length: parentEndOffset - 2 - offset, content: "" };
      } else {
        edit = { offset: toRemove.offset, length: parent.children[removalIndex + 1].offset - toRemove.offset, content: "" };
      }
      return withFormatting(text, edit, options);
    } else if (value !== undefined) {
      let edit;
      const newProperty = `${JSON.stringify(value)}`;
      if (!options.isArrayInsertion && parent.children.length > lastSegment) {
        const toModify = parent.children[lastSegment];
        edit = { offset: toModify.offset, length: toModify.length, content: newProperty };
      } else if (parent.children.length === 0 || lastSegment === 0) {
        edit = { offset: parent.offset + 1, length: 0, content: parent.children.length === 0 ? newProperty : newProperty + "," };
      } else {
        const index = lastSegment > parent.children.length ? parent.children.length : lastSegment;
        const previous = parent.children[index - 1];
        edit = { offset: previous.offset + previous.length, length: 0, content: "," + newProperty };
      }
      return withFormatting(text, edit, options);
    } else {
      throw new Error(`Can not ${value === undefined ? "remove" : options.isArrayInsertion ? "insert" : "modify"} Array index ${insertIndex} as length is not sufficient`);
    }
  } else {
    throw new Error(`Can not add ${typeof lastSegment !== "number" ? "index" : "property"} to parent of type ${parent.type}`);
  }
}
function withFormatting(text, edit, options) {
  if (!options.formattingOptions) {
    return [edit];
  }
  let newText = applyEdit(text, edit);
  let begin = edit.offset;
  let end = edit.offset + edit.content.length;
  if (edit.length === 0 || edit.content.length === 0) {
    while (begin > 0 && !isEOL(newText, begin - 1)) {
      begin--;
    }
    while (end < newText.length && !isEOL(newText, end)) {
      end++;
    }
  }
  const edits = format(newText, { offset: begin, length: end - begin }, { ...options.formattingOptions, keepLines: false });
  for (let i = edits.length - 1;i >= 0; i--) {
    const edit2 = edits[i];
    newText = applyEdit(newText, edit2);
    begin = Math.min(begin, edit2.offset);
    end = Math.max(end, edit2.offset + edit2.length);
    end += edit2.content.length - edit2.length;
  }
  const editLength = text.length - (newText.length - end) - begin;
  return [{ offset: begin, length: editLength, content: newText.substring(begin, end) }];
}
function applyEdit(text, edit) {
  return text.substring(0, edit.offset) + edit.content + text.substring(edit.offset + edit.length);
}
var init_edit = __esm(() => {
  init_format();
  init_parser();
});

// node_modules/jsonc-parser/lib/esm/main.js
function modify(text, path2, value, options) {
  return setProperty(text, path2, value, options);
}
function applyEdits(text, edits) {
  let sortedEdits = edits.slice(0).sort((a, b) => {
    const diff = a.offset - b.offset;
    if (diff === 0) {
      return a.length - b.length;
    }
    return diff;
  });
  let lastModifiedOffset = text.length;
  for (let i = sortedEdits.length - 1;i >= 0; i--) {
    let e = sortedEdits[i];
    if (e.offset + e.length <= lastModifiedOffset) {
      text = applyEdit(text, e);
    } else {
      throw new Error("Overlapping edit");
    }
    lastModifiedOffset = e.offset;
  }
  return text;
}
var ScanError, SyntaxKind, parse2, ParseErrorCode;
var init_main = __esm(() => {
  init_format();
  init_edit();
  init_scanner();
  init_parser();
  (function(ScanError2) {
    ScanError2[ScanError2["None"] = 0] = "None";
    ScanError2[ScanError2["UnexpectedEndOfComment"] = 1] = "UnexpectedEndOfComment";
    ScanError2[ScanError2["UnexpectedEndOfString"] = 2] = "UnexpectedEndOfString";
    ScanError2[ScanError2["UnexpectedEndOfNumber"] = 3] = "UnexpectedEndOfNumber";
    ScanError2[ScanError2["InvalidUnicode"] = 4] = "InvalidUnicode";
    ScanError2[ScanError2["InvalidEscapeCharacter"] = 5] = "InvalidEscapeCharacter";
    ScanError2[ScanError2["InvalidCharacter"] = 6] = "InvalidCharacter";
  })(ScanError || (ScanError = {}));
  (function(SyntaxKind2) {
    SyntaxKind2[SyntaxKind2["OpenBraceToken"] = 1] = "OpenBraceToken";
    SyntaxKind2[SyntaxKind2["CloseBraceToken"] = 2] = "CloseBraceToken";
    SyntaxKind2[SyntaxKind2["OpenBracketToken"] = 3] = "OpenBracketToken";
    SyntaxKind2[SyntaxKind2["CloseBracketToken"] = 4] = "CloseBracketToken";
    SyntaxKind2[SyntaxKind2["CommaToken"] = 5] = "CommaToken";
    SyntaxKind2[SyntaxKind2["ColonToken"] = 6] = "ColonToken";
    SyntaxKind2[SyntaxKind2["NullKeyword"] = 7] = "NullKeyword";
    SyntaxKind2[SyntaxKind2["TrueKeyword"] = 8] = "TrueKeyword";
    SyntaxKind2[SyntaxKind2["FalseKeyword"] = 9] = "FalseKeyword";
    SyntaxKind2[SyntaxKind2["StringLiteral"] = 10] = "StringLiteral";
    SyntaxKind2[SyntaxKind2["NumericLiteral"] = 11] = "NumericLiteral";
    SyntaxKind2[SyntaxKind2["LineCommentTrivia"] = 12] = "LineCommentTrivia";
    SyntaxKind2[SyntaxKind2["BlockCommentTrivia"] = 13] = "BlockCommentTrivia";
    SyntaxKind2[SyntaxKind2["LineBreakTrivia"] = 14] = "LineBreakTrivia";
    SyntaxKind2[SyntaxKind2["Trivia"] = 15] = "Trivia";
    SyntaxKind2[SyntaxKind2["Unknown"] = 16] = "Unknown";
    SyntaxKind2[SyntaxKind2["EOF"] = 17] = "EOF";
  })(SyntaxKind || (SyntaxKind = {}));
  parse2 = parse;
  (function(ParseErrorCode2) {
    ParseErrorCode2[ParseErrorCode2["InvalidSymbol"] = 1] = "InvalidSymbol";
    ParseErrorCode2[ParseErrorCode2["InvalidNumberFormat"] = 2] = "InvalidNumberFormat";
    ParseErrorCode2[ParseErrorCode2["PropertyNameExpected"] = 3] = "PropertyNameExpected";
    ParseErrorCode2[ParseErrorCode2["ValueExpected"] = 4] = "ValueExpected";
    ParseErrorCode2[ParseErrorCode2["ColonExpected"] = 5] = "ColonExpected";
    ParseErrorCode2[ParseErrorCode2["CommaExpected"] = 6] = "CommaExpected";
    ParseErrorCode2[ParseErrorCode2["CloseBraceExpected"] = 7] = "CloseBraceExpected";
    ParseErrorCode2[ParseErrorCode2["CloseBracketExpected"] = 8] = "CloseBracketExpected";
    ParseErrorCode2[ParseErrorCode2["EndOfFileExpected"] = 9] = "EndOfFileExpected";
    ParseErrorCode2[ParseErrorCode2["InvalidCommentToken"] = 10] = "InvalidCommentToken";
    ParseErrorCode2[ParseErrorCode2["UnexpectedEndOfComment"] = 11] = "UnexpectedEndOfComment";
    ParseErrorCode2[ParseErrorCode2["UnexpectedEndOfString"] = 12] = "UnexpectedEndOfString";
    ParseErrorCode2[ParseErrorCode2["UnexpectedEndOfNumber"] = 13] = "UnexpectedEndOfNumber";
    ParseErrorCode2[ParseErrorCode2["InvalidUnicode"] = 14] = "InvalidUnicode";
    ParseErrorCode2[ParseErrorCode2["InvalidEscapeCharacter"] = 15] = "InvalidEscapeCharacter";
    ParseErrorCode2[ParseErrorCode2["InvalidCharacter"] = 16] = "InvalidCharacter";
  })(ParseErrorCode || (ParseErrorCode = {}));
});

// service/core.ts
var exports_core = {};
__export(exports_core, {
  validateArchiveEntries: () => validateArchiveEntries,
  pruneLocalFavorites: () => pruneLocalFavorites,
  parseConfig: () => parseConfig,
  newer: () => newer,
  mergeCatalog: () => mergeCatalog,
  edit: () => edit,
  assetName: () => assetName,
  REPO: () => REPO
});
function parseConfig(text) {
  const errors = [];
  const data = parse2(text, errors, { allowTrailingComma: true });
  if (errors.length || !data || typeof data !== "object" || Array.isArray(data))
    throw new Error("Configuration is not a valid JSON object.");
  return data;
}
function edit(text, path2, value) {
  return applyEdits(text, modify(text, path2, value, {
    formattingOptions: { insertSpaces: true, tabSize: 2 }
  }));
}
function newer(latest, current) {
  const version = (s) => /^v?(\d+)\.(\d+)\.(\d+)$/.exec(s)?.slice(1).map(Number);
  const a = version(latest), b = version(current);
  return !!a && !!b && a.some((v, i) => v > b[i] && a.slice(0, i).every((x, j) => x === b[j]));
}
function assetName(platform, arch, tag) {
  if (!/^v\d+\.\d+\.\d+$/.test(tag))
    throw new Error("Only stable version tags are supported.");
  if (!["darwin", "win32", "linux"].includes(platform) || !["arm64", "x64"].includes(arch))
    throw new Error("Unsupported platform/architecture.");
  if (platform === "win32" && arch !== "x64")
    throw new Error("Windows ARM64 requires an x64 Node runtime (upstream publishes Windows x64).");
  return `opencode2api_${tag}_${platform === "win32" ? "windows" : platform}_${arch === "x64" ? "amd64" : "arm64"}.${platform === "win32" ? "zip" : "tar.gz"}`;
}
function mergeCatalog(text, rows, previousNames = {}) {
  if (!Array.isArray(rows) || !rows.length || rows.length > 1e4)
    throw new Error("Empty or invalid catalog; existing models preserved.");
  const c = parseConfig(text);
  const key = c.providers?.opencode2api ? "providers" : c.provider?.opencode2api ? "provider" : null;
  if (!key)
    throw new Error("Add an opencode2api provider in OpenCode/OpenChamber first.");
  const p = c[key].opencode2api;
  const url = p.settings?.baseURL ?? p.options?.baseURL;
  if (url?.replace(/\/$/, "") !== "http://127.0.0.1:8080/v1")
    throw new Error("Only the local opencode2api provider at port 8080 is supported.");
  let result = text;
  const added = [];
  const managedNames = {};
  for (const row of rows) {
    if (!row || typeof row.id !== "string" || !row.id.trim())
      throw new Error("Invalid model entry; no changes saved.");
    const id = row.id, prior = p.models?.[id];
    if (prior && (prior.modelID ?? prior.id ?? id) !== id)
      continue;
    const m = structuredClone(prior ?? (key === "providers" ? { modelID: id, name: id } : { name: id }));
    const tracked = Array.isArray(previousNames[id]) ? previousNames[id].filter((name) => typeof name === "string") : [];
    const friendlyName = typeof row.name === "string" && row.name.trim() ? row.name.trim() : null;
    if (!prior?.name || prior.name === id || tracked.includes(prior.name)) {
      if (friendlyName)
        m.name = friendlyName;
      managedNames[id] = [...new Set([...tracked, m.name].filter((name) => typeof name === "string"))];
    } else if (tracked.length) {
      managedNames[id] = tracked;
    }
    if (!prior)
      added.push(id);
    for (const [source, dest] of [
      ["context_window", "context"],
      ["max_input", "input"],
      ["max_output", "output"]
    ]) {
      const n = row[source] ?? row.metadata?.[source];
      if (Number.isSafeInteger(n) && n > 0)
        (m.limit ??= {})[dest] = n;
    }
    const meta = row.metadata ?? {};
    if (key === "providers") {
      if (typeof meta.tool_call === "boolean")
        (m.capabilities ??= {}).tools = meta.tool_call;
      for (const [source, dest] of [
        ["input_modalities", "input"],
        ["output_modalities", "output"]
      ]) {
        const values = meta[source];
        if (Array.isArray(values) && values.length && values.every((x) => typeof x === "string"))
          (m.capabilities ??= {})[dest] = values;
      }
    } else {
      if (typeof meta.tool_call === "boolean")
        m.tool_call = meta.tool_call;
      for (const [source, dest] of [
        ["input_modalities", "input"],
        ["output_modalities", "output"]
      ]) {
        const values = meta[source];
        if (Array.isArray(values) && values.length && values.every((x) => typeof x === "string"))
          (m.modalities ??= {})[dest] = values;
      }
    }
    for (const [field, value] of Object.entries(m)) {
      if (JSON.stringify(prior?.[field]) !== JSON.stringify(value))
        result = edit(result, [key, "opencode2api", "models", id, field], value);
    }
  }
  const available = new Set(rows.map((row) => row.id));
  const removed = [];
  for (const [id, model] of Object.entries(p.models ?? {})) {
    if ((model?.modelID ?? model?.id ?? id) !== id || available.has(id))
      continue;
    result = edit(result, [key, "opencode2api", "models", id], undefined);
    removed.push(id);
  }
  return {
    text: result,
    added,
    removed,
    managedNames,
    count: Object.keys(parseConfig(result)[key].opencode2api.models).length
  };
}
function validateArchiveEntries(entries) {
  for (const name of entries) {
    if (!name || name.startsWith("/") || /^[A-Za-z]:/.test(name) || name.replaceAll("\\", "/").split("/").includes(".."))
      throw new Error("Unsafe archive path.");
  }
}
function pruneLocalFavorites(text, available, preferences, now = Date.now()) {
  if (!available.size)
    throw new Error("Empty model catalog; favorites preserved.");
  const doc = parseConfig(text);
  const removed = new Set;
  let result = text;
  const update = (refs, location, stamp) => {
    if (!Array.isArray(refs))
      return;
    const keep = refs.filter((ref) => {
      if (ref?.providerID !== "opencode2api" || typeof ref.modelID !== "string" || available.has(ref.modelID))
        return true;
      removed.add(ref.modelID);
      return false;
    });
    if (keep.length === refs.length)
      return;
    result = edit(result, location, keep);
    if (preferences)
      result = edit(result, [...location.slice(0, -1), "updatedAt"], Math.max(now, Number.isFinite(stamp) ? stamp + 1 : now));
  };
  if (preferences) {
    if (doc.version !== 1 || !doc.fields || typeof doc.fields !== "object")
      return { text, removed: [] };
    const entry = doc.fields.favoriteModels;
    update(entry?.value, ["fields", "favoriteModels", "value"], entry?.updatedAt);
    for (const [surface, own] of Object.entries(entry?.surfaces ?? {}))
      update(own?.value, ["fields", "favoriteModels", "surfaces", surface, "value"], own?.updatedAt);
  } else {
    update(doc.favoriteModels, ["favoriteModels"]);
  }
  return { text: result, removed: [...removed] };
}
var REPO = "jasonxu114514/opencode2api";
var init_core = __esm(() => {
  init_main();
});

// service/maintenance.ts
import { readFile as readFile3, realpath } from "node:fs/promises";
import { createHash as createHash3 } from "node:crypto";
import path4 from "node:path";

// service/manager.ts
var exports_manager = {};
__export(exports_manager, {
  warpPool: () => warpPool,
  update: () => update,
  syncModels: () => syncModels,
  stateDir: () => stateDir,
  stageRelease: () => stageRelease,
  snapshot: () => snapshot,
  settings: () => settings,
  setWarp: () => setWarp,
  serviceControl: () => serviceControl,
  saveSettings: () => saveSettings,
  restoreStockGateway: () => restoreStockGateway,
  release: () => release,
  readLocalKey: () => readLocalKey,
  patchForkSource: () => patchForkSource,
  logs: () => logs,
  installForkPatch: () => installForkPatch,
  install: () => install,
  health: () => health,
  exclusive: () => exclusive,
  connectProvider: () => connectProvider,
  backup: () => backup,
  atomic: () => atomic
});

// service/lock.ts
var import_proper_lockfile = __toESM(require_proper_lockfile(), 1);
import { AsyncLocalStorage } from "node:async_hooks";
import { mkdir } from "node:fs/promises";
import path from "node:path";
var ownership = new AsyncLocalStorage;

class ManagerBusyError extends Error {
  constructor() {
    super("A model sync, update check, or gateway action is already in progress. Wait a moment, then try again.");
    this.name = "ManagerBusyError";
  }
}
function assertLockValid() {
  if (ownership.getStore()?.compromised)
    throw new Error("Manager lock was lost; operation cancelled.");
}
async function withManagerLock(directory, fn) {
  await mkdir(directory, { recursive: true, mode: 448 });
  const state = { compromised: false };
  let release;
  try {
    release = await import_proper_lockfile.default.lock(path.join(directory, "operation"), {
      realpath: false,
      lockfilePath: path.join(directory, "operation.lock"),
      stale: 120000,
      update: 1e4,
      retries: 0,
      onCompromised: () => {
        state.compromised = true;
      }
    });
  } catch (error) {
    if (error.code === "ELOCKED")
      throw new ManagerBusyError;
    throw error;
  }
  try {
    return await ownership.run(state, async () => {
      const result = await fn();
      assertLockValid();
      return result;
    });
  } finally {
    if (!state.compromised)
      await release();
  }
}

// service/fork-verification.ts
import { createHash } from "node:crypto";

// service/fork-function-manifest.ts
var fork_function_manifest_default = {
  "v1.5.0": {
    "internal/gateway/upstream.go#setV1Headers": "9f2c4ddab3839d86264a3b5d8faa131b0e9b53d0fa96de06279c5a552bd2fb2a",
    "internal/gateway/upstream.go#setV2Headers": "5e5f5d00edf22d2d6252ae8cc22aa5b0909f5e6a3d323cea8549032e7ff986cd",
    "internal/identity/request.go#CanonicalSessionID": "489df04f889b7b2d9f960ed8775d9178a9f67931450e3325d6bed080d7085b21",
    "internal/identity/request.go#DeriveRequestIDs": "e7af159f413d6a1a0fc47d663f1e9edab5f1dc7c791b0fa080774332bdb02949",
    "internal/identity/request.go#RandomID": "3b1dbf5beabf88afae556c923d131175a2d71be6a62cb114655cf3e2d0031186",
    "internal/identity/request.go#RandomProjectID": "57c565a9d1fe09f7e1b441e8173e7bdb3b82f9baa57f797aeda1f2a4f0f10251",
    "internal/identity/request.go#RequestIDs": "bac9c617a2ae627e488dd75c58a556432fb2a41d09493222a78cd389e86e4ee3",
    "internal/identity/request.go#base62Alphabet": "65e4da83c0c7f467b5c15ab4098b90e4cd0357274b5b780785d2489610e5b9ee",
    "internal/identity/request.go#base62Fixed": "3cbfe702d5484ac4e9ad006951b1f01897b3b2abe12aa3c0d7d1b04abffaf063",
    "internal/identity/request.go#bootNonce": "a83b93367ac7dc8be714812ed7b6e9aa93d0031c965c068f3864d619139c3798",
    "internal/identity/request.go#canonicalSessionPattern": "bc55b07039ee254d1e242ae58db6eaa926440bed086163013ec9de46a331a4ac",
    "internal/identity/request.go#claudeCodeSessionID": "86c1ba27fee559d63efd113ea548c53f93a2ec455fd90a232a20c3ecf031925d",
    "internal/identity/request.go#claudeCodeSessionPattern": "7b8cb5a2cd7504c7c51fa905623bb899b18f7778311551750701f1171e59365a",
    "internal/identity/request.go#conversationSeed": "4ea4ead343ac585d947b5d0a48c9a049ad285430ece8427fb3d6a59216b248a6",
    "internal/identity/request.go#descendingTimePart": "78bab196696ff61c92383bb116dcc08f4a6ca02b067f705586e30133ba43ca24",
    "internal/identity/request.go#descendingTimePartPattern": "4dad5f41ef67f1d30b1d0b2e1aa7ebc7c5f7c3e78769d4a00a6d49604a915348",
    "internal/identity/request.go#firstUserTurn": "85b5a6bb5e8a86c8a6167392f666736bb2559327ff655281a78d7eb6d6b8c55e",
    "internal/identity/request.go#isOfficialSessionID": "e360d080b5b95f9bc8021f99e1344dd237568585167d02c3cdf713186a5a9e99",
    "internal/identity/request.go#mintBootNonce": "6c3de72afb831db85a8ac28d198edf23c6d9e37ce8ecdef40e1c484cb98754da",
    "internal/identity/request.go#scopedSessionID": "350bd57a26ed19bdb92520bfe2756449e678669319804deaf15d6560c23f9cc4",
    "internal/identity/request.go#sessionTimestampWindow": "4faa2b461550d276ebecaaae0ca957d68557a4b1bb57ee35cf151998082a604e"
  }
};

// service/fork-verification.ts
function matchForkDeclarations(actual) {
  const keys = Object.keys(fork_function_manifest_default["v1.5.0"]);
  if (Object.keys(actual).length === keys.length && keys.every((key) => actual[key] === fork_function_manifest_default["v1.5.0"][key]))
    return "v1.5.0";
  throw new Error("This gateway version needs patch review. A required identity or header declaration changed.");
}
function verifyForkPatchSite(source) {
  const normalized = source.replace(/\r\n/g, `
`);
  const declaration = normalized.match(/^func DeriveRequestIDs\([\s\S]*?^}/m)?.[0];
  if (!declaration || createHash("sha256").update(declaration).digest("hex") !== "5e0b966c62b8d8de875806288c370e5bff432f1f95308212e5d8f61c739db189")
    throw new Error("This gateway version needs patch review. The patch insertion function changed.");
}
var forkBehaviorTest = `package identity

import (
  "net/http/httptest"
  "testing"
)

func TestManagerForkAffinity(t *testing.T) {
  parent := CanonicalSessionID("manager-parent")
  fork := CanonicalSessionID("manager-fork")
  for _, tc := range []struct { name, enabled, parentHeader, want string }{
    {"fork", "1", "", fork},
    {"disabled", "0", "", parent},
    {"subagent", "1", "x-parent-session-id", parent},
    {"opencode-subagent", "1", "x-opencode-parent-session-id", parent},
  } {
    t.Run(tc.name, func(t *testing.T) {
      t.Setenv("OPENCODE2API_INDEPENDENT_FORK_AFFINITY", tc.enabled)
      r := httptest.NewRequest("POST", "/", nil)
      r.Header.Set("x-opencode-session", parent)
      r.Header.Set("x-opencode-session-id", fork)
      if tc.parentHeader != "" { r.Header.Set(tc.parentHeader, parent) }
      first := DeriveRequestIDs(r, map[string]any{}, "manager")
      second := DeriveRequestIDs(r, map[string]any{}, "manager")
      if first.Session != tc.want || second.Session != tc.want {
        t.Fatalf("unexpected affinity: %s / %s; want %s", first.Session, second.Session, tc.want)
      }
    })
  }
}
`;
var forkHeaderTest = `package gateway

import (
 "net/http"
 "testing"
 "opencode2api/internal/identity"
 wire "opencode2api/internal/protocol"
)

func TestManagerForkHeaders(t *testing.T) {
 parent := identity.CanonicalSessionID("manager-parent")
 fork := identity.CanonicalSessionID("manager-fork")
 for _, protocol := range []wire.Protocol{wire.Chat, wire.Responses, wire.Anthropic} {
  ids := identity.RequestIDs{Session: fork, ChildSession: fork}
  for _, v2 := range []bool{false, true} {
   header := http.Header{}
   if v2 { setV2Headers(header, protocol, ids) } else { setV1Headers(header, protocol, nil, ids) }
   if header.Get("x-opencode-session") != fork || header.Get("x-opencode-session-id") != fork {
    t.Fatal("fork identity was not preserved in outgoing headers")
   }
  }
  header := http.Header{}
  setV2Headers(header, protocol, identity.RequestIDs{Session: parent, ChildSession: fork, ParentSession: parent})
  if header.Get("x-opencode-session") != parent || header.Get("x-opencode-session-id") != fork {
   t.Fatal("subagent parent affinity was not preserved")
  }
 }
}
`;

// service/fork-inspector.ts
var forkInspector = String.raw`package main

import (
 "bytes"
 "crypto/sha256"
 "encoding/json"
 "fmt"
 "go/ast"
 "go/format"
 "go/parser"
 "go/scanner"
 "go/token"
 "os"
 "path/filepath"
)

func main() {
 if err := inspect(); err != nil { fmt.Fprintln(os.Stderr, err); os.Exit(1) }
}

func inspect() error {
 required := map[string][]string{
  "internal/identity/request.go": {
   "RequestIDs", "DeriveRequestIDs", "scopedSessionID", "CanonicalSessionID",
   "isOfficialSessionID", "canonicalSessionPattern", "descendingTimePartPattern",
   "sessionTimestampWindow", "descendingTimePart", "base62Alphabet", "base62Fixed",
   "bootNonce", "mintBootNonce", "RandomID", "RandomProjectID",
   "claudeCodeSessionPattern", "claudeCodeSessionID", "conversationSeed", "firstUserTurn",
  },
  "internal/gateway/upstream.go": {"setV1Headers", "setV2Headers"},
 }
 result := map[string]string{}
 for relative, names := range required {
  wanted := map[string]bool{}
  for _, name := range names { wanted[name] = true }
  fs := token.NewFileSet()
  file, err := parser.ParseFile(fs, filepath.Join(os.Args[1], relative), nil, 0)
  if err != nil { return err }
  add := func(name string, node ast.Node) error {
   if !wanted[name] { return nil }
   key := relative + "#" + name
   if _, ok := result[key]; ok { return fmt.Errorf("duplicate declaration: %s", key) }
   var rendered bytes.Buffer
   if err := format.Node(&rendered, fs, node); err != nil { return err }
   var scan scanner.Scanner
   scan.Init(token.NewFileSet().AddFile("", -1, rendered.Len()), rendered.Bytes(), nil, 0)
   tokens := []string{}
   for { _, kind, value := scan.Scan(); if kind == token.EOF { break }; tokens = append(tokens, kind.String(), value) }
   if scan.ErrorCount != 0 { return fmt.Errorf("invalid declaration: %s", key) }
   encoded, err := json.Marshal(tokens)
   if err != nil { return err }
   result[key] = fmt.Sprintf("%x", sha256.Sum256(encoded))
   return nil
  }
  for _, decl := range file.Decls {
   switch d := decl.(type) {
   case *ast.FuncDecl:
    if d.Recv == nil { if err := add(d.Name.Name, d); err != nil { return err } }
   case *ast.GenDecl:
    for _, spec := range d.Specs {
     switch s := spec.(type) {
     case *ast.TypeSpec:
      if err := add(s.Name.Name, s); err != nil { return err }
     case *ast.ValueSpec:
      for _, name := range s.Names { if err := add(name.Name, s); err != nil { return err } }
     }
    }
   }
  }
  for name := range wanted {
   if _, ok := result[relative+"#"+name]; !ok { return fmt.Errorf("missing declaration: %s#%s", relative, name) }
  }
 }
 return json.NewEncoder(os.Stdout).Encode(result)
}
`;

// service/warp-observations.ts
import { isIP } from "node:net";
var minimumCooldownMs = 30 * 60 * 1000;
function warpObservations(log, now = Date.now()) {
  const active = new Map;
  const cooling = new Map;
  let lastReady;
  for (const line of log.split(`
`)) {
    let row;
    try {
      row = JSON.parse(line);
    } catch {
      continue;
    }
    if (row?.component !== "warp" || typeof row.msg !== "string")
      continue;
    const at = Date.parse(row.time ?? "");
    if (!Number.isFinite(at) || at > now)
      continue;
    const message = row.msg;
    const ready = /^OpenCode WARP\/\w+ egress ([\w-]+) ready at (\S+)$/.exec(message);
    if (ready && isIP(ready[2])) {
      lastReady = { id: ready[1], address: ready[2], at };
      active.set(lastReady.id, lastReady.address);
      continue;
    }
    if (/^OpenCode WARP\/\w+ pool ready \(/.test(message)) {
      active.clear();
      cooling.clear();
      if (lastReady && at - lastReady.at < 1000)
        active.set(lastReady.id, lastReady.address);
      lastReady = undefined;
      continue;
    }
    const retired = /^(?:Rotating OpenCode WARP egress|OpenCode WARP egress) ([\w-]+) (\(|scaled down at)/.exec(message);
    if (retired) {
      const id = retired[1];
      const address = active.get(id);
      active.delete(id);
      if (address && retired[2] === "(" && at + minimumCooldownMs > now)
        cooling.set(address, at + minimumCooldownMs);
      continue;
    }
    const replaced = /^OpenCode WARP egress ([\w-]+) replaced by ([\w-]+) at (\S+) /.exec(message);
    if (replaced && isIP(replaced[3])) {
      active.delete(replaced[1]);
      active.set(replaced[2], replaced[3]);
    }
  }
  const addresses = [...new Set(active.values())];
  return {
    active: addresses,
    cooling: [...cooling].filter(([address]) => !addresses.includes(address)).map(([address, estimatedUntil]) => ({ address, estimatedUntil })).sort((a, b) => a.estimatedUntil - b.estimatedUntil)
  };
}

// service/manager.ts
init_core();
import {
  readFile as readFile2,
  writeFile as writeFile2,
  mkdir as mkdir2,
  rename,
  copyFile,
  readdir,
  stat,
  rm,
  open as open2,
  chmod,
  mkdtemp
} from "node:fs/promises";
import { existsSync } from "node:fs";
import os from "node:os";
import path3 from "node:path";
import { createHash as createHash2, randomBytes } from "node:crypto";
import { execFile as execFile2 } from "node:child_process";
import { promisify as promisify2 } from "node:util";

// service/platform.ts
import { execFile, spawn } from "node:child_process";
import { promisify } from "node:util";
import { readFile, writeFile, open } from "node:fs/promises";
import path2 from "node:path";
var exec = promisify(execFile);
async function command(file, args, env) {
  return (await exec(file, args, {
    timeout: 20000,
    maxBuffer: 4 * 1024 * 1024,
    windowsHide: true,
    env: { ...process.env, ...env }
  })).stdout.trim();
}
async function ps(script, env) {
  return command("powershell.exe", [
    "-NoProfile",
    "-NonInteractive",
    "-EncodedCommand",
    Buffer.from('$ErrorActionPreference="Stop"; ' + script, "utf16le").toString("base64")
  ], env);
}
async function discoverMacBinary(plist) {
  const data = JSON.parse(await command("/usr/bin/plutil", ["-convert", "json", "-o", "-", plist]));
  return data.ProgramArguments?.[0] ?? data.Program;
}
async function processMatches(pid, binary) {
  if (!Number.isSafeInteger(pid) || pid < 2)
    return false;
  if (process.platform === "win32") {
    const found = await ps('$p=Get-CimInstance Win32_Process -Filter ("ProcessId="+$env:OC2_PID); if ($p -and $p.ExecutablePath -eq $env:OC2_BINARY) { "match" }', { OC2_PID: String(pid), OC2_BINARY: path2.resolve(binary) });
    return found === "match";
  }
  try {
    return await command("/bin/ps", ["-p", String(pid), "-o", "comm="]) === path2.resolve(binary);
  } catch {
    return false;
  }
}
async function controlLaunchAgent(action, domain, label, plist, run = command, pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))) {
  const target = `${domain}/${label}`;
  if (action === "stop") {
    await run("/bin/launchctl", ["bootout", target]);
    return;
  }
  let loaded = false;
  try {
    await run("/bin/launchctl", ["print", target]);
    loaded = true;
  } catch {}
  if (loaded) {
    await run("/bin/launchctl", ["kickstart", ...action === "restart" ? ["-k"] : [], target]);
    return;
  }
  for (let attempt = 0;; attempt++) {
    try {
      await run("/bin/launchctl", ["bootstrap", domain, plist]);
      return;
    } catch (error) {
      if (attempt >= 5)
        throw error;
      await pause(500);
    }
  }
}
async function control(action, s, state, log) {
  if (process.platform === "darwin" && s.launchLabel) {
    const domain = `gui/${process.getuid()}`;
    const plist = path2.join(process.env.HOME, "Library", "LaunchAgents", `${s.launchLabel}.plist`);
    await controlLaunchAgent(action, domain, s.launchLabel, plist);
    return;
  }
  const pidPath = path2.join(state, "gateway-pid.json");
  let saved;
  try {
    saved = JSON.parse(await readFile(pidPath, "utf8"));
  } catch {}
  const matching = saved?.binary === s.binary && await processMatches(saved.pid, s.binary);
  if (action !== "start" && matching) {
    if (process.platform === "win32")
      await ps("Stop-Process -Id ([int]$env:OC2_PID)", {
        OC2_PID: String(saved.pid)
      });
    else
      process.kill(saved.pid, "SIGTERM");
    for (let i = 0;i < 30; i++) {
      if (!await processMatches(saved.pid, s.binary))
        break;
      await new Promise((r) => setTimeout(r, 200));
    }
    if (await processMatches(saved.pid, s.binary))
      throw new Error("Gateway is still shutting down; try again.");
  } else if (action === "stop" && !matching)
    throw new Error("This gateway was not started by the manager. Stop it in its original service manager.");
  if (action !== "stop" && !matching || action === "restart" && matching) {
    const alive = await fetch("http://127.0.0.1:8080/healthz", {
      signal: AbortSignal.timeout(1500)
    }).then(() => true, () => false);
    if (alive)
      throw new Error("Port 8080 is already in use. Stop the existing gateway first.");
    const fd = await open(log, "a", 384);
    try {
      const child = spawn(s.binary, ["-config", s.configPath], {
        cwd: path2.dirname(s.configPath),
        env: {
          ...process.env,
          OPENCODE2API_INDEPENDENT_FORK_AFFINITY: s.independentForkAffinity === false ? "0" : "1"
        },
        detached: true,
        windowsHide: true,
        stdio: ["ignore", fd.fd, fd.fd]
      });
      await new Promise((resolve, reject) => {
        child.once("spawn", resolve);
        child.once("error", reject);
      });
      child.unref();
      await writeFile(pidPath, JSON.stringify({ pid: child.pid, binary: s.binary }), { mode: 384 });
    } finally {
      await fd.close();
    }
  }
}

// service/manager.ts
var stateDir = process.env.OPENCODE2API_MANAGER_DATA_DIR ?? path3.join(os.homedir(), ".config", "opencode2api-manager");
var forkPatchSources = new Map([
  ["v1.4.7", "678398f1a99ae629dcd35d926017d4872b3986261feb5344022311d1bc4826b9"],
  ["v1.4.8", "119528a950989fb6f36bd66d25d71116cc395bd28d5ed7099063e0747822d4f0"],
  ["v1.5.0", "47dade5025544e25e2dc028e0db1d4eb9e81ae6379aeeab6afac47b084b67117"],
  ["v1.5.1", "ab10242e10ce62abf410e3020f04b127f80d4036b2a036430abc633e5d4c03b3"]
]);
var forkPatchSuffix = "-local-fork-affinity";
function baseGatewayVersion(version) {
  return version?.endsWith(forkPatchSuffix) ? version.slice(0, -forkPatchSuffix.length) : version;
}
function isForkPatch(version) {
  return !!version?.endsWith(forkPatchSuffix) && /^v\d+\.\d+\.\d+$/.test(baseGatewayVersion(version) ?? "");
}
var macGatewayStartupSeconds = 350;
function supportsForkPatch() {
  return process.platform === "win32" && process.arch === "x64" || process.platform === "darwin" && ["arm64", "x64"].includes(process.arch);
}
var macGoArchives = {
  arm64: ["arm64", "91a44a2b8a716600ad94a4f143e156116620db8828086a6e3602291be9bd0bb4"],
  x64: ["amd64", "2b799377704ef12db39bd254995d5c348c9cc8d86562ca817724390e56c38f43"]
};
function patchForkSource(original, mac, settingFile) {
  verifyForkPatchSite(original);
  original = original.replace(/\r\n/g, `
`);
  const anchor = `	"net/http"
`;
  const insert = `	if signal == "" {
`;
  if (!original.includes(anchor) || !original.includes(insert))
    throw new Error("Gateway source does not match the patch.");
  const declaration = original.match(/^func DeriveRequestIDs\([\s\S]*?^}/m)[0];
  const macSetting = `
var independentForkAffinity = func() bool {
  data, err := os.ReadFile(${JSON.stringify(settingFile)})
  if os.IsNotExist(err) { return true }
  if err != nil { return false }
  var state struct { Enabled *bool \`json:"independentForkAffinity"\` }
  if json.Unmarshal(data, &state) != nil { return false }
  return state.Enabled == nil || *state.Enabled
}()
`;
  return original.replace(anchor, anchor + `	"os"
`).replace(declaration, declaration.replace(insert, `	// A fork can keep its own stable upstream affinity.
	if ${mac ? "independentForkAffinity" : 'os.Getenv("OPENCODE2API_INDEPENDENT_FORK_AFFINITY") == "1"'} &&
		r.Header.Get("x-opencode-parent-session-id") == "" &&
		r.Header.Get("x-parent-session-id") == "" &&
		jsonutil.StringAt(body, "metadata", "parent_session_id") == "" {
		if ownID := r.Header.Get("x-opencode-session-id"); isOfficialSessionID(ownID) {
			signal = ownID
		}
	}
` + insert)) + (mac ? macSetting : "");
}
async function installForkPatch(target) {
  if (!supportsForkPatch())
    throw new Error("The local gateway patch supports macOS ARM64/x64 and Windows x64.");
  const mac = process.platform === "darwin";
  const s = await settings();
  const version = (await health())?.version;
  const baseVersion = baseGatewayVersion(version);
  const targetVersion = baseGatewayVersion(target ?? version);
  const sourceHash = forkPatchSources.get(targetVersion ?? "");
  if (!version || !baseVersion || !/^v\d+\.\d+\.\d+$/.test(baseVersion) || !targetVersion || !/^v\d+\.\d+\.\d+$/.test(targetVersion))
    throw new Error("Start a stable gateway release before building its local patch.");
  const forkPatchBuild = targetVersion + forkPatchSuffix;
  await verifyGatewayLauncher(s);
  const dir = await mkdtemp(path3.join(os.tmpdir(), "opencode2api-fork-"));
  const exec2 = promisify2(execFile2);
  async function archive(url, name, sha256) {
    const bytes = await download(url, 150 * 1024 * 1024, [
      "codeload.github.com",
      "go.dev",
      "dl.google.com"
    ]);
    if (sha256 && createHash2("sha256").update(bytes).digest("hex") !== sha256)
      throw new Error("Local patch archive checksum mismatch.");
    const file = path3.join(dir, name);
    await writeFile2(file, bytes, { flag: "wx" });
    await exec2(mac ? "/usr/bin/tar" : "tar.exe", ["-xf", file, "-C", dir], { timeout: 120000, windowsHide: true });
  }
  try {
    let sourceRef = "refs/tags/" + targetVersion;
    let sourceDirectory = targetVersion.slice(1);
    if (!sourceHash) {
      const headers = { "User-Agent": "opencode2api-manager", Accept: "application/vnd.github+json" };
      const published = await request("https://api.github.com/repos/" + REPO + "/releases/tags/" + targetVersion, { headers });
      if (published.draft || published.prerelease || published.tag_name !== targetVersion)
        throw new Error("A published stable official gateway release is required.");
      const commit = await request("https://api.github.com/repos/" + REPO + "/commits/" + targetVersion, { headers });
      if (typeof commit.sha !== "string" || !/^[a-f0-9]{40}$/.test(commit.sha))
        throw new Error("Official gateway source commit could not be verified.");
      sourceRef = commit.sha;
      sourceDirectory = commit.sha;
    }
    await archive("https://codeload.github.com/jasonxu114514/opencode2api/zip/" + sourceRef, "source.zip", sourceHash);
    const source = path3.join(dir, "opencode2api-" + sourceDirectory);
    const file = path3.join(source, "internal", "identity", "request.go");
    const original = await readFile2(file, "utf8");
    let go = mac ? "go" : "go.exe";
    try {
      await exec2(go, ["version"], { timeout: 5000, windowsHide: true });
    } catch {
      if (mac) {
        const [arch, sha] = macGoArchives[process.arch];
        const name = `go1.27.4.darwin-${arch}.tar.gz`;
        await archive("https://go.dev/dl/" + name, name, sha);
      } else
        await archive("https://go.dev/dl/go1.27.4.windows-amd64.zip", "go.zip", "178ab98950ac69ab25069307dc6ade79f3816e414cce95b4da166a115cde1e7e");
      go = path3.join(dir, "go", "bin", mac ? "go" : "go.exe");
    }
    const inspector = path3.join(dir, "inspect-fork.go");
    await writeFile2(inspector, forkInspector);
    const inspected = await exec2(go, ["run", "-buildvcs=false", inspector, source], {
      cwd: source,
      timeout: 300000,
      windowsHide: true,
      env: { ...process.env, CGO_ENABLED: "0", GOWORK: "off" }
    });
    const reviewedVersion = matchForkDeclarations(JSON.parse(inspected.stdout));
    const built = path3.join(dir, mac ? "opencode2api" : "opencode2api.exe");
    await writeFile2(file, patchForkSource(original, false, ""));
    const behaviorFile = path3.join(source, "internal", "identity", "manager_fork_test.go");
    const headerTestFile = path3.join(source, "internal", "gateway", "manager_fork_test.go");
    await writeFile2(behaviorFile, forkBehaviorTest);
    await writeFile2(headerTestFile, forkHeaderTest);
    try {
      await exec2(go, ["test", "-buildvcs=false", "./internal/identity", "./internal/gateway", "-run", "^TestManagerFork(Affinity|Headers)$"], {
        cwd: source,
        timeout: 300000,
        windowsHide: true,
        env: { ...process.env, CGO_ENABLED: "0", GOWORK: "off" }
      });
    } finally {
      await rm(behaviorFile, { force: true });
      await rm(headerTestFile, { force: true });
      await writeFile2(file, patchForkSource(original, mac, path3.join(stateDir, "settings.json")));
    }
    await exec2(go, [
      "build",
      "-buildvcs=false",
      "-trimpath",
      "-ldflags",
      "-s -w -X main.version=" + forkPatchBuild,
      "-o",
      built,
      "./cmd/opencode2api"
    ], {
      cwd: source,
      timeout: 300000,
      windowsHide: true,
      env: { ...process.env, CGO_ENABLED: "0", GOWORK: "off" }
    });
    const old = await replaceGatewayBinary(s, built, version, forkPatchBuild);
    return { message: "Local gateway patch installed. Routing source matches " + reviewedVersion + ".", backup: old };
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
async function verifyGatewayLauncher(s) {
  if (process.platform === "darwin" && s.launchLabel) {
    const plist = path3.join(os.homedir(), "Library", "LaunchAgents", s.launchLabel + ".plist");
    if (await discoverMacBinary(plist) !== s.binary)
      throw new Error("The LaunchAgent executable does not match Manager settings.");
    const job = await command("/bin/launchctl", ["print", `gui/${process.getuid()}/${s.launchLabel}`]);
    if (!job.split(`
`).some((line) => line.trim() === "program = " + s.binary))
      throw new Error("The loaded LaunchAgent does not start the configured gateway.");
  }
}
async function replaceGatewayBinary(s, binary, previous, expected) {
  await verifyGatewayLauncher(s);
  const mac = process.platform === "darwin";
  const restartInPlace = mac && !!s.launchLabel;
  const timeout = mac ? macGatewayStartupSeconds : 45;
  const log = path3.join(s.root, "manager-gateway.log");
  const staged = s.binary + ".manager-" + randomBytes(6).toString("hex");
  const mode = (await stat(s.binary)).mode & 511;
  const old = await backup(s.binary);
  let replaced = false;
  let stopped = false;
  try {
    await copyFile(binary, staged);
    if (mac)
      await chmod(staged, mode);
    assertLockValid();
    if (!restartInPlace) {
      await control("stop", s, stateDir, log);
      stopped = true;
      await waitStopped();
    }
    await rename(staged, s.binary);
    replaced = true;
    await control(restartInPlace ? "restart" : "start", s, stateDir, log);
    await waitHealthy(expected, timeout);
    return old;
  } catch (cause) {
    if (!stopped && !replaced)
      throw cause;
    try {
      if (replaced) {
        if (!restartInPlace) {
          await control("stop", s, stateDir, log).catch(() => {});
          await waitStopped();
        }
        await copyFile(old, staged);
        if (mac)
          await chmod(staged, mode);
        await rename(staged, s.binary);
      }
      await control(restartInPlace ? "restart" : "start", s, stateDir, log);
      await waitHealthy(previous, timeout);
    } catch {
      throw new Error(`Gateway replacement failed and rollback could not be verified. Binary backup: ${old}`, { cause });
    }
    throw new Error(`Gateway replacement failed; previous binary restored. Binary backup: ${old}`, { cause });
  } finally {
    await rm(staged, { force: true });
  }
}
async function restoreStockGateway() {
  const forkPatchBuild = (await health())?.version;
  const forkPatchVersion = baseGatewayVersion(forkPatchBuild);
  if (!supportsForkPatch() || !forkPatchBuild || !forkPatchVersion || !isForkPatch(forkPatchBuild))
    throw new Error("Start the locally patched gateway before restoring stock.");
  const s = await settings();
  await verifyGatewayLauncher(s);
  const staged = await stageRelease(forkPatchVersion);
  try {
    const old = await replaceGatewayBinary(s, staged.binary, forkPatchBuild, forkPatchVersion);
    return { message: `Stock gateway ${forkPatchVersion} restored. Provider settings were preserved.`, backup: old };
  } finally {
    await rm(staged.dir, { recursive: true, force: true });
  }
}
async function atomic(file, text, original) {
  assertLockValid();
  await mkdir2(path3.dirname(file), { recursive: true, mode: 448 });
  if (original !== undefined && await readFile2(file, "utf8") !== original)
    throw new Error("File changed during this operation. Try again.");
  const temp = file + ".manager-" + randomBytes(6).toString("hex");
  try {
    await writeFile2(temp, text, { mode: 384, flag: "wx" });
    if (original !== undefined && await readFile2(file, "utf8") !== original)
      throw new Error("Concurrent edit detected.");
    assertLockValid();
    await rename(temp, file);
  } finally {
    await rm(temp, { force: true });
  }
}
async function settings() {
  const home = os.homedir(), legacy = path3.join(home, "Documents", "Codex", "Services", "opencode2api");
  const root = existsSync(path3.join(legacy, "config.json")) ? legacy : process.platform === "win32" ? path3.join(process.env.LOCALAPPDATA ?? path3.join(home, "AppData", "Local"), "opencode2api") : path3.join(home, ".local", "share", "opencode2api");
  const oc = path3.join(process.env.XDG_CONFIG_HOME ?? path3.join(home, ".config"), "opencode");
  let saved = {};
  try {
    saved = JSON.parse(await readFile2(path3.join(stateDir, "settings.json"), "utf8"));
  } catch {}
  const defaults = {
    root,
    binary: path3.join(root, process.platform === "win32" ? "opencode2api.exe" : "opencode2api"),
    configPath: path3.join(root, "config.json"),
    providerPath: path3.join(oc, existsSync(path3.join(oc, "opencode.jsonc")) ? "opencode.jsonc" : existsSync(path3.join(oc, "opencode.json")) ? "opencode.json" : "opencode.jsonc"),
    launchLabel: "",
    autoSync: true,
    warpTermsAccepted: false,
    independentForkAffinity: true
  };
  if (process.platform === "darwin" && !saved.binary) {
    const agents = path3.join(home, "Library", "LaunchAgents");
    if (existsSync(agents)) {
      for (const name of await readdir(agents)) {
        if (!name.endsWith(".plist") || !name.includes("opencode2api") || name.includes("sync"))
          continue;
        try {
          const binary = await discoverMacBinary(path3.join(agents, name));
          if (typeof binary === "string" && path3.basename(binary) === "opencode2api") {
            defaults.binary = binary;
            defaults.launchLabel = name.slice(0, -6);
            break;
          }
        } catch {}
      }
    }
  }
  return { ...defaults, ...saved };
}
async function saveSettings(value) {
  const previous = await settings();
  const next = { ...previous };
  for (const key of ["root", "binary", "configPath", "providerPath"]) {
    if (typeof value[key] === "string") {
      if (!path3.isAbsolute(value[key]))
        throw new Error(`${key} must be an absolute path.`);
      next[key] = path3.normalize(value[key]);
    }
  }
  if (value.launchLabel !== undefined) {
    if (typeof value.launchLabel !== "string" || !/^([a-zA-Z0-9_.-]{1,120})?$/.test(value.launchLabel))
      throw new Error("Invalid LaunchAgent label.");
    next.launchLabel = value.launchLabel;
  }
  if (value.autoSync !== undefined)
    next.autoSync = value.autoSync === true;
  if (value.independentForkAffinity !== undefined) {
    if (typeof value.independentForkAffinity !== "boolean")
      throw new Error("Invalid fork affinity setting.");
    next.independentForkAffinity = value.independentForkAffinity;
  }
  if (value.warpTermsAccepted !== undefined) {
    if (typeof value.warpTermsAccepted !== "boolean")
      throw new Error("Invalid WARP terms acceptance.");
    next.warpTermsAccepted = value.warpTermsAccepted;
  }
  await atomic(path3.join(stateDir, "settings.json"), JSON.stringify(next, null, 2));
  return next;
}
async function request(url, options = {}, max = 5 * 1024 * 1024) {
  const r = await fetch(url, {
    ...options,
    signal: AbortSignal.timeout(15000),
    redirect: "error"
  });
  if (!r.ok)
    throw new Error(`Request failed (HTTP ${r.status}).`);
  const bytes = await limited(r, max);
  return JSON.parse(bytes.toString("utf8"));
}
async function limited(r, max) {
  const chunks = [];
  let size = 0;
  if (!r.body)
    throw new Error("Empty response.");
  for await (const x of r.body) {
    size += x.length;
    if (size > max)
      throw new Error("Download exceeds size limit.");
    chunks.push(Buffer.from(x));
  }
  return Buffer.concat(chunks);
}
async function health() {
  try {
    return await request("http://127.0.0.1:8080/healthz");
  } catch {
    return null;
  }
}
async function gatewayKey(s) {
  const c = parseConfig(await readFile2(s.configPath, "utf8"));
  const key = c.server_keys?.[0];
  if (typeof key !== "string" || !key)
    throw new Error("Gateway has no local API key.");
  return key;
}
async function catalog(s) {
  const rows = (await request("http://127.0.0.1:8080/v1/models", {
    headers: { Authorization: `Bearer ${await gatewayKey(s)}` }
  })).data;
  if (!Array.isArray(rows) || !rows.length)
    return rows;
  try {
    const zen = await request("https://opencode.ai/inference/v1/models");
    if (!Array.isArray(zen.data))
      return rows;
    const names = new Map;
    for (const row of zen.data)
      if (typeof row?.id === "string" && typeof row.name === "string" && row.name.trim())
        names.set(row.id, row.name.trim());
    return rows.map((row) => ({
      ...row,
      name: names.get(row?.id) ?? row?.name
    }));
  } catch {
    return rows;
  }
}
var releaseCache = null;
async function release(force = false) {
  {
    try {
      const diskCache = JSON.parse(await readFile2(path3.join(stateDir, "release.json"), "utf8"));
      if (!releaseCache || diskCache.checkedAt > releaseCache.checkedAt)
        releaseCache = diskCache;
    } catch {}
  }
  if (!force && releaseCache && Date.now() - releaseCache.checkedAt < 3600000)
    return releaseCache;
  try {
    const r = await request(`https://api.github.com/repos/${REPO}/releases/latest`, {
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "opencode2api-manager"
      }
    });
    if (r.draft || r.prerelease || !/^v\d+\.\d+\.\d+$/.test(r.tag_name))
      throw new Error("No stable release found.");
    releaseCache = {
      tag: r.tag_name,
      url: `https://github.com/${REPO}/releases/tag/${r.tag_name}`,
      notes: String(r.body ?? "").slice(0, 20000),
      assets: r.assets,
      checkedAt: Date.now()
    };
    await atomic(path3.join(stateDir, "release.json"), JSON.stringify(releaseCache));
    return releaseCache;
  } catch {
    if (releaseCache)
      return { ...releaseCache, stale: true };
    return { error: "Release check unavailable. Try again later." };
  }
}
async function snapshot(force = false) {
  const s = await settings();
  const [h, r] = await Promise.all([health(), release(force)]);
  let warp = null;
  try {
    const c = parseConfig(await readFile2(s.configPath, "utf8"));
    warp = c.warp ?? { enabled: false, pool_size: 2, stack: "ipv6" };
  } catch {}
  let sync = null;
  try {
    sync = JSON.parse(await readFile2(path3.join(stateDir, "sync.json"), "utf8"));
  } catch {}
  let providerAdded = false;
  try {
    const c = parseConfig(await readFile2(s.providerPath, "utf8"));
    providerAdded = !!(c.providers?.opencode2api || c.provider?.opencode2api);
  } catch {}
  return {
    platform: process.platform,
    arch: process.arch,
    settings: s,
    forkPatchSupported: supportsForkPatch() && /^v\d+\.\d+\.\d+$/.test(baseGatewayVersion(h?.version) ?? ""),
    forkPatchInstalled: isForkPatch(h?.version),
    installed: existsSync(s.binary),
    configured: existsSync(s.configPath),
    providerAdded,
    health: h,
    release: {
      tag: r.tag,
      url: r.url,
      notes: r.notes,
      checkedAt: r.checkedAt,
      stale: r.stale,
      error: r.error
    },
    updateAvailable: !!h && newer(r.tag ?? "", baseGatewayVersion(h.version) ?? ""),
    warp,
    sync
  };
}
async function backup(file) {
  const dest = path3.join(stateDir, "backups", `${Date.now()}-${randomBytes(3).toString("hex")}-${path3.basename(file)}`);
  await mkdir2(path3.dirname(dest), { recursive: true, mode: 448 });
  await copyFile(file, dest);
  await chmod(dest, 384);
  return dest;
}
async function syncModels() {
  const s = await settings();
  const rows = await catalog(s);
  const original = await readFile2(s.providerPath, "utf8");
  const namesPath = path3.join(stateDir, "model-names.json");
  let previousNames = {};
  try {
    const saved = JSON.parse(await readFile2(namesPath, "utf8"));
    if (saved.providerPath === s.providerPath && saved.names && typeof saved.names === "object")
      previousNames = saved.names;
  } catch {}
  const merged = mergeCatalog(original, rows, previousNames);
  await atomic(namesPath, JSON.stringify({
    providerPath: s.providerPath,
    names: merged.managedNames
  }));
  if (merged.text !== original) {
    await backup(s.providerPath);
    await atomic(s.providerPath, merged.text, original);
  }
  const providerConfig = parseConfig(merged.text);
  const models = providerConfig.providers?.opencode2api?.models ?? providerConfig.provider?.opencode2api?.models;
  const available = new Set(Object.keys(models));
  const removedFavorites = new Set;
  const openchamberDir = process.env.OPENCHAMBER_DATA_DIR ? path3.resolve(process.env.OPENCHAMBER_DATA_DIR) : path3.join(os.homedir(), ".config", "openchamber");
  for (const name of ["preferences.json", "settings.json"]) {
    const file = path3.join(openchamberDir, name);
    let originalFavorites;
    try {
      originalFavorites = await readFile2(file, "utf8");
    } catch (error) {
      if (error.code === "ENOENT")
        continue;
      throw error;
    }
    const cleaned = pruneLocalFavorites(originalFavorites, available, name === "preferences.json");
    if (cleaned.text !== originalFavorites) {
      await backup(file);
      await atomic(file, cleaned.text, originalFavorites);
      cleaned.removed.forEach((id) => removedFavorites.add(id));
    }
  }
  const result = {
    at: new Date().toISOString(),
    providerPath: s.providerPath,
    configPath: s.configPath,
    count: merged.count,
    added: merged.added,
    removed: merged.removed,
    removedFavorites: [...removedFavorites],
    changed: merged.text !== original
  };
  await atomic(path3.join(stateDir, "sync.json"), JSON.stringify(result));
  return result;
}
async function connectProvider(legacy = false) {
  const s = await settings();
  let original = `{}
`;
  try {
    original = await readFile2(s.providerPath, "utf8");
  } catch {}
  const c = parseConfig(original);
  if (c.providers?.opencode2api || c.provider?.opencode2api)
    return {
      ...await syncModels(),
      message: "Provider already added. Models refreshed."
    };
  const provider = legacy ? {
    name: "opencode2api Local",
    npm: "@ai-sdk/openai-compatible",
    options: { baseURL: "http://127.0.0.1:8080/v1" },
    models: {}
  } : {
    name: "opencode2api Local",
    package: "aisdk:@ai-sdk/openai-compatible",
    settings: { baseURL: "http://127.0.0.1:8080/v1" },
    models: {}
  };
  let next = edit(original, [legacy ? "provider" : "providers", "opencode2api"], provider);
  const merged = mergeCatalog(next, await catalog(s));
  next = merged.text;
  await atomic(path3.join(stateDir, "model-names.json"), JSON.stringify({
    providerPath: s.providerPath,
    names: merged.managedNames
  }));
  if (existsSync(s.providerPath))
    await backup(s.providerPath);
  await atomic(s.providerPath, next, existsSync(s.providerPath) ? original : undefined);
  return {
    message: "Provider and models configured. Connect its local key once in Settings → Providers or OpenCode /connect."
  };
}
async function readLocalKey() {
  return { key: await gatewayKey(await settings()) };
}
async function serviceControl(action) {
  const s = await settings();
  if (!existsSync(s.binary))
    throw new Error("Gateway not installed. Use Install first.");
  await control(action, s, stateDir, path3.join(s.root, "manager-gateway.log"));
  if (action !== "stop")
    await waitHealthy(undefined, process.platform === "darwin" ? macGatewayStartupSeconds : 45);
  return { message: `Gateway ${action} completed.` };
}
async function waitStopped() {
  for (let i = 0;i < 50; i++) {
    if (!await health())
      return;
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error("Gateway did not stop.");
}
async function waitHealthy(version, seconds = 45) {
  const deadline = Date.now() + seconds * 1000;
  while (Date.now() < deadline) {
    const h = await health();
    if (h?.ready && (!version || h.version === version))
      return h;
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error(`Gateway did not become ready within ${seconds} seconds. Check logs.`);
}
async function setWarp(value) {
  if (typeof value.enabled !== "boolean" || !Number.isInteger(value.poolSize) || value.poolSize < 1 || value.poolSize > 32 || !["ipv6", "ipv4", "dual"].includes(value.stack))
    throw new Error("Invalid WARP settings.");
  const s = await settings();
  if (value.enabled && value.acceptWarpTerms !== true && !s.warpTermsAccepted)
    throw new Error("Read and accept Cloudflare WARP terms before enabling its tunnel.");
  const old = await readFile2(s.configPath, "utf8");
  const c = parseConfig(old);
  const next = edit(old, ["warp"], {
    ...c.warp,
    enabled: value.enabled,
    pool_size: value.poolSize,
    stack: value.stack,
    source_ipv6: c.warp?.source_ipv6 ?? ""
  });
  await backup(s.configPath);
  await atomic(s.configPath, next, old);
  try {
    await serviceControl("restart");
  } catch (error) {
    await atomic(s.configPath, old);
    const reason = error instanceof Error ? error.message : "Unknown restart error.";
    try {
      await serviceControl("restart");
    } catch (restoreError) {
      const detail = restoreError instanceof Error ? restoreError.message : "Unknown restart error.";
      throw new Error(`WARP change failed: ${reason} Previous configuration restored, but restarting it also failed: ${detail}`);
    }
    throw new Error(`WARP change failed: ${reason} Previous configuration restored and gateway restarted.`);
  }
  return { message: "WARP settings saved and gateway restarted." };
}
async function download(url, max, extraHosts = []) {
  let current = url;
  for (let i = 0;i < 6; i++) {
    const u = new URL(current);
    if (u.protocol !== "https:" || ![
      "github.com",
      "release-assets.githubusercontent.com",
      "objects.githubusercontent.com",
      ...extraHosts
    ].includes(u.hostname))
      throw new Error("Unexpected release download host.");
    const r = await fetch(current, {
      redirect: "manual",
      signal: AbortSignal.timeout(120000)
    });
    if ([301, 302, 303, 307, 308].includes(r.status)) {
      current = new URL(r.headers.get("location") ?? "", current).href;
      continue;
    }
    if (!r.ok)
      throw new Error(`Release download failed (${r.status}).`);
    return limited(r, max);
  }
  throw new Error("Too many download redirects.");
}
async function stageRelease(version) {
  const r = version ? { tag: version, stale: false, assets: undefined } : await release(true);
  if (!r.tag || r.stale)
    throw new Error("Cannot update without a fresh release check.");
  const name = assetName(process.platform, process.arch, r.tag);
  if (!version && (!r.assets?.some((a) => a.name === name) || !r.assets?.some((a) => a.name === name + ".sha256")))
    throw new Error("No official archive/checksum for this platform.");
  const base = `https://github.com/${REPO}/releases/download/${r.tag}/`;
  const bytes = await download(base + name, 150 * 1024 * 1024);
  const sum = (await download(base + name + ".sha256", 4096)).toString("utf8").trim().split(/\s+/)[0];
  if (!/^[a-fA-F0-9]{64}$/.test(sum ?? "") || createHash2("sha256").update(bytes).digest("hex") !== sum.toLowerCase())
    throw new Error("Checksum verification failed.");
  const dir = path3.join(stateDir, "staging", randomBytes(8).toString("hex"));
  await mkdir2(dir, { recursive: true, mode: 448 });
  const archive = path3.join(dir, name);
  await writeFile2(archive, bytes);
  const out = path3.join(dir, "unpacked");
  await mkdir2(out);
  if (process.platform === "win32")
    await ps('Add-Type -AssemblyName System.IO.Compression.FileSystem; $z=[IO.Compression.ZipFile]::OpenRead($env:OC2_ARCHIVE); try { foreach($e in $z.Entries) { if($e.FullName -match "(^[/\\\\]|^[A-Za-z]:|(^|[/\\\\])\\.\\.([/\\\\]|$))") { throw "Unsafe ZIP path" } } } finally { $z.Dispose() }; [IO.Compression.ZipFile]::ExtractToDirectory($env:OC2_ARCHIVE, $env:OC2_DEST)', { OC2_ARCHIVE: archive, OC2_DEST: out });
  else {
    const entries = (await command("tar", ["-tzf", archive])).split(`
`);
    validateArchiveEntries(entries);
    const verbose = await command("tar", ["-tvzf", archive]);
    if (verbose.split(`
`).some((x) => /^[lh]/.test(x)))
      throw new Error("Archive links are not supported.");
    await command("tar", ["-xzf", archive, "-C", out]);
  }
  async function find(dir2) {
    let found = [];
    for (const e of await readdir(dir2, { withFileTypes: true })) {
      const p = path3.join(dir2, e.name);
      if (e.isSymbolicLink())
        throw new Error("Archive contains a symbolic link.");
      if (e.isDirectory())
        found.push(...await find(p));
      else if (e.name === (process.platform === "win32" ? "opencode2api.exe" : "opencode2api"))
        found.push(p);
    }
    return found;
  }
  const bins = await find(out);
  if (bins.length !== 1)
    throw new Error("Archive must contain exactly one gateway binary.");
  if (process.platform !== "win32")
    await chmod(bins[0], 493);
  return { binary: bins[0], version: r.tag, dir };
}
async function install() {
  const s = await settings();
  if (existsSync(s.binary) || existsSync(s.configPath))
    throw new Error("Existing installation/config detected. Use Update or configure its paths instead.");
  if (await health())
    throw new Error("Port 8080 already has a running gateway.");
  const staged = await stageRelease();
  await mkdir2(s.root, { recursive: true, mode: 448 });
  await mkdir2(path3.dirname(s.binary), { recursive: true });
  await copyFile(staged.binary, s.binary);
  if (process.platform !== "win32")
    await chmod(s.binary, 493);
  const c = {
    listen: "127.0.0.1:8080",
    server_keys: ["oc2-" + randomBytes(32).toString("hex")],
    zen_keys: [],
    go_keys: [],
    anonymous: true,
    proxies: ["direct"],
    models: { refresh_seconds: 300, free_only: true, active_probes: false },
    retry: { max_attempts: 3, timeout_seconds: 300 },
    warp: { enabled: false, pool_size: 4, stack: "ipv6", source_ipv6: "" },
    webui: { enabled: false }
  };
  await atomic(s.configPath, JSON.stringify(c, null, 2) + `
`);
  await saveSettings(s);
  await control("start", s, stateDir, path3.join(s.root, "manager-gateway.log"));
  await waitHealthy(staged.version);
  await rm(staged.dir, { recursive: true, force: true });
  return {
    message: "Installed and started. Next: Add provider, then connect its local key. WARP starts off; enable it separately after accepting its terms."
  };
}
async function update() {
  const s = await settings();
  if (!existsSync(s.binary))
    return install();
  if (!await health())
    throw new Error("Start the gateway before updating so rollback can be verified.");
  const oldVersion = (await health())?.version;
  if (supportsForkPatch() && oldVersion?.endsWith(forkPatchSuffix)) {
    if (!isForkPatch(oldVersion))
      throw new Error("This gateway version needs patch review. The current patched gateway was kept.");
    const latest = (await release(true)).tag;
    if (!latest)
      throw new Error("Latest gateway release could not be verified. The current gateway was kept.");
    if (newer(latest, baseGatewayVersion(oldVersion) ?? ""))
      return installForkPatch(latest);
  }
  const staged = await stageRelease();
  if (baseGatewayVersion(oldVersion) === staged.version) {
    await rm(staged.dir, { recursive: true, force: true });
    return { message: "Already up to date." };
  }
  await backup(s.configPath);
  try {
    const old = await replaceGatewayBinary(s, staged.binary, oldVersion, staged.version);
    return { message: `Updated to ${staged.version}.`, backup: old };
  } finally {
    await rm(staged.dir, { recursive: true, force: true });
  }
}
async function gatewayLogTail(limit) {
  const s = await settings();
  const file = existsSync(path3.join(s.root, "service.log")) ? path3.join(s.root, "service.log") : path3.join(s.root, "manager-gateway.log");
  const f = await open2(file, "r");
  try {
    const size = (await f.stat()).size;
    const buffer = Buffer.alloc(Math.min(size, limit));
    const { bytesRead } = await f.read(buffer, 0, buffer.length, size - buffer.length);
    return buffer.toString("utf8", 0, bytesRead);
  } finally {
    await f.close();
  }
}
async function warpPool() {
  const h = await health();
  if (!h?.warp)
    return { counts: null, observations: null };
  const { active, standby, cooling } = h.warp;
  const log = await gatewayLogTail(1024 * 1024).catch(() => "");
  return {
    counts: { active, standby, cooling },
    observations: h.version === "v1.4.7" && log ? warpObservations(log) : null
  };
}
async function logs() {
  try {
    const rows = (await gatewayLogTail(64000)).split(`
`).slice(-100).flatMap((line) => {
      try {
        const x = JSON.parse(line);
        return [
          {
            time: x.time,
            level: x.level,
            event: x.event,
            component: x.component,
            status: x.status,
            model: x.model,
            attempts: x.attempts,
            duration_ms: x.duration_ms,
            outcome: x.outcome
          }
        ];
      } catch {
        return [];
      }
    });
    return { rows };
  } catch {
    return { rows: [], message: "No structured gateway logs yet." };
  }
}
async function exclusive(fn) {
  return withManagerLock(stateDir, fn);
}

// service/maintenance.ts
var SYNC_INTERVAL_MS = 300000;
var CHECK_INTERVAL_MS = 3600000;
async function targetID(configPath, providerPath) {
  const canonical = async (p) => {
    const r = await realpath(p).catch(() => path4.resolve(p));
    return process.platform === "win32" ? r.toLowerCase() : r;
  };
  return createHash3("sha256").update(JSON.stringify(await Promise.all([canonical(configPath), canonical(providerPath)]))).digest("hex");
}
async function readJSON(file) {
  try {
    return JSON.parse(await readFile3(file, "utf8"));
  } catch {
    return {};
  }
}
function createMaintenanceRunner(manager) {
  return async function runMaintenance(source, options = {}) {
    try {
      return await manager.exclusive(async () => {
        const s = await manager.settings();
        const id = await targetID(s.configPath, s.providerPath);
        const file = path4.join(manager.stateDir, "maintenance.json");
        const state = await readJSON(file);
        state.jobs ??= {};
        const now = Date.now();
        const result = { status: "completed" };
        const due = (job, interval) => !job || now - job.attemptedAt >= interval || job.attemptedAt > now;
        if (options.sync !== false && s.autoSync) {
          const job = state.jobs[id];
          const last = await readJSON(path4.join(manager.stateDir, "sync.json"));
          const recentManual = last.providerPath === s.providerPath && last.configPath === s.configPath && now - Date.parse(last.at) >= 0 && now - Date.parse(last.at) < SYNC_INTERVAL_MS;
          if (recentManual || !due(job, SYNC_INTERVAL_MS)) {
            result.sync = { status: "recent" };
          } else {
            state.jobs[id] = { attemptedAt: now, status: "running", source };
            await manager.atomic(file, JSON.stringify(state));
            try {
              const synced = await manager.syncModels();
              state.jobs[id].status = "ok";
              result.sync = { status: "synced", result: synced };
            } catch {
              state.jobs[id].status = "failed";
              result.sync = { status: "failed" };
            }
          }
        } else
          result.sync = { status: "disabled" };
        if (options.check !== false) {
          const cached = await readJSON(path4.join(manager.stateDir, "release.json"));
          if (!due(state.release, CHECK_INTERVAL_MS) || Number.isFinite(cached.checkedAt) && now - cached.checkedAt >= 0 && now - cached.checkedAt < CHECK_INTERVAL_MS) {
            result.release = { status: "recent", tag: cached.tag };
          } else {
            state.release = { attemptedAt: now, status: "running", source };
            await manager.atomic(file, JSON.stringify(state));
            const r = await manager.release(true);
            state.release.status = r.error || r.stale ? "failed" : "ok";
            result.release = { status: state.release.status, tag: r.tag };
          }
          const currentRelease = await readJSON(path4.join(manager.stateDir, "release.json"));
          const lastNotice = state.notices?.[id];
          if (currentRelease.tag && lastNotice !== currentRelease.tag) {
            const h = await manager.health();
            const { newer: newer2 } = await Promise.resolve().then(() => (init_core(), exports_core));
            if (h?.version && newer2(currentRelease.tag, h.version)) {
              state.notices ??= {};
              state.notices[id] = currentRelease.tag;
              result.notice = {
                tag: currentRelease.tag,
                installed: h.version,
                url: currentRelease.url
              };
            }
          }
        }
        state.lastSource = source;
        state.checkedAt = now;
        await manager.atomic(file, JSON.stringify(state));
        return result;
      });
    } catch (error) {
      if (error instanceof ManagerBusyError)
        return { status: "busy" };
      throw error;
    }
  };
}
var scheduledMaintenance = createMaintenanceRunner(exports_manager);

// service/main.ts
import http from "node:http";
// node_modules/@openchamber/sdk/dist/scrollbar-style.js
var GUEST_SCROLLING_ATTRIBUTE = "data-oc-scrolling";
var GUEST_SCROLLBAR_CSS = `
:root {
  /* Quiet at rest like the app's own thumbs; hover gives a clear grab target. */
  --oc-scrollbar-thumb: color-mix(in srgb, var(--oc-muted, currentColor) 18%, transparent);
  --oc-scrollbar-thumb-hover: color-mix(in srgb, var(--oc-muted, currentColor) 36%, transparent);
  scrollbar-gutter: stable;
}
* {
  scrollbar-width: thin;
  scrollbar-color: transparent transparent;
}
:hover, [${GUEST_SCROLLING_ATTRIBUTE}] {
  scrollbar-color: var(--oc-scrollbar-thumb) transparent;
}
/* Chromium's standard scrollbar properties otherwise override its pseudo-elements. */
@supports selector(::-webkit-scrollbar) {
  *, :hover, [${GUEST_SCROLLING_ATTRIBUTE}] { scrollbar-width: auto; scrollbar-color: auto; }
  ::-webkit-scrollbar { width: 6px; height: 6px; background: transparent; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb {
    background: transparent;
    border-radius: 999px;
    min-width: 24px;
    min-height: 24px;
  }
  :hover::-webkit-scrollbar-thumb, [${GUEST_SCROLLING_ATTRIBUTE}]::-webkit-scrollbar-thumb { background: var(--oc-scrollbar-thumb); }
  ::-webkit-scrollbar-thumb:hover { background: var(--oc-scrollbar-thumb-hover); }
  ::-webkit-scrollbar-corner { background: transparent; }
  ::-webkit-scrollbar-button { display: none; width: 0; height: 0; }
}
@media (forced-colors: active) {
  *, :hover, [${GUEST_SCROLLING_ATTRIBUTE}] { scrollbar-color: auto; }
  ::-webkit-scrollbar-thumb, ::-webkit-scrollbar-thumb:hover { background: CanvasText; }
}
`;
function installGuestScrollbarActivity(doc) {
  const root = doc.documentElement;
  if (root.hasAttribute("data-oc-scrollbar-activity"))
    return;
  root.setAttribute("data-oc-scrollbar-activity", "");
  const timers = new WeakMap;
  doc.addEventListener("scroll", (event) => {
    const target = event.target === doc ? root : event.target;
    if (!(target instanceof Element))
      return;
    if (!target.hasAttribute("data-oc-scrolling"))
      target.setAttribute("data-oc-scrolling", "");
    const pending = timers.get(target);
    if (pending !== undefined)
      clearTimeout(pending);
    timers.set(target, setTimeout(() => {
      timers.delete(target);
      target.removeAttribute("data-oc-scrolling");
    }, 1000));
  }, { capture: true, passive: true });
}
var GUEST_SCROLLBAR_SCRIPT = `(${installGuestScrollbarActivity.toString()})(document);`;
// node_modules/@openchamber/sdk/dist/manifest.js
var TRACKER_URL_TOKENS = ["{id}", "{segment}", "{segments+}"];
var TRACKER_URL_TOKEN_SET = new Set(TRACKER_URL_TOKENS);
// node_modules/@openchamber/sdk/dist/session-events.js
var GUEST_SESSION_EVENT_TYPES = [
  "turn-finished",
  "turn-failed",
  "permission-asked",
  "question-asked",
  "turn-started",
  "session-created",
  "session-archived",
  "session-deleted"
];
var SESSION_EVENTS_IDLE_MS = 10 * 60000;
var EVENT_TYPES = new Set(GUEST_SESSION_EVENT_TYPES);
// node_modules/@openchamber/sdk/dist/service-host.js
var SERVICE_HOST_PATH = "/service/call";
var OPENCHAMBER_HOST_CALLBACK_URL_ENV = "OPENCHAMBER_HOST_CALLBACK_URL";
var SERVICE_HOST_TIMEOUT_MS = 30000;
var SERVICE_SCHEDULE_IDLE_MS = 10 * 60000;
var MENTIONS_IDLE_MS = 10 * 60000;
class ServiceHostError extends Error {
  code;
  status;
  constructor(message, code, status) {
    super(message);
    this.name = "ServiceHostError";
    this.code = code;
    this.status = status;
  }
}
var createServiceHost = ({ env }) => {
  const call = async (method, input) => {
    const base = env[OPENCHAMBER_HOST_CALLBACK_URL_ENV];
    const token = env.OPENCHAMBER_SERVICE_TOKEN;
    if (!base || !token)
      throw new ServiceHostError("This service was not started by OpenChamber.", "HOST_UNAVAILABLE", 0);
    let response;
    try {
      response = await fetch(`${base.replace(/\/+$/, "")}${SERVICE_HOST_PATH}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ method, input }),
        signal: AbortSignal.timeout(SERVICE_HOST_TIMEOUT_MS)
      });
    } catch {
      throw new ServiceHostError("OpenChamber did not answer.", "HOST_UNAVAILABLE", 0);
    }
    const body = await response.json().catch(() => null);
    if (response.ok && body?.result !== undefined)
      return body.result;
    throw new ServiceHostError(body?.error?.message ?? `OpenChamber answered HTTP ${response.status}.`, body?.error?.code ?? "HOST_UNAVAILABLE", response.status);
  };
  return {
    sessions: {
      start: (input) => call("sessions.start", input),
      send: (sessionId, prompt) => call("sessions.send", { sessionId, prompt }),
      retry: (sessionId) => call("sessions.retry", { sessionId }),
      status: (sessionId) => call("sessions.status", { sessionId }),
      lastReply: (sessionId) => call("sessions.lastReply", { sessionId }),
      stop: (sessionId) => call("sessions.stop", { sessionId }),
      answerPermission: (sessionId, requestId, answer) => call("sessions.answerPermission", { sessionId, requestId, ...answer }),
      answerForm: (sessionId, formId, values, message) => call("sessions.answerForm", { sessionId, formId, values, ...message === undefined ? {} : { message } })
    },
    setInstructions: (directory, text) => call("instructions.set", { directory, text }),
    emit: (topic, data) => call("panels.emit", { topic, data }),
    readSettings: () => call("settings.read", {}).then(({ settings: settings2 }) => settings2),
    needsConfiguration: (message) => call("status.set", { needsConfiguration: message })
  };
};
// node_modules/@openchamber/sdk/dist/file-editor.js
var patternExpressions = new Map;
// node_modules/@openchamber/sdk/dist/contract.js
var GUEST_FILE_STAT_KINDS = ["file", "directory", "other", "missing"];
var GUEST_GENERATE_LATE_KEEP_MS = 60 * 60000;
var HOST_REQUEST_ERROR_CODES = [
  "HOST_UNAVAILABLE",
  "HOST_TIMEOUT",
  "HOST_REJECTED",
  "DISCONNECTED",
  "DISABLED",
  "BAD_PATH",
  "NO_INTEGRATION",
  "NO_SERVICE",
  "SERVICE_FAILED",
  "REQUEST_FAILED",
  "RESPONSE_TOO_LARGE",
  "NO_SESSION",
  "SESSION_BUSY",
  "NOT_GRANTED",
  "NO_DIRECTORY",
  "NOT_FOUND",
  "FILE_TOO_LARGE",
  "DENIED",
  "NO_MODEL",
  "MODEL_FAILED",
  "UNSUPPORTED"
];
var SERVICE_STATUS_VALUES = ["stopped", "starting", "ready", "failed"];
var hostRequestErrorCodeSet = new Set(HOST_REQUEST_ERROR_CODES);
var serviceStatusSet = new Set(SERVICE_STATUS_VALUES);
var fileStatKindSet = new Set(GUEST_FILE_STAT_KINDS);
var HOST_PUSH_TYPES = new Set([
  "workspace",
  "shells",
  "ready",
  "directory",
  "session",
  "connection",
  "settings",
  "session-lifecycle",
  "item",
  "resolve",
  "action",
  "service-event",
  "status-control-event",
  "popover-closed",
  "file-open",
  "file-snapshot",
  "file-saved",
  "generate-late"
]);
// node_modules/@openchamber/sdk/dist/service-providers.js
var BROWSER_CONTROL_ACTIONS = [
  "browser.open",
  "browser.snapshot",
  "browser.click",
  "browser.type",
  "browser.select",
  "browser.scroll",
  "browser.back",
  "browser.forward",
  "browser.inspect",
  "browser.capture",
  "browser.resize",
  "browser.close"
];
var BROWSER_PROVIDER_IDLE_MS = 10 * 60000;
var CONTROL_ACTIONS = new Set(BROWSER_CONTROL_ACTIONS);
var SOURCE_CONTROL_PROVIDER_IDLE_MS = 10 * 60000;
var NOTIFICATIONS_PROVIDER_IDLE_MS = 10 * 60000;
var TRACKER_PROVIDER_IDLE_MS = 10 * 60000;
var QUOTA_PROVIDER_IDLE_MS = 10 * 60000;
// node_modules/@openchamber/sdk/dist/service-surface.js
var SURFACE_CONTROLLERS = ["none", "agent", "user"];
var CONTROLLERS = new Set(SURFACE_CONTROLLERS);
// service/main.ts
var token = process.env.OPENCHAMBER_SERVICE_TOKEN;
var port = Number(process.env.OPENCHAMBER_SERVICE_PORT);
if (!token || !Number.isInteger(port) || port < 1 || port > 65535)
  throw new Error("Service port/token missing. Start through OpenChamber.");
var host = process.env.OPENCHAMBER_HOST_CALLBACK_URL ? createServiceHost({ env: process.env }) : null;
var job = null;
var healthCache = null;
var cacheAt = 0;
async function info(force = false) {
  if (force || Date.now() - cacheAt > 1e4) {
    healthCache = await snapshot(force);
    cacheAt = Date.now();
  }
  return { ...healthCache, job };
}
var operations = {
  install: () => install(),
  update: () => update(),
  forkPatch: () => installForkPatch(),
  restoreStock: () => restoreStockGateway(),
  start: () => serviceControl("start"),
  stop: () => serviceControl("stop"),
  restart: () => serviceControl("restart"),
  warp: (d) => setWarp(d),
  sync: () => syncModels(),
  connect: (d) => connectProvider(d.legacy === true)
};
async function run(op, data) {
  if (!operations[op])
    throw new Error("Unknown operation.");
  if (job?.status === "running")
    throw new Error("An operation is already running.");
  job = { operation: op, status: "running", startedAt: Date.now() };
  exclusive(() => operations[op](data)).then((result) => {
    job = { ...job, status: "ok", result };
  }, (error) => {
    job = {
      ...job,
      status: "error",
      message: error instanceof Error ? error.message : "Operation failed."
    };
  }).finally(async () => {
    cacheAt = 0;
    try {
      await host?.emit("manager-changed", {});
    } catch {}
  });
  return { accepted: true, job };
}
async function route(method, path5, body) {
  if (method === "GET" && path5 === "/health")
    return { ok: true };
  if (method === "GET" && path5 === "/snapshot")
    return info();
  if (method === "GET" && path5 === "/logs")
    return logs();
  if (method === "GET" && path5 === "/warp-pool")
    return warpPool();
  if (method === "POST" && path5 === "/check")
    return info(true);
  if (method === "POST" && path5 === "/settings") {
    const result = await exclusive(() => saveSettings(body));
    cacheAt = 0;
    return result;
  }
  if (method === "POST" && path5 === "/local-key")
    return readLocalKey();
  if (method === "POST" && path5 === "/action")
    return run(body.action, body);
  if (method === "POST" && path5 === "/schedule") {
    scheduledMaintenance("openchamber").then(() => {
      cacheAt = 0;
    }).catch(() => {});
    return { ok: true };
  }
  if (path5 === "/status" && method === "POST") {
    if (body.id === "check") {
      await release(true);
      cacheAt = 0;
      return { ok: true };
    }
    throw new Error("Unknown status action.");
  }
  if (path5 === "/status" && method === "GET") {
    const x = await info();
    return {
      rows: [
        {
          kind: "line",
          id: "gateway",
          label: "Gateway",
          dot: x.health?.ready ? "success" : "warning",
          value: x.health?.version ?? (x.installed ? "Stopped" : "Not installed")
        },
        {
          kind: "line",
          id: "version",
          label: "Updates",
          value: x.release.error ? "Check unavailable" : x.updateAvailable ? `${x.release.tag} available` : x.release.tag ? `Latest ${x.release.tag}` : "Not checked",
          valueTone: x.updateAvailable ? "warning" : "muted",
          actions: [
            { kind: "button", id: "check", label: "Check", variant: "outline" }
          ]
        },
        {
          kind: "line",
          id: "warp",
          label: "WARP",
          value: x.health?.warp ? `${x.health.warp.active ?? 0} active · ${x.health.warp.standby ?? 0} standby · ${x.health.warp.cooling ?? 0} cooling` : x.warp?.enabled ? "Starting" : "Off"
        },
        {
          kind: "line",
          id: "models",
          label: "Models",
          value: `${x.health?.models?.exposed ?? "—"} · sync ${x.settings.autoSync ? "on" : "off"}`
        },
        ...job?.status === "running" ? [
          {
            kind: "note",
            id: "job",
            text: `${job.operation} in progress…`,
            tone: "info"
          }
        ] : []
      ]
    };
  }
  return null;
}
http.createServer((req, res) => {
  if (req.headers.authorization !== `Bearer ${token}`) {
    res.writeHead(401).end();
    return;
  }
  let raw = "";
  let tooLarge = false;
  req.on("data", (chunk) => {
    raw += chunk;
    if (raw.length > 65536) {
      tooLarge = true;
      req.destroy();
    }
  });
  req.on("end", () => {
    if (tooLarge)
      return;
    let body = {};
    try {
      if (raw)
        body = JSON.parse(raw);
    } catch {
      res.writeHead(400).end('{"message":"Invalid JSON"}');
      return;
    }
    route(req.method ?? "GET", new URL(req.url ?? "/", "http://localhost").pathname, body).then((answer) => {
      res.writeHead(answer === null ? 404 : 200, {
        "Content-Type": "application/json",
        "Cache-Control": "no-store"
      }).end(JSON.stringify(answer ?? {}));
    }, (error) => {
      res.writeHead(400, { "Content-Type": "application/json" }).end(JSON.stringify({
        message: error instanceof Error ? error.message : "Request failed."
      }));
    });
  });
}).listen(port, "127.0.0.1");

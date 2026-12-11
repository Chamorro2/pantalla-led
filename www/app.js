(() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __esm = (fn, res, err) => function __init() {
    if (err) throw err[0];
    try {
      return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
    } catch (e) {
      throw err = [e], e;
    }
  };
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };

  // node_modules/@capacitor/core/dist/index.js
  var ExceptionCode, CapacitorException, getPlatformId, createCapacitor, initCapacitorGlobal, Capacitor, registerPlugin, WebPlugin, encode, decode, CapacitorCookiesPluginWeb, CapacitorCookies, readBlobAsBase64, normalizeHttpHeaders, buildUrlParams, buildRequestInit, CapacitorHttpPluginWeb, CapacitorHttp, SystemBarsStyle, SystemBarType, SystemBarsPluginWeb, SystemBars;
  var init_dist = __esm({
    "node_modules/@capacitor/core/dist/index.js"() {
      (function(ExceptionCode2) {
        ExceptionCode2["Unimplemented"] = "UNIMPLEMENTED";
        ExceptionCode2["Unavailable"] = "UNAVAILABLE";
      })(ExceptionCode || (ExceptionCode = {}));
      CapacitorException = class extends Error {
        constructor(message, code, data) {
          super(message);
          this.message = message;
          this.code = code;
          this.data = data;
        }
      };
      getPlatformId = (win) => {
        var _a2, _b2;
        if (win === null || win === void 0 ? void 0 : win.androidBridge) {
          return "android";
        } else if ((_b2 = (_a2 = win === null || win === void 0 ? void 0 : win.webkit) === null || _a2 === void 0 ? void 0 : _a2.messageHandlers) === null || _b2 === void 0 ? void 0 : _b2.bridge) {
          return "ios";
        } else {
          return "web";
        }
      };
      createCapacitor = (win) => {
        const capCustomPlatform = win.CapacitorCustomPlatform || null;
        const cap = win.Capacitor || {};
        const Plugins = cap.Plugins = cap.Plugins || {};
        const getPlatform = () => {
          return capCustomPlatform !== null ? capCustomPlatform.name : getPlatformId(win);
        };
        const isNativePlatform = () => getPlatform() !== "web";
        const isPluginAvailable = (pluginName) => {
          const plugin = registeredPlugins.get(pluginName);
          if (plugin === null || plugin === void 0 ? void 0 : plugin.platforms.has(getPlatform())) {
            return true;
          }
          if (getPluginHeader(pluginName)) {
            return true;
          }
          return false;
        };
        const getPluginHeader = (pluginName) => {
          var _a2;
          return (_a2 = cap.PluginHeaders) === null || _a2 === void 0 ? void 0 : _a2.find((h) => h.name === pluginName);
        };
        const handleError = (err) => win.console.error(err);
        const registeredPlugins = /* @__PURE__ */ new Map();
        const registerPlugin2 = (pluginName, jsImplementations = {}) => {
          const registeredPlugin = registeredPlugins.get(pluginName);
          if (registeredPlugin) {
            console.warn(`Capacitor plugin "${pluginName}" already registered. Cannot register plugins twice.`);
            return registeredPlugin.proxy;
          }
          const platform = getPlatform();
          const pluginHeader = getPluginHeader(pluginName);
          let jsImplementation;
          const loadPluginImplementation = async () => {
            if (!jsImplementation && platform in jsImplementations) {
              jsImplementation = typeof jsImplementations[platform] === "function" ? jsImplementation = await jsImplementations[platform]() : jsImplementation = jsImplementations[platform];
            } else if (capCustomPlatform !== null && !jsImplementation && "web" in jsImplementations) {
              jsImplementation = typeof jsImplementations["web"] === "function" ? jsImplementation = await jsImplementations["web"]() : jsImplementation = jsImplementations["web"];
            }
            return jsImplementation;
          };
          const createPluginMethod = (impl, prop) => {
            var _a2, _b2;
            if (pluginHeader) {
              const methodHeader = pluginHeader === null || pluginHeader === void 0 ? void 0 : pluginHeader.methods.find((m) => prop === m.name);
              if (methodHeader) {
                if (methodHeader.rtype === "promise") {
                  return (options) => cap.nativePromise(pluginName, prop.toString(), options);
                } else {
                  return (options, callback) => cap.nativeCallback(pluginName, prop.toString(), options, callback);
                }
              } else if (impl) {
                return (_a2 = impl[prop]) === null || _a2 === void 0 ? void 0 : _a2.bind(impl);
              }
            } else if (impl) {
              return (_b2 = impl[prop]) === null || _b2 === void 0 ? void 0 : _b2.bind(impl);
            } else {
              throw new CapacitorException(`"${pluginName}" plugin is not implemented on ${platform}`, ExceptionCode.Unimplemented);
            }
          };
          const createPluginMethodWrapper = (prop) => {
            let remove;
            const wrapper = (...args) => {
              const p = loadPluginImplementation().then((impl) => {
                const fn = createPluginMethod(impl, prop);
                if (fn) {
                  const p2 = fn(...args);
                  remove = p2 === null || p2 === void 0 ? void 0 : p2.remove;
                  return p2;
                } else {
                  throw new CapacitorException(`"${pluginName}.${prop}()" is not implemented on ${platform}`, ExceptionCode.Unimplemented);
                }
              });
              if (prop === "addListener") {
                p.remove = async () => remove();
              }
              return p;
            };
            wrapper.toString = () => `${prop.toString()}() { [capacitor code] }`;
            Object.defineProperty(wrapper, "name", {
              value: prop,
              writable: false,
              configurable: false
            });
            return wrapper;
          };
          const addListener = createPluginMethodWrapper("addListener");
          const removeListener = createPluginMethodWrapper("removeListener");
          const addListenerNative = (eventName, callback) => {
            const call = addListener({ eventName }, callback).then((callbackId) => callbackId);
            const remove = async () => {
              const callbackId = await call;
              await removeListener({
                eventName,
                callbackId
              });
            };
            const p = new Promise((resolve) => call.then(() => resolve({ remove })));
            p.remove = async () => {
              console.warn(`Using addListener() without 'await' is deprecated.`);
              await remove();
            };
            return p;
          };
          const proxy = new Proxy({}, {
            get(_, prop) {
              switch (prop) {
                // https://github.com/facebook/react/issues/20030
                case "$$typeof":
                  return void 0;
                case "toJSON":
                  return () => ({});
                case "addListener":
                  return pluginHeader ? addListenerNative : addListener;
                case "removeListener":
                  return removeListener;
                default:
                  return createPluginMethodWrapper(prop);
              }
            }
          });
          Plugins[pluginName] = proxy;
          registeredPlugins.set(pluginName, {
            name: pluginName,
            proxy,
            platforms: /* @__PURE__ */ new Set([...Object.keys(jsImplementations), ...pluginHeader ? [platform] : []])
          });
          return proxy;
        };
        if (!cap.convertFileSrc) {
          cap.convertFileSrc = (filePath) => filePath;
        }
        cap.getPlatform = getPlatform;
        cap.handleError = handleError;
        cap.isNativePlatform = isNativePlatform;
        cap.isPluginAvailable = isPluginAvailable;
        cap.registerPlugin = registerPlugin2;
        cap.Exception = CapacitorException;
        cap.DEBUG = !!cap.DEBUG;
        cap.isLoggingEnabled = !!cap.isLoggingEnabled;
        return cap;
      };
      initCapacitorGlobal = (win) => win.Capacitor = createCapacitor(win);
      Capacitor = /* @__PURE__ */ initCapacitorGlobal(typeof globalThis !== "undefined" ? globalThis : typeof self !== "undefined" ? self : typeof window !== "undefined" ? window : typeof global !== "undefined" ? global : {});
      registerPlugin = Capacitor.registerPlugin;
      WebPlugin = class {
        constructor() {
          this.listeners = {};
          this.retainedEventArguments = {};
          this.windowListeners = {};
        }
        addListener(eventName, listenerFunc) {
          let firstListener = false;
          const listeners = this.listeners[eventName];
          if (!listeners) {
            this.listeners[eventName] = [];
            firstListener = true;
          }
          this.listeners[eventName].push(listenerFunc);
          const windowListener = this.windowListeners[eventName];
          if (windowListener && !windowListener.registered) {
            this.addWindowListener(windowListener);
          }
          if (firstListener) {
            this.sendRetainedArgumentsForEvent(eventName);
          }
          const remove = async () => this.removeListener(eventName, listenerFunc);
          const p = Promise.resolve({ remove });
          return p;
        }
        async removeAllListeners() {
          this.listeners = {};
          for (const listener in this.windowListeners) {
            this.removeWindowListener(this.windowListeners[listener]);
          }
          this.windowListeners = {};
        }
        notifyListeners(eventName, data, retainUntilConsumed) {
          const listeners = this.listeners[eventName];
          if (!listeners) {
            if (retainUntilConsumed) {
              let args = this.retainedEventArguments[eventName];
              if (!args) {
                args = [];
              }
              args.push(data);
              this.retainedEventArguments[eventName] = args;
            }
            return;
          }
          listeners.forEach((listener) => listener(data));
        }
        hasListeners(eventName) {
          var _a2;
          return !!((_a2 = this.listeners[eventName]) === null || _a2 === void 0 ? void 0 : _a2.length);
        }
        registerWindowListener(windowEventName, pluginEventName) {
          this.windowListeners[pluginEventName] = {
            registered: false,
            windowEventName,
            pluginEventName,
            handler: (event) => {
              this.notifyListeners(pluginEventName, event);
            }
          };
        }
        unimplemented(msg = "not implemented") {
          return new Capacitor.Exception(msg, ExceptionCode.Unimplemented);
        }
        unavailable(msg = "not available") {
          return new Capacitor.Exception(msg, ExceptionCode.Unavailable);
        }
        async removeListener(eventName, listenerFunc) {
          const listeners = this.listeners[eventName];
          if (!listeners) {
            return;
          }
          const index = listeners.indexOf(listenerFunc);
          if (index !== -1) {
            this.listeners[eventName].splice(index, 1);
          }
          if (!this.listeners[eventName].length) {
            this.removeWindowListener(this.windowListeners[eventName]);
          }
        }
        addWindowListener(handle) {
          window.addEventListener(handle.windowEventName, handle.handler);
          handle.registered = true;
        }
        removeWindowListener(handle) {
          if (!handle) {
            return;
          }
          window.removeEventListener(handle.windowEventName, handle.handler);
          handle.registered = false;
        }
        sendRetainedArgumentsForEvent(eventName) {
          const args = this.retainedEventArguments[eventName];
          if (!args) {
            return;
          }
          delete this.retainedEventArguments[eventName];
          args.forEach((arg) => {
            this.notifyListeners(eventName, arg);
          });
        }
      };
      encode = (str) => encodeURIComponent(str).replace(/%(2[346B]|5E|60|7C)/g, decodeURIComponent).replace(/[()]/g, escape);
      decode = (str) => str.replace(/(%[\dA-F]{2})+/gi, decodeURIComponent);
      CapacitorCookiesPluginWeb = class extends WebPlugin {
        async getCookies() {
          const cookies = document.cookie;
          const cookieMap = {};
          cookies.split(";").forEach((cookie) => {
            if (cookie.length <= 0)
              return;
            let [key, value] = cookie.replace(/=/, "CAP_COOKIE").split("CAP_COOKIE");
            key = decode(key).trim();
            value = decode(value).trim();
            cookieMap[key] = value;
          });
          return cookieMap;
        }
        async setCookie(options) {
          try {
            const encodedKey = encode(options.key);
            const encodedValue = encode(options.value);
            const expires = options.expires ? `; expires=${options.expires.replace("expires=", "")}` : "";
            const path = (options.path || "/").replace("path=", "");
            const domain = options.url != null && options.url.length > 0 ? `domain=${options.url}` : "";
            document.cookie = `${encodedKey}=${encodedValue || ""}${expires}; path=${path}; ${domain};`;
          } catch (error) {
            return Promise.reject(error);
          }
        }
        async deleteCookie(options) {
          try {
            document.cookie = `${options.key}=; Max-Age=0`;
          } catch (error) {
            return Promise.reject(error);
          }
        }
        async clearCookies() {
          try {
            const cookies = document.cookie.split(";") || [];
            for (const cookie of cookies) {
              document.cookie = cookie.replace(/^ +/, "").replace(/=.*/, `=;expires=${(/* @__PURE__ */ new Date()).toUTCString()};path=/`);
            }
          } catch (error) {
            return Promise.reject(error);
          }
        }
        async clearAllCookies() {
          try {
            await this.clearCookies();
          } catch (error) {
            return Promise.reject(error);
          }
        }
      };
      CapacitorCookies = registerPlugin("CapacitorCookies", {
        web: () => new CapacitorCookiesPluginWeb()
      });
      readBlobAsBase64 = async (blob) => new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const base64String = reader.result;
          resolve(base64String.indexOf(",") >= 0 ? base64String.split(",")[1] : base64String);
        };
        reader.onerror = (error) => reject(error);
        reader.readAsDataURL(blob);
      });
      normalizeHttpHeaders = (headers = {}) => {
        const originalKeys = Object.keys(headers);
        const loweredKeys = Object.keys(headers).map((k) => k.toLocaleLowerCase());
        const normalized = loweredKeys.reduce((acc, key, index) => {
          acc[key] = headers[originalKeys[index]];
          return acc;
        }, {});
        return normalized;
      };
      buildUrlParams = (params, shouldEncode = true) => {
        if (!params)
          return null;
        const output = Object.entries(params).reduce((accumulator, entry) => {
          const [key, value] = entry;
          let encodedValue;
          let item;
          if (Array.isArray(value)) {
            item = "";
            value.forEach((str) => {
              encodedValue = shouldEncode ? encodeURIComponent(str) : str;
              item += `${key}=${encodedValue}&`;
            });
            item.slice(0, -1);
          } else {
            encodedValue = shouldEncode ? encodeURIComponent(value) : value;
            item = `${key}=${encodedValue}`;
          }
          return `${accumulator}&${item}`;
        }, "");
        return output.substr(1);
      };
      buildRequestInit = (options, extra = {}) => {
        const output = Object.assign({ method: options.method || "GET", headers: options.headers }, extra);
        const headers = normalizeHttpHeaders(options.headers);
        const type = headers["content-type"] || "";
        if (typeof options.data === "string") {
          output.body = options.data;
        } else if (type.includes("application/x-www-form-urlencoded")) {
          const params = new URLSearchParams();
          for (const [key, value] of Object.entries(options.data || {})) {
            params.set(key, value);
          }
          output.body = params.toString();
        } else if (type.includes("multipart/form-data") || options.data instanceof FormData) {
          const form = new FormData();
          if (options.data instanceof FormData) {
            options.data.forEach((value, key) => {
              form.append(key, value);
            });
          } else {
            for (const key of Object.keys(options.data)) {
              form.append(key, options.data[key]);
            }
          }
          output.body = form;
          const headers2 = new Headers(output.headers);
          headers2.delete("content-type");
          output.headers = headers2;
        } else if (type.includes("application/json") || typeof options.data === "object") {
          output.body = JSON.stringify(options.data);
        }
        return output;
      };
      CapacitorHttpPluginWeb = class extends WebPlugin {
        /**
         * Perform an Http request given a set of options
         * @param options Options to build the HTTP request
         */
        async request(options) {
          const requestInit = buildRequestInit(options, options.webFetchExtra);
          const urlParams = buildUrlParams(options.params, options.shouldEncodeUrlParams);
          const url = urlParams ? `${options.url}?${urlParams}` : options.url;
          const response = await fetch(url, requestInit);
          const contentType = response.headers.get("content-type") || "";
          let { responseType = "text" } = response.ok ? options : {};
          if (contentType.includes("application/json")) {
            responseType = "json";
          }
          let data;
          let blob;
          switch (responseType) {
            case "arraybuffer":
            case "blob":
              blob = await response.blob();
              data = await readBlobAsBase64(blob);
              break;
            case "json":
              data = await response.json();
              break;
            case "document":
            case "text":
            default:
              data = await response.text();
          }
          const headers = {};
          response.headers.forEach((value, key) => {
            headers[key] = value;
          });
          return {
            data,
            headers,
            status: response.status,
            url: response.url
          };
        }
        /**
         * Perform an Http GET request given a set of options
         * @param options Options to build the HTTP request
         */
        async get(options) {
          return this.request(Object.assign(Object.assign({}, options), { method: "GET" }));
        }
        /**
         * Perform an Http POST request given a set of options
         * @param options Options to build the HTTP request
         */
        async post(options) {
          return this.request(Object.assign(Object.assign({}, options), { method: "POST" }));
        }
        /**
         * Perform an Http PUT request given a set of options
         * @param options Options to build the HTTP request
         */
        async put(options) {
          return this.request(Object.assign(Object.assign({}, options), { method: "PUT" }));
        }
        /**
         * Perform an Http PATCH request given a set of options
         * @param options Options to build the HTTP request
         */
        async patch(options) {
          return this.request(Object.assign(Object.assign({}, options), { method: "PATCH" }));
        }
        /**
         * Perform an Http DELETE request given a set of options
         * @param options Options to build the HTTP request
         */
        async delete(options) {
          return this.request(Object.assign(Object.assign({}, options), { method: "DELETE" }));
        }
      };
      CapacitorHttp = registerPlugin("CapacitorHttp", {
        web: () => new CapacitorHttpPluginWeb()
      });
      (function(SystemBarsStyle2) {
        SystemBarsStyle2["Dark"] = "DARK";
        SystemBarsStyle2["Light"] = "LIGHT";
        SystemBarsStyle2["Default"] = "DEFAULT";
      })(SystemBarsStyle || (SystemBarsStyle = {}));
      (function(SystemBarType2) {
        SystemBarType2["StatusBar"] = "StatusBar";
        SystemBarType2["NavigationBar"] = "NavigationBar";
      })(SystemBarType || (SystemBarType = {}));
      SystemBarsPluginWeb = class extends WebPlugin {
        async setStyle() {
          this.unavailable("not available for web");
        }
        async setAnimation() {
          this.unavailable("not available for web");
        }
        async show() {
          this.unavailable("not available for web");
        }
        async hide() {
          this.unavailable("not available for web");
        }
      };
      SystemBars = registerPlugin("SystemBars", {
        web: () => new SystemBarsPluginWeb()
      });
    }
  });

  // node_modules/@capacitor/app/dist/esm/web.js
  var web_exports = {};
  __export(web_exports, {
    AppWeb: () => AppWeb
  });
  var AppWeb;
  var init_web = __esm({
    "node_modules/@capacitor/app/dist/esm/web.js"() {
      init_dist();
      AppWeb = class extends WebPlugin {
        constructor() {
          super();
          this.handleVisibilityChange = () => {
            const data = {
              isActive: document.hidden !== true
            };
            this.notifyListeners("appStateChange", data);
            if (document.hidden) {
              this.notifyListeners("pause", null);
            } else {
              this.notifyListeners("resume", null);
            }
          };
          document.addEventListener("visibilitychange", this.handleVisibilityChange, false);
        }
        exitApp() {
          throw this.unimplemented("Not implemented on web.");
        }
        async getInfo() {
          throw this.unimplemented("Not implemented on web.");
        }
        async getLaunchUrl() {
          return { url: "" };
        }
        async getState() {
          return { isActive: document.hidden !== true };
        }
        async minimizeApp() {
          throw this.unimplemented("Not implemented on web.");
        }
        async toggleBackButtonHandler() {
          throw this.unimplemented("Not implemented on web.");
        }
        async getAppLanguage() {
          return {
            value: navigator.language.split("-")[0].toLowerCase()
          };
        }
      };
    }
  });

  // node_modules/@capacitor-community/keep-awake/dist/esm/web.js
  var web_exports2 = {};
  __export(web_exports2, {
    KeepAwakeWeb: () => KeepAwakeWeb
  });
  var KeepAwakeWeb;
  var init_web2 = __esm({
    "node_modules/@capacitor-community/keep-awake/dist/esm/web.js"() {
      init_dist();
      KeepAwakeWeb = class extends WebPlugin {
        constructor() {
          super(...arguments);
          this.wakeLock = null;
          this._isSupported = typeof navigator !== "undefined" && "wakeLock" in navigator;
          this.handleVisibilityChange = () => {
            if (document.visibilityState === "visible")
              this.keepAwake();
          };
        }
        async keepAwake() {
          if (!this._isSupported) {
            this.throwUnsupportedError();
          }
          if (this.wakeLock) {
            await this.allowSleep();
          }
          this.wakeLock = await navigator.wakeLock.request("screen");
          document.addEventListener("visibilitychange", this.handleVisibilityChange);
          document.addEventListener("fullscreenchange", this.handleVisibilityChange);
        }
        async allowSleep() {
          var _a2;
          if (!this._isSupported) {
            this.throwUnsupportedError();
          }
          (_a2 = this.wakeLock) === null || _a2 === void 0 ? void 0 : _a2.release();
          this.wakeLock = null;
          document.removeEventListener("visibilitychange", this.handleVisibilityChange);
          document.removeEventListener("fullscreenchange", this.handleVisibilityChange);
        }
        async isSupported() {
          const result = {
            isSupported: this._isSupported
          };
          return result;
        }
        async isKeptAwake() {
          if (!this._isSupported) {
            this.throwUnsupportedError();
          }
          const result = {
            isKeptAwake: !!this.wakeLock
          };
          return result;
        }
        throwUnsupportedError() {
          throw this.unavailable("Screen Wake Lock API not available in this browser.");
        }
      };
    }
  });

  // node_modules/@capacitor-community/bluetooth-le/dist/esm/conversion.js
  function numbersToDataView(value) {
    return new DataView(Uint8Array.from(value).buffer);
  }
  function dataViewToNumbers(value) {
    return Array.from(new Uint8Array(value.buffer, value.byteOffset, value.byteLength));
  }
  function numberToUUID(value) {
    return `0000${value.toString(16).padStart(4, "0")}-0000-1000-8000-00805f9b34fb`;
  }
  function hexStringToDataView(hex2) {
    const bin = [];
    let i, c, isEmpty = 1, buffer = 0;
    for (i = 0; i < hex2.length; i++) {
      c = hex2.charCodeAt(i);
      if (c > 47 && c < 58 || c > 64 && c < 71 || c > 96 && c < 103) {
        buffer = buffer << 4 ^ (c > 64 ? c + 9 : c) & 15;
        if (isEmpty ^= 1) {
          bin.push(buffer & 255);
        }
      }
    }
    return numbersToDataView(bin);
  }
  function dataViewToHexString(value) {
    return dataViewToNumbers(value).map((n) => {
      let s = n.toString(16);
      if (s.length == 1) {
        s = "0" + s;
      }
      return s;
    }).join("");
  }
  function webUUIDToString(uuid) {
    if (typeof uuid === "string") {
      return uuid;
    } else if (typeof uuid === "number") {
      return numberToUUID(uuid);
    } else {
      throw new Error("Invalid UUID");
    }
  }
  function mapToObject(map) {
    const obj = {};
    if (!map) {
      return void 0;
    }
    map.forEach((value, key) => {
      obj[key.toString()] = value;
    });
    return obj;
  }
  function toUint8Array(value) {
    if (value === void 0) {
      return void 0;
    }
    if (typeof value === "string") {
      const dataView = hexStringToDataView(value);
      return new Uint8Array(dataView.buffer, dataView.byteOffset, dataView.byteLength);
    }
    if (value instanceof DataView) {
      return new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
    }
    return value;
  }
  function toHexString(value) {
    if (value === void 0) {
      return void 0;
    }
    if (value instanceof DataView) {
      return dataViewToHexString(value);
    }
    return dataViewToHexString(new DataView(value.buffer, value.byteOffset, value.byteLength));
  }
  function toArrayBufferDataView(value) {
    if (typeof SharedArrayBuffer !== "undefined" && value.buffer instanceof SharedArrayBuffer) {
      const uint8Array = new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
      const buffer = uint8Array.slice().buffer;
      return new DataView(buffer);
    }
    return value;
  }
  var init_conversion = __esm({
    "node_modules/@capacitor-community/bluetooth-le/dist/esm/conversion.js"() {
    }
  });

  // node_modules/@capacitor-community/bluetooth-le/dist/esm/timeout.js
  async function runWithTimeout(promise, time, exception) {
    let timer;
    return Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(exception), time);
      })
    ]).finally(() => clearTimeout(timer));
  }
  var init_timeout = __esm({
    "node_modules/@capacitor-community/bluetooth-le/dist/esm/timeout.js"() {
    }
  });

  // node_modules/@capacitor-community/bluetooth-le/dist/esm/web.js
  var web_exports3 = {};
  __export(web_exports3, {
    BluetoothLeWeb: () => BluetoothLeWeb
  });
  var BluetoothLeWeb;
  var init_web3 = __esm({
    "node_modules/@capacitor-community/bluetooth-le/dist/esm/web.js"() {
      init_dist();
      init_conversion();
      init_timeout();
      BluetoothLeWeb = class extends WebPlugin {
        constructor() {
          super(...arguments);
          this.deviceMap = /* @__PURE__ */ new Map();
          this.discoveredDevices = /* @__PURE__ */ new Map();
          this.scan = null;
          this.DEFAULT_CONNECTION_TIMEOUT = 1e4;
          this.onAdvertisementReceivedCallback = this.onAdvertisementReceived.bind(this);
          this.onDisconnectedCallback = this.onDisconnected.bind(this);
          this.onCharacteristicValueChangedCallback = this.onCharacteristicValueChanged.bind(this);
        }
        async initialize() {
          if (typeof navigator === "undefined" || !navigator.bluetooth) {
            throw this.unavailable("Web Bluetooth API not available in this browser.");
          }
          const isAvailable = await navigator.bluetooth.getAvailability();
          if (!isAvailable) {
            throw this.unavailable("No Bluetooth radio available.");
          }
        }
        async isEnabled() {
          return { value: true };
        }
        async requestEnable() {
          throw this.unavailable("requestEnable is not available on web.");
        }
        async enable() {
          throw this.unavailable("enable is not available on web.");
        }
        async disable() {
          throw this.unavailable("disable is not available on web.");
        }
        async startEnabledNotifications() {
        }
        async stopEnabledNotifications() {
        }
        async isLocationEnabled() {
          throw this.unavailable("isLocationEnabled is not available on web.");
        }
        async openLocationSettings() {
          throw this.unavailable("openLocationSettings is not available on web.");
        }
        async openBluetoothSettings() {
          throw this.unavailable("openBluetoothSettings is not available on web.");
        }
        async openAppSettings() {
          throw this.unavailable("openAppSettings is not available on web.");
        }
        async setDisplayStrings() {
        }
        async requestDevice(options) {
          const filters = this.getFilters(options);
          const device = await navigator.bluetooth.requestDevice({
            filters: filters.length ? filters : void 0,
            optionalServices: options === null || options === void 0 ? void 0 : options.optionalServices,
            acceptAllDevices: filters.length === 0
          });
          this.deviceMap.set(device.id, device);
          const bleDevice = this.getBleDevice(device);
          return bleDevice;
        }
        async requestLEScan(options) {
          this.requestBleDeviceOptions = options;
          const filters = this.getFilters(options);
          await this.stopLEScan();
          this.discoveredDevices = /* @__PURE__ */ new Map();
          navigator.bluetooth.removeEventListener("advertisementreceived", this.onAdvertisementReceivedCallback);
          navigator.bluetooth.addEventListener("advertisementreceived", this.onAdvertisementReceivedCallback);
          this.scan = await navigator.bluetooth.requestLEScan({
            filters: filters.length ? filters : void 0,
            acceptAllAdvertisements: filters.length === 0,
            keepRepeatedDevices: options === null || options === void 0 ? void 0 : options.allowDuplicates
          });
        }
        onAdvertisementReceived(event) {
          var _a2, _b2, _c;
          const deviceId = event.device.id;
          this.deviceMap.set(deviceId, event.device);
          const isNew = !this.discoveredDevices.has(deviceId);
          if (((_a2 = this.requestBleDeviceOptions) === null || _a2 === void 0 ? void 0 : _a2.serviceData) && !this.matchesServiceDataFilter(event)) {
            return;
          }
          if (isNew || ((_b2 = this.requestBleDeviceOptions) === null || _b2 === void 0 ? void 0 : _b2.allowDuplicates)) {
            this.discoveredDevices.set(deviceId, true);
            const device = this.getBleDevice(event.device);
            const result = {
              device,
              localName: device.name,
              rssi: event.rssi,
              txPower: event.txPower,
              manufacturerData: mapToObject(event.manufacturerData),
              serviceData: mapToObject(event.serviceData),
              uuids: (_c = event.uuids) === null || _c === void 0 ? void 0 : _c.map(webUUIDToString)
            };
            this.notifyListeners("onScanResult", result);
          }
        }
        async stopLEScan() {
          var _a2;
          if ((_a2 = this.scan) === null || _a2 === void 0 ? void 0 : _a2.active) {
            this.scan.stop();
          }
          this.scan = null;
        }
        async getDevices(options) {
          const devices = await navigator.bluetooth.getDevices();
          const bleDevices = devices.filter((device) => options.deviceIds.includes(device.id)).map((device) => {
            this.deviceMap.set(device.id, device);
            const bleDevice = this.getBleDevice(device);
            return bleDevice;
          });
          return { devices: bleDevices };
        }
        async getConnectedDevices(_options) {
          const devices = await navigator.bluetooth.getDevices();
          const bleDevices = devices.filter((device) => {
            var _a2;
            return (_a2 = device.gatt) === null || _a2 === void 0 ? void 0 : _a2.connected;
          }).map((device) => {
            this.deviceMap.set(device.id, device);
            const bleDevice = this.getBleDevice(device);
            return bleDevice;
          });
          return { devices: bleDevices };
        }
        async getBondedDevices() {
          return {};
        }
        async connect(options) {
          var _a2, _b2;
          const device = this.getDeviceFromMap(options.deviceId);
          device.removeEventListener("gattserverdisconnected", this.onDisconnectedCallback);
          device.addEventListener("gattserverdisconnected", this.onDisconnectedCallback);
          const timeoutError = /* @__PURE__ */ Symbol();
          if (device.gatt === void 0) {
            throw new Error("No gatt server available.");
          }
          try {
            const timeout = (_a2 = options.timeout) !== null && _a2 !== void 0 ? _a2 : this.DEFAULT_CONNECTION_TIMEOUT;
            await runWithTimeout(device.gatt.connect(), timeout, timeoutError);
          } catch (error) {
            await ((_b2 = device.gatt) === null || _b2 === void 0 ? void 0 : _b2.disconnect());
            if (error === timeoutError) {
              throw new Error("Connection timeout");
            } else {
              throw error;
            }
          }
        }
        onDisconnected(event) {
          const deviceId = event.target.id;
          const key = `disconnected|${deviceId}`;
          this.notifyListeners(key, null);
        }
        async createBond(_options) {
          throw this.unavailable("createBond is not available on web.");
        }
        async isBonded(_options) {
          throw this.unavailable("isBonded is not available on web.");
        }
        async disconnect(options) {
          var _a2;
          (_a2 = this.getDeviceFromMap(options.deviceId).gatt) === null || _a2 === void 0 ? void 0 : _a2.disconnect();
        }
        async getServices(options) {
          var _a2, _b2;
          const services = (_b2 = await ((_a2 = this.getDeviceFromMap(options.deviceId).gatt) === null || _a2 === void 0 ? void 0 : _a2.getPrimaryServices())) !== null && _b2 !== void 0 ? _b2 : [];
          const bleServices = [];
          for (const service of services) {
            const characteristics = await service.getCharacteristics();
            const bleCharacteristics = [];
            for (const characteristic of characteristics) {
              bleCharacteristics.push({
                uuid: characteristic.uuid,
                properties: this.getProperties(characteristic),
                descriptors: await this.getDescriptors(characteristic)
              });
            }
            bleServices.push({ uuid: service.uuid, characteristics: bleCharacteristics });
          }
          return { services: bleServices };
        }
        async getDescriptors(characteristic) {
          try {
            const descriptors = await characteristic.getDescriptors();
            return descriptors.map((descriptor) => ({
              uuid: descriptor.uuid
            }));
          } catch (_a2) {
            return [];
          }
        }
        getProperties(characteristic) {
          return {
            broadcast: characteristic.properties.broadcast,
            read: characteristic.properties.read,
            writeWithoutResponse: characteristic.properties.writeWithoutResponse,
            write: characteristic.properties.write,
            notify: characteristic.properties.notify,
            indicate: characteristic.properties.indicate,
            authenticatedSignedWrites: characteristic.properties.authenticatedSignedWrites,
            reliableWrite: characteristic.properties.reliableWrite,
            writableAuxiliaries: characteristic.properties.writableAuxiliaries
          };
        }
        async getCharacteristic(options) {
          var _a2;
          const service = await ((_a2 = this.getDeviceFromMap(options.deviceId).gatt) === null || _a2 === void 0 ? void 0 : _a2.getPrimaryService(options === null || options === void 0 ? void 0 : options.service));
          return service === null || service === void 0 ? void 0 : service.getCharacteristic(options === null || options === void 0 ? void 0 : options.characteristic);
        }
        async getDescriptor(options) {
          const characteristic = await this.getCharacteristic(options);
          return characteristic === null || characteristic === void 0 ? void 0 : characteristic.getDescriptor(options === null || options === void 0 ? void 0 : options.descriptor);
        }
        async discoverServices(_options) {
          throw this.unavailable("discoverServices is not available on web.");
        }
        async getMtu(_options) {
          throw this.unavailable("getMtu is not available on web.");
        }
        async requestConnectionPriority(_options) {
          throw this.unavailable("requestConnectionPriority is not available on web.");
        }
        async readRssi(_options) {
          throw this.unavailable("readRssi is not available on web.");
        }
        async read(options) {
          const characteristic = await this.getCharacteristic(options);
          const value = await (characteristic === null || characteristic === void 0 ? void 0 : characteristic.readValue());
          return { value };
        }
        async write(options) {
          const characteristic = await this.getCharacteristic(options);
          let dataView;
          if (typeof options.value === "string") {
            dataView = hexStringToDataView(options.value);
          } else {
            dataView = options.value;
          }
          await (characteristic === null || characteristic === void 0 ? void 0 : characteristic.writeValueWithResponse(toArrayBufferDataView(dataView)));
        }
        async writeWithoutResponse(options) {
          const characteristic = await this.getCharacteristic(options);
          let dataView;
          if (typeof options.value === "string") {
            dataView = hexStringToDataView(options.value);
          } else {
            dataView = options.value;
          }
          await (characteristic === null || characteristic === void 0 ? void 0 : characteristic.writeValueWithoutResponse(toArrayBufferDataView(dataView)));
        }
        async readDescriptor(options) {
          const descriptor = await this.getDescriptor(options);
          const value = await (descriptor === null || descriptor === void 0 ? void 0 : descriptor.readValue());
          return { value };
        }
        async writeDescriptor(options) {
          const descriptor = await this.getDescriptor(options);
          let dataView;
          if (typeof options.value === "string") {
            dataView = hexStringToDataView(options.value);
          } else {
            dataView = options.value;
          }
          await (descriptor === null || descriptor === void 0 ? void 0 : descriptor.writeValue(toArrayBufferDataView(dataView)));
        }
        async startNotifications(options) {
          const characteristic = await this.getCharacteristic(options);
          characteristic === null || characteristic === void 0 ? void 0 : characteristic.removeEventListener("characteristicvaluechanged", this.onCharacteristicValueChangedCallback);
          characteristic === null || characteristic === void 0 ? void 0 : characteristic.addEventListener("characteristicvaluechanged", this.onCharacteristicValueChangedCallback);
          await (characteristic === null || characteristic === void 0 ? void 0 : characteristic.startNotifications());
        }
        onCharacteristicValueChanged(event) {
          var _a2, _b2;
          const characteristic = event.target;
          const key = `notification|${(_a2 = characteristic.service) === null || _a2 === void 0 ? void 0 : _a2.device.id}|${(_b2 = characteristic.service) === null || _b2 === void 0 ? void 0 : _b2.uuid}|${characteristic.uuid}`;
          this.notifyListeners(key, {
            value: characteristic.value
          });
        }
        async stopNotifications(options) {
          const characteristic = await this.getCharacteristic(options);
          await (characteristic === null || characteristic === void 0 ? void 0 : characteristic.stopNotifications());
        }
        getFilters(options) {
          var _a2, _b2;
          const filters = [];
          for (const service of (_a2 = options === null || options === void 0 ? void 0 : options.services) !== null && _a2 !== void 0 ? _a2 : []) {
            filters.push({
              services: [service],
              name: options === null || options === void 0 ? void 0 : options.name,
              namePrefix: options === null || options === void 0 ? void 0 : options.namePrefix
            });
          }
          if (((options === null || options === void 0 ? void 0 : options.name) || (options === null || options === void 0 ? void 0 : options.namePrefix)) && filters.length === 0) {
            filters.push({
              name: options.name,
              namePrefix: options.namePrefix
            });
          }
          for (const manufacturerData of (_b2 = options === null || options === void 0 ? void 0 : options.manufacturerData) !== null && _b2 !== void 0 ? _b2 : []) {
            filters.push({
              manufacturerData: [manufacturerData]
            });
          }
          return filters;
        }
        matchesServiceDataFilter(event) {
          var _a2;
          const filters = (_a2 = this.requestBleDeviceOptions) === null || _a2 === void 0 ? void 0 : _a2.serviceData;
          if (!filters || filters.length === 0) {
            return true;
          }
          if (!event.serviceData) {
            return false;
          }
          for (const filter of filters) {
            const serviceData = event.serviceData.get(filter.serviceUuid);
            if (!serviceData) {
              continue;
            }
            if (!filter.dataPrefix) {
              return true;
            }
            const data = new Uint8Array(serviceData.buffer);
            const prefixView = filter.dataPrefix;
            if (data.length < prefixView.byteLength) {
              continue;
            }
            if (filter.mask) {
              const maskView = filter.mask;
              let matches = true;
              for (let i = 0; i < prefixView.byteLength; i++) {
                if ((data[i] & maskView.getUint8(i)) !== (prefixView.getUint8(i) & maskView.getUint8(i))) {
                  matches = false;
                  break;
                }
              }
              if (matches) {
                return true;
              }
            } else {
              let matches = true;
              for (let i = 0; i < prefixView.byteLength; i++) {
                if (data[i] !== prefixView.getUint8(i)) {
                  matches = false;
                  break;
                }
              }
              if (matches) {
                return true;
              }
            }
          }
          return false;
        }
        getDeviceFromMap(deviceId) {
          const device = this.deviceMap.get(deviceId);
          if (device === void 0) {
            throw new Error('Device not found. Call "requestDevice", "requestLEScan" or "getDevices" first.');
          }
          return device;
        }
        getBleDevice(device) {
          var _a2;
          const bleDevice = {
            deviceId: device.id,
            // use undefined instead of null if name is not available
            name: (_a2 = device.name) !== null && _a2 !== void 0 ? _a2 : void 0
          };
          return bleDevice;
        }
      };
    }
  });

  // src/app.js
  init_dist();

  // node_modules/@capacitor/app/dist/esm/index.js
  init_dist();
  var App = registerPlugin("App", {
    web: () => Promise.resolve().then(() => (init_web(), web_exports)).then((m) => new m.AppWeb())
  });

  // node_modules/@capacitor-community/keep-awake/dist/esm/index.js
  init_dist();
  var KeepAwake = registerPlugin("KeepAwake", {
    web: () => Promise.resolve().then(() => (init_web2(), web_exports2)).then((m) => new m.KeepAwakeWeb())
  });

  // node_modules/@capacitor-community/bluetooth-le/dist/esm/definitions.js
  var ScanMode;
  (function(ScanMode2) {
    ScanMode2[ScanMode2["SCAN_MODE_LOW_POWER"] = 0] = "SCAN_MODE_LOW_POWER";
    ScanMode2[ScanMode2["SCAN_MODE_BALANCED"] = 1] = "SCAN_MODE_BALANCED";
    ScanMode2[ScanMode2["SCAN_MODE_LOW_LATENCY"] = 2] = "SCAN_MODE_LOW_LATENCY";
  })(ScanMode || (ScanMode = {}));
  var ScanPhy;
  (function(ScanPhy2) {
    ScanPhy2[ScanPhy2["PHY_LE_1M"] = 1] = "PHY_LE_1M";
    ScanPhy2[ScanPhy2["PHY_LE_2M"] = 2] = "PHY_LE_2M";
    ScanPhy2[ScanPhy2["PHY_LE_CODED"] = 3] = "PHY_LE_CODED";
    ScanPhy2[ScanPhy2["PHY_LE_ALL_SUPPORTED"] = 255] = "PHY_LE_ALL_SUPPORTED";
  })(ScanPhy || (ScanPhy = {}));
  var ConnectionPriority;
  (function(ConnectionPriority2) {
    ConnectionPriority2[ConnectionPriority2["CONNECTION_PRIORITY_BALANCED"] = 0] = "CONNECTION_PRIORITY_BALANCED";
    ConnectionPriority2[ConnectionPriority2["CONNECTION_PRIORITY_HIGH"] = 1] = "CONNECTION_PRIORITY_HIGH";
    ConnectionPriority2[ConnectionPriority2["CONNECTION_PRIORITY_LOW_POWER"] = 2] = "CONNECTION_PRIORITY_LOW_POWER";
  })(ConnectionPriority || (ConnectionPriority = {}));

  // node_modules/@capacitor-community/bluetooth-le/dist/esm/bleClient.js
  init_dist();
  init_conversion();

  // node_modules/@capacitor-community/bluetooth-le/dist/esm/plugin.js
  init_dist();
  var BluetoothLe = registerPlugin("BluetoothLe", {
    web: () => Promise.resolve().then(() => (init_web3(), web_exports3)).then((m) => new m.BluetoothLeWeb())
  });

  // node_modules/@capacitor-community/bluetooth-le/dist/esm/queue.js
  var makeQueue = () => {
    let currentTask = Promise.resolve();
    return (fn) => new Promise((resolve, reject) => {
      currentTask = currentTask.then(() => fn()).then(resolve).catch(reject);
    });
  };
  function getQueue(enabled) {
    if (enabled) {
      return makeQueue();
    }
    return (fn) => fn();
  }

  // node_modules/@capacitor-community/bluetooth-le/dist/esm/validators.js
  function parseUUID(uuid) {
    if (typeof uuid !== "string") {
      throw new Error(`Invalid UUID type ${typeof uuid}. Expected string.`);
    }
    uuid = uuid.toLowerCase();
    const is128BitUuid = uuid.search(/^[0-9a-f]{8}\b-[0-9a-f]{4}\b-[0-9a-f]{4}\b-[0-9a-f]{4}\b-[0-9a-f]{12}$/) >= 0;
    if (!is128BitUuid) {
      throw new Error(`Invalid UUID format ${uuid}. Expected 128 bit string (e.g. "0000180d-0000-1000-8000-00805f9b34fb").`);
    }
    return uuid;
  }

  // node_modules/@capacitor-community/bluetooth-le/dist/esm/bleClient.js
  var BleClientClass = class {
    constructor() {
      this.scanListener = null;
      this.eventListeners = /* @__PURE__ */ new Map();
      this.queue = getQueue(true);
    }
    enableQueue() {
      this.queue = getQueue(true);
    }
    disableQueue() {
      this.queue = getQueue(false);
    }
    async initialize(options) {
      await this.queue(async () => {
        await BluetoothLe.initialize(options);
      });
    }
    async isEnabled() {
      const enabled = await this.queue(async () => {
        const result = await BluetoothLe.isEnabled();
        return result.value;
      });
      return enabled;
    }
    async requestEnable() {
      await this.queue(async () => {
        await BluetoothLe.requestEnable();
      });
    }
    async enable() {
      await this.queue(async () => {
        await BluetoothLe.enable();
      });
    }
    async disable() {
      await this.queue(async () => {
        await BluetoothLe.disable();
      });
    }
    async startEnabledNotifications(callback) {
      await this.queue(async () => {
        var _a2;
        const key = `onEnabledChanged`;
        await ((_a2 = this.eventListeners.get(key)) === null || _a2 === void 0 ? void 0 : _a2.remove());
        const listener = await BluetoothLe.addListener(key, (result) => {
          callback(result.value);
        });
        this.eventListeners.set(key, listener);
        await BluetoothLe.startEnabledNotifications();
      });
    }
    async stopEnabledNotifications() {
      await this.queue(async () => {
        var _a2;
        const key = `onEnabledChanged`;
        await ((_a2 = this.eventListeners.get(key)) === null || _a2 === void 0 ? void 0 : _a2.remove());
        this.eventListeners.delete(key);
        await BluetoothLe.stopEnabledNotifications();
      });
    }
    async isLocationEnabled() {
      const enabled = await this.queue(async () => {
        const result = await BluetoothLe.isLocationEnabled();
        return result.value;
      });
      return enabled;
    }
    async openLocationSettings() {
      await this.queue(async () => {
        await BluetoothLe.openLocationSettings();
      });
    }
    async openBluetoothSettings() {
      await this.queue(async () => {
        await BluetoothLe.openBluetoothSettings();
      });
    }
    async openAppSettings() {
      await this.queue(async () => {
        await BluetoothLe.openAppSettings();
      });
    }
    async setDisplayStrings(displayStrings) {
      await this.queue(async () => {
        await BluetoothLe.setDisplayStrings(displayStrings);
      });
    }
    async requestDevice(options) {
      options = options ? this.validateRequestBleDeviceOptions(options) : void 0;
      const result = await this.queue(async () => {
        const device = await BluetoothLe.requestDevice(options);
        return device;
      });
      return result;
    }
    async requestLEScan(options, callback) {
      options = this.validateRequestBleDeviceOptions(options);
      await this.queue(async () => {
        var _a2;
        await ((_a2 = this.scanListener) === null || _a2 === void 0 ? void 0 : _a2.remove());
        this.scanListener = await BluetoothLe.addListener("onScanResult", (resultInternal) => {
          const result = Object.assign(Object.assign({}, resultInternal), { manufacturerData: this.convertObject(resultInternal.manufacturerData), serviceData: this.convertObject(resultInternal.serviceData), rawAdvertisement: resultInternal.rawAdvertisement ? this.convertValue(resultInternal.rawAdvertisement) : void 0 });
          callback(result);
        });
        await BluetoothLe.requestLEScan(options);
      });
    }
    async stopLEScan() {
      await this.queue(async () => {
        var _a2;
        await ((_a2 = this.scanListener) === null || _a2 === void 0 ? void 0 : _a2.remove());
        this.scanListener = null;
        await BluetoothLe.stopLEScan();
      });
    }
    async getDevices(deviceIds) {
      if (!Array.isArray(deviceIds)) {
        throw new Error("deviceIds must be an array");
      }
      return this.queue(async () => {
        const result = await BluetoothLe.getDevices({ deviceIds });
        return result.devices;
      });
    }
    async getConnectedDevices(services) {
      if (!Array.isArray(services)) {
        throw new Error("services must be an array");
      }
      services = services.map(parseUUID);
      return this.queue(async () => {
        const result = await BluetoothLe.getConnectedDevices({ services });
        return result.devices;
      });
    }
    async getBondedDevices() {
      return this.queue(async () => {
        const result = await BluetoothLe.getBondedDevices();
        return result.devices;
      });
    }
    async connect(deviceId, onDisconnect, options) {
      await this.queue(async () => {
        var _a2;
        if (onDisconnect) {
          const key = `disconnected|${deviceId}`;
          await ((_a2 = this.eventListeners.get(key)) === null || _a2 === void 0 ? void 0 : _a2.remove());
          const listener = await BluetoothLe.addListener(key, () => {
            onDisconnect(deviceId);
          });
          this.eventListeners.set(key, listener);
        }
        await BluetoothLe.connect(Object.assign({ deviceId }, options));
      });
    }
    async createBond(deviceId, options) {
      await this.queue(async () => {
        await BluetoothLe.createBond(Object.assign({ deviceId }, options));
      });
    }
    async isBonded(deviceId) {
      const isBonded = await this.queue(async () => {
        const result = await BluetoothLe.isBonded({ deviceId });
        return result.value;
      });
      return isBonded;
    }
    async disconnect(deviceId) {
      await this.queue(async () => {
        await BluetoothLe.disconnect({ deviceId });
      });
    }
    async getServices(deviceId) {
      const services = await this.queue(async () => {
        const result = await BluetoothLe.getServices({ deviceId });
        return result.services;
      });
      return services;
    }
    async discoverServices(deviceId) {
      await this.queue(async () => {
        await BluetoothLe.discoverServices({ deviceId });
      });
    }
    async getMtu(deviceId) {
      const value = await this.queue(async () => {
        const result = await BluetoothLe.getMtu({ deviceId });
        return result.value;
      });
      return value;
    }
    async requestConnectionPriority(deviceId, connectionPriority) {
      await this.queue(async () => {
        await BluetoothLe.requestConnectionPriority({ deviceId, connectionPriority });
      });
    }
    async readRssi(deviceId) {
      const value = await this.queue(async () => {
        const result = await BluetoothLe.readRssi({ deviceId });
        return parseFloat(result.value);
      });
      return value;
    }
    async read(deviceId, service, characteristic, options) {
      service = parseUUID(service);
      characteristic = parseUUID(characteristic);
      const value = await this.queue(async () => {
        const result = await BluetoothLe.read(Object.assign({
          deviceId,
          service,
          characteristic
        }, options));
        return this.convertValue(result.value);
      });
      return value;
    }
    async write(deviceId, service, characteristic, value, options) {
      service = parseUUID(service);
      characteristic = parseUUID(characteristic);
      return this.queue(async () => {
        if (!(value === null || value === void 0 ? void 0 : value.buffer)) {
          throw new Error("Invalid data.");
        }
        let writeValue = value;
        if (Capacitor.getPlatform() !== "web") {
          writeValue = dataViewToHexString(value);
        }
        await BluetoothLe.write(Object.assign({
          deviceId,
          service,
          characteristic,
          value: writeValue
        }, options));
      });
    }
    async writeWithoutResponse(deviceId, service, characteristic, value, options) {
      service = parseUUID(service);
      characteristic = parseUUID(characteristic);
      await this.queue(async () => {
        if (!(value === null || value === void 0 ? void 0 : value.buffer)) {
          throw new Error("Invalid data.");
        }
        let writeValue = value;
        if (Capacitor.getPlatform() !== "web") {
          writeValue = dataViewToHexString(value);
        }
        await BluetoothLe.writeWithoutResponse(Object.assign({
          deviceId,
          service,
          characteristic,
          value: writeValue
        }, options));
      });
    }
    async readDescriptor(deviceId, service, characteristic, descriptor, options) {
      service = parseUUID(service);
      characteristic = parseUUID(characteristic);
      descriptor = parseUUID(descriptor);
      const value = await this.queue(async () => {
        const result = await BluetoothLe.readDescriptor(Object.assign({
          deviceId,
          service,
          characteristic,
          descriptor
        }, options));
        return this.convertValue(result.value);
      });
      return value;
    }
    async writeDescriptor(deviceId, service, characteristic, descriptor, value, options) {
      service = parseUUID(service);
      characteristic = parseUUID(characteristic);
      descriptor = parseUUID(descriptor);
      return this.queue(async () => {
        if (!(value === null || value === void 0 ? void 0 : value.buffer)) {
          throw new Error("Invalid data.");
        }
        let writeValue = value;
        if (Capacitor.getPlatform() !== "web") {
          writeValue = dataViewToHexString(value);
        }
        await BluetoothLe.writeDescriptor(Object.assign({
          deviceId,
          service,
          characteristic,
          descriptor,
          value: writeValue
        }, options));
      });
    }
    async startNotifications(deviceId, service, characteristic, callback, options) {
      service = parseUUID(service);
      characteristic = parseUUID(characteristic);
      await this.queue(async () => {
        var _a2;
        const key = `notification|${deviceId}|${service}|${characteristic}`;
        await ((_a2 = this.eventListeners.get(key)) === null || _a2 === void 0 ? void 0 : _a2.remove());
        const listener = await BluetoothLe.addListener(key, (event) => {
          callback(this.convertValue(event === null || event === void 0 ? void 0 : event.value));
        });
        this.eventListeners.set(key, listener);
        await BluetoothLe.startNotifications(Object.assign({
          deviceId,
          service,
          characteristic
        }, options));
      });
    }
    async stopNotifications(deviceId, service, characteristic) {
      service = parseUUID(service);
      characteristic = parseUUID(characteristic);
      await this.queue(async () => {
        var _a2;
        const key = `notification|${deviceId}|${service}|${characteristic}`;
        await ((_a2 = this.eventListeners.get(key)) === null || _a2 === void 0 ? void 0 : _a2.remove());
        this.eventListeners.delete(key);
        await BluetoothLe.stopNotifications({
          deviceId,
          service,
          characteristic
        });
      });
    }
    validateRequestBleDeviceOptions(options) {
      options = Object.assign({}, options);
      if (options.services) {
        options.services = options.services.map(parseUUID);
      }
      if (options.optionalServices) {
        options.optionalServices = options.optionalServices.map(parseUUID);
      }
      if (options.serviceData && Capacitor.getPlatform() !== "web") {
        options.serviceData = options.serviceData.map((filter) => Object.assign(Object.assign({}, filter), { serviceUuid: parseUUID(filter.serviceUuid), dataPrefix: toHexString(filter.dataPrefix), mask: toHexString(filter.mask) }));
      }
      if (options.manufacturerData) {
        if (Capacitor.getPlatform() !== "web") {
          options.manufacturerData = options.manufacturerData.map((filter) => Object.assign(Object.assign({}, filter), { dataPrefix: toHexString(filter.dataPrefix), mask: toHexString(filter.mask) }));
        } else {
          options.manufacturerData = options.manufacturerData.map((filter) => Object.assign(Object.assign({}, filter), { dataPrefix: toUint8Array(filter.dataPrefix), mask: toUint8Array(filter.mask) }));
        }
      }
      return options;
    }
    convertValue(value) {
      if (typeof value === "string") {
        return hexStringToDataView(value);
      } else if (value === void 0) {
        return new DataView(new ArrayBuffer(0));
      }
      return value;
    }
    convertObject(obj) {
      if (obj === void 0) {
        return void 0;
      }
      const result = {};
      for (const key of Object.keys(obj)) {
        result[key] = this.convertValue(obj[key]);
      }
      return result;
    }
  };
  var BleClient = new BleClientClass();

  // node_modules/@capacitor-community/bluetooth-le/dist/esm/index.js
  init_conversion();

  // src/panel.js
  init_dist();

  // src/fontdata.js
  var GLYPHS = { "A": [5, { "0": ".###.", "1": "#...#", "2": "#...#", "3": "#####", "4": "#...#", "5": "#...#", "6": "#...#" }], "B": [5, { "0": "####.", "1": "#...#", "2": "#...#", "3": "####.", "4": "#...#", "5": "#...#", "6": "####." }], "C": [5, { "0": ".###.", "1": "#...#", "2": "#....", "3": "#....", "4": "#....", "5": "#...#", "6": ".###." }], "D": [5, { "0": "####.", "1": "#...#", "2": "#...#", "3": "#...#", "4": "#...#", "5": "#...#", "6": "####." }], "E": [5, { "0": "#####", "1": "#....", "2": "#....", "3": "####.", "4": "#....", "5": "#....", "6": "#####" }], "F": [5, { "0": "#####", "1": "#....", "2": "#....", "3": "####.", "4": "#....", "5": "#....", "6": "#...." }], "G": [5, { "0": ".###.", "1": "#...#", "2": "#....", "3": "#.###", "4": "#...#", "5": "#...#", "6": ".###." }], "H": [5, { "0": "#...#", "1": "#...#", "2": "#...#", "3": "#####", "4": "#...#", "5": "#...#", "6": "#...#" }], "I": [3, { "0": "###", "1": ".#.", "2": ".#.", "3": ".#.", "4": ".#.", "5": ".#.", "6": "###" }], "J": [5, { "0": "..###", "1": "...#.", "2": "...#.", "3": "...#.", "4": "...#.", "5": "#..#.", "6": ".##.." }], "K": [5, { "0": "#...#", "1": "#..#.", "2": "#.#..", "3": "##...", "4": "#.#..", "5": "#..#.", "6": "#...#" }], "L": [5, { "0": "#....", "1": "#....", "2": "#....", "3": "#....", "4": "#....", "5": "#....", "6": "#####" }], "M": [5, { "0": "#...#", "1": "##.##", "2": "#.#.#", "3": "#.#.#", "4": "#...#", "5": "#...#", "6": "#...#" }], "N": [5, { "0": "#...#", "1": "##..#", "2": "##..#", "3": "#.#.#", "4": "#..##", "5": "#..##", "6": "#...#" }], "O": [5, { "0": ".###.", "1": "#...#", "2": "#...#", "3": "#...#", "4": "#...#", "5": "#...#", "6": ".###." }], "P": [5, { "0": "####.", "1": "#...#", "2": "#...#", "3": "####.", "4": "#....", "5": "#....", "6": "#...." }], "Q": [5, { "0": ".###.", "1": "#...#", "2": "#...#", "3": "#...#", "4": "#.#.#", "5": "#..#.", "6": ".##.#" }], "R": [5, { "0": "####.", "1": "#...#", "2": "#...#", "3": "####.", "4": "#.#..", "5": "#..#.", "6": "#...#" }], "S": [5, { "0": ".####", "1": "#....", "2": "#....", "3": ".###.", "4": "....#", "5": "....#", "6": "####." }], "T": [5, { "0": "#####", "1": "..#..", "2": "..#..", "3": "..#..", "4": "..#..", "5": "..#..", "6": "..#.." }], "U": [5, { "0": "#...#", "1": "#...#", "2": "#...#", "3": "#...#", "4": "#...#", "5": "#...#", "6": ".###." }], "V": [5, { "0": "#...#", "1": "#...#", "2": "#...#", "3": "#...#", "4": "#...#", "5": ".#.#.", "6": "..#.." }], "W": [5, { "0": "#...#", "1": "#...#", "2": "#...#", "3": "#.#.#", "4": "#.#.#", "5": "##.##", "6": "#...#" }], "X": [5, { "0": "#...#", "1": "#...#", "2": ".#.#.", "3": "..#..", "4": ".#.#.", "5": "#...#", "6": "#...#" }], "Y": [5, { "0": "#...#", "1": "#...#", "2": ".#.#.", "3": "..#..", "4": "..#..", "5": "..#..", "6": "..#.." }], "Z": [5, { "0": "#####", "1": "....#", "2": "...#.", "3": "..#..", "4": ".#...", "5": "#....", "6": "#####" }], "0": [5, { "0": ".###.", "1": "#...#", "2": "#...#", "3": "#...#", "4": "#...#", "5": "#...#", "6": ".###." }], "1": [5, { "0": "..#..", "1": ".##..", "2": "..#..", "3": "..#..", "4": "..#..", "5": "..#..", "6": ".###." }], "2": [5, { "0": ".###.", "1": "#...#", "2": "....#", "3": "...#.", "4": "..#..", "5": ".#...", "6": "#####" }], "3": [5, { "0": "####.", "1": "....#", "2": "...#.", "3": "..##.", "4": "....#", "5": "#...#", "6": ".###." }], "4": [5, { "0": "...#.", "1": "..##.", "2": ".#.#.", "3": "#..#.", "4": "#####", "5": "...#.", "6": "...#." }], "5": [5, { "0": "#####", "1": "#....", "2": "####.", "3": "....#", "4": "....#", "5": "#...#", "6": ".###." }], "6": [5, { "0": "..##.", "1": ".#...", "2": "#....", "3": "####.", "4": "#...#", "5": "#...#", "6": ".###." }], "7": [5, { "0": "#####", "1": "....#", "2": "...#.", "3": "..#..", "4": ".#...", "5": ".#...", "6": ".#..." }], "8": [5, { "0": ".###.", "1": "#...#", "2": "#...#", "3": ".###.", "4": "#...#", "5": "#...#", "6": ".###." }], "9": [5, { "0": ".###.", "1": "#...#", "2": "#...#", "3": ".####", "4": "....#", "5": "...#.", "6": ".##.." }], "a": [5, { "2": ".###.", "3": "....#", "4": ".####", "5": "#...#", "6": ".####" }], "b": [5, { "0": "#....", "1": "#....", "2": "####.", "3": "#...#", "4": "#...#", "5": "#...#", "6": "####." }], "c": [5, { "2": ".###.", "3": "#...#", "4": "#....", "5": "#...#", "6": ".###." }], "d": [5, { "0": "....#", "1": "....#", "2": ".####", "3": "#...#", "4": "#...#", "5": "#...#", "6": ".####" }], "e": [5, { "2": ".###.", "3": "#...#", "4": "#####", "5": "#....", "6": ".###." }], "f": [4, { "0": "..##", "1": ".#..", "2": ".#..", "3": "###.", "4": ".#..", "5": ".#..", "6": ".#.." }], "g": [5, { "2": ".####", "3": "#...#", "4": "#...#", "5": "#...#", "6": ".####", "7": "....#", "8": ".###." }], "h": [5, { "0": "#....", "1": "#....", "2": "#.##.", "3": "##..#", "4": "#...#", "5": "#...#", "6": "#...#" }], "i": [3, { "0": ".#.", "1": "...", "2": "##.", "3": ".#.", "4": ".#.", "5": ".#.", "6": "###" }], "j": [4, { "0": "..#.", "1": "....", "2": "..#.", "3": "..#.", "4": "..#.", "5": "..#.", "6": "..#.", "7": "#.#.", "8": ".#.." }], "k": [5, { "0": "#....", "1": "#....", "2": "#..#.", "3": "#.#..", "4": "##...", "5": "#.#..", "6": "#..#." }], "l": [3, { "0": "##.", "1": ".#.", "2": ".#.", "3": ".#.", "4": ".#.", "5": ".#.", "6": "###" }], "m": [5, { "2": "##.#.", "3": "#.#.#", "4": "#.#.#", "5": "#.#.#", "6": "#.#.#" }], "n": [5, { "2": "#.##.", "3": "##..#", "4": "#...#", "5": "#...#", "6": "#...#" }], "o": [5, { "2": ".###.", "3": "#...#", "4": "#...#", "5": "#...#", "6": ".###." }], "p": [5, { "2": "####.", "3": "#...#", "4": "#...#", "5": "#...#", "6": "####.", "7": "#....", "8": "#...." }], "q": [5, { "2": ".####", "3": "#...#", "4": "#...#", "5": "#...#", "6": ".####", "7": "....#", "8": "....#" }], "r": [5, { "2": "#.##.", "3": "##..#", "4": "#....", "5": "#....", "6": "#...." }], "s": [5, { "2": ".####", "3": "#....", "4": ".###.", "5": "....#", "6": "####." }], "t": [5, { "1": ".#...", "2": "###..", "3": ".#...", "4": ".#...", "5": ".#..#", "6": "..##." }], "u": [5, { "2": "#...#", "3": "#...#", "4": "#...#", "5": "#..##", "6": ".##.#" }], "v": [5, { "2": "#...#", "3": "#...#", "4": "#...#", "5": ".#.#.", "6": "..#.." }], "w": [5, { "2": "#...#", "3": "#...#", "4": "#.#.#", "5": "#.#.#", "6": ".#.#." }], "x": [5, { "2": "#...#", "3": ".#.#.", "4": "..#..", "5": ".#.#.", "6": "#...#" }], "y": [5, { "2": "#...#", "3": "#...#", "4": "#...#", "5": ".####", "6": "....#", "7": "#...#", "8": ".###." }], "z": [5, { "2": "#####", "3": "...#.", "4": "..#..", "5": ".#...", "6": "#####" }], " ": [3, { "0": "..." }], "!": [1, { "0": "#", "1": "#", "2": "#", "3": "#", "4": "#", "5": ".", "6": "#" }], '"': [3, { "0": "#.#", "1": "#.#" }], "#": [5, { "0": ".#.#.", "1": ".#.#.", "2": "#####", "3": ".#.#.", "4": "#####", "5": ".#.#.", "6": ".#.#." }], "$": [5, { "0": "..#..", "1": ".####", "2": "#.#..", "3": ".###.", "4": "..#.#", "5": "####.", "6": "..#.." }], "%": [5, { "0": "##..#", "1": "##..#", "2": "...#.", "3": "..#..", "4": ".#...", "5": "#..##", "6": "#..##" }], "&": [5, { "0": ".##..", "1": "#..#.", "2": "#.#..", "3": ".#...", "4": "#.#.#", "5": "#..#.", "6": ".##.#" }], "'": [1, { "0": "#", "1": "#" }], "(": [3, { "0": "..#", "1": ".#.", "2": "#..", "3": "#..", "4": "#..", "5": ".#.", "6": "..#" }], ")": [3, { "0": "#..", "1": ".#.", "2": "..#", "3": "..#", "4": "..#", "5": ".#.", "6": "#.." }], "*": [5, { "1": "..#..", "2": "#.#.#", "3": ".###.", "4": "#.#.#", "5": "..#.." }], "+": [5, { "1": "..#..", "2": "..#..", "3": "#####", "4": "..#..", "5": "..#.." }], ",": [2, { "5": ".#", "6": ".#", "7": "#." }], "-": [5, { "3": "#####" }], ".": [1, { "6": "#" }], "/": [5, { "0": "....#", "1": "...#.", "2": "...#.", "3": "..#..", "4": ".#...", "5": ".#...", "6": "#...." }], ":": [1, { "2": "#", "3": ".", "4": ".", "5": ".", "6": "#" }], ";": [1, { "2": "#", "3": ".", "4": ".", "5": ".", "6": "#", "7": "#" }], "<": [5, { "0": "...#.", "1": "..#..", "2": ".#...", "3": "#....", "4": ".#...", "5": "..#..", "6": "...#." }], "=": [5, { "2": "#####", "3": ".....", "4": "#####" }], ">": [5, { "0": ".#...", "1": "..#..", "2": "...#.", "3": "....#", "4": "...#.", "5": "..#..", "6": ".#..." }], "?": [5, { "0": ".###.", "1": "#...#", "2": "....#", "3": "...#.", "4": "..#..", "5": ".....", "6": "..#.." }], "@": [5, { "0": ".###.", "1": "#...#", "2": "#.###", "3": "#.#.#", "4": "#.###", "5": "#....", "6": ".###." }], "[": [3, { "0": "###", "1": "#..", "2": "#..", "3": "#..", "4": "#..", "5": "#..", "6": "###" }], "\\": [5, { "0": "#....", "1": ".#...", "2": ".#...", "3": "..#..", "4": "...#.", "5": "...#.", "6": "....#" }], "]": [3, { "0": "###", "1": "..#", "2": "..#", "3": "..#", "4": "..#", "5": "..#", "6": "###" }], "^": [5, { "0": "..#..", "1": ".#.#.", "2": "#...#" }], "_": [5, { "7": "#####" }], "`": [2, { "0": "#.", "1": ".#" }], "{": [4, { "0": "..##", "1": ".#..", "2": ".#..", "3": "#...", "4": ".#..", "5": ".#..", "6": "..##" }], "|": [1, { "0": "#", "1": "#", "2": "#", "3": "#", "4": "#", "5": "#", "6": "#", "7": "#", "8": "#" }], "}": [4, { "0": "##..", "1": "..#.", "2": "..#.", "3": "...#", "4": "..#.", "5": "..#.", "6": "##.." }], "~": [5, { "2": ".##.#", "3": "#.##." }], "\u0105": [5, { "2": ".###.", "3": "....#", "4": ".####", "5": "#...#", "6": ".####", "7": "...#.", "8": "...##" }], "\u0119": [5, { "2": ".###.", "3": "#...#", "4": "#####", "5": "#....", "6": ".###.", "7": "...#.", "8": "...##" }], "\u0107": [5, { "2": ".###.", "3": "#...#", "4": "#....", "5": "#...#", "6": ".###.", "0": "...#.", "1": "..#.." }], "\u0144": [5, { "2": "#.##.", "3": "##..#", "4": "#...#", "5": "#...#", "6": "#...#", "0": "...#.", "1": "..#.." }], "\xF3": [5, { "2": ".###.", "3": "#...#", "4": "#...#", "5": "#...#", "6": ".###.", "0": "...#.", "1": "..#.." }], "\u015B": [5, { "2": ".####", "3": "#....", "4": ".###.", "5": "....#", "6": "####.", "0": "...#.", "1": "..#.." }], "\u017A": [5, { "2": "#####", "3": "...#.", "4": "..#..", "5": ".#...", "6": "#####", "0": "...#.", "1": "..#.." }], "\u017C": [5, { "2": "#####", "3": "...#.", "4": "..#..", "5": ".#...", "6": "#####", "0": "..#.." }], "\u0104": [5, { "0": ".###.", "1": "#...#", "2": "#...#", "3": "#####", "4": "#...#", "5": "#...#", "6": "#...#", "7": "...#.", "8": "...##" }], "\u0118": [5, { "0": "#####", "1": "#....", "2": "#....", "3": "####.", "4": "#....", "5": "#....", "6": "#####", "7": "...#.", "8": "...##" }], "\u0106": [5, { "0": ".###.", "1": "#...#", "2": "#....", "3": "#....", "4": "#....", "5": "#...#", "6": ".###.", "-2": "...#.", "-1": "..#.." }], "\u0143": [5, { "0": "#...#", "1": "##..#", "2": "##..#", "3": "#.#.#", "4": "#..##", "5": "#..##", "6": "#...#", "-2": "...#.", "-1": "..#.." }], "\xD3": [5, { "0": ".###.", "1": "#...#", "2": "#...#", "3": "#...#", "4": "#...#", "5": "#...#", "6": ".###.", "-2": "...#.", "-1": "..#.." }], "\u015A": [5, { "0": ".####", "1": "#....", "2": "#....", "3": ".###.", "4": "....#", "5": "....#", "6": "####.", "-2": "...#.", "-1": "..#.." }], "\u0179": [5, { "0": "#####", "1": "....#", "2": "...#.", "3": "..#..", "4": ".#...", "5": "#....", "6": "#####", "-2": "...#.", "-1": "..#.." }], "\u017B": [5, { "0": "#####", "1": "....#", "2": "...#.", "3": "..#..", "4": ".#...", "5": "#....", "6": "#####", "-1": "..#.." }], "\u0142": [4, { "0": "##..", "1": ".#..", "2": ".##.", "3": ".#..", "4": ".#..", "5": ".#..", "6": ".###" }], "\u0141": [5, { "0": "#....", "1": "#....", "2": "#.#..", "3": "##...", "4": "#....", "5": "#....", "6": "#####" }], "\xE1": [5, { "2": ".###.", "3": "....#", "4": ".####", "5": "#...#", "6": ".####", "0": "...#.", "1": "..#.." }], "\xE9": [5, { "2": ".###.", "3": "#...#", "4": "#####", "5": "#....", "6": ".###.", "0": "...#.", "1": "..#.." }], "\xFA": [5, { "2": "#...#", "3": "#...#", "4": "#...#", "5": "#..##", "6": ".##.#", "0": "...#.", "1": "..#.." }], "\xED": [3, { "0": "..#", "1": ".#.", "2": "##.", "3": ".#.", "4": ".#.", "5": ".#.", "6": "###" }], "\xF1": [5, { "2": "#.##.", "3": "##..#", "4": "#...#", "5": "#...#", "6": "#...#", "0": ".##.#", "1": "#.##." }], "\xD1": [5, { "0": "#...#", "1": "##..#", "2": "##..#", "3": "#.#.#", "4": "#..##", "5": "#..##", "6": "#...#", "-2": ".##.#", "-1": "#.##." }], "\xFC": [5, { "2": "#...#", "3": "#...#", "4": "#...#", "5": "#..##", "6": ".##.#", "0": ".#.#." }], "\xDC": [5, { "0": "#...#", "1": "#...#", "2": "#...#", "3": "#...#", "4": "#...#", "5": "#...#", "6": ".###.", "-2": ".#.#." }], "\xC1": [5, { "0": ".###.", "1": "#...#", "2": "#...#", "3": "#####", "4": "#...#", "5": "#...#", "6": "#...#", "-2": "...#.", "-1": "..#.." }], "\xC9": [5, { "0": "#####", "1": "#....", "2": "#....", "3": "####.", "4": "#....", "5": "#....", "6": "#####", "-2": "...#.", "-1": "..#.." }], "\xCD": [3, { "0": "###", "1": ".#.", "2": ".#.", "3": ".#.", "4": ".#.", "5": ".#.", "6": "###", "-2": ".#.", "-1": "#.." }], "\xDA": [5, { "0": "#...#", "1": "#...#", "2": "#...#", "3": "#...#", "4": "#...#", "5": "#...#", "6": ".###.", "-2": "...#.", "-1": "..#.." }], "\xBF": [5, { "0": "..#..", "1": ".....", "2": "..#..", "3": ".#...", "4": "#....", "5": "#...#", "6": ".###." }], "\xA1": [1, { "0": "#", "1": ".", "2": "#", "3": "#", "4": "#", "5": "#", "6": "#" }], "\xE7": [5, { "2": ".###.", "3": "#...#", "4": "#....", "5": "#...#", "6": ".###.", "7": "..#..", "8": ".#..." }], "\u20AC": [5, { "0": "..###", "1": ".#...", "2": "####.", "3": ".#...", "4": "####.", "5": ".#...", "6": "..###" }], "\xB0": [3, { "0": "###", "1": "#.#", "2": "###" }] };
  var BASE = { "\u0105": "a", "\u0119": "e", "\u0107": "c", "\u0144": "n", "\xF3": "o", "\u015B": "s", "\u017A": "z", "\u017C": "z", "\u0142": "l", "\u0104": "A", "\u0118": "E", "\u0106": "C", "\u0143": "N", "\xD3": "O", "\u015A": "S", "\u0179": "Z", "\u017B": "Z", "\u0141": "L", "\xE1": "a", "\xE9": "e", "\xED": "i", "\xFA": "u", "\xF1": "n", "\xFC": "u", "\xC1": "A", "\xC9": "E", "\xCD": "I", "\xDA": "U", "\xD1": "N", "\xDC": "U", "\xE7": "c" };

  // src/gfx.js
  var W = 64;
  var H = 16;
  var C = {
    negro: 0,
    blanco: 16777215,
    rojo: 16722458,
    naranja: 16742912,
    amarillo: 16765952,
    verde: 1630298,
    menta: 3211184,
    celeste: 4245759,
    azul: 2642175,
    morado: 10109183,
    rosa: 16727968,
    gris: 8030360,
    grisOsc: 3818576
  };
  var nuevo = (fondo = 0) => new Uint32Array(W * H).fill(fondo);
  var copia = (f) => new Uint32Array(f);
  function pix(f, x, y, c) {
    x |= 0;
    y |= 0;
    if (x >= 0 && x < W && y >= 0 && y < H) f[y * W + x] = c;
  }
  function rect(f, x, y, w, h, c) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) pix(f, x + i, y + j, c);
  }
  function disco(f, cx, cy, r, c) {
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.8) pix(f, cx + x, cy + y, c);
  }
  function linea(f, x0, y0, x1, y1, c) {
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let e = dx + dy;
    for (; ; ) {
      pix(f, x0, y0, c);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * e;
      if (e2 >= dy) {
        e += dy;
        x0 += sx;
      }
      if (e2 <= dx) {
        e += dx;
        y0 += sy;
      }
    }
  }
  var rgb = (r, g, b) => (r & 255) << 16 | (g & 255) << 8 | b & 255;
  function hsv(h, s = 1, v = 1) {
    h = (h % 360 + 360) % 360 / 60;
    const i = Math.floor(h), f = h - i, p = v * (1 - s), q = v * (1 - s * f), t = v * (1 - s * (1 - f));
    const [r, g, b] = [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][i % 6];
    return rgb(Math.round(r * 255), Math.round(g * 255), Math.round(b * 255));
  }
  function mezcla(a, b, t) {
    const m = (s) => Math.round((a >> s & 255) * (1 - t) + (b >> s & 255) * t);
    return rgb(m(16), m(8), m(0));
  }
  var atenua = (c, t) => mezcla(0, c, t);
  var hex = (c) => "#" + c.toString(16).padStart(6, "0");
  var deHex = (s) => parseInt(String(s).replace("#", ""), 16) || 0;
  function colorTemp(t) {
    const pts = [[-5, 6978559], [5, 4245759], [14, 3203184], [22, 16765952], [30, 16742912], [38, 16719904]];
    if (t <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) return mezcla(pts[i - 1][1], pts[i][1], (t - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]));
    return pts.at(-1)[1];
  }
  var glifo = (ch) => GLYPHS[ch] || GLYPHS[BASE[ch]] || GLYPHS[ch.toUpperCase()] || GLYPHS["?"];
  var ICONOS_TXT = {
    "\u2764": ["0110110", "1111111", "1111111", "1111111", "0111110", "0011100", "0001000", C.rojo],
    "\u2605": ["0001000", "0011100", "1111111", "0111110", "0011100", "0110110", "0100010", C.amarillo],
    "\u266A": ["0001111", "0001001", "0001001", "0001001", "0111001", "1111111", "0110110", C.celeste],
    "\u263A": ["0111110", "1101011", "1111111", "1011101", "1100011", "1111111", "0111110", C.amarillo],
    "\u2600": ["1001001", "0101010", "0011100", "1111111", "0011100", "0101010", "1001001", C.naranja],
    "\u2713": ["0000001", "0000011", "0000110", "1001100", "1111000", "0110000", "0000000", C.verde],
    "\u26A1": ["0001110", "0011100", "0111000", "1111110", "0001100", "0011000", "0010000", C.amarillo],
    "\u2615": ["0010100", "0101000", "0000000", "1111110", "1111101", "1111110", "0111100", C.naranja]
  };
  var ICONOS_TEXTO = Object.keys(ICONOS_TXT);
  var pieza = (ch, big) => {
    if (ICONOS_TXT[ch]) {
      const r = ICONOS_TXT[ch];
      return { w: 7, icono: r };
    }
    if (big) {
      const b = GLYPHS[BASE[ch] || ch] || glifo(ch);
      return { w: b[0], rows: b[1] };
    }
    const g = glifo(ch);
    return { w: g[0], rows: g[1] };
  };
  function anchoTexto(s, sx = 1, gap = 1) {
    let w = 0;
    const big = sx > 1;
    for (const ch of s) w += pieza(ch, big).w * sx + gap;
    return Math.max(0, w - gap);
  }
  function texto(f, s, x, y, color, sx = 1, sy = sx, gap = 1) {
    const big = sx > 1 || sy > 1;
    let k = 0;
    for (const ch of s) {
      const p = pieza(ch, big);
      if (p.icono) {
        for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) if (p.icono[j][i] === "1")
          for (let a = 0; a < sx; a++) for (let d = 0; d < sy; d++) pix(f, x + i * sx + a, y + j * sy + d, p.icono[7]);
      } else for (const [ry, row] of Object.entries(p.rows)) {
        if (big && (+ry < 0 || +ry > 6) && !"gjpqy,;".includes(ch)) continue;
        for (let i = 0; i < row.length; i++) if (row[i] === "#")
          for (let a = 0; a < sx; a++) for (let d = 0; d < sy; d++) {
            const px = x + i * sx + a, py = y + +ry * sy + d;
            pix(f, px, py, typeof color === "function" ? color(px, py, k) : color);
          }
      }
      x += p.w * sx + gap;
      k++;
    }
    return x;
  }
  function centrado(f, s, y, color, sx = 1, sy = sx, gap = 1, x0 = 0, w = W) {
    return texto(f, s, x0 + Math.floor((w - anchoTexto(s, sx, gap)) / 2), y, color, sx, sy, gap);
  }
  var dos = (n) => String(n).padStart(2, "0");
  function hms(s, conHoras = s >= 3600) {
    s = Math.max(0, Math.round(s));
    return conHoras ? Math.floor(s / 3600) + ":" + dos(Math.floor(s / 60) % 60) + ":" + dos(s % 60) : dos(Math.floor(s / 60)) + ":" + dos(s % 60);
  }
  function sprite(f, filas, pal, x, y) {
    filas.forEach((r, j) => [...r].forEach((ch, i) => {
      if (ch !== "." && pal[ch] !== void 0) pix(f, x + i, y + j, pal[ch]);
    }));
  }
  var TOMATE = [
    "....gg.g...",
    ".....ggg...",
    "...rrrgrr..",
    "..rrrrrrrr.",
    ".rrwrrrrrrr",
    ".rwrrrrrrrr",
    ".rrrrrrrrrr",
    ".rrrrrrrrrd",
    "..rrrrrrrd.",
    "...rrrrdd..",
    "....dddd..."
  ];
  var TAZA = [
    "...w..w....",
    "..w..w.....",
    "...w..w....",
    "...........",
    "bbbbbbbbb..",
    "bccccccbbbb",
    "bbbbbbbbb.b",
    "bbbbbbbbb.b",
    "bbbbbbbbbbb",
    ".bbbbbbb...",
    "..bbbbb...."
  ];
  var RELOJ_ARENA = [
    "bbbbbbbbb",
    ".b.....b.",
    ".baaaaab.",
    "..baaab..",
    "...bab...",
    "....b....",
    "...bab...",
    "..b.a.b..",
    ".b..a..b.",
    ".baaaaab.",
    "bbbbbbbbb"
  ];
  var PAL_TOMATE = { g: 2146368, r: 16722458, w: 16756896, d: 10489864 };
  var PAL_TAZA = { w: 11581632, b: 15265008, c: 9062938 };
  var girar180 = (f) => {
    const o = new Uint32Array(f.length);
    for (let i = 0; i < f.length; i++) o[i] = f[f.length - 1 - i];
    return o;
  };

  // src/encode.js
  function reducirColores(frames, max = 16) {
    const cuenta = /* @__PURE__ */ new Map();
    for (const { f } of frames) for (const c of f) cuenta.set(c, (cuenta.get(c) || 0) + 1);
    if (cuenta.size + (cuenta.has(0) ? 0 : 1) <= max) return frames;
    const todos = [...cuenta].filter(([c]) => c !== 0).map(([c, n]) => ({ r: c >> 16 & 255, g: c >> 8 & 255, b: c & 255, n }));
    let cajas = [todos];
    const objetivo = max - 1;
    while (cajas.length < objetivo) {
      let mejor = -1, eje = "r", rango = -1;
      cajas.forEach((caja2, i) => {
        if (caja2.length < 2) return;
        for (const k of ["r", "g", "b"]) {
          let lo = 255, hi = 0;
          for (const p of caja2) {
            lo = Math.min(lo, p[k]);
            hi = Math.max(hi, p[k]);
          }
          const v = (hi - lo) * Math.log2(1 + caja2.reduce((s, p) => s + p.n, 0));
          if (v > rango) {
            rango = v;
            mejor = i;
            eje = k;
          }
        }
      });
      if (mejor < 0 || rango <= 0) break;
      const caja = cajas[mejor].sort((a, b) => a[eje] - b[eje]);
      const total = caja.reduce((s, p) => s + p.n, 0);
      let acc = 0, corte = 1;
      for (let i = 0; i < caja.length - 1; i++) {
        acc += caja[i].n;
        if (acc >= total / 2) {
          corte = i + 1;
          break;
        }
      }
      cajas.splice(mejor, 1, caja.slice(0, corte), caja.slice(corte));
    }
    const pal = cajas.map((caja) => {
      const n = caja.reduce((s, p) => s + p.n, 0), m = (k) => Math.round(caja.reduce((s, p) => s + p[k] * p.n, 0) / n);
      return m("r") << 16 | m("g") << 8 | m("b");
    });
    pal.unshift(0);
    const cache = /* @__PURE__ */ new Map();
    const cercano = (c) => {
      let v = cache.get(c);
      if (v !== void 0) return v;
      let best = 0, d = Infinity;
      const r = c >> 16 & 255, g = c >> 8 & 255, b = c & 255;
      for (const p of pal) {
        const dd = 2 * (r - (p >> 16 & 255)) ** 2 + 4 * (g - (p >> 8 & 255)) ** 2 + 3 * (b - (p & 255)) ** 2;
        if (dd < d) {
          d = dd;
          best = p;
        }
      }
      cache.set(c, best);
      return best;
    };
    return frames.map(({ f, ms }) => ({ f: f.map(cercano), ms }));
  }
  function lzw(px) {
    const out = [];
    let size = 5, next = 18, cur = 0, nb = 0, dic = /* @__PURE__ */ new Map();
    const emit = (c) => {
      cur |= c << nb;
      nb += size;
      while (nb >= 8) {
        out.push(cur & 255);
        cur >>>= 8;
        nb -= 8;
      }
    };
    emit(16);
    let p = px[0];
    for (let i = 1; i < px.length; i++) {
      const k = px[i], key = p * 256 + k, v = dic.get(key);
      if (v !== void 0) {
        p = v;
        continue;
      }
      emit(p);
      dic.set(key, next++);
      if (next > 1 << size && size < 12) size++;
      if (next >= 4096) {
        emit(16);
        dic = /* @__PURE__ */ new Map();
        size = 5;
        next = 18;
      }
      p = k;
    }
    emit(p);
    next++;
    if (next > 1 << size && size < 12) size++;
    emit(17);
    if (nb) out.push(cur & 255);
    return out;
  }
  var Bytes = class {
    constructor() {
      this.b = new Uint8Array(65536);
      this.n = 0;
    }
    push(...v) {
      this.room(v.length);
      for (const x of v) this.b[this.n++] = x;
    }
    room(k) {
      if (this.n + k > this.b.length) {
        const nb = new Uint8Array(Math.max(this.b.length * 2, this.n + k));
        nb.set(this.b.subarray(0, this.n));
        this.b = nb;
      }
    }
    out() {
      return this.b.slice(0, this.n);
    }
  };
  var ascii = (s) => [...s].map((c) => c.charCodeAt(0));
  function gif(frames, { bucle: bucle2 = true } = {}) {
    frames = reducirColores(frames);
    const pal = [0];
    for (const { f } of frames) for (const c of f) if (!pal.includes(c)) pal.push(c);
    const idx = new Map(pal.map((c, i) => [c, i])), b = new Bytes();
    b.push(...ascii("GIF89a"), W, 0, H, 0, 243, 0, 0);
    for (let i = 0; i < 16; i++) {
      const c = pal[i] || 0;
      b.push(c >> 16 & 255, c >> 8 & 255, c & 255);
    }
    if (bucle2) b.push(33, 255, 11, ...ascii("NETSCAPE2.0"), 3, 1, 0, 0, 0);
    let prev = null;
    for (const { f, ms } of frames) {
      let x0 = W, y0 = H, x1 = -1, y1 = -1;
      for (let i = 0; i < W * H; i++) if (!prev || f[i] !== prev[i]) {
        const x = i % W, y = i / W | 0;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
      if (x1 < 0) x0 = y0 = x1 = y1 = 0;
      const w = x1 - x0 + 1, h = y1 - y0 + 1, px = new Uint8Array(w * h);
      let k = 0;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) px[k++] = idx.get(f[y * W + x]);
      const cs = Math.max(1, Math.round(ms / 10));
      b.push(33, 249, 4, 4, cs & 255, cs >> 8, 0, 0, 44, x0, 0, y0, 0, w, 0, h, 0, 0, 4);
      const d = lzw(px);
      for (let o = 0; o < d.length; o += 255) {
        const s = d.slice(o, o + 255);
        b.push(s.length, ...s);
      }
      b.push(0);
      prev = f;
    }
    b.push(59);
    return b.out();
  }
  var CRC = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })();
  function crc32(b, s = 0, e = b.length) {
    let c = 4294967295;
    for (let i = s; i < e; i++) c = CRC[(c ^ b[i]) & 255] ^ c >>> 8;
    return (c ^ 4294967295) >>> 0;
  }
  var u32 = (v) => [v >>> 24 & 255, v >>> 16 & 255, v >>> 8 & 255, v & 255];
  function trozo(tipo, data) {
    const o = new Uint8Array(12 + data.length);
    o.set(u32(data.length));
    o.set(ascii(tipo), 4);
    o.set(data, 8);
    o.set(u32(crc32(o, 4, 8 + data.length)), 8 + data.length);
    return o;
  }
  function zlibSinComprimir(raw) {
    const o = [120, 1];
    let a = 1, b2 = 0;
    for (let i = 0; i < raw.length; i++) {
      a = (a + raw[i]) % 65521;
      b2 = (b2 + a) % 65521;
    }
    for (let off = 0; off < raw.length || off === 0; off += 65535) {
      const p = raw.subarray(off, off + 65535), last = off + 65535 >= raw.length ? 1 : 0, n = p.length;
      o.push(last, n & 255, n >> 8, ~n & 255, ~n >> 8 & 255, ...p);
      if (last) break;
    }
    o.push(...u32((b2 << 16 | a) >>> 0));
    return Uint8Array.from(o);
  }
  async function zlib(raw, comprimir) {
    if (comprimir && typeof CompressionStream !== "undefined") {
      const s = new Blob([raw]).stream().pipeThrough(new CompressionStream("deflate"));
      return new Uint8Array(await new Response(s).arrayBuffer());
    }
    return zlibSinComprimir(raw);
  }
  async function png(f, comprimir = true) {
    const raw = new Uint8Array((W * 3 + 1) * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const c = f[y * W + x], o2 = y * (W * 3 + 1) + 1 + x * 3;
      raw[o2] = c >> 16 & 255;
      raw[o2 + 1] = c >> 8 & 255;
      raw[o2 + 2] = c & 255;
    }
    const ihdr = Uint8Array.from([...u32(W), ...u32(H), 8, 2, 0, 0, 0]);
    const partes = [Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10]), trozo("IHDR", ihdr), trozo("IDAT", await zlib(raw, comprimir)), trozo("IEND", new Uint8Array(0))];
    const out = new Uint8Array(partes.reduce((n, p) => n + p.length, 0));
    let o = 0;
    for (const p of partes) {
      out.set(p, o);
      o += p.length;
    }
    return out;
  }

  // src/panel.js
  var SERVICE = "0000fa00-0000-1000-8000-00805f9b34fb";
  var SERVICIOS_WEB = [SERVICE, "0000ae00-0000-1000-8000-00805f9b34fb"];
  var WRITE = "0000fa02-0000-1000-8000-00805f9b34fb";
  var NOTIFY = "0000fa03-0000-1000-8000-00805f9b34fb";
  var PREFIJO = "LED_BLE";
  var SEGMENTO = 4096;
  var sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  var nativo = Capacitor.isNativePlatform();
  function marco(data, { tipo, primero = true, total = data }) {
    const o = new Uint8Array(15 + data.length), v = new DataView(o.buffer);
    v.setUint16(0, data.length + 15, true);
    o[2] = tipo;
    o[3] = 0;
    o[4] = primero ? 0 : 2;
    v.setUint32(5, total.length, true);
    v.setUint32(9, crc32(total), true);
    o[13] = 0;
    o[14] = 101;
    o.set(data, 15);
    return o;
  }
  var hexa = (b) => Array.from(b, (x) => x.toString(16).padStart(2, "0")).join(" ");
  var Panel = class extends EventTarget {
    constructor() {
      super();
      this.id = localStorage.getItem("panel.id");
      this.nombre = localStorage.getItem("panel.nombre") || "";
      this.conectado = false;
      this.tam = null;
      this.trozo = 509;
      this.cola = Promise.resolve();
      this.espera = [];
      this.iniciado = false;
      this.ultimoGif = null;
      this.enDirecto = false;
      this.svc = SERVICE;
      this.caido = false;
    }
    log(t) {
      this.dispatchEvent(new CustomEvent("log", { detail: t }));
    }
    estado() {
      this.dispatchEvent(new Event("estado"));
    }
    /** Pone una operación en fila: nunca se mezclan dos envíos. */
    enCola(fn) {
      const p = this.cola.then(fn, fn);
      this.cola = p.catch(() => {
      });
      return p;
    }
    async iniciar() {
      if (this.iniciado) return;
      await BleClient.initialize({ androidNeverForLocation: true });
      this.iniciado = true;
    }
    async elegir() {
      await this.iniciar();
      const d = await BleClient.requestDevice({ namePrefix: PREFIJO, optionalServices: SERVICIOS_WEB });
      this.id = d.deviceId;
      this.nombre = d.name || PREFIJO;
      localStorage.setItem("panel.id", this.id);
      localStorage.setItem("panel.nombre", this.nombre);
    }
    olvidar() {
      this.desconectar();
      this.id = null;
      localStorage.removeItem("panel.id");
      localStorage.removeItem("panel.nombre");
      this.estado();
    }
    async conectar() {
      if (this.conectado) return;
      await this.iniciar();
      if (!this.id) await this.elegir();
      else if (!nativo) {
        const conocidos = await BleClient.getDevices([this.id]).catch(() => []);
        if (!conocidos.length) await this.elegir();
      }
      for (let intento = 1; ; intento++) {
        try {
          return await this.enlazar();
        } catch (e) {
          this.conectado = false;
          this.estado();
          if (this.caido && intento < 2) {
            this.log("La pantalla cort\xF3 la conexi\xF3n durante el saludo; reintento\u2026");
            await sleep(1e3);
            continue;
          }
          if (this.caido) throw new Error("La pantalla cort\xF3 la conexi\xF3n. \xBFEst\xE1 conectada a la app oficial o a otro m\xF3vil? Ap\xE1gala, enci\xE9ndela y vuelve a probar.");
          throw e;
        }
      }
    }
    async enlazar() {
      this.caido = false;
      const alCaer = () => {
        this.caido = true;
        this.conectado = false;
        this.enDirecto = false;
        this.log("Conexi\xF3n perdida");
        this.estado();
      };
      this.log("Conectando con " + this.nombre + "\u2026");
      try {
        await BleClient.connect(this.id, alCaer, { timeout: 12e3 });
      } catch (e) {
        if (nativo) throw new Error("No encuentro la pantalla. \xBFEst\xE1 enchufada y la app oficial cerrada?");
        await this.elegir();
        await BleClient.connect(this.id, alCaer);
      }
      try {
        await this.buscarServicio();
        if (nativo) {
          const mtu = await BleClient.getMtu(this.id).catch(() => 23);
          this.trozo = Math.max(20, Math.min(509, mtu - 3));
          this.log("MTU " + mtu);
        }
        await BleClient.startNotifications(this.id, this.svc, NOTIFY, (dv) => this.aviso(new Uint8Array(dv.buffer, dv.byteOffset, dv.byteLength)));
        this.conectado = true;
        this.estado();
        const t = /* @__PURE__ */ new Date();
        await this.escribir(Uint8Array.of(8, 0, 1, 128, t.getHours(), t.getMinutes(), t.getSeconds(), 0));
        const r1 = await this.esperar((d) => d.length >= 4 && d[2] === 1 && d[3] === 128, 5e3);
        if (r1) {
          this.tam = r1[0] === 12 ? "32\xD732" : "64\xD716";
          this.log("Saludo: " + hexa(r1));
        } else this.log("La pantalla no contest\xF3 al saludo (sigo igualmente)");
        if (this.caido) throw new Error("ca\xEDda");
        await sleep(150);
        await this.escribir(Uint8Array.of(4, 0, 5, 128));
        await this.esperar((d) => d.length >= 4 && d[2] === 5 && d[3] === 128, 3e3);
        await sleep(150);
        const brillo = localStorage.getItem("ajuste.brillo");
        if (brillo !== null) await this.comando(Uint8Array.of(5, 0, 4, 128, +brillo));
        if (nativo) await BleClient.requestConnectionPriority(this.id, 1).catch(() => {
        });
      } catch (e) {
        if (!this.caido) BleClient.disconnect(this.id).catch(() => {
        });
        throw e;
      }
      this.log("Conectado" + (this.tam ? " (" + this.tam + ")" : ""));
      this.estado();
    }
    /** Busca fa02/fa03 en cualquier servicio (como los proyectos de referencia). Si Android tiene la tabla
     *  de servicios en caché vieja, la refresca y vuelve a mirar. */
    async buscarServicio() {
      const mira = async () => {
        const servs2 = await BleClient.getServices(this.id).catch(() => []);
        const s2 = servs2.find((sv) => sv.characteristics.some((c) => c.uuid.toLowerCase() === WRITE) && sv.characteristics.some((c) => c.uuid.toLowerCase() === NOTIFY));
        return { s: s2, servs: servs2 };
      };
      let { s, servs } = await mira();
      if (!s && nativo) {
        this.log("Refrescando los servicios de la pantalla\u2026");
        await BleClient.discoverServices(this.id).catch((e) => this.log("discoverServices: " + (e.message || e)));
        ({ s, servs } = await mira());
      }
      if (!s) {
        const lista = servs.map((sv) => sv.uuid.slice(4, 8) + "[" + sv.characteristics.map((c) => c.uuid.slice(4, 8)).join(",") + "]").join(" ");
        this.log("Servicios encontrados: " + (lista || "ninguno"));
        throw new Error("La pantalla no tiene las caracter\xEDsticas fa02/fa03. Servicios: " + (lista || "ninguno"));
      }
      this.svc = s.uuid.toLowerCase();
      if (this.svc !== SERVICE) this.log("Usando el servicio " + this.svc);
    }
    desconectar() {
      if (this.id && this.conectado) BleClient.disconnect(this.id).catch(() => {
      });
      this.conectado = false;
      this.enDirecto = false;
      this.estado();
    }
    aviso(d) {
      for (const w of [...this.espera]) if (w.test(d)) {
        this.espera.splice(this.espera.indexOf(w), 1);
        w.ok(d);
      }
    }
    esperar(test, ms) {
      return new Promise((res) => {
        const w = { test, ok: (d) => {
          clearTimeout(w.t);
          res(d);
        } };
        w.t = setTimeout(() => {
          const i = this.espera.indexOf(w);
          if (i >= 0) this.espera.splice(i, 1);
          res(null);
        }, ms);
        this.espera.push(w);
      });
    }
    async escribir(bytes, pausa = 8) {
      for (let i = 0; i < bytes.length; ) {
        const p = bytes.subarray(i, i + this.trozo);
        try {
          await BleClient.writeWithoutResponse(this.id, this.svc, WRITE, new DataView(p.buffer.slice(p.byteOffset, p.byteOffset + p.byteLength)));
          i += this.trozo;
          if (i < bytes.length && pausa) await sleep(pausa);
        } catch (e) {
          if (this.trozo <= 20 || !this.conectado) throw e;
          this.trozo = this.trozo > 182 ? 182 : 20;
        }
      }
    }
    async comando(bytes) {
      await this.escribir(bytes);
      return this.esperar((d) => d.length === 5 && d[2] === bytes[2] && d[3] === 128, 2e3);
    }
    /** Brillo propio de la pantalla, 0–100. */
    brillo(nivel) {
      localStorage.setItem("ajuste.brillo", nivel);
      if (!this.conectado) return Promise.resolve();
      return this.enCola(() => this.comando(Uint8Array.of(5, 0, 4, 128, Math.max(0, Math.min(100, nivel | 0)))));
    }
    /** Guarda una animación GIF en la pantalla (sigue funcionando sin el móvil). */
    enviarGif(bytes, progreso2 = () => {
    }) {
      return this.enCola(async () => {
        this.enDirecto = false;
        await this.conectar();
        const g = new Uint8Array(bytes.length + 4);
        g.set(bytes);
        g.set(crypto.getRandomValues(new Uint8Array(4)), bytes.length);
        const n = Math.ceil(g.length / SEGMENTO);
        let fin = null;
        for (let k = 0; k < n; k++) {
          const esFin = this.esperar((d) => d.length === 5 && d[3] === 0 && (d[4] === 3 || d[4] === 1), k < n - 1 ? 2500 : 8e3);
          await this.escribir(marco(g.subarray(k * SEGMENTO, (k + 1) * SEGMENTO), { tipo: 3, primero: k === 0, total: g }));
          progreso2((k + 1) / n);
          fin = await esFin;
          if (!fin && k < n - 1) this.log("Sin confirmaci\xF3n del trozo " + (k + 1) + ", sigo");
        }
        this.ultimoGif = bytes;
        if (!fin || fin[4] !== 3) {
          this.log("La pantalla no confirm\xF3 el final (" + (fin ? hexa(fin) : "sin respuesta") + ")");
          return false;
        }
        return true;
      });
    }
    /** Muestra una imagen al momento, sin guardarla (música, marcador). Devuelve true si la pantalla la confirmó. */
    enviarPng(bytes) {
      return this.enCola(async () => {
        await this.conectar();
        this.enDirecto = true;
        const ok = this.esperar((d) => d.length === 5 && d[2] === 2 && d[3] === 0, 1200);
        await this.escribir(marco(bytes, { tipo: 2 }), 4);
        return !!await ok;
      });
    }
  };
  var panel = new Panel();

  // src/escenas.js
  var DIAS = ["DOM", "LUN", "MAR", "MI\xC9", "JUE", "VIE", "S\xC1B"];
  var MESES = ["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SEP", "OCT", "NOV", "DIC"];
  var pintor = (color, k = 0) => color === "arcoiris" ? (x) => hsv(x * 5 + k * 12) : color;
  function cuadroReloj(d, o) {
    const f = nuevo(), col = pintor(o.color, d.getHours() * 60 + d.getMinutes()), hh = o.h12 ? d.getHours() % 12 || 12 : d.getHours();
    const hora = (o.h12 ? String(hh) : dos(hh)) + ":" + dos(d.getMinutes());
    if (o.estilo === "segundos") {
      centrado(f, hora + ":" + dos(d.getSeconds()), 1, col, 1, 2);
      const s = d.getSeconds();
      for (let x = 0; x < Math.round(s * 64 / 60); x++) pix(f, x, 15, atenua(typeof col === "number" ? col : hsv(x * 5), 0.5));
    } else if (o.estilo === "fecha") {
      texto(f, hora, 1, 1, col, 1, 2);
      const x0 = anchoTexto(hora) + 4;
      centrado(f, DIAS[d.getDay()], 1, o.color2, 1, 1, 1, x0, W - x0);
      centrado(f, d.getDate() + " " + MESES[d.getMonth()], 9, o.color2, 1, 1, 1, x0, W - x0);
    } else centrado(f, hora, 1, col, 2, 2);
    return f;
  }
  function reloj(o, horas) {
    const paso = o.estilo === "segundos" ? 1e3 : 1e4, out = [], ahora = new Date(Date.now() + (o.retraso || 0));
    let t = new Date(Math.ceil(ahora / paso) * paso), primero = t - ahora;
    out.push({ f: cuadroReloj(ahora, o), ms: Math.max(20, primero) });
    const fin = +ahora + horas * 36e5;
    for (; +t < fin; t = new Date(+t + paso)) out.push({ f: cuadroReloj(t, o), ms: paso });
    return out;
  }
  function cuadroCuenta(quedan, total, col, icono, etiqueta) {
    const f = nuevo();
    if (icono) icono(f);
    const x0 = icono ? 13 : 0, w = W - x0;
    if (etiqueta) centrado(f, etiqueta, 4, col, 1, 1, 1, x0, w);
    else if (quedan >= 3600) centrado(f, hms(quedan), 0, col, 1, 2, 1, x0, w);
    else centrado(f, hms(quedan), 0, col, 2, 2, 1, x0, w);
    const n = Math.round(W * quedan / total);
    for (let x = 0; x < W; x++) pix(f, x, 15, x < n ? col : 1053720);
    return f;
  }
  var ICONOS = {
    estudio: (f) => sprite(f, TOMATE, PAL_TOMATE, 0, 0),
    descanso: (f) => sprite(f, TAZA, PAL_TAZA, 0, 1),
    largo: (f) => sprite(f, TAZA, { ...PAL_TAZA, c: 4245759 }, 0, 1),
    arena: (n) => (f) => {
      sprite(f, RELOJ_ARENA, { b: 14207136, a: 16760896 }, 1, 1);
      if (n % 2) pix(f, 5, 6, 16760896);
    }
  };
  function puntos(f, hechos, total, col) {
    for (let i = 0; i < total; i++) rect(f, 1 + i * 3, 13, 2, 1, i < hechos ? col : 3160128);
  }
  function pomodoro(o) {
    const fases = [];
    const n = o.largo ? o.ciclos : 1;
    for (let i = 0; i < n; i++) {
      fases.push({ tipo: "estudio", s: o.estudio * 60, col: o.colEstudio, txt: "ESTUDIO", ciclo: i });
      fases.push(i === n - 1 && o.largo ? { tipo: "largo", s: o.largoMin * 60, col: o.colLargo, txt: "DESCANSO", ciclo: i + 1 } : { tipo: "descanso", s: o.descanso * 60, col: o.colDescanso, txt: "DESCANSO", ciclo: i + 1 });
    }
    const out = [];
    for (const fa of fases)
      for (let q = fa.s; q > 0; q--) {
        const f = cuadroCuenta(q, fa.s, fa.col, ICONOS[fa.tipo], fa.s - q < 2 ? fa.txt : null);
        if (n > 1) puntos(f, fa.ciclo, n, fa.col);
        out.push({ f, ms: 1e3 });
      }
    return out;
  }
  function final(col) {
    const a = nuevo(), b = nuevo();
    for (const f of [a, b]) ICONOS.arena(0)(f);
    centrado(a, "\xA1FIN!", 1, col, 2, 2, 1, 13, 51);
    const out = [];
    for (let i = 0; i < 60; i++) out.push({ f: i % 2 ? b : a, ms: 1e3 });
    for (let i = 0; i < 60; i++) out.push({ f: a, ms: 6e4 });
    return out;
  }
  function temporizador(s, total, col) {
    const out = [];
    for (let q = s; q > 0; q--) out.push({ f: cuadroCuenta(q, total, col, ICONOS.arena(q)), ms: 1e3 });
    return out.concat(final(col));
  }
  function cronometro(max, col) {
    const out = [];
    for (let q = 0; q <= max; q++) {
      const f = nuevo();
      ICONOS.arena(q)(f);
      centrado(f, hms(q), 0, col, q >= 3600 ? 1 : 2, 2, 1, 13, 51);
      out.push({ f, ms: 1e3 });
    }
    return out;
  }
  function tipoTiempo(c) {
    return c <= 1 ? "sol" : c === 2 ? "claros" : c === 3 ? "nubes" : c <= 48 ? "niebla" : c >= 71 && c <= 77 || c === 85 || c === 86 ? "nieve" : c >= 95 ? "tormenta" : c <= 57 ? "llovizna" : "lluvia";
  }
  var NOMBRE = { sol: "SOL", claros: "CLAROS", nubes: "NUBES", niebla: "NIEBLA", nieve: "NIEVE", tormenta: "TORMENTA", llovizna: "LLOVIZNA", lluvia: "LLUVIA" };
  function nube(f, x, y, c1, c2) {
    disco(f, x + 4, y + 4, 3, c2);
    disco(f, x + 8, y + 3, 4, c1);
    disco(f, x + 11, y + 5, 2, c1);
    rect(f, x + 2, y + 5, 11, 3, c1);
    for (let i = 3; i < 12; i++) pix(f, x + i, y + 8, c2);
  }
  function iconoTiempo(f, tipo, dia, n, x = 0, y = 0) {
    const sol = (cx, cy, r) => {
      if (!dia) {
        disco(f, cx, cy, r, 15790288);
        disco(f, cx + 2, cy - 1, r - 1, 0);
        for (const [sx, sy, k] of [[cx - 5, cy - 4, 0], [cx + 4, cy + 4, 2], [cx + 5, cy - 5, 1]]) if ((n + k) % 3) pix(f, sx, sy, 16777215);
        return;
      }
      disco(f, cx, cy, r, 16760832);
      disco(f, cx - 1, cy - 1, r - 2, 16769120);
      for (let k = 0; k < 8; k++) {
        const a = k / 8 * Math.PI * 2 + n % 4 * Math.PI / 16, r1 = r + 2, r2 = r + 3 + k % 2;
        linea(f, Math.round(cx + Math.cos(a) * r1), Math.round(cy + Math.sin(a) * r1), Math.round(cx + Math.cos(a) * r2), Math.round(cy + Math.sin(a) * r2), 16747008);
      }
    };
    const gris = 12109008, grisO = 7109256;
    if (tipo === "sol") sol(x + 7, y + 7, 3);
    else if (tipo === "claros") {
      sol(x + 10, y + 5, 2);
      nube(f, x + (n % 4 < 2 ? 0 : 1), y + 6, gris, grisO);
    } else if (tipo === "nubes") {
      nube(f, x + 3 + (n % 4 < 2 ? 0 : 1), y + 1, grisO, 4871780);
      nube(f, x + (n % 4 < 2 ? 1 : 0), y + 5, gris, grisO);
    } else if (tipo === "niebla") for (let j = 0; j < 5; j++) for (let i = 0; i < 13; i++) {
      if ((i + j * 2 + n) % 7 < 5) pix(f, x + 1 + i, y + 3 + j * 2 + (j > 2 ? 1 : 0), j % 2 ? grisO : gris);
    }
    else {
      nube(f, x, y + 1, tipo === "tormenta" ? grisO : gris, tipo === "tormenta" ? 3818576 : grisO);
      const gotas = [[2, 0], [5, 2], [8, 1], [11, 3], [4, 4], [10, 5]];
      for (const [gx, o] of gotas) {
        const gy = y + 10 + (o + n) % 6;
        if (gy > y + 15) continue;
        if (tipo === "nieve") pix(f, x + gx + (n + o) % 2, gy, 16777215);
        else if (tipo === "llovizna") {
          if (o % 2 === 0) pix(f, x + gx, gy, 6332671);
        } else {
          pix(f, x + gx, gy, 4227327);
          pix(f, x + gx - 1, gy + 1, 2117840);
        }
      }
      if (tipo === "tormenta" && n % 4 < 2) for (const [bx, by] of [[8, 9], [7, 10], [6, 11], [7, 11], [8, 11], [7, 12], [6, 13], [5, 14]]) pix(f, x + bx, y + by, 16769024);
    }
  }
  function iconoMini(f, tipo, dia, x, y) {
    const g = 12109008;
    if (tipo === "sol") {
      disco(f, x + 3, y + 3, 2, dia ? 16760832 : 15790288);
      if (!dia) disco(f, x + 4, y + 2, 1, 0);
    } else if (tipo === "claros") {
      disco(f, x + 4, y + 2, 1, dia ? 16760832 : 15790288);
      rect(f, x + 1, y + 4, 6, 2, g);
      pix(f, x + 2, y + 3, g);
      pix(f, x + 3, y + 3, g);
    } else if (tipo === "nubes" || tipo === "niebla") {
      rect(f, x, y + 3, 7, 3, g);
      rect(f, x + 2, y + 1, 3, 2, g);
    } else {
      rect(f, x, y + 1, 7, 3, 9083048);
      rect(f, x + 2, y, 3, 1, 9083048);
      const c = tipo === "nieve" ? 16777215 : tipo === "tormenta" ? 16769024 : 4227327;
      pix(f, x + 1, y + 5, c);
      pix(f, x + 3, y + 6, c);
      pix(f, x + 5, y + 5, c);
    }
  }
  function tiempo(d, o = {}) {
    var _a2;
    const out = [], t = tipoTiempo(d.code), escena = (ms, pinta) => {
      for (let n = 0; n < ms / 250; n++) {
        const f = nuevo();
        pinta(f, n);
        out.push({ f, ms: 250 });
      }
    };
    const grado = (v) => Math.round(v) + "\xB0";
    escena(5e3, (f, n) => {
      iconoTiempo(f, t, d.dia, n);
      centrado(f, grado(d.temp), 1, colorTemp(d.temp), 2, 2, 1, 17, 47);
    });
    escena(3e3, (f, n) => {
      iconoTiempo(f, t, d.dia, n);
      centrado(f, NOMBRE[t], 0, 13687008, 1, 1, 1, 17, 47);
      centrado(f, grado(d.max) + " " + grado(d.min), 9, (x) => x < 17 + 23 ? colorTemp(d.max) : colorTemp(d.min), 1, 1, 1, 17, 47);
    });
    if ((_a2 = d.horas) == null ? void 0 : _a2.length) escena(4e3, (f) => {
      d.horas.slice(0, 3).forEach((h, i) => {
        const x = i * 22;
        iconoMini(f, tipoTiempo(h.code), h.dia, x, 0);
        texto(f, String(h.hora), x + 9, 0, 8951976);
        centrado(f, grado(h.temp), 9, colorTemp(h.temp), 1, 1, 1, x, 21);
      });
    });
    if (d.manana) escena(4e3, (f, n) => {
      iconoTiempo(f, tipoTiempo(d.manana.code), true, n);
      centrado(f, "MA\xD1ANA", 2, 13687008, 1, 1, 1, 17, 47);
      centrado(f, grado(d.manana.max) + " " + grado(d.manana.min), 9, (x) => x < 40 ? colorTemp(d.manana.max) : colorTemp(d.manana.min), 1, 1, 1, 17, 47);
    });
    if (o.extra) escena(3e3, (f) => {
      centrado(f, "HUM " + Math.round(d.hum) + "%", 0, 6336767);
      centrado(f, "VIENTO " + Math.round(d.viento), 9, 10543296);
    });
    return out;
  }
  function textoAnim(o) {
    const s = o.txt || " ", sx = o.grande ? 2 : 1, y = o.grande ? 1 : 4, w = anchoTexto(s, sx, sx);
    const fondo = o.fondo || 0, ms = Math.round(140 - o.velocidad * 12);
    const col = (k) => o.color === "arcoiris" ? (x) => hsv(x * 6 + k * 8) : o.color === "degradado" ? (x) => mezcla(o.c1, o.c2, Math.min(1, Math.max(0, (x - k) / 64))) : o.color;
    const dibuja = (x, k, txt = s) => {
      const f = nuevo(fondo);
      texto(f, txt, x, y, col(k), sx, sx, sx);
      return f;
    };
    const anim = o.color === "arcoiris";
    if (o.efecto === "desplazar" || o.efecto === "fijo" && w > W) {
      const out = [];
      for (let x = W, k = 0; x >= -w; x--, k++) out.push({ f: dibuja(x, anim ? k : 0), ms });
      return out;
    }
    const x0 = Math.floor((W - w) / 2);
    if (o.efecto === "parpadeo") return [{ f: dibuja(x0, 0), ms: 600 }, { f: nuevo(fondo), ms: 300 }];
    if (o.efecto === "escribir") {
      const out = [], letras = [...s];
      for (let i = 1; i <= letras.length; i++) out.push({ f: dibuja(x0, 0, letras.slice(0, i).join("")), ms: ms * 3 });
      out.push({ f: dibuja(x0, 0), ms: 2500 }, { f: nuevo(fondo), ms: 400 });
      return out;
    }
    if (anim) return Array.from({ length: 30 }, (_, k) => ({ f: dibuja(x0, k * 2), ms: 80 }));
    return [{ f: dibuja(x0, 0), ms: 1e3 }];
  }
  var PALETAS = {
    arcoiris: (x, y) => hsv(x * 5.5),
    fuego: (x, y) => mezcla(16715776, 16769088, Math.min(1, (15 - y) / 13)),
    hielo: (x, y) => mezcla(1061119, 12646655, Math.min(1, (15 - y) / 14)),
    neon: (x, y) => mezcla(16720048, 2154751, x / 63),
    bosque: (x, y) => mezcla(1089600, 13696832, Math.min(1, (15 - y) / 14))
  };
  var NOMBRES_PALETAS = Object.keys(PALETAS);
  var picos = [];
  function visual(b, estilo, paleta, t = 0) {
    const f = nuevo(), n = b.length, ancho = W / n, pal = PALETAS[paleta] || PALETAS.arcoiris;
    const col = (x, y) => pal(x, y, t);
    for (let i = 0; i < n; i++) {
      const x0 = Math.round(i * ancho), x1 = Math.round((i + 1) * ancho) - (ancho >= 3 ? 1 : 0);
      if (estilo === "espejo") {
        const h = Math.round(b[i] * 8);
        for (let x = x0; x < x1; x++) for (let k = 0; k < h; k++) {
          pix(f, x, 7 - k, col(x, 15 - k * 2));
          pix(f, x, 8 + k, atenua(col(x, 15 - k * 2), 0.55));
        }
      } else if (estilo === "puntos") {
        const h = Math.round(b[i] * 16);
        for (let x = x0; x < x1; x++) for (let y = 16 - h; y < 16; y++) if (y % 2 === 1) pix(f, x, y, col(x, y));
      } else if (estilo === "ondas") {
        const y = Math.round(15 - b[i] * 15), yn = i + 1 < n ? Math.round(15 - b[i + 1] * 15) : y;
        linea(f, x0, y, Math.round((i + 1) * ancho), yn, col(x0, y));
        for (let x = x0; x < x1 + 1; x++) for (let yy = y + 1; yy < 16; yy++) if (!f[yy * W + x]) pix(f, x, yy, atenua(col(x, yy), 0.18));
      } else {
        const h = Math.round(b[i] * 16);
        for (let x = x0; x < x1; x++) for (let y = 16 - h; y < 16; y++) pix(f, x, y, col(x, y));
        if (estilo === "picos") {
          picos[i] = Math.max(h, (picos[i] || 0) - 0.6);
          const py = 15 - Math.floor(picos[i]);
          if (picos[i] >= 1) for (let x = x0; x < x1; x++) pix(f, x, Math.max(0, py), 16777215);
        }
      }
    }
    return f;
  }
  function marcador(m) {
    const f = nuevo();
    texto(f, m.n1.slice(0, 3).toUpperCase(), 0, 4, m.c1);
    const n2 = m.n2.slice(0, 3).toUpperCase();
    texto(f, n2, W - anchoTexto(n2), 4, m.c2);
    rect(f, 0, 14, 17, 2, m.c1);
    rect(f, W - 17, 14, 17, 2, m.c2);
    const s1 = String(m.p1), s2 = String(m.p2);
    texto(f, s1, 30 - anchoTexto(s1, 1, 1), 1, 16777215, 1, 2);
    pix(f, 31, 7, 8425632);
    pix(f, 32, 7, 8425632);
    texto(f, s2, 34, 1, 16777215, 1, 2);
    return f;
  }

  // src/audio.js
  init_dist();
  var AudioViz = registerPlugin("AudioViz");
  var hayAudioDelMovil = () => Capacitor.isNativePlatform();
  var Fuente = class {
    constructor(tipo) {
      this.tipo = tipo;
      this.max = 1e-3;
      this.suave = null;
    }
    async abrir() {
      if (this.tipo === "movil") {
        const r = await AudioViz.start();
        this.fs = r && r.samplingRate || 44100;
      } else {
        this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
        this.ctx = new AudioContext();
        this.an = this.ctx.createAnalyser();
        this.an.fftSize = 2048;
        this.an.smoothingTimeConstant = 0;
        this.ctx.createMediaStreamSource(this.stream).connect(this.an);
        this.fs = this.ctx.sampleRate;
        this.db = new Float32Array(this.an.frequencyBinCount);
      }
    }
    async cerrar() {
      var _a2, _b2;
      if (this.tipo === "movil") await AudioViz.stop().catch(() => {
      });
      else {
        (_a2 = this.stream) == null ? void 0 : _a2.getTracks().forEach((t) => t.stop());
        await ((_b2 = this.ctx) == null ? void 0 : _b2.close().catch(() => {
        }));
      }
    }
    /** Magnitudes lineales por frecuencia (de 0 a fs/2). */
    async espectro() {
      if (this.tipo === "movil") {
        const r = await AudioViz.read();
        return r.mag || [];
      }
      this.an.getFloatFrequencyData(this.db);
      return Array.from(this.db, (d) => isFinite(d) ? Math.pow(10, d / 20) : 0);
    }
    /** n bandas en escala logarítmica (60 Hz–14 kHz), con ganancia automática y caída suave. */
    async bandas(n, sensibilidad = 1) {
      const mag = await this.espectro(), bins = mag.length;
      if (!bins) return new Array(n).fill(0);
      const hz = this.fs / 2 / bins, lo = 60, hi = Math.min(14e3, this.fs / 2), out = [];
      for (let i = 0; i < n; i++) {
        const f0 = lo * Math.pow(hi / lo, i / n), f1 = lo * Math.pow(hi / lo, (i + 1) / n);
        let a = Math.max(1, Math.floor(f0 / hz)), b = Math.max(a + 1, Math.ceil(f1 / hz)), v = 0;
        for (let k = a; k < b && k < bins; k++) v = Math.max(v, mag[k]);
        out.push(v * (1 + i / n * 1.5));
      }
      const pico = Math.max(...out);
      this.max = Math.max(pico, this.max * 0.985, this.tipo === "movil" ? 60 : 3e-3);
      const res = out.map((v) => Math.min(1, Math.pow(v / this.max, 0.75) * sensibilidad));
      if (!this.suave || this.suave.length !== n) this.suave = res.slice();
      this.suave = this.suave.map((s, i) => res[i] > s ? res[i] : s * 0.72 + res[i] * 0.28);
      return this.suave;
    }
  };

  // src/app.js
  var $ = (s, r = document) => r.querySelector(s);
  var $$ = (s, r = document) => [...r.querySelectorAll(s)];
  var sleep2 = (ms) => new Promise((r) => setTimeout(r, ms));
  var nativo2 = Capacitor.isNativePlatform();
  var DEF = {
    "reloj.estilo": "grande",
    "reloj.color": C.celeste,
    "reloj.color2": C.amarillo,
    "reloj.h12": false,
    "reloj.horas": "6",
    "pomo.estudio": 25,
    "pomo.descanso": 5,
    "pomo.largo": false,
    "pomo.ciclos": 4,
    "pomo.largoMin": 15,
    "pomo.colEstudio": C.rojo,
    "pomo.colDescanso": C.verde,
    "temp.modo": "duracion",
    "temp.h": 0,
    "temp.m": 10,
    "temp.s": 0,
    "temp.desde": "",
    "temp.hasta": "",
    "temp.color": C.celeste,
    "tiempo.ciudad": "Girona",
    "tiempo.extra": true,
    "tiempo.auto": true,
    "musica.fuente": hayAudioDelMovil() ? "movil" : "mic",
    "musica.estilo": "picos",
    "musica.paleta": "arcoiris",
    "musica.bandas": "21",
    "musica.sens": 1,
    "texto.txt": "\xA1Hola! \u2764",
    "texto.efecto": "desplazar",
    "texto.color": "arcoiris",
    "texto.fondo": 0,
    "texto.grande": false,
    "texto.velocidad": 6,
    "imagen.ajuste": "rellenar",
    "imagen.pos": 0.5,
    "imagen.viveza": 1.2,
    "marc.n1": "LOC",
    "marc.n2": "VIS",
    "marc.c1": C.rojo,
    "marc.c2": C.azul,
    "marc.p1": 0,
    "marc.p2": 0,
    "ajuste.brillo": 80,
    "ajuste.girar": false,
    "ajuste.tema": "#ff4d3a"
  };
  var cfg = new Proxy({}, {
    get: (_, k) => {
      const v = localStorage.getItem("cfg." + k);
      return v === null ? DEF[k] : JSON.parse(v);
    },
    set: (_, k, v) => {
      localStorage.setItem("cfg." + k, JSON.stringify(v));
      cambio(k);
      return true;
    }
  });
  var oyentes = [];
  function cambio(k) {
    for (const fn of oyentes) fn(k);
    condiciones();
  }
  var PRESETS = [C.rojo, C.naranja, C.amarillo, C.verde, C.menta, C.celeste, C.azul, C.morado, C.rosa, C.blanco];
  var OSCUROS = [0, 4160, 3145736, 10256, 2097208, 3153920];
  function enlazar() {
    for (const el of $$("[data-k]")) {
      const k = el.dataset.k;
      if (el.classList.contains("seg")) {
        const pinta = () => $$("button", el).forEach((b) => b.classList.toggle("on", String(cfg[k]) === b.dataset.v));
        $$("button", el).forEach((b) => b.onclick = () => {
          cfg[k] = b.dataset.v;
        });
        oyentes.push((kk) => kk === k && pinta());
        pinta();
      } else if (el.classList.contains("colores")) {
        const lista = el.hasAttribute("data-oscuros") ? OSCUROS : PRESETS;
        const extra = [...el.hasAttribute("data-arcoiris") ? ["arcoiris"] : [], ...el.hasAttribute("data-degradado") ? ["degradado"] : []];
        for (const c of [...extra, ...lista]) {
          const b = document.createElement("button");
          b.dataset.v = c;
          if (c === "arcoiris") {
            b.className = "arco";
            b.title = "Arco\xEDris";
          } else if (c === "degradado") {
            b.className = "degr";
            b.title = "Degradado";
          } else b.style.background = hex(c);
          b.onclick = () => {
            cfg[k] = c;
          };
          el.append(b);
        }
        const lab = document.createElement("label");
        lab.textContent = "\uFF0B";
        lab.title = "Otro color";
        const inp = document.createElement("input");
        inp.type = "color";
        inp.oninput = () => {
          cfg[k] = deHex(inp.value);
        };
        lab.append(inp);
        el.append(lab);
        const pinta = () => {
          let marcado = false;
          for (const b of $$("button", el)) {
            const on = String(cfg[k]) === b.dataset.v;
            b.classList.toggle("on", on);
            marcado ||= on;
          }
          lab.classList.toggle("on", !marcado);
          if (!marcado && typeof cfg[k] === "number") {
            lab.style.background = hex(cfg[k]);
            inp.value = hex(cfg[k]);
          }
        };
        oyentes.push((kk) => kk === k && pinta());
        pinta();
      } else if (el.type === "checkbox") {
        el.checked = cfg[k];
        el.onchange = () => cfg[k] = el.checked;
        oyentes.push((kk) => kk === k && (el.checked = cfg[k]));
      } else {
        const num = el.type === "number" || el.type === "range";
        el.value = cfg[k];
        el.oninput = () => {
          if (num && el.value === "") return;
          cfg[k] = num ? +el.value : el.value;
        };
        oyentes.push((kk) => kk === k && document.activeElement !== el && (el.value = cfg[k]));
      }
    }
  }
  function condiciones() {
    for (const el of $$("[data-si]")) {
      const [k, v] = el.dataset.si.split("=");
      el.hidden = String(cfg[k]) !== v;
    }
  }
  var led = $("#led");
  var lctx = led.getContext("2d");
  var peq = document.createElement("canvas");
  peq.width = W;
  peq.height = H;
  var pctx = peq.getContext("2d");
  var animFrames = null;
  var animT0 = 0;
  var animUlt = -1;
  var animTotal = 0;
  function dibujaLed(f) {
    const dpr = devicePixelRatio || 1, cw = Math.round(led.clientWidth * dpr), ch = Math.round(cw / 4);
    if (led.width !== cw) {
      led.width = cw;
      led.height = ch;
    }
    const img2 = pctx.createImageData(W, H);
    for (let i = 0; i < W * H; i++) {
      const c = f[i];
      img2.data[i * 4] = c >> 16 & 255;
      img2.data[i * 4 + 1] = c >> 8 & 255;
      img2.data[i * 4 + 2] = c & 255;
      img2.data[i * 4 + 3] = 255;
    }
    pctx.putImageData(img2, 0, 0);
    const s = cw / W;
    lctx.fillStyle = "#050608";
    lctx.fillRect(0, 0, cw, ch);
    lctx.save();
    lctx.filter = `blur(${s * 0.9}px)`;
    lctx.globalAlpha = 0.55;
    lctx.imageSmoothingEnabled = true;
    lctx.drawImage(peq, 0, 0, cw, ch);
    lctx.restore();
    const r = s * 0.38;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const c = f[y * W + x];
      lctx.fillStyle = c ? hex(c) : "#161a21";
      lctx.beginPath();
      lctx.arc((x + 0.5) * s, (y + 0.5) * s, r, 0, 7);
      lctx.fill();
    }
  }
  function previa(frames) {
    animFrames = frames;
    animT0 = performance.now();
    animUlt = -1;
    animTotal = frames.reduce((n, x) => n + x.ms, 0);
  }
  function mostrar(f) {
    animFrames = null;
    dibujaLed(f);
  }
  (function bucle() {
    if (animFrames == null ? void 0 : animFrames.length) {
      let t = (performance.now() - animT0) % animTotal, i = 0;
      while (i < animFrames.length - 1 && t >= animFrames[i].ms) t -= animFrames[i++].ms;
      if (i !== animUlt) {
        animUlt = i;
        dibujaLed(animFrames[i].f);
      }
    }
    requestAnimationFrame(bucle);
  })();
  addEventListener("resize", () => {
    animUlt = -1;
  });
  function estado(t, tipo = "") {
    const e = $("#estado");
    e.textContent = t;
    e.className = "estado " + tipo;
  }
  var progreso = (p) => $("#progreso").style.width = Math.round(p * 100) + "%";
  var registro = [];
  panel.addEventListener("log", (e) => {
    registro.push((/* @__PURE__ */ new Date()).toLocaleTimeString() + "  " + e.detail);
    if (registro.length > 200) registro.shift();
    $("#registro").textContent = registro.join("\n");
  });
  panel.addEventListener("estado", pintaChip);
  function pintaChip(busy = false) {
    const ch = $("#chip");
    ch.classList.toggle("on", panel.conectado);
    ch.classList.toggle("busy", busy === true);
    $("span", ch).textContent = busy === true ? "Conectando\u2026" : panel.conectado ? panel.nombre.replace("LED_BLE_", "LED ") : panel.id ? "Desconectada" : "Sin pantalla";
    $("#infoPanel").textContent = panel.id ? `${panel.nombre}${panel.tam ? " \xB7 " + panel.tam : ""} \xB7 ${panel.conectado ? "conectada" : "desconectada"}` : "A\xFAn no has elegido ninguna pantalla.";
    $("#btnConectar").textContent = panel.conectado ? "Desconectar" : "Conectar";
  }
  function mensajeError(e) {
    const m = String((e == null ? void 0 : e.message) || e);
    if (/cancel|chooser|User cancelled|no device selected/i.test(m)) return "No se eligi\xF3 ninguna pantalla.";
    if (/not supported|bluetooth.*(unavailable|not available)|Web Bluetooth/i.test(m)) return "Aqu\xED no hay Bluetooth: usa la app o Chrome en Android.";
    if (/disabled|turned off|apagado/i.test(m)) return "Enciende el Bluetooth del m\xF3vil.";
    if (/permission|denied/i.test(m)) return "Falta permiso de Bluetooth (dispositivos cercanos) para la app.";
    if (/Characteristic not found|not connected|Disconnected/i.test(m)) return "Se perdi\xF3 la conexi\xF3n con la pantalla. Vuelve a tocar para conectar.";
    return "Error: " + m;
  }
  async function conectar() {
    if (panel.conectado) return;
    pintaChip(true);
    try {
      await panel.enCola(() => panel.conectar());
    } finally {
      pintaChip();
    }
  }
  $("#chip").onclick = () => panel.conectado ? ir("ajustes") : conectar().catch((e) => estado(mensajeError(e), "error"));
  var ocupado = false;
  var tareaAuto = null;
  var despierto = (on) => KeepAwake[on ? "keepAwake" : "allowSleep"]().catch(() => {
  });
  function programar(fn, ms) {
    clearInterval(tareaAuto);
    tareaAuto = fn ? setInterval(fn, ms) : null;
  }
  var girar = (frames) => cfg["ajuste.girar"] ? frames.map((x) => ({ f: girar180(x.f), ms: x.ms })) : frames;
  async function enviar(crear, textoOk, { silencioso = false } = {}) {
    if (ocupado) return false;
    ocupado = true;
    if (musicaOn) await pararMusica(false);
    try {
      await conectar();
      if (!silencioso) estado("Preparando\u2026");
      await sleep2(20);
      const frames = await crear();
      if (!frames) return false;
      previa(frames);
      const bytes = gif(girar(frames));
      estado(`Enviando ${(bytes.length / 1024).toFixed(0)} KB\u2026`);
      despierto(true);
      const ok = await panel.enviarGif(bytes, progreso);
      estado(ok ? textoOk : "Enviado, pero la pantalla no lo confirm\xF3. Si no ha cambiado, vuelve a probar.", ok ? "ok" : "");
      return ok;
    } catch (e) {
      estado(mensajeError(e), "error");
      return false;
    } finally {
      ocupado = false;
      progreso(0);
      despierto(false);
    }
  }
  var acciones = {
    async reloj() {
      const o = { estilo: cfg["reloj.estilo"], color: cfg["reloj.color"], color2: cfg["reloj.color2"], h12: cfg["reloj.h12"], retraso: 4e3 };
      const horas = o.estilo === "segundos" ? Math.min(2, +cfg["reloj.horas"]) : +cfg["reloj.horas"];
      const mandar = (sil) => enviar(() => reloj(o, horas), "Reloj puesto para las pr\xF3ximas " + horas + " h.", { silencioso: sil });
      if (await mandar(false)) programar(() => !document.hidden && mandar(true), 36e5);
    },
    pomodoro() {
      programar(null);
      const n = (k, a, b) => Math.min(b, Math.max(a, Math.round(+cfg[k] || a)));
      const o = {
        estudio: n("pomo.estudio", 1, 90),
        descanso: n("pomo.descanso", 1, 30),
        largo: cfg["pomo.largo"],
        ciclos: n("pomo.ciclos", 2, 4),
        largoMin: n("pomo.largoMin", 5, 30),
        colEstudio: cfg["pomo.colEstudio"],
        colDescanso: cfg["pomo.colDescanso"],
        colLargo: C.celeste
      };
      return enviar(() => pomodoro(o), "Pomodoro en marcha, se repite solo. Ya puedes bloquear el m\xF3vil.");
    },
    temporizador() {
      programar(null);
      const col = cfg["temp.color"], modo = cfg["temp.modo"];
      if (modo === "crono") return enviar(() => cronometro(7200, col), "Cron\xF3metro en marcha.");
      if (modo === "duracion") {
        const s = Math.min(7200, (+cfg["temp.h"] || 0) * 3600 + (+cfg["temp.m"] || 0) * 60 + (+cfg["temp.s"] || 0));
        if (!s) return estado("Pon un tiempo mayor que cero.", "error");
        return enviar(() => temporizador(s, s, col), "Cuenta atr\xE1s en marcha. Ya puedes bloquear el m\xF3vil.");
      }
      if (!cfg["temp.hasta"]) return estado("Elige la hora final.", "error");
      const hoy = (v) => {
        const [h, m] = v.split(":");
        const d = /* @__PURE__ */ new Date();
        d.setHours(+h, +m, 0, 0);
        return d;
      };
      const ahora = /* @__PURE__ */ new Date(), a = cfg["temp.desde"] ? hoy(cfg["temp.desde"]) : ahora, b = hoy(cfg["temp.hasta"]);
      if (b <= a) b.setDate(b.getDate() + 1);
      if (a > ahora) return estado("La hora de inicio todav\xEDa no ha llegado.", "error");
      return enviar(() => {
        const s = Math.round((b - Date.now()) / 1e3) - 4;
        if (s < 1 || s > 7200) {
          estado("Tienen que quedar como mucho 2 horas.", "error");
          return null;
        }
        return temporizador(s, Math.round((b - a) / 1e3), col);
      }, "Mostrando lo que queda hasta las " + cfg["temp.hasta"] + ".");
    },
    async tiempo() {
      const mandar = (sil) => enviar(async () => tiempo(await leerTiempo(), { extra: cfg["tiempo.extra"] }), "El tiempo, enviado.", { silencioso: sil });
      if (await mandar(false) && cfg["tiempo.auto"]) programar(() => !document.hidden && mandar(true), 30 * 6e4);
      else programar(null);
    },
    texto() {
      programar(null);
      const t = cfg["texto.txt"].trim();
      if (!t) return estado("Escribe algo.", "error");
      guardaReciente(t);
      return enviar(() => textoAnim({ txt: t, color: cfg["texto.color"], c1: C.rosa, c2: C.celeste, fondo: cfg["texto.fondo"], efecto: cfg["texto.efecto"], grande: cfg["texto.grande"], velocidad: +cfg["texto.velocidad"] }), "Texto enviado.");
    },
    dibujo() {
      programar(null);
      return enviar(() => dib.frames.map((f) => ({ f: copia(f), ms: Math.round(1e3 / +$("#fpsDibujo").value) })), "Dibujo enviado.");
    },
    imagen() {
      programar(null);
      if (!img.fuente.length) return estado("Primero elige una imagen.", "error");
      return enviar(() => imagenFrames(), "Imagen enviada.");
    },
    musica() {
      musicaOn ? pararMusica(true) : empezarMusica();
    }
  };
  $$("[data-accion]").forEach((b) => b.onclick = () => acciones[b.dataset.accion]());
  var coords = null;
  $("#gps").onclick = () => {
    if (!navigator.geolocation) return estado("Sin ubicaci\xF3n disponible.", "error");
    estado("Buscando tu ubicaci\xF3n\u2026");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        coords = { la: p.coords.latitude, lo: p.coords.longitude };
        cfg["tiempo.ciudad"] = "\u{1F4CD} Mi ubicaci\xF3n";
        estado("Ubicaci\xF3n lista.");
      },
      () => estado("No he podido saber tu ubicaci\xF3n.", "error"),
      { timeout: 15e3, maximumAge: 6e5 }
    );
  };
  async function json(u) {
    const r = await fetch(u);
    if (!r.ok) throw new Error("el servicio del tiempo no responde");
    return r.json();
  }
  async function leerTiempo() {
    let la, lo, nombre;
    if (cfg["tiempo.ciudad"].startsWith("\u{1F4CD}") && coords) ({ la, lo } = coords), nombre = "tu ubicaci\xF3n";
    else {
      const g = await json("https://geocoding-api.open-meteo.com/v1/search?count=1&language=es&name=" + encodeURIComponent(cfg["tiempo.ciudad"].replace("\u{1F4CD} Mi ubicaci\xF3n", "")));
      if (!g.results) throw new Error("no encuentro esa ciudad");
      ({ latitude: la, longitude: lo, name: nombre } = g.results[0]);
      nombre += ", " + (g.results[0].admin1 || g.results[0].country || "");
    }
    $("#lugar").textContent = "Usando: " + nombre;
    const m = await json(`https://api.open-meteo.com/v1/forecast?latitude=${la}&longitude=${lo}&current=temperature_2m,weather_code,is_day,relative_humidity_2m,wind_speed_10m&hourly=temperature_2m,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min,weather_code&timezone=auto&forecast_days=2`);
    const ahora = m.current.time.slice(0, 13), i0 = Math.max(0, m.hourly.time.findIndex((t) => t.slice(0, 13) === ahora));
    const horas = [3, 6, 9].map((d) => i0 + d).filter((i) => i < m.hourly.time.length).map((i) => ({ hora: +m.hourly.time[i].slice(11, 13), temp: m.hourly.temperature_2m[i], code: m.hourly.weather_code[i], dia: !!m.hourly.is_day[i] }));
    return {
      temp: m.current.temperature_2m,
      code: m.current.weather_code,
      dia: !!m.current.is_day,
      hum: m.current.relative_humidity_2m,
      viento: m.current.wind_speed_10m,
      max: m.daily.temperature_2m_max[0],
      min: m.daily.temperature_2m_min[0],
      horas,
      manana: m.daily.time.length > 1 ? { max: m.daily.temperature_2m_max[1], min: m.daily.temperature_2m_min[1], code: m.daily.weather_code[1] } : null
    };
  }
  for (const ic of ICONOS_TEXTO) {
    const b = document.createElement("button");
    b.textContent = ic;
    b.onclick = () => {
      const ta = $("[data-k='texto.txt']"), p = ta.selectionStart ?? ta.value.length;
      ta.value = ta.value.slice(0, p) + ic + ta.value.slice(ta.selectionEnd ?? p);
      cfg["texto.txt"] = ta.value;
      ta.focus();
    };
    $("#iconosTexto").append(b);
  }
  function guardaReciente(t) {
    const r = JSON.parse(localStorage.getItem("recientes") || "[]").filter((x) => x !== t);
    r.unshift(t);
    localStorage.setItem("recientes", JSON.stringify(r.slice(0, 6)));
    pintaRecientes();
  }
  function pintaRecientes() {
    const cont = $("#recientes");
    cont.innerHTML = "";
    for (const t of JSON.parse(localStorage.getItem("recientes") || "[]")) {
      const b = document.createElement("button");
      b.textContent = t;
      b.onclick = () => {
        cfg["texto.txt"] = t;
        $("[data-k='texto.txt']").value = t;
        vistaPrevia();
      };
      cont.append(b);
    }
  }
  for (const m of [1, 3, 5, 10, 15, 20, 30, 45, 60, 90]) {
    const b = document.createElement("button");
    b.textContent = m < 60 ? m + " min" : m / 60 + " h";
    b.onclick = () => {
      cfg["temp.h"] = Math.floor(m / 60);
      cfg["temp.m"] = m % 60;
      cfg["temp.s"] = 0;
    };
    $("#atajos").append(b);
  }
  var musicaOn = false;
  var fuente = null;
  function notaFuente() {
    $("#notaFuente").textContent = cfg["musica.fuente"] === "movil" ? hayAudioDelMovil() ? "Lee la m\xFAsica de Spotify, YouTube\u2026 sin micr\xF3fono. Pide permiso de audio la primera vez." : "Solo en la app Android. Aqu\xED usa el micr\xF3fono." : "Escucha por el micr\xF3fono: pon la m\xFAsica en voz alta.";
  }
  async function empezarMusica() {
    if (ocupado) return;
    programar(null);
    const tipo = cfg["musica.fuente"] === "movil" && hayAudioDelMovil() ? "movil" : "mic";
    try {
      await conectar();
      fuente = new Fuente(tipo);
      await fuente.abrir();
    } catch (e) {
      fuente = null;
      return estado(mensajeError(e), "error");
    }
    musicaOn = true;
    despierto(true);
    $("#btnMusica").textContent = "\u25A0 Parar";
    $("#btnMusica").classList.add("parar");
    let t = 0, comprimir = true, fallos = 0, n = 0, t0 = performance.now();
    estado("Visualizador en marcha \u{1F3B5}", "ok");
    while (musicaOn) {
      try {
        const b = await fuente.bandas(+cfg["musica.bandas"], +cfg["musica.sens"]);
        const f = visual(b, cfg["musica.estilo"], cfg["musica.paleta"], t++);
        mostrar(f);
        const ok = await panel.enviarPng(await png(cfg["ajuste.girar"] ? girar180(f) : f, comprimir));
        if (ok) fallos = 0;
        else if (++fallos >= 4 && comprimir) {
          comprimir = false;
          panel.log("Paso a PNG sin comprimir");
        }
        n++;
        if (performance.now() - t0 > 2e3) {
          estado(`Visualizador en marcha \xB7 ${(n * 1e3 / (performance.now() - t0)).toFixed(1)} im\xE1genes/s`, "ok");
          n = 0;
          t0 = performance.now();
        }
        if (!panel.conectado) throw new Error("se perdi\xF3 la conexi\xF3n");
      } catch (e) {
        estado(mensajeError(e), "error");
        await pararMusica(false);
      }
    }
  }
  async function pararMusica(restaurar) {
    if (!musicaOn) return;
    musicaOn = false;
    despierto(false);
    $("#btnMusica").textContent = "\u25B6 Empezar";
    $("#btnMusica").classList.remove("parar");
    await (fuente == null ? void 0 : fuente.cerrar());
    fuente = null;
    if (restaurar && panel.ultimoGif && panel.conectado) {
      ocupado = true;
      estado("Volviendo a poner lo anterior\u2026");
      try {
        await panel.enviarGif(panel.ultimoGif, progreso);
        estado("Visualizador parado.", "ok");
      } catch {
        estado("Visualizador parado.");
      } finally {
        ocupado = false;
        progreso(0);
      }
    } else estado("Visualizador parado.");
  }
  var tMarc = null;
  function marcadorFrame() {
    return marcador({ n1: cfg["marc.n1"] || "", n2: cfg["marc.n2"] || "", c1: cfg["marc.c1"], c2: cfg["marc.c2"], p1: cfg["marc.p1"], p2: cfg["marc.p2"] });
  }
  function enviarMarcador() {
    $("#p1").textContent = cfg["marc.p1"];
    $("#p2").textContent = cfg["marc.p2"];
    const f = marcadorFrame();
    mostrar(f);
    clearTimeout(tMarc);
    tMarc = setTimeout(async () => {
      if (ocupado || musicaOn) return;
      try {
        await conectar();
        programar(null);
        await panel.enviarPng(await png(cfg["ajuste.girar"] ? girar180(f) : f));
        estado("Marcador " + cfg["marc.p1"] + " \u2013 " + cfg["marc.p2"], "ok");
      } catch (e) {
        estado(mensajeError(e), "error");
      }
    }, 120);
  }
  $$("[data-p]").forEach((b) => b.onclick = () => {
    const [k, d] = b.dataset.p.split(",");
    cfg["marc." + k] = Math.max(0, Math.min(99, cfg["marc." + k] + +d));
    enviarMarcador();
  });
  $("#marcReset").onclick = () => {
    cfg["marc.p1"] = 0;
    cfg["marc.p2"] = 0;
    enviarMarcador();
  };
  $("#marcCambiar").onclick = () => {
    const s = (a, b) => {
      const t = cfg[a];
      cfg[a] = cfg[b];
      cfg[b] = t;
    };
    s("marc.n1", "marc.n2");
    s("marc.c1", "marc.c2");
    s("marc.p1", "marc.p2");
    $$("[data-k^='marc.n']").forEach((i) => i.value = cfg[i.dataset.k]);
    enviarMarcador();
  };
  var dib = { frames: [nuevo()], i: 0, color: C.rojo, herr: "lapiz", deshacer: [], inicio: null, base: null };
  var lienzo = $("#lienzo");
  var dctx = lienzo.getContext("2d");
  function pintaLienzo(f = dib.frames[dib.i]) {
    const s = 10;
    dctx.fillStyle = "#000";
    dctx.fillRect(0, 0, 640, 160);
    if (dib.i > 0 && !dib.inicio) {
      const p = dib.frames[dib.i - 1];
      dctx.globalAlpha = 0.18;
      for (let k = 0; k < W * H; k++) if (p[k]) {
        dctx.fillStyle = hex(p[k]);
        dctx.fillRect(k % W * s, (k / W | 0) * s, s, s);
      }
      dctx.globalAlpha = 1;
    }
    for (let k = 0; k < W * H; k++) if (f[k]) {
      dctx.fillStyle = hex(f[k]);
      dctx.fillRect(k % W * s + 1, (k / W | 0) * s + 1, s - 1, s - 1);
    }
    dctx.strokeStyle = "#ffffff14";
    dctx.lineWidth = 1;
    dctx.beginPath();
    for (let x = 0; x <= W; x++) {
      dctx.moveTo(x * s + 0.5, 0);
      dctx.lineTo(x * s + 0.5, 160);
    }
    for (let y = 0; y <= H; y++) {
      dctx.moveTo(0, y * s + 0.5);
      dctx.lineTo(640, y * s + 0.5);
    }
    dctx.stroke();
    dctx.strokeStyle = "#ffffff30";
    dctx.beginPath();
    dctx.moveTo(320.5, 0);
    dctx.lineTo(320.5, 160);
    dctx.moveTo(0, 80.5);
    dctx.lineTo(640, 80.5);
    dctx.stroke();
    mostrar(f);
  }
  function pintaTira() {
    const t = $("#tira");
    t.innerHTML = "";
    dib.frames.forEach((f, i) => {
      const c = document.createElement("canvas");
      c.width = W;
      c.height = H;
      c.className = i === dib.i ? "on" : "";
      const x = c.getContext("2d"), im = x.createImageData(W, H);
      f.forEach((v, k) => im.data.set([v >> 16 & 255, v >> 8 & 255, v & 255, 255], k * 4));
      x.putImageData(im, 0, 0);
      c.onclick = () => {
        if (dib.i === i && dib.frames.length > 1 && confirm("\xBFBorrar este cuadro?")) {
          dib.frames.splice(i, 1);
          dib.i = Math.max(0, i - 1);
        } else dib.i = i;
        dib.deshacer = [];
        pintaTira();
        pintaLienzo();
      };
      t.append(c);
    });
    $("#velDibujo").hidden = dib.frames.length < 2;
  }
  function celda(e) {
    const r = lienzo.getBoundingClientRect();
    return [Math.floor((e.clientX - r.left) / r.width * W), Math.floor((e.clientY - r.top) / r.height * H)];
  }
  function relleno(f, x, y, c) {
    const obj = f[y * W + x];
    if (obj === c) return;
    const pila = [[x, y]];
    while (pila.length) {
      const [a, b] = pila.pop();
      if (a < 0 || b < 0 || a >= W || b >= H || f[b * W + a] !== obj) continue;
      f[b * W + a] = c;
      pila.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]);
    }
  }
  var ultimo = null;
  lienzo.onpointerdown = (e) => {
    lienzo.setPointerCapture(e.pointerId);
    const f = dib.frames[dib.i], [x, y] = celda(e);
    dib.deshacer.push(copia(f));
    if (dib.deshacer.length > 40) dib.deshacer.shift();
    if (dib.herr === "cubo") {
      relleno(f, x, y, dib.color);
      return pintaLienzo(), pintaTira();
    }
    if (dib.herr === "gotero") {
      dib.color = f[y * W + x];
      pintaPaleta();
      dib.herr = "lapiz";
      pintaHerr();
      return;
    }
    if (dib.herr === "linea") {
      dib.inicio = [x, y];
      dib.base = copia(f);
      return;
    }
    ultimo = [x, y];
    linea(f, x, y, x, y, dib.herr === "goma" ? 0 : dib.color);
    pintaLienzo();
  };
  lienzo.onpointermove = (e) => {
    if (!e.buttons) return;
    const f = dib.frames[dib.i], [x, y] = celda(e);
    if (dib.herr === "linea" && dib.inicio) {
      f.set(dib.base);
      linea(f, dib.inicio[0], dib.inicio[1], x, y, dib.color);
      return pintaLienzo();
    }
    if (ultimo && (dib.herr === "lapiz" || dib.herr === "goma")) {
      linea(f, ultimo[0], ultimo[1], x, y, dib.herr === "goma" ? 0 : dib.color);
      ultimo = [x, y];
      pintaLienzo();
    }
  };
  lienzo.onpointerup = () => {
    ultimo = null;
    dib.inicio = null;
    pintaLienzo();
    pintaTira();
  };
  var PALETA_DIB = [16777215, 16722458, 16742912, 16765952, 10215424, 1630298, 3211184, 4245759, 2642175, 10109183, 16727968, 16756896, 9062938, 8030360, 3160128];
  function pintaPaleta() {
    const p = $("#paletaDibujo");
    p.innerHTML = "";
    for (const c of PALETA_DIB) {
      const b = document.createElement("button");
      b.style.background = hex(c);
      b.classList.toggle("on", c === dib.color);
      b.onclick = () => {
        dib.color = c;
        if (dib.herr === "goma") {
          dib.herr = "lapiz";
          pintaHerr();
        }
        pintaPaleta();
      };
      p.append(b);
    }
    const lab = document.createElement("label");
    lab.textContent = "\uFF0B";
    const inp = document.createElement("input");
    inp.type = "color";
    inp.value = hex(dib.color);
    inp.oninput = () => {
      dib.color = deHex(inp.value);
      lab.style.background = inp.value;
    };
    lab.append(inp);
    if (!PALETA_DIB.includes(dib.color)) {
      lab.classList.add("on");
      lab.style.background = hex(dib.color);
    }
    p.append(lab);
  }
  function pintaHerr() {
    $$("#herramienta button").forEach((b) => b.classList.toggle("on", b.dataset.v === dib.herr));
  }
  $$("#herramienta button").forEach((b) => b.onclick = () => {
    dib.herr = b.dataset.v;
    pintaHerr();
  });
  $("#deshacer").onclick = () => {
    const u = dib.deshacer.pop();
    if (u) {
      dib.frames[dib.i] = u;
      pintaLienzo();
      pintaTira();
    }
  };
  $("#borrarTodo").onclick = () => {
    dib.deshacer.push(copia(dib.frames[dib.i]));
    dib.frames[dib.i] = nuevo();
    pintaLienzo();
    pintaTira();
  };
  $("#masCuadro").onclick = () => {
    if (dib.frames.length >= 40) return;
    dib.frames.splice(dib.i + 1, 0, copia(dib.frames[dib.i]));
    dib.i++;
    dib.deshacer = [];
    pintaTira();
    pintaLienzo();
  };
  var misDibujos = () => JSON.parse(localStorage.getItem("dibujos") || "[]");
  $("#guardarDibujo").onclick = () => {
    const nombre = prompt("Nombre del dibujo:", "Dibujo " + (misDibujos().length + 1));
    if (!nombre) return;
    const l = misDibujos();
    l.unshift({ nombre, fps: +$("#fpsDibujo").value, frames: dib.frames.map((f) => Array.from(f, (c) => c.toString(36)).join(",")) });
    try {
      localStorage.setItem("dibujos", JSON.stringify(l.slice(0, 30)));
      estado("Dibujo guardado.", "ok");
    } catch {
      estado("No queda espacio para m\xE1s dibujos.", "error");
    }
    if (!$("#misDibujos").hidden) listaDibujos();
  };
  function listaDibujos() {
    const c = $("#misDibujos");
    c.innerHTML = "";
    const l = misDibujos();
    if (!l.length) c.innerHTML = "<p class='nota'>A\xFAn no has guardado ninguno.</p>";
    l.forEach((d, i) => {
      const fila = document.createElement("div"), cv = document.createElement("canvas");
      cv.width = W;
      cv.height = H;
      const frames = d.frames.map((s) => Uint32Array.from(s.split(","), (v) => parseInt(v, 36)));
      const x = cv.getContext("2d"), im = x.createImageData(W, H);
      frames[0].forEach((v, k) => im.data.set([v >> 16 & 255, v >> 8 & 255, v & 255, 255], k * 4));
      x.putImageData(im, 0, 0);
      const abrir = () => {
        dib.frames = frames;
        dib.i = 0;
        dib.deshacer = [];
        $("#fpsDibujo").value = d.fps || 5;
        pintaTira();
        pintaLienzo();
        c.hidden = true;
      };
      cv.onclick = abrir;
      const sp = document.createElement("span");
      sp.textContent = d.nombre + (frames.length > 1 ? ` \xB7 ${frames.length} cuadros` : "");
      sp.onclick = abrir;
      const del = document.createElement("button");
      del.textContent = "\u{1F5D1}\uFE0F";
      del.onclick = () => {
        if (confirm("\xBFBorrar " + d.nombre + "?")) {
          const l2 = misDibujos();
          l2.splice(i, 1);
          localStorage.setItem("dibujos", JSON.stringify(l2));
          listaDibujos();
        }
      };
      fila.append(cv, sp, del);
      c.append(fila);
    });
  }
  $("#abrirDibujo").onclick = () => {
    const c = $("#misDibujos");
    c.hidden = !c.hidden;
    if (!c.hidden) listaDibujos();
  };
  $("#misDibujos").hidden = true;
  var img = { fuente: [] };
  $("#archivo").onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    estado("Leyendo imagen\u2026");
    img.fuente = [];
    try {
      if (file.type === "image/gif" && "ImageDecoder" in window) {
        const dec = new ImageDecoder({ data: await file.arrayBuffer(), type: file.type });
        await dec.tracks.ready;
        const n = Math.min(dec.tracks.selectedTrack.frameCount, 200);
        for (let i = 0; i < n; i++) {
          const { image } = await dec.decode({ frameIndex: i });
          const bmp = await createImageBitmap(image);
          img.fuente.push({ bmp, ms: Math.max(20, (image.duration || 1e5) / 1e3) });
          image.close();
        }
      } else img.fuente.push({ bmp: await createImageBitmap(file), ms: 1e3 });
      estado(img.fuente.length > 1 ? `GIF de ${img.fuente.length} cuadros listo.` : "Imagen lista.", "ok");
      previa(imagenFrames());
    } catch (err) {
      estado("No puedo abrir esa imagen.", "error");
    }
    e.target.value = "";
  };
  function imagenFrames() {
    const cv = document.createElement("canvas");
    cv.width = W;
    cv.height = H;
    const x = cv.getContext("2d", { willReadFrequently: true });
    return img.fuente.map(({ bmp, ms }) => {
      x.fillStyle = "#000";
      x.fillRect(0, 0, W, H);
      const aj = cfg["imagen.ajuste"], pos = +cfg["imagen.pos"], v = +cfg["imagen.viveza"];
      let w = W, h = H, dx = 0, dy = 0;
      if (aj !== "estirar") {
        const k = aj === "rellenar" ? Math.max(W / bmp.width, H / bmp.height) : Math.min(W / bmp.width, H / bmp.height);
        w = bmp.width * k;
        h = bmp.height * k;
        dx = (W - w) * (aj === "rellenar" ? pos : 0.5);
        dy = (H - h) * (aj === "rellenar" ? pos : 0.5);
      }
      x.filter = `saturate(${v}) contrast(${0.9 + v * 0.15})`;
      x.imageSmoothingQuality = "high";
      x.drawImage(bmp, dx, dy, w, h);
      x.filter = "none";
      const d = x.getImageData(0, 0, W, H).data, f = nuevo();
      for (let i = 0; i < W * H; i++) {
        const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2];
        f[i] = r + g + b < 40 ? 0 : r << 16 | g << 8 | b;
      }
      return { f, ms };
    });
  }
  var TEMAS = { "\u{1F345}": "#ff4d3a", "\u{1F33F}": "#22c86a", "\u{1F30A}": "#2f9bff", "\u{1F347}": "#9b5cff", "\u{1F338}": "#ff4fa8", "\u2600\uFE0F": "#f5a300" };
  for (const [n, c] of Object.entries(TEMAS)) {
    const b = document.createElement("button");
    b.textContent = n;
    b.dataset.v = c;
    b.onclick = () => cfg["ajuste.tema"] = c;
    $("#temas").append(b);
  }
  function aplicaTema() {
    document.documentElement.style.setProperty("--acento", cfg["ajuste.tema"]);
    $$("#temas button").forEach((b) => b.classList.toggle("on", b.dataset.v === cfg["ajuste.tema"]));
  }
  var tBrillo = null;
  oyentes.push((k) => {
    if (k === "ajuste.tema") aplicaTema();
    if (k === "ajuste.brillo") {
      $("#brilloVal").textContent = cfg[k] + "%";
      clearTimeout(tBrillo);
      tBrillo = setTimeout(() => panel.brillo(cfg[k]).catch(() => {
      }), 250);
    }
    if (k === "musica.fuente") notaFuente();
    if (/^(reloj|pomo|temp|texto|imagen)\./.test(k)) vistaPreviaDiferida();
    if (/^marc\./.test(k) && actual === "marcador") enviarMarcador();
  });
  $("#btnConectar").onclick = () => panel.conectado ? (pararMusica(false), panel.desconectar()) : conectar().catch((e) => estado(mensajeError(e), "error"));
  $("#btnOlvidar").onclick = () => {
    if (confirm("\xBFOlvidar esta pantalla? La pr\xF3xima vez tendr\xE1s que elegirla de nuevo.")) panel.olvidar();
  };
  var actual = "inicio";
  for (const v of $$(".vista[data-titulo]")) {
    const cab = document.createElement("div");
    cab.className = "cabeza";
    cab.innerHTML = `<button class="atras" aria-label="Volver">\u2190</button><h2>${v.dataset.titulo}</h2>`;
    $("button", cab).onclick = () => ir("inicio");
    v.prepend(cab);
  }
  $$("[data-ir]").forEach((b) => b.onclick = () => ir(b.dataset.ir));
  function ir(v) {
    actual = v;
    $$(".vista").forEach((s) => s.classList.toggle("on", s.id === "v-" + v));
    scrollTo({ top: 0 });
    if (v === "dibujo") {
      pintaTira();
      pintaLienzo();
    } else if (v === "marcador") {
      $("#p1").textContent = cfg["marc.p1"];
      $("#p2").textContent = cfg["marc.p2"];
      mostrar(marcadorFrame());
    } else vistaPrevia();
  }
  var _a, _b;
  (_b = (_a = App.addListener("backButton", () => actual !== "inicio" ? ir("inicio") : App.exitApp())).catch) == null ? void 0 : _b.call(_a, () => {
  });
  var tPrev = null;
  function vistaPreviaDiferida() {
    clearTimeout(tPrev);
    tPrev = setTimeout(vistaPrevia, 250);
  }
  function vistaPrevia() {
    if (musicaOn) return;
    try {
      if (actual === "reloj") previa(reloj({ estilo: cfg["reloj.estilo"], color: cfg["reloj.color"], color2: cfg["reloj.color2"], h12: cfg["reloj.h12"] }, 0.05));
      else if (actual === "pomodoro") previa(pomodoro({ estudio: +cfg["pomo.estudio"] || 25, descanso: 1, largo: false, ciclos: 1, largoMin: 15, colEstudio: cfg["pomo.colEstudio"], colDescanso: cfg["pomo.colDescanso"], colLargo: C.celeste }).slice(0, 8));
      else if (actual === "temporizador") previa(((s) => temporizador(s, s, cfg["temp.color"]).slice(0, 6))(Math.max(5, (+cfg["temp.h"] || 0) * 3600 + (+cfg["temp.m"] || 0) * 60 + (+cfg["temp.s"] || 0))));
      else if (actual === "texto") previa(textoAnim({ txt: cfg["texto.txt"] || " ", color: cfg["texto.color"], c1: C.rosa, c2: C.celeste, fondo: cfg["texto.fondo"], efecto: cfg["texto.efecto"], grande: cfg["texto.grande"], velocidad: +cfg["texto.velocidad"] }));
      else if (actual === "imagen" && img.fuente.length) previa(imagenFrames());
      else if (actual === "tiempo") previa(tiempo({ temp: 18, code: 2, dia: true, max: 21, min: 9, hum: 60, viento: 12, horas: [{ hora: 15, temp: 20, code: 1, dia: true }, { hora: 18, temp: 16, code: 3, dia: true }, { hora: 21, temp: 12, code: 61, dia: false }], manana: { max: 19, min: 8, code: 63 } }, { extra: cfg["tiempo.extra"] }));
      else if (actual === "inicio" || actual === "ajustes") previa(textoAnim({ txt: "Pantalla LED \u2605", color: "arcoiris", efecto: "desplazar", velocidad: 6 }));
    } catch (e) {
      console.error(e);
    }
  }
  enlazar();
  condiciones();
  aplicaTema();
  notaFuente();
  pintaRecientes();
  pintaPaleta();
  pintaChip();
  $("#brilloVal").textContent = cfg["ajuste.brillo"] + "%";
  vistaPrevia();
  if (!nativo2 && !navigator.bluetooth) estado("Este navegador no tiene Bluetooth. Usa la app Android o Chrome en Android.", "error");
  else if (nativo2 && panel.id) conectar().catch(() => {
  });
})();
/*! Bundled license information:

@capacitor/core/dist/index.js:
  (*! Capacitor: https://capacitorjs.com/ - MIT License *)
*/

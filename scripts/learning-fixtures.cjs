// Loads pure curriculum/model fixtures without booting React Native or Firebase.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const cache = new Map();
const assets = new Map();
function load(relative) {
  const filename = path.resolve(relative);
  if (cache.has(filename)) return cache.get(filename).exports;
  const loaded = new Module(filename, module);
  cache.set(filename, loaded);
  loaded.filename = filename;
  loaded.paths = Module._nodeModulePaths(path.dirname(filename));
  loaded.require = id => {
    if (!id.startsWith('.')) return require(id);
    let target = path.resolve(path.dirname(filename), id);
    if (/\.(mp4|jpg|png)$/.test(target)) {
      assert(fs.existsSync(target), `Missing bundled media: ${target}`);
      if (!assets.has(target)) assets.set(target, assets.size + 1);
      return assets.get(target);
    }
    if (!fs.existsSync(target)) target += '.ts';
    return load(target);
  };
  loaded._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, filename);
  return loaded.exports;
}
module.exports = { load };

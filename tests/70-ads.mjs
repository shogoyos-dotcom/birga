import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../src/index.html', import.meta.url), 'utf8');
const adapterCode = source.slice(source.indexOf('var ADS_ON ='), source.indexOf('function render(){'));
const cases = [
  ['flag off', { flag: false }, 0],
  ['web', { platform: 'web' }, 0],
  ['Android Free', {}, 1],
  ['Premium or Business', { ads: false }, 0],
  ['active trial', { trial: true }, 0],
  ['unconfirmed tier', { source: 'cache' }, 0],
  ['modal', { modal: true }, 0],
  ['PIN lock', { locked: true }, 0],
  ['stock screen', { screen: 'ombor' }, 0],
  ['reports', { screen: 'reports' }, 1],
];
for (const [name, spec, expected] of cases) {
  let requests = 0;
  const domElement = { style: {}, setAttribute() {} };
  const context = vm.createContext({
    isNative: () => spec.platform !== 'web',
    window: { Capacitor: { getPlatform: () => spec.platform ?? 'android' }, addEventListener() {} },
    ENT: {
      source: () => spec.source ?? 'server', stale: () => false,
      ads: () => spec.ads ?? true, trial: () => ({ active: spec.trial ?? false }),
    },
    bootIssue: false, ST: { pending: () => 0 }, modalEl: { hidden: !spec.modal }, SB_UID: 'mock',
    route: { name: spec.screen ?? 'home' },
    screenEl: { querySelector: () => null, appendChild() {} },
    document: {
      hidden: false, addEventListener() {}, createElement: () => domElement,
      getElementById: id => ({ hidden: id === 'exitask' || !spec.locked }),
    },
    MutationObserver: class { observe() {} },
    nat: () => ({ prepare: () => { requests++; return Promise.reject(new Error('mock no fill')); } }),
  });
  vm.runInContext(adapterCode.replace('ADS_ON = false', 'ADS_ON = ' + (spec.flag ?? true)) + 'ADS.sync();', context);
  assert.equal(requests, expected, name);
}
console.log('HAMMASI O‘TDI — 10 reklama holati');

import { transform } from '@oxc-project/transform';

const code = 'const A = () => <div className="x">hi</div>; export default A;';

for (const opts of [
  { jsx: { runtime: 'automatic' }, lang: 'jsx' },
  { jsx: { runtime: 'automatic' }, lang: 'js' },
  { lang: 'js' },
]) {
  try {
    const out = transformSyncSafe(code, opts);
    console.log(JSON.stringify(opts), '=>', out);
  } catch (e) {
    console.log(JSON.stringify(opts), '=> THREW', e.message.split('\n')[0]);
  }
}

function transformSyncSafe(source, options) {
  let result;
  const ret = transform('probe.js', source, options);
  if (ret && typeof ret.then === 'function') {
    throw new Error('transform returned a Promise');
  }
  result = ret;
  return result.errors?.length ? `errors: ${JSON.stringify(result.errors[0])}` : 'OK';
}

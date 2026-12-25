// On GitHub, says which tests failed and why where the web page and the API can show it,
// without anybody having to download a log. Quiet everywhere else.
const clean = (s) => String(s ?? '').replaceAll('%', '%25').replaceAll('\r', '').replaceAll('\n', '%0A');
export default async function* annotate(source) {
  if (!process.env.GITHUB_ACTIONS) return;
  for await (const { type, data } of source) {
    if (type !== 'test:fail') continue;
    const e = data.details?.error;
    if (e?.failureType === 'subtestsFailed') continue;
    const why = e?.cause?.stack ?? e?.cause?.message ?? e?.message;
    yield `\n::error title=${clean(data.name).replaceAll(',', ' ').replaceAll(':', ' ').slice(0, 120)}::${clean(String(why ?? '').slice(0, 1200))}\n`;
  }
}

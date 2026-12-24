// What the monitors show. Every excerpt after the first comes from the project itself, shortened to fit.
export const FILES = [
  { name: 'portfolio.js', side: 'today\n\ncoffee\ncode\ntest\nship', code: `const me = {
  name: "Tharun R. Mopuru",
  role: "Software Engineer",
  worked: ["Myntra", "Hexaware"],
  degree: "MEng, Cincinnati",
  builds: ["Java", "Python", "React"],
};

// You scroll. I type.
while (visitor.scrolls()) {
  me.type(projects.next());
}

me.say("Thanks for reading.");` },
  { name: 'engine/api_case.py', side: 'testpilot\n\nReact\nFastAPI\nPostgres\nSelenium\nDocker', code: `def attempt(_):
    own = Evidence()
    try:
        _run_once(definition, timeout, ctx, own)
    except CaseFailure as exc:
        return own, exc
    return own, None

# Send the same request many times at once
with ThreadPoolExecutor(count) as pool:
    attempts = list(pool.map(attempt,
                             range(count)))

failed = [a for a in attempts if a[1]]` },
  { name: 'Base62Encoder.java', side: 'shortn\n\nJava\nSpring\nRedis\nKafka\nPostgres', code: `@Component
public class Base62Encoder {

  private static final int BASE = 62;

  public String encode(long id) {
    StringBuilder sb = new StringBuilder();
    while (id > 0) {
      sb.append(CHARS.charAt((int)(id % BASE)));
      id /= BASE;
    }
    return sb.reverse().toString();
  }
}` },
  { name: 'ot/text.js', side: 'collab\n\nNode.js\nReact\nPostgres\nRedis\nDocker', code: `// Makes two concurrent edits fit
export function transform(a, b) {
  const a2 = [], b2 = [];
  const ra = reader(a), rb = reader(b);
  for (;;) {
    const sa = ra.step, sb = rb.step;
    if (sa === undefined && sb === undefined)
      return [a2, b2];
    if (isInsert(sa)) {
      push(a2, sa);
      push(b2, sa.length);
      ra.take(sa.length);
    }` },
  { name: 'services/search.py', side: 'chat docs\n\nPython\nFastAPI\nNext.js\nSQLite', code: `def fuse(word_ranking, meaning_ranking):
    scores = {}
    for ranking, weight in (
        (word_ranking, WORD_WEIGHT),
        (meaning_ranking, 1.0),
    ):
        for position, chunk_id in enumerate(ranking):
            scores[chunk_id] = (
                scores.get(chunk_id, 0)
                + weight / (RANK_CONSTANT + position))

    return sorted(scores,
                  key=lambda i: (-scores[i], i))` },
  { name: 'imbalance.py', side: 'fraud\n\nPython\nLightGBM\nXGBoost\nSHAP', code: `samplers = {
    "SMOTE": SMOTE(random_state=42),
    "ADASYN": ADASYN(random_state=42),
    "Under": RandomUnderSampler(random_state=42),
    "SMOTEENN": SMOTEENN(random_state=42),
}

for name, sampler in samplers.items():
    X_res, y_res = sampler.fit_resample(
        X_train, y_train)
    resampled[name] = (X_res, y_res)

    fraud = y_res.sum()
    normal = len(y_res) - fraud` },
]

const RULE = /((?:\/\/|#) .*)|("[^"]*"|'[^']*')|\b(const|def|try|except|as|return|with|for|in|if|while|new|public|private|static|final|class|function|lambda|int|long|not|None)\b|\b(\d+)\b/g
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')

/** Splits code into [class, text] pieces so a cut anywhere still has the right color. */
export function pieces(code) {
  const out = []
  let at = 0
  for (const m of code.matchAll(RULE)) {
    if (m.index > at) out.push(['', code.slice(at, m.index)])
    out.push([m[1] ? 'c' : m[2] ? 's' : m[3] ? 'k' : 'n', m[0]])
    at = m.index + m[0].length
  }
  out.push(['', code.slice(at)])
  return out
}
export function typed(list, n) {
  let html = ''
  for (const [cls, text] of list) {
    if (n <= 0) break
    const part = esc(text.slice(0, n))
    html += cls ? `<i class="${cls}">${part}</i>` : part
    n -= text.length
  }
  return html + '<u></u>'
}

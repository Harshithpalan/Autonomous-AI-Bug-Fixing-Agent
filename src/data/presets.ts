import type { BugPreset } from '../types/agent'

export const BUG_PRESETS: BugPreset[] = [
  {
    id: 'pagination-off-by-one',
    title: 'Pagination Off-by-One & Zero-Division',
    language: 'javascript',
    severity: 'high',
    category: 'Logic & Boundary Bug',
    issueDescription:
      'paginateItems returns wrong slice for page 1, crashes or returns NaN totalPages when pageSize is 0, and fails on empty arrays.',
    stackTrace: `AssertionError: Expected page 1 items to equal ['a', 'b'], received ['c', 'd']
    at testPagination (pagination.test.js:14:11)
RangeError: totalPages evaluated to Infinity when pageSize = 0`,
    buggyCode: `function paginateItems(items, page, pageSize) {
  var totalPages = Math.ceil(items.length / pageSize);
  var startIndex = page * pageSize;
  var endIndex = startIndex + pageSize;

  if (page == 0) {
    return { data: [], totalPages: totalPages };
  }

  return {
    data: items.slice(startIndex, endIndex),
    page: page,
    totalPages: totalPages
  };
}`,
    executableTests: [
      {
        name: 'returns first page items for page=1, pageSize=2',
        run: `
          const res = paginateItems(['a', 'b', 'c', 'd'], 1, 2);
          if (JSON.stringify(res.data) !== JSON.stringify(['a', 'b'])) {
            throw new Error('Expected ["a","b"], got ' + JSON.stringify(res.data));
          }
        `,
      },
      {
        name: 'handles empty items array gracefully',
        run: `
          const res = paginateItems([], 1, 5);
          if (res.data.length !== 0 || res.totalPages !== 0) {
            throw new Error('Expected empty data and totalPages=0, got ' + JSON.stringify(res));
          }
        `,
      },
      {
        name: 'guards against pageSize <= 0 without Infinity/NaN',
        run: `
          const res = paginateItems(['a', 'b'], 1, 0);
          if (!Number.isFinite(res.totalPages)) {
            throw new Error('totalPages is not finite: ' + res.totalPages);
          }
        `,
      },
      {
        name: 'clamps negative page numbers to page 1',
        run: `
          const res = paginateItems(['a', 'b', 'c'], -2, 2);
          if (JSON.stringify(res.data) !== JSON.stringify(['a', 'b'])) {
            throw new Error('Expected ["a","b"], got ' + JSON.stringify(res.data));
          }
        `,
      },
    ],
  },
  {
    id: 'unsafe-json-and-discount',
    title: 'Unhandled JSON.parse & Loose Equality',
    language: 'javascript',
    severity: 'critical',
    category: 'Runtime Crash & Type Coercion',
    issueDescription:
      'parseOrderPayload crashes the worker on malformed JSON strings and applies VIP discount to string "0" or falsey IDs due to loose equality.',
    stackTrace: `SyntaxError: Unexpected token 'u', "undefined" is not valid JSON
    at JSON.parse (<anonymous>)
    at parseOrderPayload (orders.js:2:19)`,
    buggyCode: `function parseOrderPayload(rawPayload, discountTier) {
  var payload = JSON.parse(rawPayload);
  var total = payload.amount || 0;

  if (discountTier == 'VIP') {
    total = total * 0.8;
  } else if (discountTier == 1) {
    total = total * 0.9;
  }

  return {
    orderId: payload.id,
    finalTotal: Math.round(total * 100) / 100
  };
}`,
    executableTests: [
      {
        name: 'parses valid JSON order and applies VIP discount',
        run: `
          const res = parseOrderPayload('{"id":"ord_1","amount":100}', 'VIP');
          if (res.finalTotal !== 80) throw new Error('Expected 80, got ' + res.finalTotal);
        `,
      },
      {
        name: 'does not crash on malformed JSON input',
        run: `
          const res = parseOrderPayload('{bad-json', 'VIP');
          if (!res || res.error !== true) throw new Error('Expected safe fallback with error: true');
        `,
      },
      {
        name: 'does not coerce boolean true to numeric tier 1',
        run: `
          const res = parseOrderPayload('{"id":"ord_2","amount":100}', true);
          if (res.finalTotal !== 100) throw new Error('Expected 100 (no coercion), got ' + res.finalTotal);
        `,
      },
    ],
  },
  {
    id: 'react-race-condition',
    title: 'Async Race Condition & Stale State',
    language: 'typescript',
    severity: 'high',
    category: 'Concurrency & Lifecycle',
    issueDescription:
      'Rapidly switching userId triggers overlapping fetch requests; slower earlier responses overwrite newer user data and lack res.ok validation.',
    stackTrace: `Warning: Can't perform a React state update on an unmounted component.
BugReport: Selecting User B then quickly User A displays User B's profile under User A's header.`,
    buggyCode: `async function loadUserProfile(userId: string, setProfile: (p: any) => void) {
  const response = await fetch(\`/api/users/\${userId}\`);
  const data = await response.json();
  setProfile(data);
}`,
  },
  {
    id: 'python-mutable-default',
    title: 'Mutable Default Argument & Bare Except',
    language: 'python',
    severity: 'high',
    category: 'State Leak & Error Handling',
    issueDescription:
      'Tasks share the same tags list across independent calls due to mutable default argument, and bare except swallows KeyboardInterrupt/SystemExit.',
    stackTrace: `AssertionError: Expected ['urgent'] for task 2, got ['backend', 'urgent']
    at test_create_task (test_tasks.py:22)`,
    buggyCode: `def create_task(title, tags=[], metadata={}):
    try:
        tags.append("queued")
        metadata["title"] = title
        return {"title": title, "tags": tags, "meta": metadata}
    except:
        return None`,
  },
  {
    id: 'sql-injection-query',
    title: 'SQL Injection via String Interpolation',
    language: 'sql',
    severity: 'critical',
    category: 'Security Vulnerability (CWE-89)',
    issueDescription:
      'User-supplied email is interpolated directly into SQL string, allowing authentication bypass or full table dump, and lacks LIMIT.',
    stackTrace: `SecurityAlert [CWE-89]: Unsanitized input in SQL template literal
Input: "' OR '1'='1" returned all 48,290 rows from users table.`,
    buggyCode: `const query = \`SELECT id, email, role FROM users WHERE email = '\${userEmail}' AND active = 1\`;
const result = await db.query(query);`,
  },
]

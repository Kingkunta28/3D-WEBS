// Shared HTTP helpers: errors, cookie parsing, input validation.

export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export function parseCookies(req, _res, next) {
  req.cookies = {};
  const header = req.headers.cookie;
  if (header) {
    for (const part of header.split(';')) {
      const i = part.indexOf('=');
      if (i < 0) continue;
      const k = part.slice(0, i).trim();
      try { req.cookies[k] = decodeURIComponent(part.slice(i + 1).trim()); } catch { /* ignore malformed */ }
    }
  }
  next();
}

/**
 * Declarative validator. Usage:
 *   const data = validate(req.body, { name: v.string({ max: 120 }), price: v.int({ min: 0 }) });
 * Throws HttpError(422) listing every invalid field.
 */
export function validate(input, schema) {
  const src = input && typeof input === 'object' ? input : {};
  const out = {};
  const errors = {};
  for (const [key, rule] of Object.entries(schema)) {
    try {
      const value = rule(src[key], key);
      if (value !== undefined) out[key] = value;
    } catch (e) {
      errors[key] = e.details
        ? Object.entries(e.details).map(([k, m]) => `${k}: ${m}`).join(' ')
        : e.message;
    }
  }
  if (Object.keys(errors).length) {
    throw new HttpError(422, 'Please correct the highlighted fields.', errors);
  }
  return out;
}

const empty = x => x === undefined || x === null || x === '';

export const v = {
  string({ min = 0, max = 255, optional = false, trim = true, pattern, patternMsg, def } = {}) {
    return raw => {
      if (empty(raw)) {
        if (def !== undefined) return def;
        if (optional) return undefined;
        throw new Error('This field is required.');
      }
      if (typeof raw !== 'string' && typeof raw !== 'number') throw new Error('Must be text.');
      const s = trim ? String(raw).trim() : String(raw);
      if (s.length < min) throw new Error(min <= 1 ? 'This field is required.' : `Must be at least ${min} characters.`);
      if (s.length > max) throw new Error(`Must be at most ${max} characters.`);
      if (pattern && !pattern.test(s)) throw new Error(patternMsg || 'Invalid format.');
      return s;
    };
  },
  email({ optional = false } = {}) {
    return v.string({ max: 254, optional, pattern: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, patternMsg: 'Enter a valid email address.' });
  },
  int({ min = -Infinity, max = Infinity, optional = false, def } = {}) {
    return raw => {
      if (empty(raw)) {
        if (def !== undefined) return def;
        if (optional) return undefined;
        throw new Error('This field is required.');
      }
      const n = Number(raw);
      if (!Number.isInteger(n)) throw new Error('Must be a whole number.');
      if (n < min) throw new Error(`Must be at least ${min}.`);
      if (n > max) throw new Error(`Must be at most ${max}.`);
      return n;
    };
  },
  number({ min = -Infinity, max = Infinity, optional = false, def } = {}) {
    return raw => {
      if (empty(raw)) {
        if (def !== undefined) return def;
        if (optional) return undefined;
        throw new Error('This field is required.');
      }
      const n = Number(raw);
      if (!Number.isFinite(n)) throw new Error('Must be a number.');
      if (n < min || n > max) throw new Error(`Must be between ${min} and ${max}.`);
      return n;
    };
  },
  /** Price in major units ("45.00") → integer cents. */
  money({ optional = false, def } = {}) {
    return raw => {
      if (empty(raw)) {
        if (def !== undefined) return def;
        if (optional) return undefined;
        throw new Error('This field is required.');
      }
      const s = String(raw).trim();
      if (!/^\d{1,7}(\.\d{1,2})?$/.test(s)) throw new Error('Enter a price like 45 or 45.99.');
      return Math.round(Number(s) * 100);
    };
  },
  bool({ def = false } = {}) {
    return raw => {
      if (empty(raw)) return def;
      return raw === true || raw === 1 || raw === '1' || raw === 'true' || raw === 'on';
    };
  },
  oneOf(values, { optional = false, def } = {}) {
    return raw => {
      if (empty(raw)) {
        if (def !== undefined) return def;
        if (optional) return undefined;
        throw new Error('This field is required.');
      }
      if (!values.includes(raw)) throw new Error(`Must be one of: ${values.join(', ')}.`);
      return raw;
    };
  },
  hex() {
    return v.string({ pattern: /^#[0-9a-fA-F]{6}$/, patternMsg: 'Use a 6-digit HEX value like #1A1A1A.' });
  },
  slug({ optional = true } = {}) {
    return v.string({ optional, max: 120, pattern: /^[a-z0-9]+(?:-[a-z0-9]+)*$/, patternMsg: 'Use lowercase letters, numbers and hyphens.' });
  },
  id({ optional = false } = {}) {
    return v.int({ min: 1, optional });
  },
  array(itemRule, { max = 500, optional = false } = {}) {
    return raw => {
      if (empty(raw)) {
        if (optional) return undefined;
        return [];
      }
      if (!Array.isArray(raw)) throw new Error('Must be a list.');
      if (raw.length > max) throw new Error(`At most ${max} items.`);
      return raw.map((item, i) => {
        try { return itemRule(item); } catch (e) { throw new Error(`Item ${i + 1}: ${e.message}`); }
      });
    };
  },
  object(schema) {
    return raw => validate(raw, schema);
  },
};

export function slugify(s) {
  return String(s)
    .normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
    .slice(0, 100) || 'item';
}

export const idParam = (req, name = 'id') => {
  const n = Number(req.params[name]);
  if (!Number.isInteger(n) || n < 1) throw new HttpError(404, 'Not found.');
  return n;
};

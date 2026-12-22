/**
 * Turn a JSON Schema node from `openapi.yaml` into a `fast-check` arbitrary. The values are
 * **spec-valid but hostile**, and both halves matter.
 *
 * Valid:    the question is "does a well-formed request ever produce a 5xx or an undocumented
 *           response?". Garbage is already covered (every write endpoint parses its body with a
 *           generated Zod schema and answers 422), so generating it would re-test the validator
 *           and let a real 500 hide behind expected rejections.
 * Hostile:  the interesting values sit at the spec's edges: the empty string where `minLength`
 *           allows one, a number exactly at `maximum`, an emoji or right-to-left mark in a title, a
 *           10,000-character description. All legal, and where serialization, regex building and
 *           database encoding break.
 * Weighted: towards those edges, not uniform: random strings almost never yield an empty one or a
 *           surrogate pair.
 */
import fc from 'fast-check';
import { sampleForPattern, usesLookaround } from './pattern-samples';
import { isContractId } from './spec-ids';
import { isNullable, type QueryParameter, type SchemaNode } from './spec-walk';

/** A field the generator cannot fill without breaking the contract — see {@link arbitraryFor}. */
const OMITTED = fc.constant(undefined);

/** Strings chosen to break things while remaining ordinary text a user could type. */
const HOSTILE_STRINGS = [
    '',
    ' ',
    '\n',
    '\t',
    'null',
    'undefined',
    '0',
    'false',
    '<script>alert(1)</script>',
    "'; DROP TABLE users; --",
    '{"$ne": null}',
    '../../etc/passwd',
    '%00',
    '\0',
    '💥🙈',
    '\u202Ereversed',
    'Ω≈ç√∫˜µ',
    'a'.repeat(1000),
    '(a+)+$',
    '.*'
];

/**
 * A string matching `pattern`, generated where `fast-check` can and drawn from
 * `pattern-samples.ts` where it cannot.
 *
 * Lookaround is the case it cannot: `stringMatching` throws on it. A registered sample keeps the
 * field present and legal — one value instead of many, but the request still reaches the handler
 * this suite exists to exercise. With no sample the field is omitted, and
 * `ungeneratablePatterns()` (`spec-walk.ts`) is the red test that says so.
 */
const patternArbitrary = (pattern: string): fc.Arbitrary<string | undefined> => {
    if (!usesLookaround(pattern)) return fc.stringMatching(new RegExp(pattern));
    const sample = sampleForPattern(pattern);
    return sample === undefined ? OMITTED : fc.constant(sample);
};

/**
 * A contract `Id`: mostly a real row's id, sometimes a fresh well-formed one that names nothing.
 *
 * Why this shape: the contract `Id` is storage-neutral (G2) but the backend accepts only 24-hex,
 * so a free string is a 422 at the edge and never reaches the handler. Malformed ids are
 * `malformed-ids.test.ts`'s job, not this suite's.
 *
 * @param ids - the seeded world's real ids; empty means only fresh ones are drawn
 */
const idArbitrary = (ids: readonly string[]): fc.Arbitrary<string> => {
    const fresh = fc.stringMatching(/^[0-9a-f]{24}$/);
    return ids.length > 0
        ? fc.oneof(
              { weight: 3, arbitrary: fc.constantFrom(...ids) },
              { weight: 1, arbitrary: fresh }
          )
        : fresh;
};

/**
 * A string honouring `minLength`/`maxLength`/`enum`/`format`, biased to the edges.
 *
 * @param ids - real ids a contract `Id` may draw
 */
const stringArbitrary = (
    schema: SchemaNode,
    ids: readonly string[]
): fc.Arbitrary<string | undefined> => {
    if (schema.enum) return fc.constantFrom(...(schema.enum as string[]));
    if (isContractId(schema)) return idArbitrary(ids);

    /**
     * Formats the contract actually constrains. A generated value that cannot satisfy the format
     * would be rejected at the edge, which tests the validator rather than the handler.
     */
    switch (schema.format) {
        case 'email': {
            return fc.oneof(
                fc.constantFrom('a@b.co', 'user+tag@example.com', 'ünïcode@example.com'),
                fc.emailAddress()
            );
        }
        case 'date-time': {
            return fc
                .date({
                    min: new Date('1970-01-02'),
                    max: new Date('2100-01-01'),
                    noInvalidDate: true
                })
                .map((value) => value.toISOString());
        }
        case 'uri':
        case 'uri-reference': {
            return fc.constantFrom(
                '/images/a.png',
                'https://example.com/a.png',
                '/images/../../etc/passwd',
                'https://example.com/' + 'a'.repeat(500)
            );
        }
        /**
         * `pattern` is honoured rather than ignored: a value that cannot match would be a 422,
         * and 422s are not what this suite is hunting.
         */
        default: {
            if (schema.pattern) return patternArbitrary(schema.pattern);
        }
    }

    const min = schema.minLength ?? 0;
    const max = schema.maxLength ?? Math.max(min + 200, 200);

    const candidates = HOSTILE_STRINGS.filter(
        (value) => value.length >= min && value.length <= max
    );

    return fc.oneof(
        // Weighted towards the hand-picked hostile set, which random generation rarely reaches.
        {
            weight: 3,
            arbitrary:
                candidates.length > 0
                    ? fc.constantFrom(...candidates)
                    : fc.string({ minLength: min, maxLength: max })
        },
        { weight: 1, arbitrary: fc.string({ minLength: min, maxLength: Math.min(max, 300) }) }
    );
};

/** fast-check arbitrary for a number schema: boundaries plus uniform draws inside its range. */
const numberArbitrary = (schema: SchemaNode): fc.Arbitrary<number> => {
    const min = schema.exclusiveMinimum ?? schema.minimum ?? -1_000_000;
    const max = schema.exclusiveMaximum ?? schema.maximum ?? 1_000_000;

    /**
     * The boundaries themselves, which uniform generation reaches with probability ~0 — kept
     * inside [min, max]: a `0` for a field with `minimum: 1` is a spec-INVALID value, and a 422
     * for it tests the validator rather than the handler.
     * `exclusiveMinimum` makes `min` itself spec-invalid: `0` for an amount that must be positive
     * would be rejected at the edge, testing the validator, not the handler. Likewise
     * `exclusiveMaximum` for `max` (a rate below 1).
     */
    const excludesMin = schema.exclusiveMinimum !== undefined;
    const excludesMax = schema.exclusiveMaximum !== undefined;
    const inBounds = (edges: number[]) =>
        edges.filter(
            (edge) =>
                (excludesMin ? edge > min : edge >= min) && (excludesMax ? edge < max : edge <= max)
        );

    if (typeNames(schema)[0] === 'integer')
        return fc.oneof(
            { weight: 2, arbitrary: fc.constantFrom(...inBounds([min, max, 0, 1])) },
            {
                weight: 1,
                arbitrary: fc.integer({
                    min: excludesMin ? min + 1 : min,
                    max: excludesMax ? max - 1 : max
                })
            }
        );

    return fc.oneof(
        { weight: 2, arbitrary: fc.constantFrom(...inBounds([min, max, 0, 0.1, 99.99])) },
        {
            weight: 1,
            // fast-check: `minExcluded` / `maxExcluded` drop the bound itself from the range.
            arbitrary: fc.double({
                min,
                max,
                minExcluded: excludesMin,
                maxExcluded: excludesMax,
                noNaN: true,
                noDefaultInfinity: true
            })
        }
    );
};

/**
 * Build an arbitrary for one schema node.
 *
 * An unknown or absent `type` yields `fc.constant(undefined)` rather than `fc.anything()`: a
 * field the walk did not understand should contribute NOTHING to the payload, so the request
 * stays spec-valid. Silently generating junk for it would turn every request into a 422 and the
 * suite would pass while testing the validator.
 *
 * @param schema - the node to generate for
 * @param ids - real ids (from the seeded world) that a contract `Id` field may draw
 */
export const arbitraryFor = (
    schema: SchemaNode | undefined,
    ids: readonly string[] = []
): fc.Arbitrary<unknown> => {
    if (!schema) return OMITTED;
    /**
     * `'null'` in `type` (`['string', 'null']`, or a bare `'null'`) makes `null` a legal value — one
     * the validators treat differently from "absent" and from `''`, so it is drawn on purpose,
     * not left to chance.
     */
    const value = nonNullArbitraryFor(schema, ids);
    if (!isNullable(schema)) return value;
    return typeNames(schema).length === 0
        ? NULL
        : fc.oneof({ weight: 4, arbitrary: value }, { weight: 1, arbitrary: NULL });
};

/** `null`, the value a nullable field additionally accepts. */
const NULL = fc.constant(null);

/** The `type` names of a node other than `'null'`. */
const typeNames = (schema: SchemaNode): string[] =>
    [schema.type].flat().filter((name): name is string => name !== undefined && name !== 'null');

/** The non-null half of {@link arbitraryFor}: an `enum`, else a dispatch on `type`. */
const nonNullArbitraryFor = (schema: SchemaNode, ids: readonly string[]): fc.Arbitrary<unknown> => {
    if (schema.enum) return fc.constantFrom(...schema.enum);
    return valueArbitraryFor(schema, typeNames(schema)[0], ids);
};

/** Dispatch on one `type` name. */
const valueArbitraryFor = (
    schema: SchemaNode,
    type: string | undefined,
    ids: readonly string[]
): fc.Arbitrary<unknown> => {
    switch (type) {
        case 'string': {
            return stringArbitrary(schema, ids);
        }
        case 'integer':
        case 'number': {
            return numberArbitrary(schema);
        }
        case 'boolean': {
            return fc.boolean();
        }
        case 'array': {
            /**
             * `minItems` is honoured rather than ignored, and the reason is the same as for
             * `pattern`: a schema that requires at least one element and receives an empty array
             * gets a 422 at the edge, so the request never reaches the handler this suite exists
             * to exercise. `spec-walk.ts`'s keyword tripwire is what caught this being missing.
             * `uniqueItems` is honoured so a list the contract declares a set is generated as one.
             */
            const sizes = {
                minLength: schema.minItems ?? 0,
                maxLength: Math.max(schema.minItems ?? 0, Math.min(schema.maxItems ?? 4, 4))
            };
            return schema.uniqueItems
                ? fc.uniqueArray(arbitraryFor(schema.items, ids), sizes)
                : fc.array(arbitraryFor(schema.items, ids), sizes);
        }
        case 'object': {
            return objectArbitrary(schema, ids);
        }
        default: {
            return schema.properties ? objectArbitrary(schema, ids) : OMITTED;
        }
    }
};

/**
 * An object honouring `required`.
 *
 * Optional properties are genuinely optional — `requiredKeys` tells fast-check it may omit them —
 * because "the field was absent" is a distinct and under-tested case from "the field was empty",
 * and several handlers treat them differently.
 *
 * @param ids - real ids a contract `Id` field may draw
 */
const objectArbitrary = (
    schema: SchemaNode,
    ids: readonly string[]
): fc.Arbitrary<Record<string, unknown>> => {
    const properties = schema.properties ?? {};
    const required = new Set(schema.required);

    /**
     * A map (`additionalProperties: {schema}`) with no declared keys: keys are two-letter tags
     * because the only maps in the spec are keyed by locale.
     */
    if (Object.keys(properties).length === 0 && typeof schema.additionalProperties === 'object')
        return fc.dictionary(
            fc.stringMatching(/^[a-z]{2}$/),
            arbitraryFor(schema.additionalProperties, ids),
            {
                maxKeys: 3
            }
        );

    const shape: Record<string, fc.Arbitrary<unknown>> = {};
    for (const [key, value] of Object.entries(properties)) shape[key] = arbitraryFor(value, ids);

    if (Object.keys(shape).length === 0) return fc.constant({});

    // fast-check `record`: one arbitrary per property; only `requiredKeys` are always present, so optional
    // properties come and go. https://fast-check.dev/docs/core-blocks/arbitraries/composites/object/
    return fc.record(shape, {
        requiredKeys: Object.keys(shape).filter((key) => required.has(key))
    });
};

/**
 * A request body arbitrary for an operation, or `undefined` when it takes no JSON body.
 *
 * @param schema - the operation's body schema
 * @param ids - real ids a contract `Id` field may draw
 */
export const bodyArbitraryFor = (
    schema: SchemaNode | undefined,
    ids: readonly string[] = []
): fc.Arbitrary<unknown> | undefined => (schema ? arbitraryFor(schema, ids) : undefined);

/**
 * One query value as it goes on the wire: an array repeats its key (`id=a&id=b`, the form the
 * contract's batch filters declare), a scalar is stringified, anything else is left out — no
 * query parameter in the spec is an object.
 *
 * @param search - the query string being built
 * @param name - the parameter's key
 * @param value - what the arbitrary produced for it
 */
const appendQueryValue = (search: URLSearchParams, name: string, value: unknown): void => {
    if (Array.isArray(value)) {
        for (const item of value) appendQueryValue(search, name, item);
        return;
    }
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean')
        search.append(name, String(value));
};

/**
 * A query-string arbitrary for an operation's `in: query` parameters — required ones always
 * present, optional ones present or absent, each value drawn from its own schema.
 *
 * @param parameters - the operation's query parameters, from `listOperations()`
 * @param ids - real ids a contract `Id` parameter may draw
 * @returns the encoded query string, without the leading `?` (empty when nothing was drawn)
 */
export const queryArbitraryFor = (
    parameters: readonly QueryParameter[],
    ids: readonly string[] = []
): fc.Arbitrary<string> => {
    if (parameters.length === 0) return fc.constant('');

    const shape: Record<string, fc.Arbitrary<unknown>> = {};
    for (const parameter of parameters) shape[parameter.name] = arbitraryFor(parameter.schema, ids);

    return fc
        .record(shape, {
            requiredKeys: parameters
                .filter((parameter) => parameter.required)
                .map((parameter) => parameter.name)
        })
        .map((values) => {
            const search = new URLSearchParams();
            for (const [name, value] of Object.entries(values))
                appendQueryValue(search, name, value);
            return search.toString();
        });
};

import z from "zod"

// category: primitives
// typescript-specific primitives
export const unknown_ = z.unknown()
export const any_ = z.any()
export const void_ = z.void()
export const nan_ = z.nan()
export const undefined_ = z.undefined()
export const url_ = z.url()

// core primitives
export const primitiveString_ = z.string()
export const primitiveBool_ = z.boolean()
export const primitiveNumber_ = z.number()
export const null_ = z.null()

// zod primivites
export const bigInt_ = z.bigint()
export const primitiveInt = z.int()
export const primitiveDate_ = z.date()
export const datetime_ = z.iso.datetime()
export const isoDate_ = z.iso.date()
export const isoTime_ = z.iso.time()
export const email_ = z.email()
export const uuid_ = z.uuid()

// category: optional primitives
// typescript-specific optional primitives
export const optUnknown = z.unknown().optional()
export const optAny = z.any().optional()
export const optVoid = z.void().optional()
export const optNan = z.nan().optional()
export const optUndefined = z.undefined().optional()

// core optional primitives
export const optString = z.string().optional()
export const optBool = z.boolean().optional()
export const optNumber = z.number().optional()
export const optNull = z.null().optional()

// zod optional primitives
export const optBigInt = z.bigint().optional()
export const optInt = z.int().optional()
export const optDate = z.date().optional()
export const optDatetime = z.iso.datetime().optional()
export const optIsoDate = z.iso.date().optional()
export const optIsoTime = z.iso.time().optional()
export const optEmail = z.email().optional()
export const optUuid = z.uuid().optional()
export const optUrl = z.url().optional()

// category: nullable primitives
// typescript-specific nullable primitives
export const nullableUnknown = z.unknown().nullable()

// core nullable primitives
export const nullableString = z.string().nullable()
export const nullableBool = z.boolean().nullable()
export const nullableNumber = z.number().nullable()

// zod nullable primitives
export const nullableBigInt = z.bigint().nullable()
export const nullableInt = z.int().nullable()
export const nullableDate = z.date().nullable()
export const nullableDatetime = z.iso.datetime().nullable()
export const nullableIsoDate = z.iso.date().nullable()
export const nullableIsoTime = z.iso.time().nullable()
export const nullableEmail = z.email().nullable()
export const nullableUuid = z.uuid().nullable()
export const nullableUrl = z.url().nullable()

// category: nullish primitives
// typescript-specific nullish primitives
export const nullishUnknown = z.unknown().nullish()

// core nullish primitives
export const nullishString = z.string().nullish()
export const nullishBool = z.boolean().nullish()
export const nullishNumber = z.number().nullish()

// zod nullish primitives
export const nullishBigInt = z.bigint().nullish()
export const nullishInt = z.int().nullish()
export const nullishDate = z.date().nullish()
export const nullishDatetime = z.iso.datetime().nullish()
export const nullishIsoDate = z.iso.date().nullish()
export const nullishIsoTime = z.iso.time().nullish()
export const nullishEmail = z.email().nullish()
export const nullishUuid = z.uuid().nullish()
export const nullishUrl = z.url().nullish()

// category: objects
export const objHeight1 = z.object({
  unknown_,
  any_,
  void_,
  nan_,
  undefined_,
  string_: primitiveString_,
  bool_: primitiveBool_,
  number_: primitiveNumber_,
  null_,
  bigInt_,
  int_: primitiveInt,
  date_: primitiveDate_,
  datetime_,
  isoDate_,
  isoTime_,
  email_,
  uuid_,
  url_,
  optUnknown,
  optAny,
  optVoid,
  optNan,
  optUndefined,
  optString,
  optBool,
  optNumber,
  optNull,
  optBigInt,
  optInt,
  optDate,
  optDatetime,
  optIsoDate,
  optIsoTime,
  optEmail,
  optUuid,
  optUrl,
  nullableUnknown,
  nullableString,
  nullableBool,
  nullableNumber,
  nullableBigInt,
  nullableInt,
  nullableDate,
  nullableDatetime,
  nullableIsoDate,
  nullableIsoTime,
  nullableEmail,
  nullableUuid,
  nullableUrl,
  nullishUnknown,
  nullishString,
  nullishBool,
  nullishNumber,
  nullishBigInt,
  nullishInt,
  nullishDate,
  nullishDatetime,
  nullishIsoDate,
  nullishIsoTime,
  nullishEmail,
  nullishUuid,
  nullishUrl,
})

export const objHeight2 = z.object({
  obj: objHeight1,
  optObj: z.optional(objHeight1),
  nullableObj: z.nullable(objHeight1),
  nullishObj: z.nullish(objHeight1),
})

// category: arrays
// typescript-specific array primitives
export const arrUnknown = z.array(unknown_)
export const arrAny = z.array(any_)
export const arrVoid = z.array(void_)
export const arrNan = z.array(nan_)
export const arrUndefined = z.array(undefined_)

// core array primitives
export const arrString = z.array(primitiveString_)
export const arrBool = z.array(primitiveBool_)
export const arrNumber = z.array(primitiveNumber_)
export const arrNull = z.array(null_)

// zod array primitives
export const arrBigInt = z.array(bigInt_)
export const arrInt = z.array(primitiveInt)
export const arrDate = z.array(primitiveDate_)
export const arrDatetime = z.array(datetime_)
export const arrIsoDate = z.array(isoDate_)
export const arrIsoTime = z.array(isoTime_)
export const arrEmail = z.array(email_)
export const arrUuid = z.array(uuid_)
export const arrUrl = z.array(url_)

// typescript-specific optional array primitives
export const optArrUnknown = z.array(unknown_).optional()
export const optArrAny = z.array(any_).optional()
export const optArrVoid = z.array(void_).optional()
export const optArrNan = z.array(nan_).optional()
export const optArrUndefined = z.array(undefined_).optional()

// core optional array primitives
export const optArrString = z.array(primitiveString_).optional()
export const optArrBool = z.array(primitiveBool_).optional()
export const optArrNumber = z.array(primitiveNumber_).optional()
export const optArrNull = z.array(null_).optional()

// zod optional array primitives
export const optArrBigInt = z.array(bigInt_).optional()
export const optArrInt = z.array(primitiveInt).optional()
export const optArrDate = z.array(primitiveDate_).optional()
export const optArrDatetime = z.array(datetime_).optional()
export const optArrIsoDate = z.array(isoDate_).optional()
export const optArrIsoTime = z.array(isoTime_).optional()
export const optArrEmail = z.array(email_).optional()
export const optArrUuid = z.array(uuid_).optional()
export const optArrUrl = z.array(url_).optional()

// typescript-specific nullable array primitives
export const nullableArrUnknown = z.array(unknown_).nullable()

// core nullable array primitives
export const nullableArrString = z.array(primitiveString_).nullable()
export const nullableArrBool = z.array(primitiveBool_).nullable()
export const nullableArrNumber = z.array(primitiveNumber_).nullable()

// zod nullable array primitives
export const nullableArrBigInt = z.array(bigInt_).nullable()
export const nullableArrInt = z.array(primitiveInt).nullable()
export const nullableArrDate = z.array(primitiveDate_).nullable()
export const nullableArrDatetime = z.array(datetime_).nullable()
export const nullableArrIsoDate = z.array(isoDate_).nullable()
export const nullableArrIsoTime = z.array(isoTime_).nullable()
export const nullableArrEmail = z.array(email_).nullable()
export const nullableArrUuid = z.array(uuid_).nullable()
export const nullableArrUrl = z.array(url_).nullable()

// typescript-specific nullish array primitives
export const nullishArrUnknown = z.array(unknown_).nullish()

// core nullish array primitives
export const nullishArrString = z.array(primitiveString_).nullish()
export const nullishArrBool = z.array(primitiveBool_).nullish()
export const nullishArrNumber = z.array(primitiveNumber_).nullish()

// zod nullish array primitives
export const nullishArrBigInt = z.array(bigInt_).nullish()
export const nullishArrInt = z.array(primitiveInt).nullish()
export const nullishArrDate = z.array(primitiveDate_).nullish()
export const nullishArrDatetime = z.array(datetime_).nullish()
export const nullishArrIsoDate = z.array(isoDate_).nullish()
export const nullishArrIsoTime = z.array(isoTime_).nullish()
export const nullishArrEmail = z.array(email_).nullish()
export const nullishArrUuid = z.array(uuid_).nullish()
export const nullishArrUrl = z.array(url_).nullish()

// category: real-world types (a mix of everything)
const nonAdminGroups = z.union([z.literal("user"), z.literal("moderator")])
export const user = z.object({
  id: z.uuid(),
  identities: z.array(
    z.object({
      email: z.email(),
      nickName: z.string().optional(),
      firstName: z.string().optional(),
      lastName: z.string().optional(),
      tel: z.string().optional(),
      avatarUrl: z.string().optional(),
      identityProvider: z.union([
        z.literal("github"),
        z.literal("facebook"),
        z.literal("google"),
        z.literal("email"),
      ]),
    })
  ),
  permissions: z.nullish(
    z.object({
      group: z.union([nonAdminGroups, z.literal("admin")]),
      canReadPosts: z.nullish(z.boolean()),
      canEditOwnPosts: z.nullish(z.boolean()),
      canWritePosts: z.nullish(z.boolean()),
      canEditPostsForMembersOfGroups: z.nullish(z.array(nonAdminGroups)),
    })
  ),
  signedUpAt: z.date(),
  lastLoggedInAt: z.nullable(z.date()),
})

export const simpleUser = z.object({
  id: z.string(),
  username: z.string(),
  emailAddresses: z.array(z.string()),
  phoneNumber: z.optional(z.string()),
  prefs: z.object({
    lightMode: z.boolean(),
    theme: z.string(),
  }),
})

// literals

export const stringLiteral = z.literal("stringLiteral")

export const stringLiteralsAsEnum = z.enum(["red", "yellow", "blue"])

export const intLiteral = z.literal(42)

export const httpStatus = z.literal([200, 404, 500])

export const boolLiteral = z.literal(true)

// unions

export const systemUser = z.discriminatedUnion("tag", [
  z.object({ tag: z.literal("user"), user: simpleUser }),
  z.object({
    tag: z.literal("privilegedUser"),
    user: z.object({ role: z.enum(["admin", "moderator"]), user: simpleUser }),
  }),
])

// a discriminated union nested inside an object field (exercises hoisting of structural unions)
export const notification = z.object({
  id: z.string(),
  payload: z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("email"), to: z.email() }),
    z.object({ kind: z.literal("sms"), phone: z.string() }),
  ]),
})

// a tagged-tuple union: a z.union of z.tuples that each lead with a distinct z.literal. the literal
// is the constructor, the rest of the tuple its positional arguments (none, one, or several)
export const taggedTupleUnion = z.union([
  z.tuple([z.literal("GotItems"), z.array(z.object({ id: z.int(), name: z.string() }))]),
  z.tuple([z.literal("Moved"), z.int(), z.int()]),
  z.tuple([z.literal("SignedOut")]),
])

// the same shape nested in an object field: hoisted to its own type, constructors prefixed
export const taggedTupleInObject = z.object({
  id: z.string(),
  event: z.union([z.tuple([z.literal("Opened"), z.string()]), z.tuple([z.literal("Closed")])]),
})

// a PLAIN z.union of objects — no declared discriminator, but every option carries a required
// single-string-literal `__typename` (graphql codegen's union-selection shape, verbatim from
// contentful's CallToAction targetLocation). Typewriter infers the discriminator and generates
// the same custom type + decoder the explicit z.discriminatedUnion path gets.
export const inferredTypenameUnion = z.union([
  z.object({
    __typename: z.literal("CallToActionAnchor"),
    anchor: z.string().optional().nullable(),
  }),
  z.object({
    __typename: z.literal("CallToActionLink"),
    url: z.string().optional().nullable(),
    target: z.string().optional().nullable(),
  }),
])

// a wire key that is not a valid Elm record field ("_id", contentful's sys id) — the Elm field
// gets the sanitized spelling, the decoder still reads the raw wire key
export const underscoreFields = z.object({
  _id: z.string(),
  linkText: z.string().optional().nullable(),
})

// inference is convention-free — ANY shared required literal prop qualifies, nested in an object
// field and wrapped nullish (the position it holds in the wild)
export const inferredKindUnion = z.object({
  shape: z
    .union([
      z.object({ kind: z.literal("circle"), radius: z.number() }),
      z.object({ kind: z.literal("rect"), width: z.number(), height: z.number() }),
    ])
    .optional()
    .nullable(),
})

// tuples (2 -> pair, 3 -> triple, 4+ -> right-nested pairs)
export const pairTuple = z.tuple([z.string(), z.int()])
export const tripleTuple = z.tuple([z.string(), z.int(), z.boolean()])
export const quintTuple = z.tuple([z.string(), z.int(), z.boolean(), z.number(), z.string()])
export const tupleInObject = z.object({
  coord: z.tuple([z.number(), z.number()]),
  labeled: z.tuple([z.string(), z.array(z.int())]),
})

// sets (comparable element types only)
export const stringSet = z.set(z.string())
export const intSet = z.set(z.int())
export const setInObject = z.object({ tags: z.set(z.string()) })

// maps (string-keyed -> Dict)
export const stringMap = z.map(z.string(), z.int())

// native enums
enum ColorEnum {
  Red,
  Green,
  Blue,
}
enum NameEnum {
  A = "a",
  B = "b",
}
export const numericNativeEnum = z.nativeEnum(ColorEnum)
export const stringNativeEnum = z.nativeEnum(NameEnum)

// transparent wrappers: .default() / .catch() unwrap to their inner type
export const defaultedString = z.string().default("hello")
export const caughtNumber = z.number().catch(0)
export const wrappersInObject = z.object({
  name: z.string().default("anon"),
  retries: z.int().catch(3),
})

// records
export const recordInObject = z.object({
  sections: z.record(z.string(), z.object({ some: z.int(), recordThing: z.string() })),
})

// enum records: the value type hoists to a named alias (named for the field holding the
// record), the record inlines as one field per enum key. an optional value type unwraps
// for the alias and re-wraps each inlined field in Maybe.
export const enumRecordInObject = z.object({
  unit_groups: z.record(
    z.enum(["closet", "small", "parking"]),
    z.object({ priority: z.int(), label: z.string() }).optional(),
  ),
})
export const enumRecordRequiredValues = z.object({
  sizes: z.record(z.enum(["first", "second"]), z.object({ n: z.int() })),
})
export const enumRecordToplevel = z.record(
  z.enum(["left", "right"]),
  z.object({ n: z.int() }).optional(),
)

// a PARTIAL enum record: z.partialRecord's keys-optional semantics ride the serializer's
// def.partial stamp — no `.optional()` on the value needed, partiality implies it
export const partialEnumRecordInObject = z.object({
  headings: z.partialRecord(z.enum(["main", "footer"]), z.object({ text: z.string() })),
})

// strict optionals: an absent key or a null value decodes to Nothing, but a PRESENT, non-null,
// malformed value must fail the decode instead of silently becoming Nothing (the shape of a
// projection's optional `hours` record whose `opens_at` timestamp was garbage)
export const strictOptionals = z.object({
  hours: z.object({ opens_at: z.iso.datetime() }).optional(),
  note: z.string().nullable(),
  label: z.string().optional().nullable(),
})
